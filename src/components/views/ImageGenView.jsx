import { useState } from 'react';
import { Image, RefreshCw, ArrowRight, Check, Sparkles, Wand2 } from 'lucide-react';
import { ALL_ASSETS, VISUAL_STYLES } from '../../data/constants';
import { buildLiveAiImageUrl, generateSceneArtworkDataUrl } from '../../utils/aiImageGen';

export default function ImageGenView({ project, onUpdateProject, onNavigate, onToast }) {
  const scenes = project.scenes || [];
  const [selectedStyle, setSelectedStyle] = useState('cinematic');
  const [engineMode, setEngineMode] = useState('studio'); // 'studio' | 'live'
  const [generatingId, setGeneratingId] = useState(null);
  const [generatingAll, setGeneratingAll] = useState(false);

  const updateScene = (id, patch) => {
    onUpdateProject({ scenes: scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  };

  const makeImageForScene = (scene, idx, seedOffset = 0) => {
    const seed = Math.floor(Date.now() % 100000) + idx * 97 + seedOffset;
    if (engineMode === 'live') {
      return {
        imageUrl: buildLiveAiImageUrl(`${scene.prompt}. Style: ${selectedStyle}`, seed),
        imageSeed: seed,
        style: selectedStyle,
      };
    }
    return {
      imageUrl: generateSceneArtworkDataUrl({
        prompt: `${scene.prompt} ${project.topic || ''}`,
        heading: scene.heading,
        category: project.category,
        seed,
      }),
      imageSeed: seed,
      style: selectedStyle,
    };
  };

  const handleRegenerate = (scene, idx) => {
    setGeneratingId(scene.id);
    setTimeout(() => {
      const patch = makeImageForScene(scene, idx, 13);
      updateScene(scene.id, patch);
      setGeneratingId(null);
      onToast(`Generated unique ${engineMode === 'live' ? 'Live AI' : 'Studio AI'} image for Scene ${idx + 1}`);
    }, 180);
  };

  const handleGenerateAll = () => {
    setGeneratingAll(true);
    setTimeout(() => {
      const updated = scenes.map((sc, idx) => ({ ...sc, ...makeImageForScene(sc, idx, idx * 31 + 7) }));
      onUpdateProject({
        scenes: updated,
        thumbnail: { ...project.thumbnail, bgAsset: updated[0]?.imageUrl || project.thumbnail?.bgAsset },
      });
      setGeneratingAll(false);
      onToast(`Generated ${updated.length} unique images from your scene prompts`);
    }, 220);
  };

  const handleApplyStyleAll = () => {
    onUpdateProject({ scenes: scenes.map((s) => ({ ...s, style: selectedStyle })) });
    onToast(`Applied “${VISUAL_STYLES.find((v) => v.id === selectedStyle)?.label}” grade to all scenes`);
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>AI Image Generator</h1>
          <p>Create a unique image from every scene prompt — never repeating the same stock visuals.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-amber" disabled={generatingAll} onClick={handleGenerateAll}>
            {generatingAll ? <RefreshCw size={14} className="spin" /> : <Wand2 size={14} />}
            <span>{generatingAll ? 'Generating...' : 'Generate All Unique'}</span>
          </button>
          <button className="btn btn-secondary" onClick={handleApplyStyleAll}>
            <Check size={14} />
            <span>Apply Style</span>
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('videos')}>
            <span>Animate Video Clips</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Engine & Style Controls */}
      <div className="card card-compact" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="filter-bar">
          {VISUAL_STYLES.map((st) => (
            <button key={st.id} className={`chip ${selectedStyle === st.id ? 'active' : ''}`} onClick={() => setSelectedStyle(st.id)}>
              {st.label}
            </button>
          ))}
        </div>

        <div className="tabs" title="Choose AI image generation engine">
          <button className={`tab-btn ${engineMode === 'studio' ? 'active' : ''}`} onClick={() => setEngineMode('studio')}>
            <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
            Instant Studio AI
          </button>
          <button className={`tab-btn ${engineMode === 'live' ? 'active' : ''}`} onClick={() => setEngineMode('live')}>
            Live Photoreal AI
          </button>
        </div>
      </div>

      {engineMode === 'live' && (
        <div className="card card-compact" style={{ fontSize: 12.5, color: 'var(--text-secondary)', borderColor: 'rgba(245, 158, 11, 0.35)' }}>
          <strong>Live Photoreal AI Mode:</strong> Generates images directly from each scene prompt via Pollinations.ai when your browser has open internet access. If a network blocks it, automatically falls back to Instant Studio AI artwork.
        </div>
      )}

      <div className="grid-2">
        {scenes.map((scene, idx) => {
          const styleObj = VISUAL_STYLES.find((v) => v.id === (scene.style || 'cinematic')) || VISUAL_STYLES[0];
          const isBusy = generatingId === scene.id || generatingAll;
          return (
            <div key={scene.id} className="card card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="media-thumb">
                <img
                  src={scene.imageUrl}
                  alt={scene.heading}
                  onError={() => {
                    // Graceful fallback to unique procedural AI artwork if an external image host is unreachable
                    if (scene.imageUrl?.startsWith('http')) {
                      updateScene(scene.id, {
                        imageUrl: generateSceneArtworkDataUrl({
                          prompt: `${scene.prompt} ${project.topic || ''}`,
                          heading: scene.heading,
                          category: project.category,
                          seed: (scene.imageSeed || idx) + 99,
                        }),
                      });
                    }
                  }}
                  style={{
                    filter: styleObj.filter,
                    opacity: isBusy ? 0.4 : 1,
                    transition: 'filter 250ms ease, opacity 200ms ease',
                  }}
                />
                <div className="media-overlay-top">
                  <span className="media-tag">SCENE {idx + 1} · {styleObj.label}</span>
                  <span className="media-tag">1280×720</span>
                </div>
              </div>

              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{scene.heading}</div>

              <textarea
                className="textarea"
                rows={2}
                value={scene.prompt}
                onChange={(e) => updateScene(scene.id, { prompt: e.target.value })}
              />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {ALL_ASSETS.map((asset) => (
                    <button
                      key={asset.id}
                      onClick={() => updateScene(scene.id, { imageUrl: asset.src })}
                      title={`Use preset: ${asset.label}`}
                      style={{
                        width: 28,
                        height: 18,
                        borderRadius: 4,
                        overflow: 'hidden',
                        border: scene.imageUrl === asset.src ? '2px solid var(--accent-amber)' : '1px solid var(--border-default)',
                        padding: 0,
                      }}
                    >
                      <img src={asset.src} alt={asset.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </button>
                  ))}
                </div>

                <button className="btn btn-amber btn-sm" disabled={isBusy} onClick={() => handleRegenerate(scene, idx)}>
                  {isBusy ? <RefreshCw size={13} className="spin" /> : <Image size={13} />}
                  <span>{isBusy ? 'Generating...' : 'Generate New'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
