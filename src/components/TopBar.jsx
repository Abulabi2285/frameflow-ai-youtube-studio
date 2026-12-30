import { Menu, Plus, Sparkles, Sun, Moon, Globe, Film, Folder, Settings } from 'lucide-react';
import { getFormat, getLanguage } from '../data/constants';

export default function TopBar({
  projects,
  activeProject,
  onSelectProject,
  onOpenNewModal,
  onOpenAssistant,
  onOpenSettings,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
}) {
  const fmt = activeProject ? getFormat(activeProject.format) : null;
  const lang = activeProject ? getLanguage(activeProject.language) : null;

  return (
    <header className="studio-topbar">
      <div className="topbar-left">
        <button className="mobile-menu-btn" onClick={onOpenMobileMenu} aria-label="Open menu">
          <Menu size={20} />
        </button>

        {projects.length > 0 && (
          <div className="project-switcher" title="Switch active project">
            <Folder size={14} className="muted" />
            <select
              id="active-project-select"
              value={activeProject?.id || ''}
              onChange={(e) => onSelectProject(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {fmt && (
          <span className="topbar-pill hide-mobile">
            <Film size={12} />
            {fmt.aspect} · {fmt.label}
          </span>
        )}
        {lang && (
          <span className="topbar-pill hide-mobile">
            <Globe size={12} />
            {lang.native}
          </span>
        )}
      </div>

      <div className="topbar-right">
        <button className="btn-icon" onClick={onOpenSettings} title="API Settings (Gemini / Veo)" aria-label="API Settings">
          <Settings size={17} />
        </button>

        <button className="btn-icon" onClick={onToggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <button id="open-assistant-btn" className="btn btn-secondary btn-sm" onClick={onOpenAssistant}>
          <Sparkles size={14} style={{ color: 'var(--accent-amber)' }} />
          <span>AI Assistant</span>
        </button>

        <button id="new-project-btn" className="btn btn-primary btn-sm" onClick={onOpenNewModal}>
          <Plus size={14} />
          <span>New Video</span>
        </button>
      </div>
    </header>
  );
}
