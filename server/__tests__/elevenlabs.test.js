jest.mock('axios');

beforeEach(() => {
  process.env.ELEVENLABS_API_KEY = 'test-key';
  process.env.ELEVENLABS_VOICE_ID = 'test-voice';
  jest.resetModules();
});

test('generateSpeech calls ElevenLabs API with correct params for mp3', async () => {
  const axios = require('axios');
  const fakeMp3 = Buffer.from('fake-mp3-data');
  axios.post.mockResolvedValue({ data: fakeMp3 });

  const { generateSpeech } = require('../services/elevenlabs');
  const result = await generateSpeech('Hello', 'mp3');

  expect(axios.post).toHaveBeenCalledWith(
    'https://api.elevenlabs.io/v1/text-to-speech/test-voice',
    { text: 'Hello', model_id: 'eleven_multilingual_v2' },
    expect.objectContaining({
      headers: expect.objectContaining({ 'xi-api-key': 'test-key' }),
      params: { output_format: 'mp3_44100_128' },
      responseType: 'arraybuffer',
    })
  );

  expect(Buffer.isBuffer(result)).toBe(true);
});

test('generateSpeech wraps PCM in WAV header for wav format', async () => {
  const axios = require('axios');
  const fakePcm = Buffer.alloc(100, 0x42);
  axios.post.mockResolvedValue({ data: fakePcm });

  const { generateSpeech } = require('../services/elevenlabs');
  const result = await generateSpeech('Hello', 'wav');

  // WAV header is 44 bytes
  expect(result.length).toBe(44 + 100);

  // Check RIFF header
  expect(result.toString('ascii', 0, 4)).toBe('RIFF');
  expect(result.toString('ascii', 8, 12)).toBe('WAVE');
  expect(result.toString('ascii', 12, 16)).toBe('fmt ');
  expect(result.toString('ascii', 36, 40)).toBe('data');

  // Check that the API was called with pcm format
  expect(axios.post).toHaveBeenCalledWith(
    expect.any(String),
    expect.any(Object),
    expect.objectContaining({
      params: { output_format: 'pcm_44100' },
    })
  );
});

test('generateSpeech throws when env vars are missing', async () => {
  delete process.env.ELEVENLABS_API_KEY;
  delete process.env.ELEVENLABS_VOICE_ID;

  const { generateSpeech } = require('../services/elevenlabs');

  await expect(generateSpeech('Hello', 'mp3')).rejects.toThrow(/must be set/);
});
