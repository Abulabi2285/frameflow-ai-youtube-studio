import { useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import NewProjectModal from './components/NewProjectModal';
import AssistantDrawer from './components/AssistantDrawer';
import ApiSettingsModal from './components/ApiSettingsModal';
import ConversationStudioView from './components/views/ConversationStudioView';
import VideoProvidersView from './components/views/VideoProvidersView';
import DashboardView from './components/views/DashboardView';
import ProjectsView from './components/views/ProjectsView';
import IdeasView from './components/views/IdeasView';
import TrendsView from './components/views/TrendsView';
import ResearchView from './components/views/ResearchView';
import ScriptView from './components/views/ScriptView';
import StoryboardView from './components/views/StoryboardView';
import ImageGenView from './components/views/ImageGenView';
import VideoGenView from './components/views/VideoGenView';
import VoiceoverView from './components/views/VoiceoverView';
import SubtitlesView from './components/views/SubtitlesView';
import EditorView from './components/views/EditorView';
import ThumbnailView from './components/views/ThumbnailView';
import SeoView from './components/views/SeoView';
import PublishView from './components/views/PublishView';
import AnalyticsView from './components/views/AnalyticsView';
import { SEED_ACTIVITY, SEED_PROJECTS } from './data/seedProjects';
import { createProjectFromInput } from './data/aiEngine';

const STORAGE_KEY = 'frameflow_yt_studio_v1';

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    projects: SEED_PROJECTS,
    activeProjectId: SEED_PROJECTS[0].id,
    activity: SEED_ACTIVITY,
    theme: 'dark',
  };
}

export default function App() {
  const initial = loadInitialState();
  const [projects, setProjects] = useState(initial.projects);
  const [activeProjectId, setActiveProjectId] = useState(initial.activeProjectId);
  const [activity, setActivity] = useState(initial.activity);
  const [theme, setTheme] = useState(initial.theme || 'dark');
  const [activeView, setActiveView] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiConfig, setApiConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('frameflow_api_config');
      if (saved) return JSON.parse(saved);
      const legacyKey = localStorage.getItem('frameflow_gemini_key') || '';
      return { geminiKey: legacyKey, heygenKey: '', minimaxKey: '', wanUrl: '' };
    } catch {
      return { geminiKey: '', heygenKey: '', minimaxKey: '', wanUrl: '' };
    }
  });
  const [toasts, setToasts] = useState([]);
  const mainRef = useRef(null);

  const handleSaveApiConfig = (nextCfg) => {
    setApiConfig(nextCfg);
    try {
      localStorage.setItem('frameflow_api_config', JSON.stringify(nextCfg));
    } catch {
      // ignore storage errors
    }
    toast('Saved API provider settings locally');
  };

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];

  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [activeView]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ projects, activeProjectId, activity, theme }));
    } catch {
      // ignore quota errors
    }
  }, [projects, activeProjectId, activity, theme]);

  const toast = (message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  };

  const logActivity = (text, type = 'edit') => {
    setActivity((prev) => [{ id: `act-${Date.now()}`, text, time: 'Just now', type }, ...prev.slice(0, 11)]);
  };

  const updateActiveProject = (patch) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p))
    );
  };

  const handleCreateProject = (input, navigateTo = 'script') => {
    const created = createProjectFromInput(input);
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    logActivity(`Created AI video project “${created.title}”`, 'ai');
    toast(`Created “${created.title}” with full script & storyboard`);
    setActiveView(navigateTo);
  };

  const handleDuplicateProject = (id) => {
    const source = projects.find((p) => p.id === id);
    if (!source) return;
    const copy = {
      ...JSON.parse(JSON.stringify(source)),
      id: `proj-${Date.now()}`,
      title: `${source.title} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveProjectId(copy.id);
    logActivity(`Duplicated project “${source.title}”`, 'edit');
    toast('Project duplicated');
  };

  const handleDeleteProject = (id) => {
    if (projects.length <= 1) return;
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (activeProjectId === id) setActiveProjectId(remaining[0].id);
    toast('Project deleted');
  };

  const handleApplyAssistantText = (text) => {
    if (!activeProject) return;
    const sections = activeProject.script?.sections || [];
    if (sections.length === 0) return;
    const nextSections = sections.map((s, i) => (i === 0 ? { ...s, narration: text } : s));
    updateActiveProject({ script: { ...activeProject.script, sections: nextSections } });
  };

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <DashboardView
            projects={projects}
            activeProject={activeProject}
            activity={activity}
            onSelectProject={setActiveProjectId}
            onNavigate={setActiveView}
            onQuickCreate={(inp) => handleCreateProject(inp, 'script')}
          />
        );
      case 'projects':
        return (
          <ProjectsView
            projects={projects}
            activeProjectId={activeProject?.id}
            onSelectProject={setActiveProjectId}
            onDuplicateProject={handleDuplicateProject}
            onDeleteProject={handleDeleteProject}
            onOpenNewModal={() => setNewModalOpen(true)}
            onNavigate={setActiveView}
          />
        );
      case 'conversations':
        return (
          <ConversationStudioView
            project={activeProject}
            apiKey={apiConfig.geminiKey}
            apiConfig={apiConfig}
            onOpenSettings={() => setSettingsOpen(true)}
            onUpdateProject={updateActiveProject}
            onNavigate={setActiveView}
            onToast={toast}
          />
        );
      case 'video-hub':
        return (
          <VideoProvidersView
            project={activeProject}
            apiConfig={apiConfig}
            onOpenSettings={() => setSettingsOpen(true)}
            onNavigate={setActiveView}
            onToast={toast}
          />
        );
      case 'ideas':
        return <IdeasView onCreateFromIdea={(inp) => handleCreateProject(inp, 'research')} />;
      case 'trends':
        return <TrendsView onBuildFromTrend={(inp) => handleCreateProject(inp, 'research')} />;
      case 'research':
        return <ResearchView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'script':
        return <ScriptView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'storyboard':
        return <StoryboardView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'images':
        return <ImageGenView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'videos':
        return <VideoGenView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'voiceover':
        return <VoiceoverView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'subtitles':
        return <SubtitlesView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'editor':
        return <EditorView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'thumbnail':
        return <ThumbnailView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'seo':
        return <SeoView project={activeProject} onUpdateProject={updateActiveProject} onNavigate={setActiveView} onToast={toast} />;
      case 'publish':
        return <PublishView projects={projects} project={activeProject} onUpdateProject={updateActiveProject} onToast={toast} />;
      case 'analytics':
        return <AnalyticsView projects={projects} />;
      default:
        return null;
    }
  };

  return (
    <div className="studio-shell">
      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        activeProject={activeProject}
        projectsCount={projects.length}
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="studio-main">
        <TopBar
          projects={projects}
          activeProject={activeProject}
          onSelectProject={setActiveProjectId}
          onOpenNewModal={() => setNewModalOpen(true)}
          onOpenAssistant={() => setAssistantOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main ref={mainRef} className="studio-content">{renderView()}</main>
      </div>

      <NewProjectModal open={newModalOpen} onClose={() => setNewModalOpen(false)} onCreate={(inp) => handleCreateProject(inp, 'script')} />
      <ApiSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} apiConfig={apiConfig} onSaveConfig={handleSaveApiConfig} />
      <AssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        activeProject={activeProject}
        onApplyToScript={handleApplyAssistantText}
        onToast={toast}
      />

      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <CheckCircle2 size={15} style={{ color: 'var(--accent-emerald)', flexShrink: 0 }} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
