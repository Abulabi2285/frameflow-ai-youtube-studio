import { ALL_ASSETS, getCategory, getFormat, getLanguage } from './constants';
import { generateSceneArtworkDataUrl } from '../utils/aiImageGen';

const uid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

const CATEGORY_ANGLES = {
  'ai-tech': [
    'Why Everyone Is Missing the Real Breakthrough in {topic}',
    'Inside {topic}: The Technology Changing Everything in 2027',
    'I Tested {topic} for 30 Days — Here Is the Honest Truth',
    'How {topic} Works (Explained Simply in 8 Minutes)',
  ],
  history: [
    'The Untold Story of {topic} That History Books Left Out',
    'What Really Happened During {topic}?',
    'How {topic} Quietly Changed the Entire Modern World',
    'The Forgotten Turning Point Behind {topic}',
  ],
  'real-life': [
    'The Remarkable True Story Behind {topic}',
    'How {topic} Overcame Impossible Odds',
    'What Nobody Knew About {topic} Until Years Later',
    'A Day That Changed {topic} Forever',
  ],
  'business-stories': [
    'How {topic} Went From Zero to Industry Leader',
    'The Risky Bet That Saved {topic}',
    'Inside the Genius Strategy Behind {topic}',
    'Why {topic} Outsmarted Giants With Half the Budget',
  ],
  'business-tips': [
    '7 Practical Ways to Profit From {topic} Right Now',
    'The Simple {topic} Playbook Most Beginners Ignore',
    'Stop Doing {topic} Wrong — Do This Instead',
    'How to Build Your First Income Stream With {topic}',
  ],
  'science-scifi': [
    'What If {topic} Actually Happened Tomorrow?',
    'The Mind-Bending Physics Behind {topic}',
    'Why Scientists Are Obsessed With {topic}',
    'A Journey to the Edge of {topic}',
  ],
  'motivation-edu': [
    'The One Lesson From {topic} That Changes Everything',
    'How Mastering {topic} Transforms Your Daily Life',
    'Why {topic} Is Easier Than You Think (Step-by-Step)',
    '3 Mental Models Hidden Inside {topic}',
  ],
  documentary: [
    '{topic}: A Cinematic Deep Dive',
    'Behind the Curtain: The True Story of {topic}',
    'The Silence and the Storm — {topic}',
    'Inside the World of {topic}',
  ],
  entertainment: [
    'We Explored the Wildest Side of {topic}',
    'The Most Surprising Moments in {topic}',
    'Why {topic} Captivated Millions Overnight',
    '{topic} Ranked From Good to Unbelievable',
  ],
};

export function pickAssetForCategory(categoryId, index = 0) {
  const cat = getCategory(categoryId);
  const pool = [cat.defaultAsset, ...ALL_ASSETS.map((a) => a.src)];
  const unique = Array.from(new Set(pool));
  return unique[index % unique.length];
}

export function generateIdeas({ topic, category, format, language = 'en', count = 6 }) {
  const cleanTopic = (topic || 'Modern Innovation').trim();
  const templates = CATEGORY_ANGLES[category] || CATEGORY_ANGLES['ai-tech'];
  const fmt = getFormat(format);
  const extraAngles = [
    'The Hidden Cost of {topic} Nobody Talks About',
    '5 Minutes to Completely Understand {topic}',
    '{topic}: Myth vs Reality',
    'Why 2027 Is the Defining Year for {topic}',
  ];
  const all = [...templates, ...extraAngles];
  return Array.from({ length: count }).map((_, i) => {
    const title = all[i % all.length].replace('{topic}', cleanTopic);
    const viralScore = Math.min(98, 78 + ((i * 7 + cleanTopic.length * 3) % 19));
    return {
      id: uid('idea'),
      title,
      topic: cleanTopic,
      category,
      format,
      language,
      viralScore,
      difficulty: i % 3 === 0 ? 'Low' : i % 3 === 1 ? 'Medium' : 'High',
      hook: `Most people think they know ${cleanTopic} — until they see the one detail that flips the entire story upside down.`,
      angle: `${fmt.label} · ${viralScore >= 90 ? 'High-CTR Curiosity Gap' : 'Clear Narrative Payoff'}`,
      asset: pickAssetForCategory(category, i),
    };
  });
}

export const TREND_DATABASE = [
  { id: 't1', topic: 'Autonomous AI Video Agents', category: 'ai-tech', growth: '+240%', volume: '1.8M/mo', competition: 'Medium', format: 'long-form', spark: [22, 28, 35, 49, 64, 88, 96] },
  { id: 't2', topic: 'Lost Trade Routes of the Silk Road', category: 'history', growth: '+182%', volume: '940K/mo', competition: 'Low', format: 'documentary', spark: [18, 22, 30, 42, 51, 70, 84] },
  { id: 't3', topic: 'The Rise of Solo $1M SaaS Founders', category: 'business-stories', growth: '+165%', volume: '1.2M/mo', competition: 'Medium', format: 'storytelling', spark: [28, 32, 38, 44, 62, 74, 89] },
  { id: 't4', topic: 'James Webb Discoveries Explained', category: 'science-scifi', growth: '+210%', volume: '2.1M/mo', competition: 'High', format: 'educational', spark: [30, 35, 40, 56, 68, 82, 95] },
  { id: 't5', topic: '3 Micro-Businesses You Can Start Tonight', category: 'business-tips', growth: '+148%', volume: '780K/mo', competition: 'Low', format: 'shorts', spark: [25, 29, 36, 48, 59, 66, 79] },
  { id: 't6', topic: 'Untold Stories of Early Aviation Pioneers', category: 'real-life', growth: '+132%', volume: '610K/mo', competition: 'Low', format: 'documentary', spark: [20, 25, 31, 37, 48, 60, 74] },
  { id: 't7', topic: 'Dopamine Reset & Deep Focus Systems', category: 'motivation-edu', growth: '+194%', volume: '1.5M/mo', competition: 'Medium', format: 'educational', spark: [35, 40, 48, 55, 67, 79, 91] },
  { id: 't8', topic: 'Inside Mega-Engineering Projects in the Desert', category: 'documentary', growth: '+228%', volume: '1.6M/mo', competition: 'Low', format: 'documentary', spark: [19, 24, 41, 58, 72, 85, 98] },
  { id: 't9', topic: 'How Practical Effects Beat CGI in Cinema', category: 'entertainment', growth: '+121%', volume: '890K/mo', competition: 'Medium', format: 'long-form', spark: [32, 34, 40, 45, 53, 62, 72] },
];

export function generateResearch(topic, category = 'ai-tech') {
  const t = (topic || 'The Topic').trim();
  const cat = getCategory(category);
  return {
    summary: `Comprehensive research brief on “${t}” within ${cat.label}. Audience interest peaks around concrete turning points, surprising statistics, and relatable human stakes that anchor the opening 15 seconds.`,
    facts: [
      `Core context: ${t} emerged as a major inflection point once technology and cultural adoption converged.`,
      `Common misconception: Most casual viewers oversimplify ${t} to a single event rather than a multi-stage story.`,
      `High-retention angle: Opening with a counter-intuitive question or crisp statistic boosts 30-second retention significantly.`,
      `Visual storytelling opportunity: Contrast archival or ground-level scenes with wide cinematic establishing shots.`,
    ],
    stats: [
      { label: 'Audience Interest', value: 'High (9.1/10)' },
      { label: 'Optimal Runtime', value: '8–12 min' },
      { label: 'Retention Hook', value: '0:00–0:15' },
    ],
    quotes: [
      `“People remember the tension before the breakthrough far longer than the breakthrough itself.”`,
      `“When you explain ${t} through one vivid story, complex facts suddenly feel effortless.”`,
    ],
    sources: [
      { title: `${cat.short} Reference Archive — ${t}`, url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(t)}` },
      { title: `Google Scholar Papers — ${t}`, url: `https://scholar.google.com/scholar?q=${encodeURIComponent(t)}` },
    ],
    pinned: true,
  };
}

export function generateScript({ title, topic, category, format, tone = 'Cinematic & Engaging', language = 'en' }) {
  const subject = (topic || title || 'this story').trim();
  const fmt = getFormat(format);
  const isShort = format === 'shorts';
  const baseSections = isShort
    ? [
        {
          id: uid('sec'),
          type: 'Hook',
          heading: 'Stop & Watch This',
          duration: 6,
          narration: `Here is the truth about ${subject} that almost nobody tells you in 45 seconds.`,
          visualCue: `Tight dramatic frame highlighting ${subject} with rapid push-in motion.`,
        },
        {
          id: uid('sec'),
          type: 'Scene',
          heading: 'The Surprising Twist',
          duration: 12,
          narration: `Most people focus on the surface, but the real turning point happened quietly when everyone else stopped paying attention.`,
          visualCue: `High-contrast visual contrast shot with kinetic bold caption overlay.`,
        },
        {
          id: uid('sec'),
          type: 'Conclusion',
          heading: 'The Takeaway',
          duration: 8,
          narration: `Remember that next time you hear about ${subject}. Follow for part two!`,
          visualCue: `Crisp final reveal frame with clean call-to-action beat.`,
        },
      ]
    : [
        {
          id: uid('sec'),
          type: 'Hook',
          heading: 'The Cold Open',
          duration: 8,
          narration: `Everything you thought you knew about ${subject} starts with a single question: why did it happen right when nobody expected it?`,
          visualCue: `Wide cinematic establishing shot setting the mood for ${subject}, slow push in.`,
        },
        {
          id: uid('sec'),
          type: 'Intro',
          heading: 'Setting the Stage',
          duration: 10,
          narration: `Before we uncover the full story, step back for a moment. In this ${fmt.label.toLowerCase()}, we are breaking down the hidden facts, the turning points, and what comes next.`,
          visualCue: `Atmospheric montage introducing key elements of ${subject} with lower-third title.`,
        },
        {
          id: uid('sec'),
          type: 'Scene',
          heading: 'Chapter 1 — The Turning Point',
          duration: 12,
          narration: `At first, almost everyone dismissed the early signs. Yet behind the scenes, small decisions compounded until the entire landscape shifted.`,
          visualCue: `Medium detail shot shifting into moody side-lit storytelling frame.`,
        },
        {
          id: uid('sec'),
          type: 'Scene',
          heading: 'Chapter 2 — What It Means Today',
          duration: 11,
          narration: `Look closely at the world around you and you can still feel the ripple effects of ${subject}. The lesson is surprisingly practical.`,
          visualCue: `Modern wide shot bridging the story to the viewer’s everyday reality.`,
        },
        {
          id: uid('sec'),
          type: 'Conclusion',
          heading: 'Final Thought & CTA',
          duration: 9,
          narration: `Stories like ${subject} prove that curiosity beats certainty every time. Drop your theory in the comments and subscribe for the next episode.`,
          visualCue: `Uplifting twilight horizon fading cleanly into the end screen.`,
        },
      ];

  const langMeta = getLanguage(language);
  const translatedSections =
    language !== 'en'
      ? baseSections.map((s) => ({
          ...s,
          narration: translateText(s.narration, language),
          heading: translateText(s.heading, language),
        }))
      : baseSections;

  return {
    tone,
    language: langMeta.code,
    targetWords: translatedSections.reduce((acc, s) => acc + s.narration.split(/\s+/).filter(Boolean).length, 0),
    sections: translatedSections,
  };
}

export function scriptToStoryboard(project) {
  const sections = project.script?.sections || [];
  const cameras = [
    'Wide Establishing · Slow Dolly In',
    'Medium Tracking · Pan Right',
    'Close-Up Detail · Rack Focus',
    'Aerial Wide · Slow Zoom Out',
    'Crane Reveal · Tilt Up',
  ];
  const lights = ['Golden Hour Backlight', 'Warm Tungsten Contrast', 'Cool Slate & Amber Rim', 'Soft Documentary Daylight', 'Dramatic Stage Beams'];
  const moods = ['Mysterious & Epic', 'Curious & Focused', 'Tense & Pivotal', 'Reflective', 'Inspiring'];
  const motions = ['zoom-in', 'pan-right', 'zoom-out', 'drift-up', 'pan-left'];
  const transitions = ['dissolve', 'dissolve', 'fade', 'slide', 'fade'];

  return sections.map((sec, idx) => {
    const prompt = `${sec.visualCue || sec.heading}. ${project.topic || ''}. Category: ${getCategory(project.category).label}. Photorealistic 35mm documentary look.`;
    const uniqueImage = generateSceneArtworkDataUrl({
      prompt,
      heading: sec.heading,
      category: project.category,
      seed: idx * 137 + Date.now() % 10000,
    });
    return {
      id: uid('sc'),
      index: idx + 1,
      heading: sec.heading,
      prompt,
      camera: cameras[idx % cameras.length],
      lighting: lights[idx % lights.length],
      mood: moods[idx % moods.length],
      duration: sec.duration || 8,
      imageUrl: uniqueImage || pickAssetForCategory(project.category, idx),
      style: project.scenes?.[idx]?.style || 'cinematic',
      motion: motions[idx % motions.length],
      transition: transitions[idx % transitions.length],
      narration: sec.narration,
      imageSeed: idx * 137 + 1,
    };
  });
}

export function generateSubtitlesFromScenes(scenes = []) {
  let cursor = 0;
  const subs = [];
  scenes.forEach((scene, sIdx) => {
    const text = (scene.narration || scene.heading || '').trim();
    const dur = Math.max(2, Number(scene.duration) || 6);
    const sentences = text.match(/[^.!?؟]+[.!?؟]*/g) || [text];
    const cleanSentences = sentences.map((x) => x.trim()).filter(Boolean);
    const totalChars = cleanSentences.reduce((sum, x) => sum + x.length, 0) || 1;
    let localStart = cursor;
    cleanSentences.forEach((sentence, i) => {
      const share = (sentence.length / totalChars) * dur;
      const end = i === cleanSentences.length - 1 ? cursor + dur : Math.min(cursor + dur, localStart + share);
      subs.push({
        id: uid(`sub${sIdx}`),
        start: Number(localStart.toFixed(1)),
        end: Number(end.toFixed(1)),
        text: sentence,
      });
      localStart = end;
    });
    cursor += dur;
  });
  return subs;
}

export function generateSeoPackage(project) {
  const topic = project.topic || project.title || 'Amazing Story';
  const cat = getCategory(project.category);
  const scenes = project.scenes || [];
  let cursor = 0;
  const chapters = scenes
    .map((sc) => {
      const mins = Math.floor(cursor / 60);
      const secs = Math.floor(cursor % 60);
      const line = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} ${sc.heading}`;
      cursor += Number(sc.duration) || 8;
      return line;
    })
    .join('\n');

  const baseTitle = project.title || `The Real Story of ${topic}`;
  return {
    title: baseTitle.length > 68 ? baseTitle.slice(0, 68) : baseTitle,
    altTitles: [
      `What Nobody Tells You About ${topic}`,
      `${topic}: The Full Story Explained`,
      `Why ${topic} Changed Everything (Documentary)`,
    ],
    description: `${project.research?.summary || `A deep-dive ${getFormat(project.format).label.toLowerCase()} exploring ${topic}.`}\n\n${
      chapters ? `Chapters:\n${chapters}\n\n` : ''
    }Created with FrameFlow AI YouTube Studio.\n#${cat.short.replace(/[^a-zA-Z0-9]/g, '')} #YouTube #Storytelling`,
    tags: [
      topic.toLowerCase(),
      cat.short.toLowerCase(),
      getFormat(project.format).label.toLowerCase(),
      'storytelling',
      'deep dive',
      'explained',
      'youtube documentary',
    ],
    hashtags: [`#${cat.short.replace(/[^a-zA-Z0-9]/g, '')}`, '#Storytelling', '#YouTube', '#2027'],
    keywords: [`${topic} explained`, `${topic} documentary`, `best ${cat.short.toLowerCase()} videos`],
    score: 92,
  };
}

export function improveText(text, action = 'punchier', targetLang = 'en') {
  const src = (text || '').trim();
  if (!src) return '';
  switch (action) {
    case 'punchier':
      return `Stop and think about this: ${src.replace(/\.$/, '')}. That single detail changes the entire story.`;
    case 'expand':
      return `${src} And when you zoom out, you notice how small decisions quietly reshaped everything that followed — giving viewers a crystal-clear reason to keep watching until the final frame.`;
    case 'shorten': {
      const words = src.split(/\s+/);
      return words.length > 14 ? `${words.slice(0, 14).join(' ').replace(/[.,;:]$/, '')}.` : src;
    }
    case 'hook':
      return `What if everything you were told about this was only half the truth? ${src}`;
    case 'story':
      return `Picture the room falling completely silent. ${src} Nobody knew it yet, but history was already shifting.`;
    case 'translate':
      return translateText(src, targetLang);
    default:
      return src;
  }
}

export function translateText(text, langCode = 'en') {
  if (!text || langCode === 'en') return text;
  const prefixes = {
    ar: 'النسخة العربية (مسودة مترجمة)',
    es: 'Versión en Español',
    fr: 'Version Française',
    de: 'Deutsche Version',
    ja: '日本語バージョン',
    hi: 'हिन्दी संस्करण',
  };
  const label = prefixes[langCode] || langCode.toUpperCase();
  const sampleMap = {
    ar: {
      'Stop & Watch This': 'توقف وشاهد هذا',
      'The Cold Open': 'المشهد الافتتاحي',
      'Setting the Stage': 'تقديم القصة',
      'The Takeaway': 'الخلاصة',
      'Final Thought & CTA': 'الخاتمة والدعوة للاشتراك',
    },
    es: {
      'Stop & Watch This': '¡Detente y mira esto!',
      'The Cold Open': 'Inicio impactante',
      'Setting the Stage': 'El contexto',
      'The Takeaway': 'La lección clave',
      'Final Thought & CTA': 'Reflexión final',
    },
    fr: {
      'Stop & Watch This': 'Arrêtez-vous et regardez',
      'The Cold Open': 'Ouverture dramatique',
      'Setting the Stage': 'Le contexte',
      'The Takeaway': 'À retenir',
      'Final Thought & CTA': 'Conclusion',
    },
  };
  if (sampleMap[langCode]?.[text]) return sampleMap[langCode][text];
  // Remove any previous bracketed translation tag before applying new one
  const cleaned = text.replace(/^\[[^\]]+\]\s*/, '');
  return `[${label}] ${cleaned}`;
}

export function createProjectFromInput({ topic, title, category = 'ai-tech', format = 'long-form', language = 'en' }) {
  const cleanTopic = (topic || title || 'New YouTube Video').trim();
  const cleanTitle = (title || `The Real Story of ${cleanTopic}`).trim();
  const research = generateResearch(cleanTopic, category);
  const script = generateScript({ title: cleanTitle, topic: cleanTopic, category, format, language });
  const tempProject = { category, format, script, scenes: [] };
  const scenes = scriptToStoryboard(tempProject);
  const subtitles = generateSubtitlesFromScenes(scenes);
  const project = {
    id: uid('proj'),
    title: cleanTitle,
    topic: cleanTopic,
    category,
    format,
    language,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    views: 0,
    research,
    script,
    scenes,
    voiceover: {
      voiceId: format === 'shorts' ? 'leo' : 'atlas',
      language,
      rate: format === 'shorts' ? 1.12 : 0.96,
      pitch: 1.0,
      emotion: 'Balanced',
      generated: false,
    },
    editor: {
      musicTrackId: category === 'history' || category === 'documentary' ? 'doc-warm' : 'cinema-pulse',
      musicVolume: 0.26,
      grade: 'cinematic',
      showSubtitles: true,
      subtitleStyle: format === 'shorts' ? 'shorts-pop' : 'youtube-clean',
    },
    subtitles,
    thumbnail: {
      template: format === 'shorts' ? 'breaking' : 'impact-left',
      bgAsset: scenes[0]?.imageUrl || pickAssetForCategory(category, 0),
      headline: cleanTopic.split(/\s+/).slice(0, 3).join('\n').toUpperCase(),
      subtext: 'FULL STORY',
      badge: getCategory(category).short.toUpperCase(),
      accentColor: getCategory(category).color,
      textColor: '#ffffff',
      ctrScore: 8.5,
    },
    seo: {},
    publish: {
      visibility: 'unlisted',
      scheduleDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16),
      categoryName: 'Entertainment',
      madeForKids: false,
      status: 'draft',
      publishedUrl: '',
    },
  };
  project.seo = generateSeoPackage(project);
  return project;
}
