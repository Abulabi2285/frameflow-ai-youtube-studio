import { ArrowUp, ArrowDown, Plus, Trash2, Wand2, ArrowRight } from 'lucide-react';
import { scriptToStoryboard, pickAssetForCategory } from '../../data/aiEngine';

export default function StoryboardView({ project, onUpdateProject, onNavigate, onToast }) {
  const scenes = project.scenes || [];

  const updateScene = (id, patch) => {
    onUpdateProject({ scenes: scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  };

  const moveScene = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= scenes.length) return;
    const copy = [...scenes];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onUpdateProject({ scenes: copy.map((s, i) => ({ ...s, index: i + 1 })) });
  };

  const handleRebuildFromScript = () => {
    const rebuilt = scriptToStoryboard(project);
    onUpdateProject({ scenes: rebuilt });
    onToast(`Synced ${rebuilt.length} visual scenes from script`);
  };

  const handleAddScene = () => {
    const nextIdx = scenes.length + 1;
    onUpdateProject({
      scenes: [
        ...scenes,
        {
          id: `sc-${Date.now()}`,
          index: nextIdx,
          heading: `Scene ${nextIdx}`,
          prompt: `Cinematic wide shot for ${project.topic}`,
          camera: 'Wide Establishing · Slow Dolly In',
          lighting: 'Golden Hour Backlight',
          mood: 'Focused & Dramatic',
          duration: 8,
          imageUrl: pickAssetForCategory(project.category, nextIdx),
          style: 'cinematic',
          motion: 'zoom-in',
          transition: 'dissolve',
          narration: '',
        },
      ],
    });
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Storyboard Creator</h1>
          <p>Convert scripts into visual scene cards with camera directions, lighting notes, moods, and timing.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={handleRebuildFromScript}>
            <Wand2 size={14} />
            <span>Sync from Script</span>
          </button>
          <button className="btn btn-secondary" onClick={handleAddScene}>
            <Plus size={14} />
            <span>Add Scene</span>
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('images')}>
            <span>Generate Images</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid-2">
        {scenes.map((scene, idx) => (
          <div key={scene.id} className="card card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="media-thumb">
              <img src={scene.imageUrl || pickAssetForCategory(project.category, idx)} alt={scene.heading} />
              <div className="media-overlay-top">
                <span className="media-tag">SCENE {String(idx + 1).padStart(2, '0')}</span>
                <span className="media-tag">{scene.duration}s</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <input
                className="input"
                style={{ fontWeight: 700, padding: '6px 10px' }}
                value={scene.heading}
                onChange={(e) => updateScene(scene.id, { heading: e.target.value })}
              />
              <div style={{ display: 'flex', gap: 2 }}>
                <button className="btn-icon" disabled={idx === 0} onClick={() => moveScene(idx, -1)} title="Move up">
                  <ArrowUp size={14} />
                </button>
                <button className="btn-icon" disabled={idx === scenes.length - 1} onClick={() => moveScene(idx, 1)} title="Move down">
                  <ArrowDown size={14} />
                </button>
                <button
                  className="btn-icon"
                  disabled={scenes.length <= 1}
                  onClick={() => onUpdateProject({ scenes: scenes.filter((s) => s.id !== scene.id) })}
                  title="Delete scene"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="field">
              <label>Visual Prompt Description</label>
              <textarea
                className="textarea"
                rows={2}
                value={scene.prompt}
                onChange={(e) => updateScene(scene.id, { prompt: e.target.value })}
              />
            </div>

            <div className="grid-3" style={{ gap: 8 }}>
              <div className="field">
                <label>Camera</label>
                <input className="input" style={{ padding: '6px 8px', fontSize: 12 }} value={scene.camera} onChange={(e) => updateScene(scene.id, { camera: e.target.value })} />
              </div>
              <div className="field">
                <label>Lighting</label>
                <input className="input" style={{ padding: '6px 8px', fontSize: 12 }} value={scene.lighting} onChange={(e) => updateScene(scene.id, { lighting: e.target.value })} />
              </div>
              <div className="field">
                <label>Mood</label>
                <input className="input" style={{ padding: '6px 8px', fontSize: 12 }} value={scene.mood} onChange={(e) => updateScene(scene.id, { mood: e.target.value })} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
