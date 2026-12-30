import {
  LayoutDashboard,
  FolderKanban,
  Lightbulb,
  TrendingUp,
  SearchCheck,
  FileText,
  LayoutGrid,
  Image,
  Clapperboard,
  Mic,
  Subtitles,
  Film,
  Sparkles,
  Tag,
  UploadCloud,
  BarChart3,
  Play,
  Users,
  Video,
} from 'lucide-react';
import { calcProjectProgress } from '../data/constants';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'AI Dashboard', icon: LayoutDashboard },
      { id: 'projects', label: 'Projects', icon: FolderKanban },
    ],
  },
  {
    label: 'Pre-Production',
    items: [
      { id: 'conversations', label: 'Multi-Speaker Studio', icon: Users },
      { id: 'ideas', label: 'Idea Generator', icon: Lightbulb },
      { id: 'trends', label: 'Trend Discovery', icon: TrendingUp },
      { id: 'research', label: 'AI Research', icon: SearchCheck },
      { id: 'script', label: 'Script Writer', icon: FileText },
      { id: 'storyboard', label: 'Storyboard', icon: LayoutGrid },
    ],
  },
  {
    label: 'Production',
    items: [
      { id: 'video-hub', label: 'AI Video Hub', icon: Video },
      { id: 'images', label: 'Image Generator', icon: Image },
      { id: 'videos', label: 'Video Generator', icon: Clapperboard },
      { id: 'voiceover', label: 'Voiceover Studio', icon: Mic },
      { id: 'subtitles', label: 'Subtitle Generator', icon: Subtitles },
    ],
  },
  {
    label: 'Post & Publish',
    items: [
      { id: 'editor', label: 'Video Editor', icon: Film },
      { id: 'thumbnail', label: 'Thumbnail Creator', icon: Sparkles },
      { id: 'seo', label: 'SEO Assistant', icon: Tag },
      { id: 'publish', label: 'YouTube Publish', icon: UploadCloud },
    ],
  },
  {
    label: 'Grow',
    items: [{ id: 'analytics', label: 'Analytics', icon: BarChart3 }],
  },
];

export default function Sidebar({ activeView, onSelect, activeProject, projectsCount, open, onClose }) {
  const progress = activeProject ? calcProjectProgress(activeProject) : 0;

  return (
    <>
      <div className={`sidebar-scrim ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`studio-sidebar ${open ? 'open' : ''}`} aria-label="Studio navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Play size={15} fill="currentColor" strokeWidth={0} />
          </div>
          <div className="brand-text">
            <span className="brand-name">FrameFlow</span>
            <span className="brand-sub">AI YouTube Studio</span>
          </div>
        </div>

        <nav className="sidebar-scroll">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                let badge = null;
                if (item.id === 'projects') badge = projectsCount;
                else if (item.id === 'storyboard' && activeProject?.scenes?.length) badge = activeProject.scenes.length;
                else if (item.id === 'subtitles' && activeProject?.subtitles?.length) badge = activeProject.subtitles.length;
                return (
                  <button
                    key={item.id}
                    id={`nav-${item.id}`}
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      onSelect(item.id);
                      onClose();
                    }}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                    {badge !== null && <span className="nav-badge">{badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {activeProject && (
          <div className="sidebar-footer">
            <div className="sidebar-progress-card">
              <div className="sidebar-progress-title">
                <span>Active Progress</span>
                <span className="mono">{progress}%</span>
              </div>
              <div className="progress-bar">
                <div
                  className={`progress-fill ${progress >= 90 ? 'emerald' : progress >= 55 ? 'amber' : ''}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="muted" style={{ fontSize: 11, marginTop: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeProject.title}
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
