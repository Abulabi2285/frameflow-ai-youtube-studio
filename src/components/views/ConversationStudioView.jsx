import { useEffect, useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  Sparkles,
  Mic,
  Download,
  Copy,
  Upload,
  Film,
  Settings,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { buildSrt } from '../../utils/exportUtils';

const GEMINI_VOICES = [
  { id: 'Charon', label: 'Charon (Warm Male Narrator)' },
  { id: 'Kore', label: 'Kore (Clear Female Host)' },
  { id: 'Fenrir', label: 'Fenrir (Deep Documentary Male)' },
  { id: 'Aoede', label: 'Aoede (Expressive Female)' },
  { id: 'Puck', label: 'Puck (Energetic Conversational)' },
  { id: 'Orus', label: 'Orus (Calm Scholarly Male)' },
  { id: 'Leda', label: 'Leda (Gentle Storyteller Female)' },
  { id: 'Zephyr', label: 'Zephyr (Modern Friendly Host)' },
];

const DEFAULT_MEMBERS = [
  { id: 'm1', name: 'Yusuf', role: 'Host', voice: 'Charon', persona: 'Calm, curious documentary host who asks thoughtful questions', color: '#38bdf8' },
  { id: 'm2', name: 'Amina', role: 'Guest', voice: 'Kore', persona: 'Warm, articulate storyteller who explains meanings clearly', color: '#f59e0b' },
];

const MEMBER_COLORS = ['#38bdf8', '#f59e0b', '#10b981', '#fb7185', '#a3e635', '#f97316'];

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ConversationStudioView({
  project,
  apiKey,
  apiConfig,
  onOpenSettings,
  onUpdateProject,
  onNavigate,
  onToast,
}) {
  const [health, setHealth] = useState(null);
  const [topic, setTopic] = useState(project?.topic || 'Reflections on Ayatul Kursi (Surah Al-Baqarah 2:255)');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Warm Documentary Podcast');
  const [turnsCount, setTurnsCount] = useState(6);
  const [members, setMembers] = useState(DEFAULT_MEMBERS);
  const [turns, setTurns] = useState([]);
  const [convTitle, setConvTitle] = useState('');
  const [convSummary, setConvSummary] = useState('');
  const [audioDataUrl, setAudioDataUrl] = useState('');
  const [audioBase64, setAudioBase64] = useState('');
  const [turnAudio, setTurnAudio] = useState({});
  const [clips, setClips] = useState([]);
  const [burnSubs, setBurnSubs] = useState(false);

  const [loadingConv, setLoadingConv] = useState(false);
  const [loadingVoice, setLoadingVoice] = useState(false);
  const [loadingMp4, setLoadingMp4] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const headers = {
    'Content-Type': 'application/json',
    ...(apiKey ? { 'X-Gemini-Api-Key': apiKey } : {}),
    ...(apiConfig?.freellmUrl ? { 'X-Freellm-Url': apiConfig.freellmUrl } : {}),
    ...(apiConfig?.freellmKey ? { 'X-Freellm-Key': apiConfig.freellmKey } : {}),
  };

  useEffect(() => {
    fetch('/api/health', {
      headers: {
        ...(apiKey ? { 'X-Gemini-Api-Key': apiKey } : {}),
        ...(apiConfig?.freellmUrl ? { 'X-Freellm-Url': apiConfig.freellmUrl } : {}),
        ...(apiConfig?.freellmKey ? { 'X-Freellm-Key': apiConfig.freellmKey } : {}),
      },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setHealth(data))
      .catch(() => setHealth({ ok: false, offline: true }));
  }, [apiKey, apiConfig]);

  const addMember = () => {
    const idx = members.length;
    setMembers([
      ...members,
      {
        id: `m-${Date.now()}`,
        name: `Member ${idx + 1}`,
        role: 'Co-Host',
        voice: GEMINI_VOICES[idx % GEMINI_VOICES.length].id,
        persona: 'Natural, thoughtful speaker',
        color: MEMBER_COLORS[idx % MEMBER_COLORS.length],
      },
    ]);
  };

  const updateMember = (id, patch) => {
    setMembers(members.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleGenerateConversation = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoadingConv(true);
    try {
      const res = await fetch('/api/generate-conversation', {
        method: 'POST',
        headers,
        body: JSON.stringify({ topic, language, tone, turns: turnsCount, members }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate conversation');
      setConvTitle(data.title || topic);
      setConvSummary(data.summary || '');
      setTurns(data.turns || []);
      setAudioDataUrl('');
      setAudioBase64('');
      setTurnAudio({});
      onToast(`Generated ${data.turns?.length || 0}-turn conversation with ${data.model}`);
    } catch (err) {
      setErrorMsg(err.message || 'Could not reach backend. Run npm run dev:full.');
    } finally {
      setLoadingConv(false);
    }
  };

  const handleGenerateVoices = async () => {
    if (turns.length === 0) return;
    setErrorMsg('');
    setLoadingVoice(true);
    try {
      const res = await fetch('/api/generate-speech', {
        method: 'POST',
        headers,
        body: JSON.stringify({ turns, members }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate voices');
      setAudioBase64(data.audioBase64);
      setAudioDataUrl(`data:audio/wav;base64,${data.audioBase64}`);
      const perTurn = {};
      (data.turns || []).forEach((t) => {
        perTurn[t.index] = {
          url: `data:audio/wav;base64,${t.audioBase64}`,
          durationSec: t.durationSec,
          voice: t.voice,
        };
      });
      setTurnAudio(perTurn);
      onToast('Realistic multi-speaker audio generated!');
    } catch (err) {
      setErrorMsg(err.message || 'Speech generation failed');
    } finally {
      setLoadingVoice(false);
    }
  };

  const handleAddClips = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const loaded = [];
    for (const file of files) {
      const dataBase64 = await fileToBase64(file);
      loaded.push({ id: `clip-${Date.now()}-${Math.random()}`, name: file.name, sizeMb: (file.size / 1048576).toFixed(2), dataBase64 });
    }
    setClips((prev) => [...prev, ...loaded]);
    onToast(`Added ${loaded.length} MP4 clip(s)`);
    e.target.value = '';
  };

  const buildTurnSubtitles = () => {
    let cursor = 0;
    return turns.map((t, i) => {
      const dur = turnAudio[i]?.durationSec || Number(t.durationSec) || 6;
      const item = { id: `cs-${i}`, start: Number(cursor.toFixed(2)), end: Number((cursor + dur).toFixed(2)), text: `${t.speaker}: ${t.text}` };
      cursor += dur + 0.35;
      return item;
    });
  };

  const handleExportMp4 = async () => {
    if (clips.length === 0) return;
    setErrorMsg('');
    setLoadingMp4(true);
    try {
      const srtContent = burnSubs ? buildSrt(buildTurnSubtitles()) : '';
      const res = await fetch('/api/export-mp4', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          clips: clips.map((c) => ({ name: c.name, dataBase64: c.dataBase64 })),
          audioBase64,
          srtContent,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'FFmpeg MP4 export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'frameflow-conversation.mp4';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      onToast('Exported final stitched .mp4 video!');
    } catch (err) {
      setErrorMsg(err.message || 'MP4 export failed');
    } finally {
      setLoadingMp4(false);
    }
  };

  const handleSyncToProject = () => {
    if (!project || turns.length === 0) return;
    const sections = turns.map((t, i) => ({
      id: `conv-${i}-${Date.now()}`,
      type: i === 0 ? 'Hook' : i === turns.length - 1 ? 'Conclusion' : 'Scene',
      heading: `${t.speaker} (${t.emotion || 'Natural'})`,
      duration: Math.max(4, Math.round(turnAudio[i]?.durationSec || t.durationSec || 6)),
      narration: t.text,
      visualCue: t.videoPrompt || '',
    }));
    const subtitles = buildTurnSubtitles();
    onUpdateProject({
      title: convTitle || project.title,
      topic,
      script: { ...project.script, tone, sections },
      subtitles,
    });
    onToast('Synced multi-speaker conversation into project Script & Subtitles');
    onNavigate('script');
  };

  const freeLlmReady = Boolean((apiConfig?.freellmUrl && apiConfig?.freellmKey) || health?.providers?.freellmapi);
  const keyReady = Boolean(apiKey || health?.hasEnvKey || freeLlmReady);

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>Multi-Speaker Studio (Real AI)</h1>
          <p>Generate natural conversations between multiple members, realistic Gemini TTS voices, and stitch real MP4 clips via FFmpeg.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={onOpenSettings}>
            <Settings size={14} />
            <span>API Settings</span>
          </button>
          {turns.length > 0 && (
            <button className="btn btn-primary" onClick={handleSyncToProject}>
              <span>Send to Script</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Backend & Key Status Strip */}
      <div className="card card-compact" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: 12.5 }}>
          <span className={`badge ${health?.ok ? 'badge-emerald' : 'badge-amber'}`}>
            {health?.ok ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
            Backend: {health?.ok ? 'Online' : 'Run npm run dev:full'}
          </span>
          <span className={`badge ${keyReady ? 'badge-emerald' : 'badge-red'}`}>
            Gemini API Key: {keyReady ? 'Ready' : 'Not Set'}
          </span>
          <span className={`badge ${health?.ffmpeg ? 'badge-emerald' : 'badge-neutral'}`}>
            FFmpeg MP4: {health?.ffmpeg ? 'Installed' : 'Optional / Missing'}
          </span>
        </div>
        {!keyReady && (
          <button className="btn btn-amber btn-sm" onClick={onOpenSettings}>
            Add Free Gemini Key
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="card card-compact" style={{ borderColor: 'rgba(229,57,53,0.45)', background: 'var(--accent-red-soft)', color: '#fca5a5', fontSize: 13 }}>
          {errorMsg}
        </div>
      )}

      <div className="grid-split">
        {/* Left: Cast Members */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">
              <Users size={16} />
              Cast / Members ({members.length})
            </h2>
            <button className="btn btn-secondary btn-sm" onClick={addMember}>
              <Plus size={13} />
              <span>Add</span>
            </button>
          </div>

          {members.map((m) => (
            <div
              key={m.id}
              style={{
                padding: 10,
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: m.color, flexShrink: 0 }} />
                <input
                  className="input"
                  style={{ padding: '5px 8px', fontWeight: 700, fontSize: 12.5 }}
                  value={m.name}
                  onChange={(e) => updateMember(m.id, { name: e.target.value })}
                />
                <input
                  className="input"
                  style={{ padding: '5px 8px', width: 92, fontSize: 12 }}
                  value={m.role}
                  onChange={(e) => updateMember(m.id, { role: e.target.value })}
                />
                <button className="btn-icon" disabled={members.length <= 2} onClick={() => setMembers(members.filter((x) => x.id !== m.id))}>
                  <Trash2 size={13} />
                </button>
              </div>
              <select className="select" style={{ padding: '5px 26px 5px 8px', fontSize: 12 }} value={m.voice} onChange={(e) => updateMember(m.id, { voice: e.target.value })}>
                {GEMINI_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
              <input
                className="input"
                style={{ padding: '5px 8px', fontSize: 11.5 }}
                placeholder="Speaking style / personality"
                value={m.persona}
                onChange={(e) => updateMember(m.id, { persona: e.target.value })}
              />
            </div>
          ))}
        </div>

        {/* Right: Topic Generator + Dialogue + TTS + MP4 Assembly */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form onSubmit={handleGenerateConversation} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>Conversation Topic</label>
              <input className="input" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., Reflections on Ayatul Kursi" />
            </div>
            <div className="grid-3" style={{ gap: 10 }}>
              <div className="field">
                <label>Language</label>
                <select className="select" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <option>English</option>
                  <option>Arabic</option>
                  <option>Urdu</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>Hindi</option>
                </select>
              </div>
              <div className="field">
                <label>Style / Tone</label>
                <select className="select" value={tone} onChange={(e) => setTone(e.target.value)}>
                  <option>Warm Documentary Podcast</option>
                  <option>Scholarly Reflection</option>
                  <option>In-Depth Interview</option>
                  <option>Casual Friends Chat</option>
                  <option>Thoughtful Debate</option>
                </select>
              </div>
              <div className="field">
                <label>Dialogue Turns</label>
                <input type="number" min={4} max={14} className="input mono" value={turnsCount} onChange={(e) => setTurnsCount(Number(e.target.value) || 6)} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={loadingConv}>
                {loadingConv ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
                <span>{loadingConv ? 'Writing Conversation...' : 'Generate Conversation (Gemini)'}</span>
              </button>
              <button type="button" className="btn btn-amber" disabled={loadingVoice || turns.length === 0} onClick={handleGenerateVoices}>
                {loadingVoice ? <Loader2 size={14} className="spin" /> : <Mic size={14} />}
                <span>{loadingVoice ? 'Synthesizing Voices...' : 'Generate Realistic Voices (.wav)'}</span>
              </button>
            </div>
          </form>

          {/* Combined Audio Player */}
          {audioDataUrl && (
            <div className="card card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 10, borderColor: 'rgba(16,185,129,0.4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-emerald">Realistic Multi-Speaker Audio Ready</span>
                <a className="btn btn-secondary btn-sm" href={audioDataUrl} download="frameflow-conversation.wav">
                  <Download size={13} />
                  <span>Download .wav</span>
                </a>
              </div>
              <audio controls src={audioDataUrl} style={{ width: '100%' }} />
            </div>
          )}

          {/* Dialogue Turns */}
          {turns.length > 0 && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <h2 className="card-title">{convTitle}</h2>
                {convSummary && <p className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{convSummary}</p>}
              </div>
              {turns.map((turn, idx) => {
                const member = members.find((m) => m.name === turn.speaker);
                const audioInfo = turnAudio[idx];
                return (
                  <div
                    key={idx}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderLeft: `3px solid ${member?.color || 'var(--accent-amber)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 13 }}>{turn.speaker}</strong>
                        <span className="badge badge-neutral">{turn.emotion || 'natural'}</span>
                        {audioInfo?.voice && <span className="badge badge-sky">{audioInfo.voice}</span>}
                      </div>
                      <span className="mono muted" style={{ fontSize: 11 }}>{audioInfo?.durationSec || turn.durationSec || 6}s</span>
                    </div>

                    <textarea
                      className="textarea"
                      rows={2}
                      dir={language === 'Arabic' || language === 'Urdu' ? 'rtl' : 'ltr'}
                      value={turn.text}
                      onChange={(e) => setTurns(turns.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))}
                    />

                    {audioInfo?.url && <audio controls src={audioInfo.url} style={{ width: '100%', height: 34 }} />}

                    {turn.videoPrompt && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, fontSize: 11.5, color: 'var(--text-muted)' }}>
                        <span>
                          <strong style={{ color: 'var(--text-secondary)' }}>AI Video Prompt:</strong> {turn.videoPrompt}
                        </span>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ flexShrink: 0 }}
                          onClick={() => {
                            navigator.clipboard?.writeText(turn.videoPrompt);
                            onToast(`Copied video prompt for Scene ${idx + 1} (paste into Google Flow / HeyGen / Dreamina)`);
                          }}
                        >
                          <Copy size={12} /> Copy
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Real MP4 Assembly */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h2 className="card-title">
                <Film size={16} />
                Assemble Real MP4 Video (FFmpeg)
              </h2>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={13} />
                <span>Add MP4 Clips</span>
                <input type="file" accept="video/mp4,video/*" multiple hidden onChange={handleAddClips} />
              </label>
            </div>
            <p className="muted" style={{ fontSize: 12.5 }}>
              Paste the video prompts above into <strong>Google Flow (Veo 3.1 Lite)</strong>, <strong>HeyGen</strong>, or <strong>Dreamina</strong> to generate real clips with moving people, upload them here, and merge them with your realistic Gemini TTS conversation audio.
            </p>
            {clips.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {clips.map((c, idx) => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      fontSize: 12.5,
                    }}
                  >
                    <span>
                      <strong>{idx + 1}.</strong> {c.name} <span className="muted mono">({c.sizeMb} MB)</span>
                    </span>
                    <button className="btn-icon" onClick={() => setClips(clips.filter((x) => x.id !== c.id))}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
                <input type="checkbox" checked={burnSubs} onChange={(e) => setBurnSubs(e.target.checked)} />
                <span>Burn subtitles into MP4</span>
              </label>
              <button className="btn btn-emerald" disabled={loadingMp4 || clips.length === 0} onClick={handleExportMp4}>
                {loadingMp4 ? <Loader2 size={14} className="spin" /> : <Download size={14} />}
                <span>{loadingMp4 ? 'Rendering MP4...' : 'Export Final .mp4'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
