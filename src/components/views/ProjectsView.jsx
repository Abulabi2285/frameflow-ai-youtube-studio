import { useState } from 'react';
import { Plus, Copy, Trash2, ExternalLink, Search } from 'lucide-react';
import { CATEGORIES, calcProjectProgress, getCategory, getFormat, getLanguage } from '../../data/constants';

export default function ProjectsView({
  projects,
  activeProjectId,
  onSelectProject,
  onDuplicateProject,
  onDeleteProject,
  onOpenNewModal,
  onNavigate,
}) {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const filtered = projects.filter((p) => {
    const matchCat = catFilter === 'all' || p.category === catFilter;
    const matchQ = !query.trim() || p.title.toLowerCase().includes(query.toLowerCase()) || p.topic.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Project Management</h1>
          <p>Create, save, edit, duplicate, and track all your YouTube video productions.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={onOpenNewModal}>
            <Plus size={15} />
            <span>New Video Project</span>
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 380 }}>
          <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="input"
            style={{ paddingLeft: 32 }}
            placeholder="Search projects by title or topic..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="filter-bar">
          <button className={`chip ${catFilter === 'all' ? 'active' : ''}`} onClick={() => setCatFilter('all')}>
            All Categories
          </button>
          {CATEGORIES.slice(0, 5).map((c) => (
            <button key={c.id} className={`chip ${catFilter === c.id ? 'active' : ''}`} onClick={() => setCatFilter(c.id)}>
              {c.short}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-3">
        {filtered.map((proj) => {
          const cat = getCategory(proj.category);
          const fmt = getFormat(proj.format);
          const lang = getLanguage(proj.language);
          const prog = calcProjectProgress(proj);
          const isActive = proj.id === activeProjectId;
          return (
            <article
              key={proj.id}
              className="card card-compact"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                borderColor: isActive ? 'var(--accent-red)' : 'var(--border-subtle)',
              }}
            >
              <div className="media-thumb" style={{ cursor: 'pointer' }} onClick={() => { onSelectProject(proj.id); onNavigate('script'); }}>
                <img src={proj.thumbnail?.bgAsset || cat.defaultAsset} alt={proj.title} />
                <div className="media-overlay-top">
                  <span className="media-tag">{fmt.aspect} · {lang.code.toUpperCase()}</span>
                  <span className={`badge ${proj.publish?.status === 'published' ? 'badge-emerald' : proj.publish?.status === 'scheduled' ? 'badge-amber' : 'badge-neutral'}`}>
                    {proj.publish?.status || 'draft'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="muted" style={{ fontSize: 11.5 }}>{cat.short} · {fmt.label}</span>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, lineHeight: 1.3 }}>
                  {proj.title}
                </h3>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                  <span className="muted">{proj.scenes?.length || 0} scenes · {proj.subtitles?.length || 0} captions</span>
                  <span className="mono">{prog}%</span>
                </div>
                <div className="progress-bar" style={{ height: 5 }}>
                  <div className={`progress-fill ${prog >= 90 ? 'emerald' : 'amber'}`} style={{ width: `${prog}%` }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 4 }}>
                <button
                  className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => {
                    onSelectProject(proj.id);
                    onNavigate('editor');
                  }}
                >
                  <ExternalLink size={13} />
                  <span>{isActive ? 'Open Active' : 'Select & Edit'}</span>
                </button>
                <button className="btn btn-ghost btn-sm" title="Duplicate project" onClick={() => onDuplicateProject(proj.id)}>
                  <Copy size={14} />
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  title="Delete project"
                  style={{ color: 'var(--accent-red)' }}
                  disabled={projects.length <= 1}
                  onClick={() => onDeleteProject(proj.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="card empty-state">
          <p>No projects match your current filter.</p>
          <button className="btn btn-secondary btn-sm" onClick={() => { setQuery(''); setCatFilter('all'); }}>
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}
