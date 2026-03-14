const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../middleware/auth.js');
const { publishLog, consumeAllLogs } = require('../rabbitmq.js');

const router = express.Router();

router.post('/logs', requireAuth, async (req, res) => {
  try {
    const { level, message } = req.body;

    if (!level || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields: level and message' 
      });
    }

    const logEntry = {
      id: crypto.randomUUID(),
      level,
      message,
      userId: req.user.sub,
      timestamp: new Date().toISOString()
    };

    await publishLog(logEntry);
    res.status(201).json(logEntry);

  } catch (error) {
    console.error('Error in POST /logs:', error);
    res.status(500).json({ error: 'Failed to publish log' });
  }
});

router.get('/logs', requireAuth, async (req, res) => {
  try {
    const logs = await consumeAllLogs();
    res.status(200).json(logs);
  } catch (error) {
    console.error('Error in GET /logs:', error);
    res.status(500).json({ error: 'Failed to retrieve logs' });
  }
});

module.exports = router;