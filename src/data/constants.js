export const CATEGORIES = [
  { id: 'ai-tech', label: 'AI & Technology', short: 'AI & Tech', color: '#38bdf8', defaultAsset: '/assets/ai_future.jpg' },
  { id: 'history', label: 'History & Historical Storytelling', short: 'History', color: '#f59e0b', defaultAsset: '/assets/ancient_history.jpg' },
  { id: 'real-life', label: 'Real-Life Stories & Famous Personalities', short: 'Real-Life', color: '#fb7185', defaultAsset: '/assets/documentary_film.jpg' },
  { id: 'business-stories', label: 'Business Stories & Entrepreneurship', short: 'Business Stories', color: '#10b981', defaultAsset: '/assets/business_studio.jpg' },
  { id: 'business-tips', label: 'Business Ideas & Practical Tips', short: 'Business Tips', color: '#34d399', defaultAsset: '/assets/business_studio.jpg' },
  { id: 'science-scifi', label: 'Science & Science Fiction', short: 'Science & Sci-Fi', color: '#60a5fa', defaultAsset: '/assets/space_cosmos.jpg' },
  { id: 'motivation-edu', label: 'Motivation & Educational Content', short: 'Motivation & Edu', color: '#fbbf24', defaultAsset: '/assets/documentary_film.jpg' },
  { id: 'documentary', label: 'Documentary & Cinematic Storytelling', short: 'Documentary', color: '#f97316', defaultAsset: '/assets/documentary_film.jpg' },
  { id: 'entertainment', label: 'Entertainment & Mixed Content', short: 'Entertainment', color: '#e53935', defaultAsset: '/assets/entertainment_stage.jpg' },
];

export const FORMATS = [
  { id: 'long-form', label: 'Long-form Video', aspect: '16:9', targetSec: 480, desc: '8–15 min deep dive' },
  { id: 'shorts', label: 'YouTube Shorts', aspect: '9:16', targetSec: 55, desc: 'Under 60s vertical' },
  { id: 'documentary', label: 'Documentary', aspect: '16:9', targetSec: 900, desc: 'Cinematic narrative' },
  { id: 'storytelling', label: 'Storytelling', aspect: '16:9', targetSec: 360, desc: 'Hook-driven story arc' },
  { id: 'educational', label: 'Educational Video', aspect: '16:9', targetSec: 420, desc: 'Clear chapters & visuals' },
  { id: 'promotional', label: 'Promotional Video', aspect: '16:9', targetSec: 90, desc: 'High-energy launch cut' },
];

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr', speechLang: 'en-US' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl', speechLang: 'ar-SA' },
  { code: 'es', label: 'Spanish', native: 'Español', dir: 'ltr', speechLang: 'es-ES' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr', speechLang: 'fr-FR' },
  { code: 'de', label: 'German', native: 'Deutsch', dir: 'ltr', speechLang: 'de-DE' },
  { code: 'ja', label: 'Japanese', native: '日本語', dir: 'ltr', speechLang: 'ja-JP' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', dir: 'ltr', speechLang: 'hi-IN' },
];

export const VISUAL_STYLES = [
  { id: 'cinematic', label: 'Cinematic Film', filter: 'contrast(1.08) saturate(1.05)', desc: '35mm anamorphic warmth' },
  { id: 'documentary', label: 'Documentary Photo', filter: 'contrast(1.04) saturate(0.88)', desc: 'Natural realistic tones' },
  { id: 'teal-orange', label: 'Teal & Orange', filter: 'contrast(1.15) saturate(1.22) sepia(0.12)', desc: 'Hollywood blockbuster grade' },
  { id: 'noir', label: 'Noir Monochrome', filter: 'grayscale(1) contrast(1.3)', desc: 'Dramatic black & white' },
  { id: 'vintage', label: 'Vintage 16mm', filter: 'sepia(0.32) contrast(1.05) brightness(0.96)', desc: 'Warm archival film look' },
  { id: 'vibrant', label: 'Vibrant Creator', filter: 'contrast(1.12) saturate(1.38) brightness(1.04)', desc: 'Punchy high-CTR color' },
];

export const MOTION_PRESETS = [
  { id: 'zoom-in', label: 'Slow Zoom In' },
  { id: 'zoom-out', label: 'Slow Zoom Out' },
  { id: 'pan-right', label: 'Pan Left → Right' },
  { id: 'pan-left', label: 'Pan Right → Left' },
  { id: 'drift-up', label: 'Tilt Up Reveal' },
  { id: 'static', label: 'Locked Tripod' },
];

export const TRANSITIONS = [
  { id: 'cut', label: 'Hard Cut' },
  { id: 'fade', label: 'Fade to Black' },
  { id: 'dissolve', label: 'Cross Dissolve' },
  { id: 'slide', label: 'Whip Slide' },
  { id: 'zoom', label: 'Zoom Flash' },
];

export const MUSIC_TRACKS = [
  { id: 'none', label: 'No Background Music', mood: 'Silence', bpm: 0, baseFreq: 0 },
  { id: 'cinema-pulse', label: 'Horizon Pulse', mood: 'Cinematic Tension', bpm: 92, baseFreq: 110 },
  { id: 'doc-warm', label: 'Amber Memories', mood: 'Warm Documentary', bpm: 76, baseFreq: 146.83 },
  { id: 'tech-drive', label: 'Silicon Horizon', mood: 'Modern Tech', bpm: 118, baseFreq: 130.81 },
  { id: 'epic-rise', label: 'Summit Rising', mood: 'Motivational Epic', bpm: 100, baseFreq: 164.81 },
  { id: 'noir-mystery', label: 'Velvet Shadows', mood: 'Mystery & History', bpm: 68, baseFreq: 98 },
];

export const VOICE_PERSONAS = [
  { id: 'atlas', name: 'Atlas', role: 'Documentary Narrator', pitch: 0.9, rate: 0.94, tone: 'Deep, calm, authoritative' },
  { id: 'maya', name: 'Maya', role: 'Modern Tech Host', pitch: 1.08, rate: 1.04, tone: 'Crisp, curious, engaging' },
  { id: 'omar', name: 'Omar', role: 'Storyteller', pitch: 0.95, rate: 0.98, tone: 'Warm, expressive, cinematic' },
  { id: 'claire', name: 'Claire', role: 'Educator', pitch: 1.02, rate: 0.96, tone: 'Clear, structured, friendly' },
  { id: 'leo', name: 'Leo', role: 'Shorts Creator', pitch: 1.06, rate: 1.14, tone: 'Punchy, fast-paced, energetic' },
];

export const SUBTITLE_STYLES = [
  { id: 'youtube-clean', label: 'YouTube Clean', bg: 'rgba(12,12,14,0.82)', color: '#ffffff', size: 22, weight: 600 },
  { id: 'shorts-pop', label: 'Bold Shorts Pop', bg: 'transparent', color: '#facc15', size: 28, weight: 800 },
  { id: 'doc-lower', label: 'Documentary Lower-Third', bg: 'rgba(0,0,0,0.68)', color: '#f4f4f5', size: 19, weight: 500 },
  { id: 'highlight', label: 'High-Contrast Box', bg: '#e53935', color: '#ffffff', size: 22, weight: 700 },
];

export const ALL_ASSETS = [
  { id: 'ai_future', label: 'AI Research Lab', src: '/assets/ai_future.jpg', category: 'ai-tech' },
  { id: 'ancient_history', label: 'Library of Alexandria', src: '/assets/ancient_history.jpg', category: 'history' },
  { id: 'space_cosmos', label: 'Earth Orbit Telescope', src: '/assets/space_cosmos.jpg', category: 'science-scifi' },
  { id: 'business_studio', label: 'Founder Late Night', src: '/assets/business_studio.jpg', category: 'business-stories' },
  { id: 'documentary_film', label: 'Alpine Summit Sunrise', src: '/assets/documentary_film.jpg', category: 'documentary' },
  { id: 'entertainment_stage', label: 'Broadcast Soundstage', src: '/assets/entertainment_stage.jpg', category: 'entertainment' },
];

export const THUMBNAIL_TEMPLATES = [
  { id: 'impact-left', label: 'Bold Left Split' },
  { id: 'cinema-center', label: 'Cinema Center' },
  { id: 'big-stat', label: 'Big Number Hook' },
  { id: 'breaking', label: 'Breaking Reveal' },
];

export function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
}

export function getFormat(id) {
  return FORMATS.find((f) => f.id === id) || FORMATS[0];
}

export function getLanguage(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export function calcProjectProgress(project) {
  let score = 0;
  if (project.topic) score += 10;
  if (project.research && project.research.facts?.length > 0) score += 12;
  if (project.script && project.script.sections?.length > 0) score += 18;
  if (project.scenes && project.scenes.length > 0) score += 18;
  if (project.scenes?.some((s) => s.imageUrl)) score += 10;
  if (project.voiceover?.generated) score += 8;
  if (project.subtitles && project.subtitles.length > 0) score += 8;
  if (project.thumbnail?.headline) score += 8;
  if (project.seo?.title) score += 4;
  if (project.publish?.status === 'published' || project.publish?.status === 'scheduled') score += 4;
  return Math.min(100, score);
}
