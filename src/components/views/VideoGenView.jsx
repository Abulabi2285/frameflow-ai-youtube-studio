import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Download, ArrowRight } from 'lucide-react';
import { MOTION_PRESETS, TRANSITIONS, getFormat } from '../../data/constants';
import { drawSceneFrame, recordCanvasWebm } from '../../utils/exportUtils';

function AnimatedClipCard({ scene, index, aspect, onUpdate, onToast }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [exporting, setExporting] = useState(false);

  const width = aspect === '9:16' ? 360 : 640;
  const height = aspect === '9:16' ? 640 : 360;

  useEffect(() => {
    const img = new window.Image();
    img.onload = () => {
      imgRef.current = img;
    };
    img.src = scene.imageUrl;
  }, [scene.imageUrl]);

  useEffect(() => {
    let rafId;
    const start = performance.now();
    const render = (now) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const durMs = Math.max(2000, (Number(scene.duration) || 8) * 1000);
        const progress = playing ? ((now - start) % durMs) / durMs : 0.35;
        drawSceneFrame({
          ctx,
          width: canvas.width,
          height: canvas.height,
          image: imgRef.current,
          progress,
          motion: scene.motion || 'zoom-in',
          grade: scene.style || 'cinematic',
          transition: scene.transition || 'dissolve',
          sceneLabel: `Scene ${index + 1} · ${scene.heading}`,
        });
      }
      if (playing) rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [playing, scene, index]);

  const handleExportClip = async () => {
    if (!canvasRef.current || exporting) return;
    setExporting(true);
    setPlaying(false);
    await recordCanvasWebm({
      canvas: canvasRef.current,
      durationSec: Math.min(6, Number(scene.duration) || 5),
      onFrame: (_, p) => {
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
          drawSceneFrame({
            ctx,
            width: canvasRef.current.width,
            height: canvasRef.current.height,
            image: imgRef.current,
            progress: p,
            motion: scene.motion || 'zoom-in',
            grade: scene.style || 'cinematic',
          });
        }
      },
      onDone: (ok) => {
        setExporting(false);
        setPlaying(true);
        onToast(ok ? `Exported Scene ${index + 1} clip (.webm)` : 'Browser does not support WebM export');
      },
    });
  };

  return (
    <div className="card card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className={`media-thumb ${aspect === '9:16' ? 'vertical' : ''}`}>
        <canvas ref={canvasRef} width={width} height={height} />
      </div>

      <div className="grid-2" style={{ gap: 8 }}>
        <div className="field">
          <label>Camera Motion</label>
          <select className="select" style={{ padding: '6px 8px', fontSize: 12 }} value={scene.motion || 'zoom-in'} onChange={(e) => onUpdate({ motion: e.target.value })}>
            {MOTION_PRESETS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Transition Out</label>
          <select className="select" style={{ padding: '6px 8px', fontSize: 12 }} value={scene.transition || 'dissolve'} onChange={(e) => onUpdate({ transition: e.target.value })}>
            {TRANSITIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <button className="btn btn-secondary btn-sm" onClick={() => setPlaying((v) => !v)}>
          {playing ? <Pause size={13} /> : <Play size={13} />}
          <span>{playing ? 'Pause Motion' : 'Play Motion'}</span>
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mono muted" style={{ fontSize: 11.5 }}>{scene.duration}s</span>
          <button className="btn btn-amber btn-sm" disabled={exporting} onClick={handleExportClip}>
            <Download size={13} />
            <span>{exporting ? 'Recording...' : 'Export .webm'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VideoGenView({ project, onUpdateProject, onNavigate, onToast }) {
  const scenes = project.scenes || [];
  const aspect = getFormat(project.format).aspect;

  const updateScene = (id, patch) => {
    onUpdateProject({ scenes: scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>AI Video Generator</h1>
          <p>Turn static scenes into smooth animated clips with camera motion, transitions, and downloadable WebM video.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => onNavigate('voiceover')}>
            <span>Next: Voiceover Studio</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid-2">
        {scenes.map((scene, idx) => (
          <AnimatedClipCard
            key={scene.id}
            scene={scene}
            index={idx}
            aspect={aspect}
            onUpdate={(patch) => updateScene(scene.id, patch)}
            onToast={onToast}
          />
        ))}
      </div>
    </div>
  );
}
