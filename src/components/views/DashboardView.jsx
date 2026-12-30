import { useState } from 'react';
import {
  Wand2,
  ArrowRight,
  Clock,
  CheckCircle2,
  Film,
  Sparkles,
  TrendingUp,
  Eye,
  FolderKanban,
  Play,
} from 'lucide-react';
import { CATEGORIES, FORMATS, calcProjectProgress, getCategory, getFormat } from '../../data/constants';

export default function DashboardView({
  projects,
  activeProject,
  activity,
  onSelectProject,
  onNavigate,
  onQuickCreate,
}) {
  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState('ai-tech');
  const [format, setFormat] = useState('long-form');

  const publishedCount = projects.filter((p) => p.publish?.status === 'published').length;
  const scheduledCount = projects.filter((p) => p.publish?.status === 'scheduled').length;
  const totalViews = projects.reduce((acc, p) => acc + (p.views || 0), 0);
  const avgProgress = projects.length
    ? Math.round(projects.reduce((acc, p) => acc + calcProjectProgress(p), 0) / projects.length)
    : 0;

  const pipelineSteps = [
    { num: '01', label: 'Ideas & Trends', view: 'ideas', done: Boolean(activeProject?.topic) },
    { num: '02', label: 'Research Brief', view: 'research', done: Boolean(activeProject?.research?.facts?.length) },
    { num: '03', label: 'AI Script', view: 'script', done: Boolean(activeProject?.script?.sections?.length) },
    { num: '04', label: 'Scenes & Media', view: 'storyboard', done: Boolean(activeProject?.scenes?.length) },
    { num: '05', label: 'Video Editor', view: 'editor', done: Boolean(activeProject?.subtitles?.length) },
    { num: '06', label: 'SEO & Publish', view: 'publish', done: activeProject?.publish?.status === 'published' || activeProject?.publish?.status === 'scheduled' },
  ];

  const handleLaunch = (e) => {
    e.preventDefault();
    if (!topic.trim()) return;
    onQuickCreate({ topic: topic.trim(), category, format, language: 'en' });
    setTopic('');
  };

  return (
    <div className="view-container">
      {/* Hero Quick Launcher */}
      <section className="hero-launcher">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
              From Idea to Published YouTube Video
            </h1>
            <p className="secondary" style={{ marginTop: 6, fontSize: 13.5, maxWidth: 520 }}>
              Enter any topic below to generate research, a hook-driven script, storyboard scenes, visuals, voiceover, subtitles, thumbnail, and SEO in one workspace.
            </p>
          </div>

          <form onSubmit={handleLaunch} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              id="dashboard-topic-input"
              className="input"
              style={{ padding: '11px 14px', fontSize: 14 }}
              placeholder="Enter a video topic (e.g., How the James Webb Telescope Sees Back in Time)..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select className="select" style={{ flex: 1, minWidth: 165 }} value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.short}
                  </option>
                ))}
              </select>
              <select className="select" style={{ flex: 1, minWidth: 150 }} value={format} onChange={(e) => setFormat(e.target.value)}>
                {FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} ({f.aspect})
                  </option>
                ))}
              </select>
              <button type="submit" id="dashboard-launch-btn" className="btn btn-primary">
                <Wand2 size={15} />
                <span>Create Video</span>
              </button>
            </div>
          </form>
        </div>

        {activeProject && (
          <div className="hero-launcher-media">
            <img src={activeProject.thumbnail?.bgAsset || getCategory(activeProject.category).defaultAsset} alt={activeProject.title} />
            <div className="hero-launcher-media-scrim">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <span className="badge badge-amber" style={{ marginBottom: 6 }}>
                    Resume Active Project · {calcProjectProgress(activeProject)}%
                  </span>
                  <div
                    style={{
                      color: '#fff',
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: 16,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {activeProject.title}
                  </div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => onNavigate('editor')}>
                  <Play size={13} fill="currentColor" />
                  <span>Open Editor</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Studio KPIs */}
      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-top">
            <span>Active Projects</span>
            <FolderKanban size={15} />
          </div>
          <div className="stat-value">{projects.length}</div>
          <div className="stat-meta">
            <span className="stat-up">{scheduledCount} scheduled</span>
            <span>· {publishedCount} published</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Avg Completion</span>
            <CheckCircle2 size={15} />
          </div>
          <div className="stat-value">{avgProgress}%</div>
          <div className="progress-bar">
            <div className="progress-fill amber" style={{ width: `${avgProgress}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Total Studio Views</span>
            <Eye size={15} />
          </div>
          <div className="stat-value">{totalViews.toLocaleString()}</div>
          <div className="stat-meta">
            <span className="stat-up">+28.4%</span>
            <span>last 28 days</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Trending Niche</span>
            <TrendingUp size={15} />
          </div>
          <div className="stat-value" style={{ fontSize: 19 }}>
            AI & History
          </div>
          <div className="stat-meta">
            <span className="stat-up">+240% search spike</span>
          </div>
        </div>
      </div>

      {/* Pipeline Shortcut Strip */}
      <div>
        <div className="card-header" style={{ marginBottom: 10 }}>
          <h2 className="card-title">
            <Film size={16} />
            Active Production Pipeline
          </h2>
          <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('projects')}>
            <span>Manage All Projects</span>
            <ArrowRight size={13} />
          </button>
        </div>
        <div className="pipeline-strip">
          {pipelineSteps.map((st) => (
            <button key={st.num} className={`pipeline-step ${st.done ? 'done' : ''}`} onClick={() => onNavigate(st.view)}>
              <div className="pipeline-step-num">
                <span>{st.num}</span>
                {st.done && <CheckCircle2 size={13} style={{ color: 'var(--accent-emerald)' }} />}
              </div>
              <div style={{ fontWeight: 700, fontSize: 12.5 }}>{st.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Projects & Recent Activity */}
      <div className="grid-aside">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Video Projects</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('projects')}>
              View All
            </button>
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            {projects.slice(0, 4).map((proj) => {
              const cat = getCategory(proj.category);
              const fmt = getFormat(proj.format);
              const prog = calcProjectProgress(proj);
              const isSelected = activeProject?.id === proj.id;
              return (
                <div
                  key={proj.id}
                  onClick={() => onSelectProject(proj.id)}
                  style={{
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${isSelected ? 'var(--accent-red)' : 'var(--border-subtle)'}`,
                    background: 'var(--bg-input)',
                    padding: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    transition: 'border-color var(--transition)',
                  }}
                >
                  <div className="media-thumb">
                    <img src={proj.thumbnail?.bgAsset || cat.defaultAsset} alt={proj.title} />
                    <div className="media-overlay-top">
                      <span className="media-tag">{fmt.aspect}</span>
                      <span className={`badge ${proj.publish?.status === 'published' ? 'badge-emerald' : proj.publish?.status === 'scheduled' ? 'badge-amber' : 'badge-neutral'}`}>
                        {proj.publish?.status || proj.status}
                      </span>
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.3 }}>{proj.title}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }} className="muted">
                    <span>{cat.short}</span>
                    <span className="mono">{prog}% ready</span>
                  </div>
                  <div className="progress-bar" style={{ height: 4 }}>
                    <div className={`progress-fill ${prog >= 90 ? 'emerald' : 'amber'}`} style={{ width: `${prog}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Clock size={15} />
              Recent Activity
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {activity.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  gap: 10,
                  paddingBottom: 10,
                  borderBottom: '1px solid var(--border-subtle)',
                  fontSize: 12.5,
                }}
              >
                <Sparkles size={14} style={{ color: 'var(--accent-amber)', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ color: 'var(--text-primary)', lineHeight: 1.4 }}>{item.text}</div>
                  <div className="muted mono" style={{ fontSize: 11, marginTop: 2 }}>
                    {item.time}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
