const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 3000;

// Middleware pour servir les fichiers statiques
app.use(express.static(path.join(__dirname, 'build')));

// Health check endpoints - disponibles immédiatement
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'FacturApp Frontend',
    timestamp: new Date().toISOString()
  });
});

app.get('/readiness', (req, res) => {
  res.status(200).json({
    status: 'ready',
    message: 'Frontend service is ready to serve traffic'
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'build/index.html'));
});

// Route catch-all pour React Router - utilise un middleware
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'build/index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`FacturApp frontend server running on port ${port}`);
  console.log(`Health check available at http://localhost:${port}/health`);
});

module.exports = app;