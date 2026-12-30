import { useEffect, useState } from 'react';
import {
  Video,
  Sparkles,
  ExternalLink,
  Copy,
  Settings,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';

const PROVIDERS = [
  {
    id: 'freellmapi',
    name: 'FreeLLMAPI (87 Free Providers)',
    badge: 'Auto Failover',
    summary: 'Routes /v1/videos/generations across 87 free providers with automatic 429 failover behind one key.',
    webUrl: 'https://github.com/tashfeenahmed/freellmapi',
    webLabel: 'FreeLLMAPI GitHub',
    apiNote: 'Uses FREELLMAPI_URL + FREELLMAPI_KEY (/v1/videos/generations)',
    needsScript: false,
  },
  {
    id: 'heygen',
    name: 'HeyGen',
    badge: 'Talking People',
    summary: 'Best free plan for realistic AI people talking directly to the camera with voice.',
    webUrl: 'https://app.heygen.com/',
    webLabel: 'Open HeyGen Free Plan',
    apiNote: 'Uses HEYGEN_API_KEY (POST /v3/videos)',
    needsScript: true,
  },
  {
    id: 'veo',
    name: 'Google Flow (Veo 3.1 Lite)',
    badge: '~50 Credits/Day',
    summary: 'Best predictable daily free allowance (~five 720p clips with sound).',
    webUrl: 'https://labs.google/fx/tools/flow',
    webLabel: 'Open Google Flow',
    apiNote: 'Uses GEMINI_API_KEY (gemini-omni-1.2-flash Interactions API)',
    needsScript: false,
  },
  {
    id: 'minimax',
    name: 'Hailuo AI / Dreamina',
    badge: 'Human Motion',
    summary: 'Great for expressive human motion, facial expressions, and avatars on free credits.',
    webUrl: 'https://hailuoai.video/',
    webLabel: 'Open Hailuo AI',
    altWebUrl: 'https://dreamina.capcut.com/',
    altWebLabel: 'Open Dreamina',
    apiNote: 'Uses MINIMAX_API_KEY (MiniMax-Hailuo-02)',
    needsScript: false,
  },
  {
    id: 'wan',
    name: 'Wan 2.2 (Local GPU)',
    badge: 'Free & Unlimited',
    summary: 'Open-weight (Apache 2.0) — completely free, no watermark, unlimited on your own GPU.',
    webUrl: 'https://github.com/Wan-Video/Wan2.2',
    webLabel: 'Wan 2.2 GitHub',
    apiNote: 'Connects to WAN_SERVER_URL (POST /generate)',
    needsScript: false,
  },
];

export default function VideoProvidersView({ project, apiConfig, onOpenSettings, onNavigate, onToast }) {
  const [provider, setProvider] = useState('freellmapi');
  const [prompt, setPrompt] = useState(
    'Two thoughtful presenters sitting in a softly lit modern studio having a calm, engaging conversation about Ayatul Kursi, cinematic 35mm documentary camera, natural gestures, warm lighting.'
  );
  const [scriptText, setScriptText] = useState(
    project?.script?.sections?.[0]?.narration || 'Peace be upon you. Today we are reflecting on one of the most profound verses ever revealed — Ayatul Kursi.'
  );
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [health, setHealth] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [job, setJob] = useState(null); // { provider, jobId, status, videoUrl, error }
  const [errorMsg, setErrorMsg] = useState('');

  const buildHeaders = () => ({
    'Content-Type': 'application/json',
    ...(apiConfig?.freellmUrl ? { 'X-Freellm-Url': apiConfig.freellmUrl } : {}),
    ...(apiConfig?.freellmKey ? { 'X-Freellm-Key': apiConfig.freellmKey } : {}),
    ...(apiConfig?.geminiKey ? { 'X-Gemini-Api-Key': apiConfig.geminiKey } : {}),
    ...(apiConfig?.heygenKey ? { 'X-Heygen-Api-Key': apiConfig.heygenKey } : {}),
    ...(apiConfig?.minimaxKey ? { 'X-Minimax-Api-Key': apiConfig.minimaxKey } : {}),
    ...(apiConfig?.wanUrl ? { 'X-Wan-Server-Url': apiConfig.wanUrl } : {}),
  });

  useEffect(() => {
    fetch('/api/health', { headers: buildHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then(setHealth)
      .catch(() => setHealth({ ok: false }));
  }, [apiConfig]);

  // Poll async jobs automatically every 4s until completed/failed
  useEffect(() => {
    if (!job || job.status !== 'processing' || !job.jobId || job.provider === 'wan') return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/video/status?provider=${encodeURIComponent(job.provider)}&jobId=${encodeURIComponent(job.jobId)}`,
          { headers: buildHeaders() }
        );
        const data = await res.json();
        if (data.status === 'completed' || data.status === 'failed') {
          setJob(data);
          setGenerating(false);
          if (data.status === 'completed') onToast('Real AI video clip is ready!');
          else if (data.error) setErrorMsg(data.error);
        }
      } catch {
        // retry on next tick
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [job]);

  const activeProvider = PROVIDERS.find((p) => p.id === provider) || PROVIDERS[0];

  const isConfigured = (id) => {
    if (id === 'freellmapi') return Boolean((apiConfig?.freellmUrl && apiConfig?.freellmKey) || health?.providers?.freellmapi);
    if (id === 'veo') return Boolean(apiConfig?.geminiKey || health?.providers?.veo);
    if (id === 'heygen') return Boolean(apiConfig?.heygenKey || health?.providers?.heygen);
    if (id === 'minimax') return Boolean(apiConfig?.minimaxKey || health?.providers?.minimax);
    if (id === 'wan') return Boolean(apiConfig?.wanUrl || health?.providers?.wan);
    return false;
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setJob(null);
    setGenerating(true);
    try {
      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ provider, prompt, scriptText, aspectRatio }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Video generation request failed');
      if (data.status === 'processing' && !data.jobId) {
        throw new Error(data.error || `${activeProvider.name} did not return a job ID (check your API balance/key).`);
      }
      setJob(data);
      if (data.status === 'completed') {
        setGenerating(false);
        onToast('Video generated!');
      } else {
        onToast(`Submitted job to ${activeProvider.name} — polling status...`);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not reach backend. Run npm run dev:full.');
      setGenerating(false);
    }
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>AI Video Hub (Real Providers)</h1>
          <p>Generate real AI videos of people & scenes via HeyGen, Google Veo / Flow, Hailuo / Dreamina, or local Wan 2.2 GPU.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => onNavigate('conversations')}>
            <Users size={14} />
            <span>Multi-Speaker Studio</span>
          </button>
          <button className="btn btn-primary" onClick={onOpenSettings}>
            <Settings size={14} />
            <span>API Settings</span>
          </button>
        </div>
      </div>

      {/* Honest Free-Tier Overview Note */}
      <div className="card card-compact" style={{ fontSize: 12.5, color: 'var(--text-secondary)', borderColor: 'rgba(245, 158, 11, 0.35)' }}>
        <strong style={{ color: 'var(--accent-amber)' }}>Free-Tier Note:</strong> Cloud video APIs limit free credits, resolution, or add watermarks. You can run API jobs directly below with your keys, OR click any <strong>Open Free Web Plan</strong> button to use daily free credits and upload the downloaded <code>.mp4</code> into <strong>Multi-Speaker Studio → Assemble MP4</strong>.
      </div>

      {/* 4 Provider Cards */}
      <div className="grid-4">
        {PROVIDERS.map((p) => {
          const ready = isConfigured(p.id);
          const selected = provider === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className="card card-compact"
              style={{
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                borderColor: selected ? 'var(--accent-red)' : 'var(--border-subtle)',
                background: selected ? 'var(--bg-surface-2)' : 'var(--bg-surface)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="badge badge-amber">{p.badge}</span>
                <span className={`badge ${ready ? 'badge-emerald' : 'badge-neutral'}`}>
                  {ready ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
                  {ready ? 'API Ready' : 'Web / Key'}
                </span>
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5 }}>{p.name}</div>
              <p className="muted" style={{ fontSize: 12, lineHeight: 1.45 }}>{p.summary}</p>
            </button>
          );
        })}
      </div>

      {/* Active Provider Panel */}
      <div className="grid-aside">
        <form onSubmit={handleGenerate} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">
                <Video size={16} />
                {activeProvider.name}
              </h2>
              <p className="card-subtitle mono">{activeProvider.apiNote}</p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <a href={activeProvider.webUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                <span>{activeProvider.webLabel}</span>
                <ExternalLink size={12} />
              </a>
              {activeProvider.altWebUrl && (
                <a href={activeProvider.altWebUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  <span>{activeProvider.altWebLabel}</span>
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Scene / Visual Prompt</label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  navigator.clipboard?.writeText(prompt);
                  onToast('Copied prompt — paste into Flow / HeyGen / Hailuo / Dreamina');
                }}
              >
                <Copy size={12} /> Copy Prompt
              </button>
            </div>
            <textarea className="textarea" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </div>

          {activeProvider.needsScript && (
            <div className="field">
              <label>Spoken Dialogue Script (for HeyGen talking person)</label>
              <textarea className="textarea" rows={3} value={scriptText} onChange={(e) => setScriptText(e.target.value)} />
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="tabs">
              <button type="button" className={`tab-btn ${aspectRatio === '16:9' ? 'active' : ''}`} onClick={() => setAspectRatio('16:9')}>
                16:9 YouTube
              </button>
              <button type="button" className={`tab-btn ${aspectRatio === '9:16' ? 'active' : ''}`} onClick={() => setAspectRatio('9:16')}>
                9:16 Shorts
              </button>
            </div>

            <button type="submit" className="btn btn-primary" disabled={generating}>
              {generating ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
              <span>{generating ? 'Generating Clip...' : `Generate via ${activeProvider.name}`}</span>
            </button>
          </div>

          {errorMsg && (
            <div style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-red-soft)', color: '#fca5a5', fontSize: 12.5 }}>
              {errorMsg}
            </div>
          )}
        </form>

        {/* Preview / Job Status */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="card-title">Generated Clip Output</h2>

          {job?.videoUrl ? (
            <>
              <video controls src={job.videoUrl} style={{ width: '100%', borderRadius: 'var(--radius-md)', background: '#000' }} />
              <a href={job.videoUrl} target="_blank" rel="noreferrer" download className="btn btn-emerald btn-sm">
                <Download size={13} />
                <span>Download Real .mp4</span>
              </a>
            </>
          ) : job?.status === 'processing' ? (
            <div className="empty-state" style={{ padding: '28px 14px' }}>
              <Loader2 size={24} className="spin" style={{ color: 'var(--accent-amber)' }} />
              <div style={{ fontSize: 13 }}>
                Rendering on {activeProvider.name}... {job.rawStatus ? `(${job.rawStatus})` : ''}
              </div>
              <div className="mono muted" style={{ fontSize: 11 }}>{job.jobId}</div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 6 }}
                onClick={() => {
                  setJob(null);
                  setGenerating(false);
                }}
              >
                Stop Waiting
              </button>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '28px 14px' }}>
              <Video size={26} />
              <div style={{ fontSize: 12.5 }}>
                Your real generated <code>.mp4</code> video clip will appear here.
              </div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                Use <strong>Multi-Speaker Studio</strong> to combine multiple clips with realistic Gemini TTS conversation audio.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
