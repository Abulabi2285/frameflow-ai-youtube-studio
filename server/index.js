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
const TEXT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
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
    'Access-Control-Allow-Headers': 'Content-Type, X-Gemini-Api-Key, X-Heygen-Api-Key, X-Minimax-Api-Key, X-Wan-Server-Url, X-Freellm-Url, X-Freellm-Key',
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

function getHeaderOrEnv(req, headerName, envName) {
  const val = req.headers[headerName];
  if (typeof val === 'string' && val.trim()) return val.trim();
  return (process.env[envName] || '').trim();
}

const VEO_MODEL = process.env.VEO_MODEL || 'gemini-omni-1.2-flash';
const MINIMAX_MODEL = process.env.MINIMAX_MODEL || 'MiniMax-Hailuo-02';

function getFreeLlmConfig(req) {
  const rawUrl = getHeaderOrEnv(req, 'x-freellm-url', 'FREELLMAPI_URL');
  const key = getHeaderOrEnv(req, 'x-freellm-key', 'FREELLMAPI_KEY');
  const baseUrl = rawUrl ? rawUrl.replace(/\/+$/, '').replace(/\/v1$/i, '') + '/v1' : '';
  return { baseUrl, key, ready: Boolean(baseUrl && key) };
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
  const body = await readJsonBody(req);
  const apiKey = getApiKey(req);
  const freeLlm = getFreeLlmConfig(req);
  const requestedProvider = String(body.provider || 'auto').toLowerCase();
  const useFreeLlm = requestedProvider === 'freellmapi' || (requestedProvider === 'auto' && !apiKey && freeLlm.ready);

  if (!useFreeLlm && !apiKey) {
    return sendJson(res, 400, {
      error: 'Missing API key. Add GEMINI_API_KEY or configure FreeLLMAPI (URL + unified key) in API Settings or .env.',
    });
  }
  if (useFreeLlm && !freeLlm.ready) {
    return sendJson(res, 400, {
      error: 'FreeLLMAPI is not configured. Add FREELLMAPI_URL (e.g. http://localhost:3005/v1) and FREELLMAPI_KEY in API Settings or .env.',
    });
  }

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

  if (useFreeLlm) {
    const llmRes = await fetch(`${freeLlm.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freeLlm.key}`,
      },
      body: JSON.stringify({
        model: process.env.FREELLMAPI_MODEL || 'auto',
        temperature: 0.85,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Return ONLY valid JSON matching the requested schema.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    const text = await llmRes.text();
    if (!llmRes.ok) {
      return sendJson(res, llmRes.status, {
        error: `FreeLLMAPI error (${llmRes.status}): ${text.slice(0, 400)}`,
      });
    }
    const data = JSON.parse(text);
    const rawContent = data?.choices?.[0]?.message?.content || '';
    const cleaned = rawContent.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    try {
      const parsed = JSON.parse(cleaned);
      return sendJson(res, 200, {
        model: `FreeLLMAPI (${data.model || 'auto'})`,
        ...parsed,
      });
    } catch {
      return sendJson(res, 502, {
        error: 'FreeLLMAPI returned non-JSON output. Try generating again.',
        raw: rawContent.slice(0, 500),
      });
    }
  }

  const callGemini = async (model) => {
    const url = `${GEMINI_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    return fetch(url, {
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
  };

  let apiRes = await callGemini(TEXT_MODEL);
  if (apiRes.status === 503 || apiRes.status === 429) {
    await new Promise((r) => setTimeout(r, 1200));
    apiRes = await callGemini(TEXT_MODEL);
  }

  // Automatic failover to FreeLLMAPI if Gemini is overloaded/rate-limited and FreeLLMAPI is configured
  if (!apiRes.ok && (apiRes.status === 503 || apiRes.status === 429) && freeLlm.ready) {
    const llmRes = await fetch(`${freeLlm.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freeLlm.key}`,
      },
      body: JSON.stringify({
        model: process.env.FREELLMAPI_MODEL || 'auto',
        temperature: 0.85,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Return ONLY valid JSON matching the requested schema.' },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (llmRes.ok) {
      const llmData = await llmRes.json();
      const rawContent = llmData?.choices?.[0]?.message?.content || '';
      const cleaned = rawContent.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      try {
        const parsed = JSON.parse(cleaned);
        return sendJson(res, 200, {
          model: `FreeLLMAPI fallback (${llmData.model || 'auto'})`,
          ...parsed,
        });
      } catch {
        // fall through to Gemini error
      }
    }
  }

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

async function handleVideoGenerate(req, res) {
  const body = await readJsonBody(req);
  const provider = String(body.provider || 'veo').toLowerCase();
  const prompt = String(body.prompt || '').trim();
  const scriptText = String(body.scriptText || prompt).trim();
  const aspectRatio = body.aspectRatio === '9:16' ? '9:16' : '16:9';

  if (!prompt && !scriptText) {
    return sendJson(res, 400, { error: 'Please provide a video prompt or spoken script.' });
  }

  // 0. FreeLLMAPI unified /v1/videos/generations router (87 free providers, auto failover)
  if (provider === 'freellmapi') {
    const freeLlm = getFreeLlmConfig(req);
    if (!freeLlm.ready) {
      return sendJson(res, 400, {
        error: 'FreeLLMAPI is not configured. Add FREELLMAPI_URL (e.g. http://localhost:3005/v1) and FREELLMAPI_KEY in API Settings or .env.',
      });
    }
    const apiRes = await fetch(`${freeLlm.baseUrl}/videos/generations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freeLlm.key}`,
      },
      body: JSON.stringify({
        model: process.env.FREELLMAPI_VIDEO_MODEL || 'auto',
        prompt,
        aspect_ratio: aspectRatio,
      }),
    });
    const text = await apiRes.text();
    if (!apiRes.ok) {
      return sendJson(res, apiRes.status, {
        error: `FreeLLMAPI Video error (${apiRes.status}): ${text.slice(0, 400)}`,
      });
    }
    const data = JSON.parse(text);
    const videoUrl = data?.data?.[0]?.url || data?.video_url || data?.url || '';
    const b64 = data?.data?.[0]?.b64_json || '';
    return sendJson(res, 200, {
      provider: 'freellmapi',
      jobId: data?.id || 'freellmapi-video',
      status: videoUrl || b64 ? 'completed' : 'failed',
      videoUrl: videoUrl || (b64 ? `data:video/mp4;base64,${b64}` : ''),
      error: videoUrl || b64 ? '' : 'FreeLLMAPI returned no video URL.',
    });
  }

  // 1. Google Gemini Omni Flash Video (replaces retired Veo preview models on Gemini API)
  if (provider === 'veo') {
    const apiKey = getApiKey(req);
    if (!apiKey) {
      return sendJson(res, 400, { error: 'Missing GEMINI_API_KEY. Add it in API Settings or .env (or use Google Flow daily free credits).' });
    }
    const url = 'https://generativelanguage.googleapis.com/v1beta/interactions';
    const apiRes = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: VEO_MODEL,
        input: [{ type: 'text', text: prompt }],
        response_format: {
          type: 'video',
          duration: '6s',
          resolution: '720p',
          aspect_ratio: aspectRatio,
        },
      }),
    });
    const text = await apiRes.text();
    if (!apiRes.ok) {
      return sendJson(res, apiRes.status, {
        error: `Google Video API error (${apiRes.status}) using ${VEO_MODEL}: ${text.slice(0, 350)}. (You can also use Google Flow daily free credits and upload the .mp4.)`,
      });
    }
    const data = JSON.parse(text);
    // Extract inline base64 MP4 from Interactions API steps response
    let videoBase64 = '';
    const steps = Array.isArray(data?.steps) ? data.steps : [];
    for (const step of steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        const vidItem = step.content.find((c) => c?.type === 'video' && c?.data);
        if (vidItem) {
          videoBase64 = vidItem.data;
          break;
        }
      }
    }
    if (!videoBase64 && Array.isArray(data?.outputs)) {
      const vidItem = data.outputs.find((o) => o?.type === 'video' && o?.data);
      if (vidItem) videoBase64 = vidItem.data;
    }
    if (!videoBase64) {
      return sendJson(res, 502, {
        error: 'Google Video API responded without inline video data.',
        details: text.slice(0, 400),
      });
    }
    return sendJson(res, 200, {
      provider: 'veo',
      jobId: data.id || 'omni-inline',
      status: 'completed',
      videoUrl: `data:video/mp4;base64,${videoBase64}`,
    });
  }

  // 2. HeyGen v3 API (talking AI people / avatars)
  if (provider === 'heygen') {
    const heygenKey = getHeaderOrEnv(req, 'x-heygen-api-key', 'HEYGEN_API_KEY');
    if (!heygenKey) {
      return sendJson(res, 400, { error: 'Missing HEYGEN_API_KEY. Add it in API Settings or .env.' });
    }
    const avatarId = String(body.avatarId || process.env.HEYGEN_AVATAR_ID || 'Daisy-inskirt-20220818').trim();
    const voiceId = String(body.voiceId || process.env.HEYGEN_VOICE_ID || '').trim();

    const payload = {
      type: 'avatar',
      avatar_id: avatarId,
      script: scriptText,
      aspect_ratio: aspectRatio,
      resolution: '720p',
      output_format: 'mp4',
    };
    if (voiceId) payload.voice_id = voiceId;

    const apiRes = await fetch('https://api.heygen.com/v3/videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': heygenKey,
      },
      body: JSON.stringify(payload),
    });
    const text = await apiRes.text();
    if (!apiRes.ok) {
      return sendJson(res, apiRes.status, {
        error: `HeyGen API error (${apiRes.status}): ${text.slice(0, 400)}`,
      });
    }
    const data = JSON.parse(text);
    return sendJson(res, 200, {
      provider: 'heygen',
      jobId: data?.data?.video_id || '',
      status: data?.data?.status === 'completed' ? 'completed' : 'processing',
    });
  }

  // 3. MiniMax / Hailuo AI (expressive human motion)
  if (provider === 'minimax') {
    const minimaxKey = getHeaderOrEnv(req, 'x-minimax-api-key', 'MINIMAX_API_KEY');
    if (!minimaxKey) {
      return sendJson(res, 400, { error: 'Missing MINIMAX_API_KEY. Add it in API Settings or .env.' });
    }
    const apiRes = await fetch('https://api.minimax.io/v1/video_generation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${minimaxKey}`,
      },
      body: JSON.stringify({
        model: MINIMAX_MODEL,
        prompt,
        duration: 6,
      }),
    });
    const text = await apiRes.text();
    if (!apiRes.ok) {
      return sendJson(res, apiRes.status, {
        error: `Hailuo / MiniMax API error (${apiRes.status}): ${text.slice(0, 400)}`,
      });
    }
    const data = JSON.parse(text);
    const baseCode = data?.base_resp?.status_code;
    const baseMsg = data?.base_resp?.status_msg;
    if ((typeof baseCode === 'number' && baseCode !== 0) || !data?.task_id) {
      return sendJson(res, 400, {
        error: `Hailuo / MiniMax error${baseCode ? ` (${baseCode})` : ''}: ${baseMsg || text.slice(0, 350)}`,
      });
    }
    return sendJson(res, 200, {
      provider: 'minimax',
      jobId: data.task_id,
      status: 'processing',
    });
  }

  // 4. Wan 2.2 Local Open-Weight GPU Server
  if (provider === 'wan') {
    const wanUrl = getHeaderOrEnv(req, 'x-wan-server-url', 'WAN_SERVER_URL').replace(/\/$/, '');
    if (!wanUrl) {
      return sendJson(res, 400, { error: 'Missing WAN_SERVER_URL. Point it to your local Wan 2.2 GPU server (e.g. http://localhost:8000).' });
    }
    const apiRes = await fetch(`${wanUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, aspectRatio }),
    });
    const text = await apiRes.text();
    if (!apiRes.ok) {
      return sendJson(res, apiRes.status, {
        error: `Wan 2.2 local server error (${apiRes.status}): ${text.slice(0, 350)}`,
      });
    }
    const data = JSON.parse(text);
    return sendJson(res, 200, {
      provider: 'wan',
      jobId: data.jobId || 'local',
      status: data.videoUrl ? 'completed' : data.status || 'processing',
      videoUrl: data.videoUrl || '',
    });
  }

  return sendJson(res, 400, { error: `Unknown video provider: ${provider}` });
}

async function handleVideoStatus(req, res, searchParams) {
  const provider = String(searchParams.get('provider') || '').toLowerCase();
  const jobId = String(searchParams.get('jobId') || '').trim();
  if (!provider || !jobId) {
    return sendJson(res, 400, { error: 'Missing provider or jobId parameter.' });
  }

  if (provider === 'veo') {
    const apiKey = getApiKey(req);
    const url = `https://generativelanguage.googleapis.com/v1beta/${jobId}?key=${encodeURIComponent(apiKey)}`;
    const apiRes = await fetch(url);
    const data = await apiRes.json();
    if (!apiRes.ok) return sendJson(res, apiRes.status, { error: data?.error?.message || 'Veo status check failed' });
    const uri = data?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri || '';
    const videoUrl = uri && apiKey ? `${uri}${uri.includes('?') ? '&' : '?'}key=${encodeURIComponent(apiKey)}` : uri;
    return sendJson(res, 200, {
      provider: 'veo',
      jobId,
      status: data.done ? (videoUrl ? 'completed' : 'failed') : 'processing',
      videoUrl,
      error: data?.error?.message || '',
    });
  }

  if (provider === 'heygen') {
    const heygenKey = getHeaderOrEnv(req, 'x-heygen-api-key', 'HEYGEN_API_KEY');
    const apiRes = await fetch(`https://api.heygen.com/v3/videos/${encodeURIComponent(jobId)}`, {
      headers: { 'x-api-key': heygenKey },
    });
    const data = await apiRes.json();
    const st = data?.data?.status;
    return sendJson(res, 200, {
      provider: 'heygen',
      jobId,
      status: st === 'completed' ? 'completed' : st === 'failed' || st === 'cancelled' ? 'failed' : 'processing',
      videoUrl: data?.data?.video_url || '',
      error: data?.data?.failure_message || data?.data?.error?.message || '',
    });
  }

  if (provider === 'minimax') {
    const minimaxKey = getHeaderOrEnv(req, 'x-minimax-api-key', 'MINIMAX_API_KEY');
    const apiRes = await fetch(`https://api.minimax.io/v1/query/video_generation?task_id=${encodeURIComponent(jobId)}`, {
      headers: { Authorization: `Bearer ${minimaxKey}` },
    });
    const data = await apiRes.json();
    const baseCode = data?.base_resp?.status_code;
    const baseMsg = data?.base_resp?.status_msg;
    if (typeof baseCode === 'number' && baseCode !== 0) {
      return sendJson(res, 200, {
        provider: 'minimax',
        jobId,
        status: 'failed',
        videoUrl: '',
        error: `Hailuo / MiniMax status error (${baseCode}): ${baseMsg || 'Unknown error'}`,
      });
    }
    const st = String(data?.status || '').toLowerCase();
    let videoUrl = '';
    if (st === 'success' && data?.file_id) {
      const fileRes = await fetch(`https://api.minimax.io/v1/files/retrieve?file_id=${encodeURIComponent(data.file_id)}`, {
        headers: { Authorization: `Bearer ${minimaxKey}` },
      });
      const fileData = await fileRes.json().catch(() => ({}));
      videoUrl = fileData?.file?.download_url || '';
      if (!videoUrl) {
        return sendJson(res, 200, {
          provider: 'minimax',
          jobId,
          status: 'failed',
          videoUrl: '',
          error: `MiniMax finished but returned no download_url (file_id: ${data.file_id}).`,
        });
      }
    }
    return sendJson(res, 200, {
      provider: 'minimax',
      jobId,
      rawStatus: data?.status || 'Unknown',
      status: st === 'success' ? 'completed' : st === 'fail' ? 'failed' : 'processing',
      videoUrl,
      error: st === 'fail' ? baseMsg || 'MiniMax video generation failed.' : '',
    });
  }

  return sendJson(res, 400, { error: `Status polling not needed for provider: ${provider}` });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-Gemini-Api-Key, X-Heygen-Api-Key, X-Minimax-Api-Key, X-Wan-Server-Url, X-Freellm-Url, X-Freellm-Key',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    res.end();
    return;
  }

  try {
    const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const urlPath = parsedUrl.pathname;
    if (req.method === 'GET' && urlPath === '/') {
      return sendJson(res, 200, {
        name: 'FrameFlow AI YouTube Studio Backend',
        status: 'online',
        message: 'This is the API server (port 3001). Open port 5173 for the FrameFlow web UI.',
        endpoints: [
          'GET  /api/health',
          'POST /api/generate-conversation',
          'POST /api/generate-speech',
          'POST /api/video/generate',
          'GET  /api/video/status?provider=...&jobId=...',
          'POST /api/export-mp4',
        ],
      });
    }
    if (req.method === 'GET' && urlPath === '/api/health') {
      const ffmpeg = await checkFfmpeg();
      const freeLlm = getFreeLlmConfig(req);
      return sendJson(res, 200, {
        ok: true,
        hasEnvKey: Boolean(process.env.GEMINI_API_KEY),
        hasKey: Boolean(getApiKey(req)),
        providers: {
          freellmapi: freeLlm.ready,
          gemini: Boolean(getApiKey(req)),
          veo: Boolean(getApiKey(req)),
          heygen: Boolean(getHeaderOrEnv(req, 'x-heygen-api-key', 'HEYGEN_API_KEY')),
          minimax: Boolean(getHeaderOrEnv(req, 'x-minimax-api-key', 'MINIMAX_API_KEY')),
          wan: Boolean(getHeaderOrEnv(req, 'x-wan-server-url', 'WAN_SERVER_URL')),
        },
        ffmpeg,
        textModel: TEXT_MODEL,
        ttsModel: TTS_MODEL,
        veoModel: VEO_MODEL,
      });
    }
    if (req.method === 'POST' && urlPath === '/api/generate-conversation') {
      return await handleGenerateConversation(req, res);
    }
    if (req.method === 'POST' && urlPath === '/api/generate-speech') {
      return await handleGenerateSpeech(req, res);
    }
    if (req.method === 'POST' && urlPath === '/api/video/generate') {
      return await handleVideoGenerate(req, res);
    }
    if (req.method === 'GET' && urlPath === '/api/video/status') {
      return await handleVideoStatus(req, res, parsedUrl.searchParams);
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
  console.log(`  Gemini/Veo key: ${process.env.GEMINI_API_KEY ? 'configured' : 'not set'}`);
  console.log(`  HeyGen key:     ${process.env.HEYGEN_API_KEY ? 'configured' : 'not set'}`);
  console.log(`  MiniMax key:    ${process.env.MINIMAX_API_KEY ? 'configured' : 'not set'}`);
  console.log(`  Wan 2.2 URL:    ${process.env.WAN_SERVER_URL ? process.env.WAN_SERVER_URL : 'not set'}`);
});
