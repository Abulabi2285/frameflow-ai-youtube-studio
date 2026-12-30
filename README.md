# FrameFlow — AI YouTube Studio

Full-stack AI-powered YouTube Studio with:
- **AI Video Hub (Real Providers)** — integrated API generation + status polling + free web plan launchers for **HeyGen** (talking AI people), **Google Flow / Veo 3.1 Lite**, **Hailuo AI (MiniMax) / Dreamina**, and **Wan 2.2** (local open-weight GPU server via `WAN_SERVER_URL`).
- **Multi-Speaker Studio (Real AI)** — generate natural multi-member conversations with **Google Gemini API** and realistic multi-voice `.wav` audio with **Gemini TTS** (different voice per speaker), plus copy-ready photorealistic video prompts for **Google Flow (Veo 3.1 Lite)**, **HeyGen**, or **Dreamina**, and **FFmpeg** `.mp4` assembly.
- **Complete Studio Pipeline** — AI Dashboard, Project Management, Idea Generator, Trend Discovery, Research Assistant, Script Writer, Storyboard Creator, Image Generator, Video Generator, Voiceover Studio, Subtitle Generator (`.srt`/`.vtt`), Multi-track Video Editor (`.webm` export), Thumbnail Creator (`1280×720` PNG), SEO Assistant, Publishing Queue, Analytics, and global AI Content Assistant.

## Quick Start (GitHub Codespaces or Local)

1. Install dependencies:
   ```bash
   npm install
   ```
2. *(Optional but recommended for real AI conversations & realistic voices)* Add your free **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey):
   ```bash
   cp .env.example .env
   # Edit .env and set GEMINI_API_KEY=...
   ```
   *(You can also click the ⚙️ **Settings** icon in the top bar and paste your key locally for the browser session — it is never committed to GitHub.)*
3. Run **both frontend + backend** together:
   ```bash
   npm run dev:full
   ```
   Open port **5173** in your browser.

## Using FreeLLMAPI (87 Free Providers Behind One Key)
FrameFlow supports [tashfeenahmed/freellmapi](https://github.com/tashfeenahmed/freellmapi) for automatic smart routing & 429 failover across 87 free providers (`/v1/chat/completions` & `/v1/videos/generations`).

1. Run FreeLLMAPI locally (via Docker or `git clone`), mapping it to port `3005` so it doesn't conflict with FrameFlow's backend on `3001`:
   ```bash
   curl -fsSL https://freellmapi.co/install.sh | bash
   ```
2. Open the FreeLLMAPI dashboard, add your free provider keys, and copy your unified `freellmapi-...` key.
3. Paste the FreeLLMAPI URL (e.g. `http://localhost:3005/v1`) and unified key in FrameFlow's ⚙️ **API Settings** (or in `.env`).

## Optional: FFmpeg for Real MP4 Assembly
To stitch uploaded `.mp4` clips + Gemini TTS `.wav` audio + subtitles into one downloadable `.mp4`:
```bash
sudo apt-get update && sudo apt-get install -y ffmpeg
```

## Available Scripts
- `npm run dev:full` — Starts both the Node.js backend (`:3001`) and Vite frontend (`:5173`)
- `npm run dev` — Starts only the Vite frontend
- `npm run server` — Starts only the Node.js backend
- `npm run build` — Builds the production bundle in `dist/`
