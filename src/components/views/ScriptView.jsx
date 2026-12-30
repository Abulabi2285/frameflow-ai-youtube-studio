import { useState } from 'react';
import { Sparkles, Plus, Trash2, ArrowRight, Globe, Wand2 } from 'lucide-react';
import { LANGUAGES, getLanguage } from '../../data/constants';
import { generateScript, improveText, scriptToStoryboard, generateSubtitlesFromScenes, translateText } from '../../data/aiEngine';

const TONES = ['Cinematic Documentary', 'Sharp & Curious', 'Warm Storytelling', 'High-Energy Short', 'Educational & Clear'];

export default function ScriptView({ project, onUpdateProject, onNavigate, onToast }) {
  const [tone, setTone] = useState(project.script?.tone || TONES[0]);
  const [targetLang, setTargetLang] = useState(project.language || 'en');
  const sections = project.script?.sections || [];
  const langMeta = getLanguage(targetLang);

  const totalWords = sections.reduce((sum, s) => sum + (s.narration || '').split(/\s+/).filter(Boolean).length, 0);
  const totalDuration = sections.reduce((sum, s) => sum + (Number(s.duration) || 8), 0);

  const updateSection = (id, patch) => {
    const next = sections.map((s) => (s.id === id ? { ...s, ...patch } : s));
    onUpdateProject({ script: { ...project.script, tone, sections: next } });
  };

  const handleRegenerateScript = () => {
    const nextScript = generateScript({
      title: project.title,
      topic: project.topic,
      category: project.category,
      format: project.format,
      tone,
      language: targetLang,
    });
    onUpdateProject({ language: targetLang, script: nextScript });
    onToast('Generated fresh AI script with hooks & storytelling structure');
  };

  const handleTranslateAll = (code) => {
    setTargetLang(code);
    const nextSections = sections.map((s) => ({
      ...s,
      heading: translateText(s.heading, code),
      narration: translateText(s.narration, code),
    }));
    onUpdateProject({
      language: code,
      script: { ...project.script, language: code, sections: nextSections },
    });
    onToast(`Translated script to ${getLanguage(code).label}`);
  };

  const handleAddSection = () => {
    const next = [
      ...sections,
      {
        id: `sec-${Date.now()}`,
        type: 'Scene',
        heading: `Chapter ${sections.length + 1}`,
        duration: 10,
        narration: 'Write your next storytelling beat here...',
        visualCue: 'Describe the visual frame and camera movement.',
      },
    ];
    onUpdateProject({ script: { ...project.script, sections: next } });
  };

  const handleSendToStoryboard = () => {
    const scenes = scriptToStoryboard(project);
    const subtitles = generateSubtitlesFromScenes(scenes);
    onUpdateProject({ scenes, subtitles });
    onToast(`Created ${scenes.length} storyboard scenes & synced subtitles`);
    onNavigate('storyboard');
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>AI Script Writer</h1>
          <p>Craft professional scripts with viral hooks, storytelling chapters, visual cues, and multi-language translation.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={handleRegenerateScript}>
            <Wand2 size={14} />
            <span>Regenerate Script</span>
          </button>
          <button id="send-to-storyboard-btn" className="btn btn-primary" onClick={handleSendToStoryboard}>
            <span>Convert to Storyboard</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Controls Strip */}
      <div className="card card-compact" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select className="select" style={{ width: 'auto' }} value={tone} onChange={(e) => setTone(e.target.value)}>
            {TONES.map((t) => (
              <option key={t} value={t}>
                Tone: {t}
              </option>
            ))}
          </select>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Globe size={14} className="muted" />
            <select className="select" style={{ width: 'auto' }} value={targetLang} onChange={(e) => handleTranslateAll(e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12.5 }} className="mono muted">
          <span>{sections.length} sections</span>
          <span>{totalWords} words</span>
          <span>~{totalDuration}s runtime</span>
        </div>
      </div>

      {/* Script Sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} dir={langMeta.dir}>
        {sections.map((sec, idx) => (
          <div key={sec.id} className="card">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                <span className={`badge ${sec.type === 'Hook' ? 'badge-red' : sec.type === 'Conclusion' ? 'badge-emerald' : 'badge-amber'}`}>
                  {sec.type}
                </span>
                <input
                  className="input"
                  style={{ fontWeight: 700, padding: '5px 10px', maxWidth: 340 }}
                  value={sec.heading}
                  onChange={(e) => updateSection(sec.id, { heading: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="muted mono" style={{ fontSize: 11.5 }}>
                  Duration:
                </span>
                <input
                  type="number"
                  min={3}
                  max={60}
                  className="input mono"
                  style={{ width: 64, padding: '4px 8px' }}
                  value={sec.duration}
                  onChange={(e) => updateSection(sec.id, { duration: Number(e.target.value) || 8 })}
                />
                <span className="muted mono" style={{ fontSize: 11.5 }}>s</span>
                <button
                  className="btn-icon"
                  disabled={sections.length <= 1}
                  onClick={() => onUpdateProject({ script: { ...project.script, sections: sections.filter((x) => x.id !== sec.id) } })}
                  title="Remove section"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label>Voiceover Narration</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={sec.narration}
                  onChange={(e) => updateSection(sec.id, { narration: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Visual Direction / B-Roll Cue</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={sec.visualCue || ''}
                  onChange={(e) => updateSection(sec.id, { visualCue: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
              <span className="muted" style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 4 }}>
                <Sparkles size={12} style={{ color: 'var(--accent-amber)' }} />
                AI Polish:
              </span>
              {[
                { id: 'punchier', label: 'Punchier' },
                { id: 'hook', label: 'Stronger Hook' },
                { id: 'story', label: 'Add Storytelling' },
                { id: 'expand', label: 'Expand' },
                { id: 'shorten', label: 'Shorten' },
              ].map((act) => (
                <button
                  key={act.id}
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    updateSection(sec.id, { narration: improveText(sec.narration, act.id, targetLang) });
                    onToast(`Improved section ${idx + 1}: ${act.label}`);
                  }}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div>
        <button className="btn btn-secondary" onClick={handleAddSection}>
          <Plus size={14} />
          <span>Add Scene Section</span>
        </button>
      </div>
    </div>
  );
}
