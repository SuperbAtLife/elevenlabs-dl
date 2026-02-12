# ElevenLabs TTS

A Dockerized web application for converting text to speech using the [ElevenLabs API](https://elevenlabs.io/docs/api-reference/text-to-speech). Enter a phrase, generate audio in MP3 or WAV format, preview it in the browser, and download.

## Features

- Text-to-speech via ElevenLabs API
- MP3 and WAV output formats
- In-browser audio preview (HTML5 `<audio>`)
- Download generated audio files
- Persistent history of all generations (survives container restarts)
- Structured logging with daily rotation (winston)
- Security headers (helmet), rate limiting, graceful shutdown
- Health check endpoint (`GET /health`)
- Non-root Docker container with HEALTHCHECK

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- An [ElevenLabs](https://elevenlabs.io/) account with an API key and voice ID

## Quick Start

1. **Clone and configure:**

   ```bash
   git clone <repo-url> && cd elevenlabs-dl
   cp .env.example .env
   ```

   Edit `.env` with your real credentials:

   ```
   ELEVENLABS_API_KEY=your_api_key_here
   ELEVENLABS_VOICE_ID=your_voice_id_here
   ```

2. **Build and run:**

   ```bash
   docker-compose build
   docker-compose up
   ```

3. **Open** [http://localhost:3001](http://localhost:3001)

## Local Development (without Docker)

Requires Node.js 18+.

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..

# Create .env (see .env.example)
cp .env.example .env

# Start backend (port 3001)
npm run dev

# In a separate terminal, start frontend (port 3000, proxied to 3001)
cd client && npm start
```

## Running Tests

```bash
# Backend tests (17 tests — routes, database, ElevenLabs service)
npm test

# Frontend tests (10 tests — rendering, interactions, API integration)
npm run test:client

# All tests
npm run test:all
```

## Project Structure

```
├── server/
│   ├── index.js              # Express entry point
│   ├── routes/tts.js         # API routes (generate, history, delete)
│   ├── services/elevenlabs.js # ElevenLabs API client + WAV conversion
│   ├── utils/logger.js       # Winston logger (console + daily rotate files)
│   ├── db/database.js        # JSON file-based persistence
│   ├── audio/                # Generated audio files
│   └── __tests__/            # Backend tests
├── client/
│   └── src/
│       ├── App.js            # Main React component
│       ├── components/       # TextInput, AudioPlayer, History
│       └── api/tts.js        # API fetch helpers
├── Dockerfile                # Multi-stage build
├── docker-compose.yml        # Service + volume config
└── .env.example              # Environment variable template
```

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check (returns `{ status, uptime }`) |
| `POST` | `/api/tts/generate` | Generate speech from text. Body: `{ "text": "...", "outputFormat": "mp3" \| "wav" }`. Rate limited: 10 req/min. |
| `GET` | `/api/tts/history` | List all generated entries (newest first) |
| `DELETE` | `/api/tts/history/:id` | Delete a history entry and its audio file |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ELEVENLABS_API_KEY` | Yes | Your ElevenLabs API key |
| `ELEVENLABS_VOICE_ID` | Yes | The voice ID to use for generation |
| `PORT` | No | Server port (default: `3001`) |
| `DB_PATH` | No | Path to the JSON history file (default: `./data/history.json`) |
| `LOG_DIR` | No | Directory for log files (default: `./logs`) |
| `LOG_LEVEL` | No | Logging level: `error`, `warn`, `info`, `debug` (default: `info`) |

## Logging

Logs are written to both stdout and daily-rotated files:

- `logs/app-YYYY-MM-DD.log` — all requests and application events (kept 14 days)
- `logs/error-YYYY-MM-DD.log` — errors only (kept 30 days)

In Docker, logs are persisted to the `log-data` volume. View them with:

```bash
docker-compose exec app cat /app/logs/app-$(date +%Y-%m-%d).log
```

## Tech Stack

- **Backend:** Node.js, Express, Axios, Helmet, Winston
- **Frontend:** React
- **Persistence:** JSON file (Docker volume)
- **Container:** Docker with multi-stage build (non-root, healthcheck)
