const express = require('express');
const logsRouter = require('./routes/logs.js');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use(logsRouter);

app.listen(PORT, () => {
  console.log(`Log service running on port ${PORT}`);
});