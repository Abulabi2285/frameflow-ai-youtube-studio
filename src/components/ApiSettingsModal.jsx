import { useEffect, useState } from 'react';
import { X, KeyRound, ExternalLink, Check } from 'lucide-react';

export default function ApiSettingsModal({ open, onClose, apiConfig, onSaveConfig }) {
  const [geminiKey, setGeminiKey] = useState(apiConfig?.geminiKey || '');
  const [freellmUrl, setFreellmUrl] = useState(apiConfig?.freellmUrl || '');
  const [freellmKey, setFreellmKey] = useState(apiConfig?.freellmKey || '');
  const [heygenKey, setHeygenKey] = useState(apiConfig?.heygenKey || '');
  const [minimaxKey, setMinimaxKey] = useState(apiConfig?.minimaxKey || '');
  const [wanUrl, setWanUrl] = useState(apiConfig?.wanUrl || '');

  useEffect(() => {
    if (open) {
      setGeminiKey(apiConfig?.geminiKey || '');
      setFreellmUrl(apiConfig?.freellmUrl || '');
      setFreellmKey(apiConfig?.freellmKey || '');
      setHeygenKey(apiConfig?.heygenKey || '');
      setMinimaxKey(apiConfig?.minimaxKey || '');
      setWanUrl(apiConfig?.wanUrl || '');
    }
  }, [open, apiConfig]);

  if (!open) return null;

  const handleSave = (e) => {
    e.preventDefault();
    onSaveConfig({
      geminiKey: geminiKey.trim(),
      freellmUrl: freellmUrl.trim(),
      freellmKey: freellmKey.trim(),
      heygenKey: heygenKey.trim(),
      minimaxKey: minimaxKey.trim(),
      wanUrl: wanUrl.trim(),
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={18} style={{ color: 'var(--accent-amber)' }} />
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800 }}>API Settings — AI Providers</h2>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p className="secondary" style={{ fontSize: 12.5, lineHeight: 1.55 }}>
          Keys are saved only in your local browser (or local <code>.env</code>) and sent strictly to your local backend — never committed to GitHub.
        </p>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="cfg-freellm-url">FreeLLMAPI Server URL (87 Free Providers)</label>
              <a href="https://github.com/tashfeenahmed/freellmapi" target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                GitHub <ExternalLink size={11} />
              </a>
            </div>
            <input id="cfg-freellm-url" type="text" className="input mono" placeholder="http://localhost:3005/v1" value={freellmUrl} onChange={(e) => setFreellmUrl(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="cfg-freellm-key">FreeLLMAPI Unified Key</label>
            <input id="cfg-freellm-key" type="password" className="input mono" placeholder="freellmapi-..." value={freellmKey} onChange={(e) => setFreellmKey(e.target.value)} />
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="cfg-gemini">Google Gemini / Veo API Key (Free Tier)</label>
              <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                Get Key <ExternalLink size={11} />
              </a>
            </div>
            <input id="cfg-gemini" type="password" className="input mono" placeholder="AIza..." value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} />
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="cfg-heygen">HeyGen API Key (Talking AI People)</label>
              <a href="https://app.heygen.com/settings?nav=API" target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                API Settings <ExternalLink size={11} />
              </a>
            </div>
            <input id="cfg-heygen" type="password" className="input mono" placeholder="Optional — HeyGen API key" value={heygenKey} onChange={(e) => setHeygenKey(e.target.value)} />
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="cfg-minimax">Hailuo / MiniMax API Key (Human Motion)</label>
              <a href="https://platform.minimax.io/" target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                Platform <ExternalLink size={11} />
              </a>
            </div>
            <input id="cfg-minimax" type="password" className="input mono" placeholder="Optional — MiniMax API key" value={minimaxKey} onChange={(e) => setMinimaxKey(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="cfg-wan">Wan 2.2 Local GPU Server URL (Free, Unlimited)</label>
            <input id="cfg-wan" type="text" className="input mono" placeholder="http://localhost:8000" value={wanUrl} onChange={(e) => setWanUrl(e.target.value)} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={14} />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
