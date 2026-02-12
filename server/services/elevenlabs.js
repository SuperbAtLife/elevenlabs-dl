const axios = require('axios');

const API_BASE = 'https://api.elevenlabs.io/v1';

/**
 * Prepend a 44-byte RIFF/WAV header to raw S16LE PCM data.
 */
function wrapPcmInWav(pcmBuffer, sampleRate = 44100, numChannels = 1, bitsPerSample = 16) {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Call the ElevenLabs TTS API and return audio bytes.
 * @param {string} text - Text to convert to speech
 * @param {"mp3"|"wav"} format - Desired output format
 * @returns {Promise<Buffer>} Audio data
 */
async function generateSpeech(text, format) {
  const voiceId = process.env.ELEVENLABS_VOICE_ID;
  const apiKey = process.env.ELEVENLABS_API_KEY;

  if (!voiceId || !apiKey) {
    throw new Error('ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID must be set');
  }

  const outputFormat = format === 'wav' ? 'pcm_44100' : 'mp3_44100_128';

  const response = await axios.post(
    `${API_BASE}/text-to-speech/${voiceId}`,
    {
      text,
      model_id: 'eleven_multilingual_v2',
    },
    {
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/octet-stream',
      },
      params: { output_format: outputFormat },
      responseType: 'arraybuffer',
    }
  );

  const audioBuffer = Buffer.from(response.data);

  if (format === 'wav') {
    return wrapPcmInWav(audioBuffer);
  }

  return audioBuffer;
}

module.exports = { generateSpeech };
