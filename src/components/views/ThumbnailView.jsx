import { useEffect, useRef, useState } from 'react';
import { Download, Sparkles, ArrowRight } from 'lucide-react';
import { ALL_ASSETS, THUMBNAIL_TEMPLATES } from '../../data/constants';
import { drawThumbnailCanvas, exportCanvasPng } from '../../utils/exportUtils';

const ACCENTS = ['#f59e0b', '#e53935', '#10b981', '#38bdf8', '#f4f4f5'];

export default function ThumbnailView({ project, onUpdateProject, onNavigate, onToast }) {
  const thumb = project.thumbnail || {
    template: 'impact-left',
    bgAsset: ALL_ASSETS[0].src,
    headline: 'THE REAL\nSTORY',
    subtext: 'MUST WATCH',
    badge: 'NEW',
    accentColor: '#f59e0b',
    textColor: '#ffffff',
    ctrScore: 8.8,
  };
  const canvasRef = useRef(null);
  const [imgObj, setImgObj] = useState(null);

  useEffect(() => {
    const img = new window.Image();
    img.onload = () => setImgObj(img);
    img.src = thumb.bgAsset;
  }, [thumb.bgAsset]);

  useEffect(() => {
    if (canvasRef.current) {
      drawThumbnailCanvas(canvasRef.current, thumb, imgObj);
    }
  }, [thumb, imgObj]);

  const update = (patch) => {
    onUpdateProject({ thumbnail: { ...thumb, ...patch } });
  };

  const handleAutoPunch = () => {
    const words = (project.topic || project.title || 'EPIC STORY').toUpperCase().split(/\s+/);
    update({
      headline: `${words.slice(0, 2).join(' ')}\n${words.slice(2, 4).join(' ') || 'EXPOSED'}`,
      subtext: 'NOBODY KNEW THIS',
      ctrScore: 9.3,
    });
    onToast('Generated high-CTR thumbnail headline');
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Thumbnail Creator</h1>
          <p>Design scroll-stopping 1280×720 YouTube thumbnails with live Canvas preview and instant PNG download.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={handleAutoPunch}>
            <Sparkles size={14} />
            <span>AI Headline Idea</span>
          </button>
          <button
            className="btn btn-amber"
            onClick={() => {
              exportCanvasPng(canvasRef.current, `${project.id}-thumbnail.png`);
              onToast('Exported 1280×720 YouTube thumbnail (.png)');
            }}
          >
            <Download size={14} />
            <span>Download PNG</span>
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('seo')}>
            <span>Next: YouTube SEO</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid-aside">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="media-thumb" style={{ borderRadius: 'var(--radius-md)' }}>
            <canvas ref={canvasRef} width={1280} height={720} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
            <span className="muted mono">1280 × 720 px · 16:9 YouTube Standard</span>
            <span className="badge badge-emerald">Est. CTR Score: {thumb.ctrScore || 8.9} / 10</span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="field">
            <label>Layout Template</label>
            <select className="select" value={thumb.template} onChange={(e) => update({ template: e.target.value })}>
              {THUMBNAIL_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Headline Text (use Enter for lines)</label>
            <textarea className="textarea" rows={2} value={thumb.headline} onChange={(e) => update({ headline: e.target.value })} />
          </div>

          <div className="grid-2" style={{ gap: 8 }}>
            <div className="field">
              <label>Subtext Strip</label>
              <input className="input" value={thumb.subtext} onChange={(e) => update({ subtext: e.target.value })} />
            </div>
            <div className="field">
              <label>Badge</label>
              <input className="input" value={thumb.badge} onChange={(e) => update({ badge: e.target.value })} />
            </div>
          </div>

          <div className="field">
            <label>Accent Color</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {ACCENTS.map((hex) => (
                <button
                  key={hex}
                  onClick={() => update({ accentColor: hex })}
                  aria-label={`Color ${hex}`}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 'var(--radius-full)',
                    background: hex,
                    border: thumb.accentColor === hex ? '3px solid #fff' : '2px solid transparent',
                    boxShadow: '0 0 0 1px var(--border-strong)',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="field">
            <label>Background Frame</label>
            <div className="grid-3" style={{ gap: 6 }}>
              {ALL_ASSETS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => update({ bgAsset: a.src })}
                  style={{
                    aspectRatio: '16 / 9',
                    borderRadius: 6,
                    overflow: 'hidden',
                    border: thumb.bgAsset === a.src ? '2px solid var(--accent-red)' : '1px solid var(--border-subtle)',
                    padding: 0,
                  }}
                >
                  <img src={a.src} alt={a.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
