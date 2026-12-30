import { useState } from 'react';
import { X, Sparkles, Copy, Check, ArrowRight, Languages } from 'lucide-react';
import { improveText } from '../data/aiEngine';
import { LANGUAGES } from '../data/constants';

const QUICK_ACTIONS = [
  { id: 'punchier', label: 'Make Punchier' },
  { id: 'hook', label: 'Add Viral Hook' },
  { id: 'story', label: 'Add Storytelling' },
  { id: 'expand', label: 'Expand Detail' },
  { id: 'shorten', label: 'Tighten & Shorten' },
  { id: 'translate', label: 'Translate' },
];

export default function AssistantDrawer({ open, onClose, activeProject, onApplyToScript, onToast }) {
  const [inputText, setInputText] = useState(
    activeProject?.script?.sections?.[0]?.narration || 'Paste any script line, hook, or description here to polish with AI.'
  );
  const [outputText, setOutputText] = useState('');
  const [targetLang, setTargetLang] = useState(activeProject?.language || 'ar');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const runAction = (actionId) => {
    const result = improveText(inputText, actionId, targetLang);
    setOutputText(result);
    if (onToast) onToast(`AI applied: ${QUICK_ACTIONS.find((a) => a.id === actionId)?.label}`);
  };

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard?.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const suggestions = [
    `Try opening “${activeProject?.topic || 'your video'}” with a crisp contradiction inside the first 5 seconds.`,
    'Add a visual pattern interrupt at the 12-second mark to protect audience retention.',
    'End the conclusion with a single open-ended question to spark comment velocity.',
  ];

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="assistant-drawer" onClick={(e) => e.stopPropagation()} aria-label="AI Content Assistant">
        <div
          style={{
            padding: '16px 18px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} style={{ color: 'var(--accent-amber)' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>AI Content Assistant</div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                Rewrite, polish hooks, describe & translate
              </div>
            </div>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close assistant">
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label>Input Draft</label>
            <textarea
              className="textarea"
              rows={5}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste a hook, script paragraph, or description..."
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Languages size={15} className="muted" />
            <span className="muted" style={{ fontSize: 12 }}>
              Target language:
            </span>
            <select className="select" style={{ width: 'auto', flex: 1 }} value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>AI Actions</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {QUICK_ACTIONS.map((act) => (
                <button key={act.id} className="btn btn-secondary btn-sm" onClick={() => runAction(act.id)}>
                  {act.label}
                </button>
              ))}
            </div>
          </div>

          {outputText && (
            <div className="card card-compact" style={{ background: 'var(--bg-input)', borderColor: 'var(--border-default)' }}>
              <div className="card-header" style={{ marginBottom: 8 }}>
                <span className="badge badge-amber">Improved Draft</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-ghost btn-sm" onClick={handleCopy}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  {activeProject && (
                    <button
                      className="btn btn-emerald btn-sm"
                      onClick={() => {
                        onApplyToScript(outputText);
                        if (onToast) onToast('Applied to first script section');
                      }}
                    >
                      <span>Apply to Hook</span>
                      <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              </div>
              <p
                style={{ fontSize: 13, lineHeight: 1.6 }}
                dir={targetLang === 'ar' && outputText.includes('العربية') ? 'rtl' : 'ltr'}
              >
                {outputText}
              </p>
            </div>
          )}

          <div className="card card-compact">
            <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 8 }}>Creative Suggestions</div>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 16, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {suggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
