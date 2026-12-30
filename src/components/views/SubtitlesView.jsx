import { useState } from 'react';
import { Download, Wand2, Plus, Trash2, Globe, ArrowRight } from 'lucide-react';
import { LANGUAGES, SUBTITLE_STYLES } from '../../data/constants';
import { generateSubtitlesFromScenes, translateText } from '../../data/aiEngine';
import { buildSrt, buildVtt, downloadTextFile, formatSrtTime } from '../../utils/exportUtils';

export default function SubtitlesView({ project, onUpdateProject, onNavigate, onToast }) {
  const subtitles = project.subtitles || [];
  const subStyle = project.editor?.subtitleStyle || 'youtube-clean';
  const [targetLang, setTargetLang] = useState(project.language || 'en');

  const handleAutoSync = () => {
    const generated = generateSubtitlesFromScenes(project.scenes || []);
    onUpdateProject({ subtitles: generated });
    onToast(`Auto-synchronized ${generated.length} caption cues`);
  };

  const handleTranslate = (code) => {
    setTargetLang(code);
    onUpdateProject({
      subtitles: subtitles.map((s) => ({ ...s, text: translateText(s.text, code) })),
    });
    onToast(`Translated ${subtitles.length} captions`);
  };

  const updateCue = (id, patch) => {
    onUpdateProject({ subtitles: subtitles.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  };

  const handleAddCue = () => {
    const lastEnd = subtitles.length ? subtitles[subtitles.length - 1].end : 0;
    onUpdateProject({
      subtitles: [...subtitles, { id: `sub-${Date.now()}`, start: Number(lastEnd.toFixed(1)), end: Number((lastEnd + 4).toFixed(1)), text: 'New caption line...' }],
    });
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Subtitle Generator</h1>
          <p>Auto-sync timecoded captions, translate to any language, style overlays, and export standard SRT or VTT files.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={handleAutoSync}>
            <Wand2 size={14} />
            <span>Auto-Sync from Scenes</span>
          </button>
          <button className="btn btn-secondary" onClick={() => { downloadTextFile(`${project.id}.srt`, buildSrt(subtitles)); onToast('Downloaded .srt subtitle file'); }}>
            <Download size={14} />
            <span>Export SRT</span>
          </button>
          <button className="btn btn-secondary" onClick={() => { downloadTextFile(`${project.id}.vtt`, buildVtt(subtitles)); onToast('Downloaded .vtt subtitle file'); }}>
            <Download size={14} />
            <span>Export VTT</span>
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('editor')}>
            <span>Open Video Editor</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="card card-compact" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div className="filter-bar">
          {SUBTITLE_STYLES.map((st) => (
            <button
              key={st.id}
              className={`chip ${subStyle === st.id ? 'active' : ''}`}
              onClick={() => onUpdateProject({ editor: { ...project.editor, subtitleStyle: st.id } })}
            >
              {st.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Globe size={14} className="muted" />
          <select className="select" style={{ width: 'auto' }} value={targetLang} onChange={(e) => handleTranslate(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} ({l.native})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid-aside">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {subtitles.map((cue, idx) => (
            <div
              key={cue.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '80px 80px minmax(0, 1fr) 32px',
                gap: 8,
                alignItems: 'center',
              }}
            >
              <input
                type="number"
                step="0.1"
                className="input mono"
                style={{ padding: '6px 8px', fontSize: 12 }}
                value={cue.start}
                onChange={(e) => updateCue(cue.id, { start: Number(e.target.value) })}
              />
              <input
                type="number"
                step="0.1"
                className="input mono"
                style={{ padding: '6px 8px', fontSize: 12 }}
                value={cue.end}
                onChange={(e) => updateCue(cue.id, { end: Number(e.target.value) })}
              />
              <input
                className="input"
                style={{ padding: '6px 10px' }}
                value={cue.text}
                dir={targetLang === 'ar' ? 'rtl' : 'ltr'}
                onChange={(e) => updateCue(cue.id, { text: e.target.value })}
                aria-label={`Subtitle cue ${idx + 1}`}
              />
              <button className="btn-icon" onClick={() => onUpdateProject({ subtitles: subtitles.filter((s) => s.id !== cue.id) })}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={handleAddCue}>
            <Plus size={13} />
            <span>Add Caption Line</span>
          </button>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Live SRT Preview</h2>
          </div>
          <pre
            className="mono"
            style={{
              background: 'var(--bg-input)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: 12,
              fontSize: 11,
              lineHeight: 1.55,
              maxHeight: 380,
              overflow: 'auto',
              whiteSpace: 'pre-wrap',
              color: 'var(--text-secondary)',
            }}
          >
            {buildSrt(subtitles) || `1\n${formatSrtTime(0)} --> ${formatSrtTime(4)}\nAdd captions or click Auto-Sync.`}
          </pre>
        </div>
      </div>
    </div>
  );
}
