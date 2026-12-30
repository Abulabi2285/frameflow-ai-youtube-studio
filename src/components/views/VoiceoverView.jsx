import { useState } from 'react';
import { Play, Square, Mic, CheckCircle2, ArrowRight } from 'lucide-react';
import { LANGUAGES, VOICE_PERSONAS } from '../../data/constants';
import { speakVoiceover, stopVoiceover } from '../../utils/audioEngine';

const BAR_HEIGHTS = [24, 48, 72, 40, 88, 60, 94, 52, 76, 36, 84, 66, 92, 44, 70, 58, 86, 34, 62, 80, 42, 74, 54, 90, 38, 64, 48, 78];

export default function VoiceoverView({ project, onUpdateProject, onNavigate, onToast }) {
  const vo = project.voiceover || { voiceId: 'atlas', language: project.language || 'en', rate: 0.96, pitch: 1, emotion: 'Documentary Calm', generated: false };
  const [speakingId, setSpeakingId] = useState(null);
  const scenes = project.scenes || [];

  const updateVo = (patch) => {
    onUpdateProject({ voiceover: { ...vo, ...patch } });
  };

  const handlePlayText = (id, text) => {
    if (speakingId === id) {
      stopVoiceover();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakVoiceover(text, {
      lang: vo.language,
      rate: vo.rate,
      pitch: vo.pitch,
      onEnd: () => setSpeakingId(null),
    });
  };

  const handleGenerateAll = () => {
    updateVo({ generated: true });
    onToast('Voiceover tracks synthesized and synced to timeline');
  };

  const fullText = scenes.map((s) => s.narration).filter(Boolean).join(' ');

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-title-block">
          <h1>AI Voiceover Studio</h1>
          <p>Choose a narrator persona, language, pace, and pitch — preview real speech audio directly in your browser.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-amber" onClick={handleGenerateAll}>
            <CheckCircle2 size={14} />
            <span>{vo.generated ? 'Re-sync Voiceover Track' : 'Generate Voiceover Track'}</span>
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('subtitles')}>
            <span>Next: Subtitles</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid-split">
        {/* Controls */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">
              <Mic size={16} />
              Voice Persona
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {VOICE_PERSONAS.map((v) => (
              <button
                key={v.id}
                onClick={() => updateVo({ voiceId: v.id, pitch: v.pitch, rate: v.rate })}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${vo.voiceId === v.id ? 'var(--accent-emerald)' : 'var(--border-subtle)'}`,
                  background: vo.voiceId === v.id ? 'var(--accent-emerald-soft)' : 'var(--bg-input)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13 }}>
                  <span>{v.name}</span>
                  <span className="muted" style={{ fontSize: 11, fontWeight: 500 }}>{v.role}</span>
                </div>
                <div className="muted" style={{ fontSize: 11.5, marginTop: 2 }}>{v.tone}</div>
              </button>
            ))}
          </div>

          <div className="field">
            <label>Language</label>
            <select className="select" value={vo.language} onChange={(e) => updateVo({ language: e.target.value })}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.native})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Speaking Rate</span>
              <span className="mono">{Number(vo.rate).toFixed(2)}×</span>
            </label>
            <input type="range" min="0.7" max="1.4" step="0.02" value={vo.rate} onChange={(e) => updateVo({ rate: Number(e.target.value) })} />
          </div>

          <div className="field">
            <label style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Voice Pitch</span>
              <span className="mono">{Number(vo.pitch).toFixed(2)}</span>
            </label>
            <input type="range" min="0.75" max="1.3" step="0.02" value={vo.pitch} onChange={(e) => updateVo({ pitch: Number(e.target.value) })} />
          </div>
        </div>

        {/* Master Waveform + Scene Tracks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Master Narration Track</h2>
                <p className="card-subtitle">Live preview via Web Speech API</p>
              </div>
              <button className="btn btn-emerald btn-sm" onClick={() => handlePlayText('master', fullText)}>
                {speakingId === 'master' ? <Square size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                <span>{speakingId === 'master' ? 'Stop' : 'Play Full Read'}</span>
              </button>
            </div>
            <div className="waveform">
              {BAR_HEIGHTS.map((h, i) => (
                <div
                  key={i}
                  className={`wave-bar ${speakingId ? 'playing' : ''}`}
                  style={{ height: `${h}%`, animationDelay: `${(i % 7) * 80}ms` }}
                />
              ))}
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 className="card-title">Scene-by-Scene Takes</h2>
            {scenes.map((scene, idx) => (
              <div
                key={scene.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <button className="btn btn-secondary btn-sm" onClick={() => handlePlayText(scene.id, scene.narration || scene.heading)}>
                  {speakingId === scene.id ? <Square size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 12.5 }}>
                    Scene {idx + 1} · {scene.heading}
                  </div>
                  <div className="secondary" style={{ fontSize: 12, marginTop: 2 }}>
                    {scene.narration}
                  </div>
                </div>
                <span className="mono muted" style={{ fontSize: 11.5 }}>{scene.duration}s</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
