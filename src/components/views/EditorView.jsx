import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Download,
  Film,
  Mic,
  Music,
  Subtitles,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import {
  MOTION_PRESETS,
  MUSIC_TRACKS,
  SUBTITLE_STYLES,
  TRANSITIONS,
  VISUAL_STYLES,
  getFormat,
} from '../../data/constants';
import { drawSceneFrame, formatTimecode, recordCanvasWebm } from '../../utils/exportUtils';
import { setMusicVolume, startMusicPreview, stopMusicPreview } from '../../utils/audioEngine';

export default function EditorView({ project, onUpdateProject, onNavigate, onToast }) {
  const scenes = project.scenes || [];
  const subtitles = project.subtitles || [];
  const editorCfg = project.editor || {
    musicTrackId: 'doc-warm',
    musicVolume: 0.25,
    grade: 'cinematic',
    showSubtitles: true,
    subtitleStyle: 'youtube-clean',
  };

  const aspect = getFormat(project.format).aspect;
  const canvasW = aspect === '9:16' ? 360 : 800;
  const canvasH = aspect === '9:16' ? 640 : 450;

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef(null);
  const imagesRef = useRef({});
  const tracksRef = useRef(null);

  const timeline = useMemo(() => {
    let cursor = 0;
    return scenes.map((sc, i) => {
      const dur = Math.max(2, Number(sc.duration) || 8);
      const item = { ...sc, index: i, start: cursor, end: cursor + dur, dur };
      cursor += dur;
      return item;
    });
  }, [scenes]);

  const totalDuration = Math.max(1, timeline.reduce((s, x) => s + x.dur, 0));

  const [imgTick, setImgTick] = useState(0);

  // Preload all scene images
  useEffect(() => {
    scenes.forEach((sc) => {
      if (sc.imageUrl && !imagesRef.current[sc.imageUrl]) {
        const img = new window.Image();
        img.onload = () => {
          imagesRef.current[sc.imageUrl] = img;
          setImgTick((t) => t + 1);
        };
        img.src = sc.imageUrl;
      }
    });
  }, [scenes]);

  // Draw current frame whenever time or settings change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const activeClip = timeline.find((c) => currentTime >= c.start && currentTime < c.end) || timeline[timeline.length - 1];
    if (!activeClip) return;
    const localProgress = Math.max(0, Math.min(1, (currentTime - activeClip.start) / activeClip.dur));
    const activeSub = editorCfg.showSubtitles
      ? subtitles.find((s) => currentTime >= s.start && currentTime <= s.end)?.text || ''
      : '';

    const draw = () => {
      drawSceneFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        image: imagesRef.current[activeClip.imageUrl],
        progress: localProgress,
        motion: activeClip.motion || 'zoom-in',
        grade: editorCfg.grade || activeClip.style || 'cinematic',
        transition: activeClip.transition || 'dissolve',
        subtitleText: activeSub,
        subtitleStyleId: editorCfg.subtitleStyle || 'youtube-clean',
      });
    };
    draw();
    const timer = setTimeout(draw, 120);
    return () => clearTimeout(timer);
  }, [currentTime, timeline, editorCfg, subtitles, imgTick]);

  // Playback loop + Web Audio music bed
  useEffect(() => {
    if (!playing) {
      stopMusicPreview();
      return;
    }
    if (editorCfg.musicTrackId && editorCfg.musicTrackId !== 'none') {
      startMusicPreview(editorCfg.musicTrackId, editorCfg.musicVolume ?? 0.25);
    }
    let last = performance.now();
    let raf;
    const step = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      stopMusicPreview();
    };
  }, [playing, totalDuration, editorCfg.musicTrackId]);

  useEffect(() => {
    setMusicVolume(editorCfg.musicVolume ?? 0.25);
  }, [editorCfg.musicVolume]);

  const selectedScene = scenes[selectedIdx] || scenes[0];

  const updateSelectedScene = (patch) => {
    if (!selectedScene) return;
    onUpdateProject({
      scenes: scenes.map((s, i) => (i === selectedIdx ? { ...s, ...patch } : s)),
    });
  };

  const updateEditor = (patch) => {
    onUpdateProject({ editor: { ...editorCfg, ...patch } });
  };

  const handleScrub = (e) => {
    if (!tracksRef.current) return;
    const rect = tracksRef.current.getBoundingClientRect();
    const laneLeft = rect.left + 96;
    const laneWidth = Math.max(1, rect.width - 96);
    const ratio = Math.max(0, Math.min(1, (e.clientX - laneLeft) / laneWidth));
    setCurrentTime(ratio * totalDuration);
  };

  const handleExportVideo = async () => {
    if (!canvasRef.current || exporting) return;
    setPlaying(false);
    setExporting(true);
    const exportDur = Math.min(12, totalDuration);
    await recordCanvasWebm({
      canvas: canvasRef.current,
      durationSec: exportDur,
      onFrame: (t) => {
        setCurrentTime(t);
      },
      onDone: (ok) => {
        setExporting(false);
        onToast(ok ? 'Exported rendered video (.webm)!' : 'Export is not supported in this browser');
      },
    });
  };

  const playheadPct = Math.min(100, (currentTime / totalDuration) * 100);

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Video Editor</h1>
          <p>Arrange scenes, apply color grades, transitions, music beds, and live captions — then export your cut.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-amber" disabled={exporting} onClick={handleExportVideo}>
            <Download size={14} />
            <span>{exporting ? 'Rendering Video...' : 'Export Video (.webm)'}</span>
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('thumbnail')}>
            <span>Next: Thumbnail</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="editor-workspace">
        <div className="editor-top">
          {/* Program Monitor */}
          <div className="monitor-card">
            <div className="monitor-screen">
              <canvas ref={canvasRef} width={canvasW} height={canvasH} />
            </div>

            <div className="transport-bar">
              <div className="transport-controls">
                <button className="btn btn-secondary btn-sm" onClick={() => setCurrentTime(0)} aria-label="Jump to start">
                  <SkipBack size={14} />
                </button>
                <button id="editor-play-btn" className="btn btn-primary btn-sm" onClick={() => setPlaying((p) => !p)}>
                  {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                  <span>{playing ? 'Pause' : 'Play Preview'}</span>
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setCurrentTime(Math.max(0, totalDuration - 0.2))} aria-label="Jump to end">
                  <SkipForward size={14} />
                </button>
              </div>

              <div className="timecode-display">
                {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  className={`chip ${editorCfg.showSubtitles ? 'active' : ''}`}
                  onClick={() => updateEditor({ showSubtitles: !editorCfg.showSubtitles })}
                >
                  CC {editorCfg.showSubtitles ? 'ON' : 'OFF'}
                </button>
                <span className="badge badge-neutral mono">{aspect}</span>
              </div>
            </div>
          </div>

          {/* Inspector Panel */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h2 className="card-title">Clip & Master Inspector</h2>
              {selectedScene && (
                <button
                  className="btn-icon"
                  disabled={scenes.length <= 1}
                  title="Remove selected clip"
                  onClick={() => {
                    onUpdateProject({ scenes: scenes.filter((_, i) => i !== selectedIdx) });
                    setSelectedIdx(Math.max(0, selectedIdx - 1));
                  }}
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            {selectedScene && (
              <>
                <div className="field">
                  <label>Selected Scene ({selectedIdx + 1})</label>
                  <input className="input" value={selectedScene.heading} onChange={(e) => updateSelectedScene({ heading: e.target.value })} />
                </div>

                <div className="grid-2" style={{ gap: 8 }}>
                  <div className="field">
                    <label>Duration (s)</label>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      className="input mono"
                      value={selectedScene.duration}
                      onChange={(e) => updateSelectedScene({ duration: Number(e.target.value) || 6 })}
                    />
                  </div>
                  <div className="field">
                    <label>Transition</label>
                    <select className="select" value={selectedScene.transition || 'dissolve'} onChange={(e) => updateSelectedScene({ transition: e.target.value })}>
                      {TRANSITIONS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label>Camera Motion</label>
                  <select className="select" value={selectedScene.motion || 'zoom-in'} onChange={(e) => updateSelectedScene({ motion: e.target.value })}>
                    {MOTION_PRESETS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '2px 0' }} />

            <div className="field">
              <label>Master Color Grade</label>
              <select className="select" value={editorCfg.grade || 'cinematic'} onChange={(e) => updateEditor({ grade: e.target.value })}>
                {VISUAL_STYLES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Background Music Bed</label>
              <select className="select" value={editorCfg.musicTrackId || 'none'} onChange={(e) => updateEditor({ musicTrackId: e.target.value })}>
                {MUSIC_TRACKS.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.label} · {tr.mood}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Music Volume</span>
                <span className="mono">{Math.round((editorCfg.musicVolume ?? 0.25) * 100)}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="0.8"
                step="0.02"
                value={editorCfg.musicVolume ?? 0.25}
                onChange={(e) => updateEditor({ musicVolume: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label>Subtitle Overlay Style</label>
              <select className="select" value={editorCfg.subtitleStyle || 'youtube-clean'} onChange={(e) => updateEditor({ subtitleStyle: e.target.value })}>
                {SUBTITLE_STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Multi-Track Timeline */}
        <div className="timeline-card">
          <div className="timeline-ruler">
            <span>00:00</span>
            <span>{formatTimecode(totalDuration * 0.25)}</span>
            <span>{formatTimecode(totalDuration * 0.5)}</span>
            <span>{formatTimecode(totalDuration * 0.75)}</span>
            <span>{formatTimecode(totalDuration)}</span>
          </div>

          <div className="timeline-tracks" ref={tracksRef} onClick={handleScrub}>
            {/* Playhead line */}
            <div
              className="playhead"
              style={{
                left: `calc(96px + (100% - 96px) * ${playheadPct / 100})`,
              }}
            />

            {/* Video Track */}
            <div className="timeline-track">
              <div className="track-label">
                <Film size={13} />
                <span>Video</span>
              </div>
              <div className="track-lane">
                {timeline.map((clip, i) => (
                  <div
                    key={clip.id}
                    className={`timeline-clip video-clip ${selectedIdx === i ? 'selected' : ''}`}
                    style={{
                      width: `${(clip.dur / totalDuration) * 100}%`,
                      backgroundImage: `url(${clip.imageUrl})`,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIdx(i);
                      setCurrentTime(clip.start + 0.05);
                    }}
                  >
                    <span>
                      {i + 1}. {clip.heading}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Subtitles Track */}
            <div className="timeline-track">
              <div className="track-label">
                <Subtitles size={13} />
                <span>Captions</span>
              </div>
              <div className="track-lane">
                {subtitles.map((sub) => {
                  const left = (sub.start / totalDuration) * 100;
                  const width = Math.max(2, ((sub.end - sub.start) / totalDuration) * 100);
                  return (
                    <div
                      key={sub.id}
                      className="timeline-clip sub-clip"
                      style={{ position: 'absolute', left: `${left}%`, width: `${width}%` }}
                    >
                      <span>{sub.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Voiceover Track */}
            <div className="timeline-track">
              <div className="track-label">
                <Mic size={13} />
                <span>Voiceover</span>
              </div>
              <div className="track-lane">
                {timeline.map((clip) => (
                  <div key={`vo-${clip.id}`} className="timeline-clip audio-clip" style={{ width: `${(clip.dur / totalDuration) * 100}%` }}>
                    <span>VO · {clip.dur}s</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Music Track */}
            <div className="timeline-track">
              <div className="track-label">
                <Music size={13} />
                <span>Music</span>
              </div>
              <div className="track-lane">
                <div className="timeline-clip music-clip">
                  <span>{MUSIC_TRACKS.find((t) => t.id === editorCfg.musicTrackId)?.label || 'No Music Selected'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
