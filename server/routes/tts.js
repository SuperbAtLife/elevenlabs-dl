const express = require('express');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { generateSpeech } = require('../services/elevenlabs');
const db = require('../db/database');
const logger = require('../utils/logger');

const router = express.Router();

const AUDIO_DIR = path.join(__dirname, '..', 'audio');

// POST /api/tts/generate
router.post('/generate', async (req, res) => {
  try {
    const { text, outputFormat } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }

    if (text.length > 5000) {
      return res.status(400).json({ error: 'Text must be under 5000 characters' });
    }

    const format = outputFormat === 'wav' ? 'wav' : 'mp3';
    const id = uuidv4();
    const filename = `${id}.${format}`;
    const filePath = path.join(AUDIO_DIR, filename);

    logger.info(`Generating ${format} for "${text.trim().substring(0, 50)}..." (${text.trim().length} chars)`);

    const audioBuffer = await generateSpeech(text.trim(), format);
    fs.writeFileSync(filePath, audioBuffer);

    logger.info(`Generated ${filename} (${audioBuffer.length} bytes)`);

    const entry = {
      id,
      text: text.trim(),
      format,
      filename,
      url: `/audio/${filename}`,
      createdAt: new Date().toISOString(),
    };

    db.insertEntry(entry);

    res.json(entry);
  } catch (err) {
    logger.error('Generate failed', {
      error: err.message,
      status: err.response?.status,
      apiMessage: err.response?.data
        ? Buffer.from(err.response.data).toString('utf-8').substring(0, 200)
        : undefined,
    });

    if (err.response) {
      return res.status(502).json({
        error: `ElevenLabs API error: ${err.response.status} - ${err.response.statusText}`,
      });
    }
    res.status(500).json({ error: err.message });
  }
});

// GET /api/tts/history
router.get('/history', (req, res) => {
  try {
    const entries = db.getAllEntries();
    res.json(entries);
  } catch (err) {
    logger.error('History fetch failed', { error: err.message });
    res.status(500).json({ error: 'Failed to load history' });
  }
});

// DELETE /api/tts/history/:id
router.delete('/history/:id', (req, res) => {
  try {
    const entry = db.getEntryById(req.params.id);
    if (!entry) {
      return res.status(404).json({ error: 'Entry not found' });
    }

    const filePath = path.join(AUDIO_DIR, entry.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    db.deleteEntry(req.params.id);
    logger.info(`Deleted entry ${req.params.id}`);
    res.status(204).send();
  } catch (err) {
    logger.error('Delete failed', { error: err.message, id: req.params.id });
    res.status(500).json({ error: 'Failed to delete entry' });
  }
});

module.exports = router;
