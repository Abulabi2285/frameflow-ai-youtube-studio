import { Sparkles, Copy, CheckCircle2, ArrowRight } from 'lucide-react';
import { generateSeoPackage } from '../../data/aiEngine';

export default function SeoView({ project, onUpdateProject, onNavigate, onToast }) {
  const seo = project.seo || generateSeoPackage(project);

  const update = (patch) => {
    onUpdateProject({ seo: { ...seo, ...patch } });
  };

  const copy = (label, text) => {
    navigator.clipboard?.writeText(text);
    onToast(`Copied ${label} to clipboard`);
  };

  const checklist = [
    { label: 'Title length under 70 characters', ok: (seo.title || '').length > 10 && (seo.title || '').length <= 70 },
    { label: 'Description includes chapter timestamps', ok: (seo.description || '').includes('00:00') },
    { label: 'At least 4 targeted tags', ok: (seo.tags || []).length >= 4 },
    { label: 'Hashtags ready for Shorts & Search', ok: (seo.hashtags || []).length >= 3 },
  ];

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>YouTube SEO Assistant</h1>
          <p>Optimize titles, chaptered descriptions, tags, hashtags, and search keywords for maximum discovery.</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-secondary"
            onClick={() => {
              onUpdateProject({ seo: generateSeoPackage(project) });
              onToast('Refreshed SEO package & chapter timestamps');
            }}
          >
            <Sparkles size={14} />
            <span>Regenerate SEO</span>
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('publish')}>
            <span>Next: Publish</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid-aside">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label>Optimized Video Title ({(seo.title || '').length}/70)</label>
                <button className="btn btn-ghost btn-sm" onClick={() => copy('title', seo.title || '')}>
                  <Copy size={12} /> Copy
                </button>
              </div>
              <input className="input" style={{ fontWeight: 700 }} value={seo.title || ''} onChange={(e) => update({ title: e.target.value })} />
            </div>

            <div>
              <div className="muted" style={{ fontSize: 11.5, marginBottom: 6 }}>A/B Alternative Titles (click to apply):</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(seo.altTitles || []).map((t, i) => (
                  <button
                    key={i}
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start', fontWeight: 500 }}
                    onClick={() => update({ title: t })}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h2 className="card-title">Description & Chapters</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => copy('description', seo.description || '')}>
                <Copy size={12} /> Copy
              </button>
            </div>
            <textarea
              className="textarea"
              rows={8}
              value={seo.description || ''}
              onChange={(e) => update({ description: e.target.value })}
            />
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label>Tags (comma separated)</label>
                <button className="btn btn-ghost btn-sm" onClick={() => copy('tags', (seo.tags || []).join(', '))}>
                  <Copy size={12} /> Copy
                </button>
              </div>
              <input
                className="input"
                value={(seo.tags || []).join(', ')}
                onChange={(e) => update({ tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
              />
            </div>

            <div className="field">
              <label>Hashtags</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(seo.hashtags || []).map((h, i) => (
                  <span key={i} className="badge badge-sky">
                    {h}
                  </span>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Target Keywords</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(seo.keywords || []).map((k, i) => (
                  <span key={i} className="badge badge-neutral">
                    {k}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>YouTube SEO Score</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 800, color: 'var(--accent-emerald)' }}>
              {seo.score || 91}
              <span style={{ fontSize: 16, color: 'var(--text-muted)' }}> / 100</span>
            </div>
            <div className="progress-bar" style={{ marginTop: 8 }}>
              <div className="progress-fill emerald" style={{ width: `${seo.score || 91}%` }} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {checklist.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                <CheckCircle2 size={15} style={{ color: item.ok ? 'var(--accent-emerald)' : 'var(--text-muted)', flexShrink: 0 }} />
                <span className={item.ok ? '' : 'muted'}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
