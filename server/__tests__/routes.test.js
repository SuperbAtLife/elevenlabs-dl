const request = require('supertest');
const fs = require('fs');
const path = require('path');

const TEST_DB_PATH = path.join(__dirname, 'test-routes-history.json');
const AUDIO_DIR = path.join(__dirname, '..', 'audio');

// Mock the elevenlabs service before requiring the app
jest.mock('../services/elevenlabs', () => ({
  generateSpeech: jest.fn().mockResolvedValue(Buffer.from('fake-audio-data')),
}));

let app;

beforeEach(() => {
  process.env.DB_PATH = TEST_DB_PATH;
  process.env.ELEVENLABS_API_KEY = 'test-key';
  process.env.ELEVENLABS_VOICE_ID = 'test-voice';

  // Write a fresh empty DB file
  fs.writeFileSync(TEST_DB_PATH, JSON.stringify([], null, 2));

  // Clear require cache
  jest.resetModules();
  app = require('../index');
});

afterAll(() => {
  if (fs.existsSync(TEST_DB_PATH)) fs.unlinkSync(TEST_DB_PATH);
  // Clean up any test audio files
  const files = fs.readdirSync(AUDIO_DIR);
  files.forEach((f) => {
    if (f !== '.gitkeep') {
      try { fs.unlinkSync(path.join(AUDIO_DIR, f)); } catch {}
    }
  });
});

describe('POST /api/tts/generate', () => {
  test('returns 400 when text is missing', async () => {
    const res = await request(app)
      .post('/api/tts/generate')
      .send({ outputFormat: 'mp3' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/text is required/i);
  });

  test('returns 400 when text is empty', async () => {
    const res = await request(app)
      .post('/api/tts/generate')
      .send({ text: '   ', outputFormat: 'mp3' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/text is required/i);
  });

  test('returns 400 when text exceeds 5000 characters', async () => {
    const res = await request(app)
      .post('/api/tts/generate')
      .send({ text: 'a'.repeat(5001), outputFormat: 'mp3' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/5000/);
  });

  test('generates mp3 successfully', async () => {
    const res = await request(app)
      .post('/api/tts/generate')
      .send({ text: 'Hello test', outputFormat: 'mp3' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('url');
    expect(res.body.format).toBe('mp3');
    expect(res.body.text).toBe('Hello test');
    expect(res.body.filename).toMatch(/\.mp3$/);

    // Verify file was created
    const filePath = path.join(AUDIO_DIR, res.body.filename);
    expect(fs.existsSync(filePath)).toBe(true);

    // Cleanup
    fs.unlinkSync(filePath);
  });

  test('generates wav successfully', async () => {
    const res = await request(app)
      .post('/api/tts/generate')
      .send({ text: 'Hello wav', outputFormat: 'wav' });

    expect(res.status).toBe(200);
    expect(res.body.format).toBe('wav');
    expect(res.body.filename).toMatch(/\.wav$/);

    // Cleanup
    const filePath = path.join(AUDIO_DIR, res.body.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  });

  test('defaults to mp3 for invalid format', async () => {
    const res = await request(app)
      .post('/api/tts/generate')
      .send({ text: 'Hello', outputFormat: 'ogg' });

    expect(res.status).toBe(200);
    expect(res.body.format).toBe('mp3');

    const filePath = path.join(AUDIO_DIR, res.body.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  });
});

describe('GET /api/tts/history', () => {
  test('returns empty array when no history', async () => {
    const res = await request(app).get('/api/tts/history');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns entries after generation', async () => {
    await request(app)
      .post('/api/tts/generate')
      .send({ text: 'Entry one', outputFormat: 'mp3' });

    const res = await request(app).get('/api/tts/history');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].text).toBe('Entry one');

    // Cleanup
    const filePath = path.join(AUDIO_DIR, res.body[0].filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  });
});

describe('DELETE /api/tts/history/:id', () => {
  test('returns 404 for nonexistent id', async () => {
    const res = await request(app).delete('/api/tts/history/nonexistent');
    expect(res.status).toBe(404);
  });

  test('deletes an existing entry', async () => {
    const genRes = await request(app)
      .post('/api/tts/generate')
      .send({ text: 'Delete me', outputFormat: 'mp3' });

    const id = genRes.body.id;

    const delRes = await request(app).delete(`/api/tts/history/${id}`);
    expect(delRes.status).toBe(204);

    const histRes = await request(app).get('/api/tts/history');
    expect(histRes.body).toHaveLength(0);
  });
});
