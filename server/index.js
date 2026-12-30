import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

// Minimal .env loader (no external dependency needed)
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const PORT = Number(process.env.PORT || 3001);
const TEXT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts';
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

async function checkFfmpeg() {
  try {
    await execFileAsync('ffmpeg', ['-version']);
    return true;
  } catch {
    return false;
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Gemini-Api-Key',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = 80 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function getApiKey(req) {
  const headerKey = req.headers['x-gemini-api-key'];
  if (typeof headerKey === 'string' && headerKey.trim()) return headerKey.trim();
  return (process.env.GEMINI_API_KEY || '').trim();
}

// Wraps raw 16-bit signed mono PCM (24kHz) into a standard playable RIFF/WAVE Buffer
function pcmToWav(pcmBuffer, sampleRate = 24000, channels = 1, bitDepth = 16) {
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRate(mimeType = '') {
  const m = /rate=(\d+)/i.exec(mimeType);
  return m ? Number(m[1]) : 24000;
}

async function handleGenerateConversation(req, res) {
  const apiKey = getApiKey(req);
  if (!apiKey) {
    return sendJson(res, 400, {
      error: 'Missing Gemini API key. Add GEMINI_API_KEY to .env or enter it in the Studio API Settings.',
    });
  }

  const body = await readJsonBody(req);
  const topic = String(body.topic || '').trim();
  const language = String(body.language || 'English').trim();
  const tone = String(body.tone || 'Warm Documentary Podcast').trim();
  const turnsCount = Math.min(16, Math.max(4, Number(body.turns) || 8));
  const members = Array.isArray(body.members) && body.members.length >= 2
    ? body.members
    : [
        { name: 'Yusuf', role: 'Host', voice: 'Charon', persona: 'Calm, curious documentary host' },
        { name: 'Amina', role: 'Guest', voice: 'Kore', persona: 'Thoughtful scholar and storyteller' },
      ];

  if (!topic) {
    return sendJson(res, 400, { error: 'Please enter a topic for the conversation.' });
  }

  const castList = members
    .map((m) => `- ${m.name} (${m.role}): ${m.persona || 'Natural conversational speaker'}`)
    .join('\n');

  const prompt = `You are a world-class YouTube video scriptwriter specializing in natural, realistic multi-speaker conversations and documentaries.

Write a compelling, authentic conversation about:
"${topic}"

Language: ${language}
Tone/Style: ${tone}
Number of dialogue turns: ${turnsCount}

Cast members (use these exact names):
${castList}

Rules:
- Make the conversation sound genuinely human (natural pacing, thoughtful questions, warm follow-ups, NO robotic clichés like "Here is the truth that nobody tells you in 45 seconds").
- Stay respectful, accurate, and insightful for the topic.
- For each turn, provide a photorealistic cinema-grade "videoPrompt" describing the shot, lighting, people/environment, and camera movement so the creator can generate real MP4 video clips in Google Flow (Veo), HeyGen, or Dreamina.

Respond ONLY with valid JSON matching this exact schema:
{
  "title": "Engaging YouTube title",
  "summary": "2-sentence description",
  "turns": [
    {
      "speaker": "Exact member name",
      "text": "Spoken dialogue line in ${language}",
      "emotion": "Short delivery cue (e.g. calm, curious, reflective, warm)",
      "durationSec": 6,
      "videoPrompt": "Photorealistic cinematic shot description for AI video generation"
    }
  ]
}`;

  const url = `${GEMINI_BASE}/${TEXT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const apiRes = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.85,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!apiRes.ok) {
    const errText = await apiRes.text();
    return sendJson(res, apiRes.status, {
      error: `Gemini API error (${apiRes.status}): ${errText.slice(0, 400)}`,
    });
  }

  const data = await apiRes.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  try {
    const parsed = JSON.parse(rawText);
    return sendJson(res, 200, { model: TEXT_MODEL, ...parsed });
  } catch {
    return sendJson(res, 502, {
      error: 'Gemini returned non-JSON output. Please try again.',
      raw: rawText.slice(0, 500),
    });
  }
}

async function synthesizeTurnPcm({ apiKey, text, voiceName, emotion }) {
  const url = `${GEMINI_BASE}/${TTS_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const promptText = emotion ? `Read the following naturally with a ${emotion} tone:\n${text}` : text;
  const apiRes = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voiceName || 'Charon',
            },
          },
        },
      },
    }),
  });

  if (!apiRes.ok) {
    const errText = await apiRes.text();
    throw new Error(`Gemini TTS error (${apiRes.status}): ${errText.slice(0, 350)}`);
  }

  const data = await apiRes.json();
  const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline?.data) {
    throw new Error('Gemini TTS returned no audio data.');
  }
  return {
    pcm: Buffer.from(inline.data, 'base64'),
    sampleRate: parseSampleRate(inline.mimeType),
  };
}

async function handleGenerateSpeech(req, res) {
  const apiKey = getApiKey(req);
  if (!apiKey) {
    return sendJson(res, 400, {
      error: 'Missing Gemini API key. Add GEMINI_API_KEY to .env or enter it in Studio API Settings.',
    });
  }

  const body = await readJsonBody(req);
  const turns = Array.isArray(body.turns) ? body.turns : [];
  const members = Array.isArray(body.members) ? body.members : [];
  if (turns.length === 0) {
    return sendJson(res, 400, { error: 'No dialogue turns provided.' });
  }

  const voiceBySpeaker = new Map(members.map((m) => [m.name, m.voice || 'Charon']));
  const silenceGap = (sampleRate) => Buffer.alloc(Math.round(sampleRate * 0.35) * 2); // 350ms pause

  const turnResults = [];
  const pcmChunks = [];
  let sampleRate = 24000;

  for (let i = 0; i < turns.length; i += 1) {
    const turn = turns[i];
    const voice = voiceBySpeaker.get(turn.speaker) || (i % 2 === 0 ? 'Charon' : 'Kore');
    const out = await synthesizeTurnPcm({
      apiKey,
      text: turn.text,
      voiceName: voice,
      emotion: turn.emotion,
    });
    sampleRate = out.sampleRate;
    const durationSec = Number((out.pcm.length / (sampleRate * 2)).toFixed(2));
    pcmChunks.push(out.pcm);
    if (i < turns.length - 1) pcmChunks.push(silenceGap(sampleRate));
    turnResults.push({
      index: i,
      speaker: turn.speaker,
      voice,
      durationSec,
      audioBase64: pcmToWav(out.pcm, sampleRate).toString('base64'),
    });
  }

  const combinedWav = pcmToWav(Buffer.concat(pcmChunks), sampleRate);
  return sendJson(res, 200, {
    model: TTS_MODEL,
    sampleRate,
    mimeType: 'audio/wav',
    audioBase64: combinedWav.toString('base64'),
    turns: turnResults,
  });
}

async function handleExportMp4(req, res) {
  const hasFfmpeg = await checkFfmpeg();
  if (!hasFfmpeg) {
    return sendJson(res, 501, {
      error: 'FFmpeg is not installed in this environment. Install ffmpeg (e.g. sudo apt-get install -y ffmpeg) to assemble MP4 videos.',
    });
  }

  const body = await readJsonBody(req);
  const clips = Array.isArray(body.clips) ? body.clips : []; // [{ name, dataBase64 }]
  const audioBase64 = body.audioBase64 || '';
  const srtContent = body.srtContent || '';

  if (clips.length === 0) {
    return sendJson(res, 400, { error: 'Please upload at least one MP4 video clip to assemble.' });
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'frameflow-mp4-'));
  try {
    const listLines = [];
    for (let i = 0; i < clips.length; i += 1) {
      const clipPath = path.join(tmpDir, `clip_${i}.mp4`);
      const normPath = path.join(tmpDir, `norm_${i}.mp4`);
      fs.writeFileSync(clipPath, Buffer.from(clips[i].dataBase64, 'base64'));
      // Normalize resolution/fps/codec so any combination of Veo / HeyGen / Dreamina clips concat cleanly
      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        clipPath,
        '-vf',
        'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p',
        '-an',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '23',
        normPath,
      ]);
      listLines.push(`file '${normPath.replace(/'/g, "'\\''")}'`);
    }

    const listFile = path.join(tmpDir, 'clips.txt');
    fs.writeFileSync(listFile, listLines.join('\n'), 'utf8');

    const concatPath = path.join(tmpDir, 'concat.mp4');
    await execFileAsync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', concatPath]);

    const finalPath = path.join(tmpDir, 'final.mp4');
    const args = ['-y', '-i', concatPath];
    let hasAudio = false;
    if (audioBase64) {
      const wavPath = path.join(tmpDir, 'voiceover.wav');
      fs.writeFileSync(wavPath, Buffer.from(audioBase64, 'base64'));
      args.push('-i', wavPath);
      hasAudio = true;
    }
    if (srtContent.trim()) {
      const srtPath = path.join(tmpDir, 'captions.srt');
      fs.writeFileSync(srtPath, srtContent, 'utf8');
      args.push('-vf', `subtitles=${srtPath.replace(/:/g, '\\:')}`);
    }
    if (hasAudio) {
      args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
    }
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-movflags', '+faststart', finalPath);

    await execFileAsync('ffmpeg', args);
    const finalBuf = fs.readFileSync(finalPath);
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Disposition': 'attachment; filename="frameflow-conversation.mp4"',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(finalBuf);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-Gemini-Api-Key',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    res.end();
    return;
  }

  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (req.method === 'GET' && urlPath === '/api/health') {
      const ffmpeg = await checkFfmpeg();
      return sendJson(res, 200, {
        ok: true,
        hasEnvKey: Boolean(process.env.GEMINI_API_KEY),
        hasKey: Boolean(getApiKey(req)),
        ffmpeg,
        textModel: TEXT_MODEL,
        ttsModel: TTS_MODEL,
      });
    }
    if (req.method === 'POST' && urlPath === '/api/generate-conversation') {
      return await handleGenerateConversation(req, res);
    }
    if (req.method === 'POST' && urlPath === '/api/generate-speech') {
      return await handleGenerateSpeech(req, res);
    }
    if (req.method === 'POST' && urlPath === '/api/export-mp4') {
      return await handleExportMp4(req, res);
    }
    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[FrameFlow API Error]', err);
    return sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`FrameFlow AI backend running on http://localhost:${PORT}`);
  console.log(`  Gemini API key (.env): ${process.env.GEMINI_API_KEY ? 'configured' : 'not set (enter in UI or .env)'}`);
});
