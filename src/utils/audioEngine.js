import { MUSIC_TRACKS, getLanguage } from '../data/constants';

let audioCtx = null;
let musicInterval = null;
let masterGain = null;

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.25;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function startMusicPreview(trackId, volume = 0.25) {
  stopMusicPreview();
  const track = MUSIC_TRACKS.find((t) => t.id === trackId);
  if (!track || track.baseFreq === 0) return;
  const ctx = ensureAudioContext();
  if (!ctx || !masterGain) return;

  masterGain.gain.setTargetAtTime(Math.max(0.02, volume), ctx.currentTime, 0.08);
  const scale = [1, 1.189, 1.335, 1.498, 1.782, 2];
  let step = 0;

  const playChord = () => {
    const now = ctx.currentTime;
    const root = track.baseFreq * (step % 4 === 2 ? 0.89 : step % 4 === 3 ? 0.75 : 1);
    [0, 2, 3].forEach((idx, i) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(root * scale[idx % scale.length], now);
      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.08, now + 0.35);
      env.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
      osc.connect(env);
      env.connect(masterGain);
      osc.start(now);
      osc.stop(now + 2.5);
    });
    step += 1;
  };

  playChord();
  const intervalMs = Math.max(900, Math.round((60000 / Math.max(60, track.bpm)) * 2));
  musicInterval = setInterval(playChord, intervalMs);
}

export function setMusicVolume(volume) {
  if (audioCtx && masterGain) {
    masterGain.gain.setTargetAtTime(Math.max(0, volume), audioCtx.currentTime, 0.08);
  }
}

export function stopMusicPreview() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}

export function speakVoiceover(text, { lang = 'en', rate = 1, pitch = 1, onEnd, onStart } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (onEnd) onEnd();
    return false;
  }
  stopVoiceover();
  const cleanText = (text || '').replace(/^\[[^\]]+\]\s*/, '').trim();
  if (!cleanText) {
    if (onEnd) onEnd();
    return false;
  }
  const utter = new SpeechSynthesisUtterance(cleanText);
  const langMeta = getLanguage(lang);
  utter.lang = langMeta.speechLang;
  utter.rate = Math.min(1.6, Math.max(0.6, rate));
  utter.pitch = Math.min(1.5, Math.max(0.6, pitch));
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang.toLowerCase().startsWith(langMeta.code));
  if (match) utter.voice = match;
  utter.onstart = () => onStart && onStart();
  utter.onend = () => onEnd && onEnd();
  utter.onerror = () => onEnd && onEnd();
  window.speechSynthesis.speak(utter);
  return true;
}

export function stopVoiceover() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
