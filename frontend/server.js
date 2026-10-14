const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { execSync } = require('child_process');
const app = express();
const port = process.env.PORT || 3000;

// Fonction pour vérifier et créer le build si nécessaire
function ensureBuildExists() {
  const buildPath = path.join(__dirname, 'build');
  const indexPath = path.join(buildPath, 'index.html');
  
  console.log('🔍 Vérification du build...');
  
  if (!fs.existsSync(indexPath)) {
    console.log('⚠️  Build manquant, reconstruction en cours...');
    try {
      // Exécuter le build
      execSync('npm run build', { 
        cwd: __dirname, 
        stdio: 'inherit',
        env: { ...process.env }
      });
      console.log('✅ Build reconstruit avec succès');
    } catch (error) {
      console.error('❌ Erreur lors du build:', error.message);
      // Créer un index.html basique en fallback
      if (!fs.existsSync(buildPath)) {
        fs.mkdirSync(buildPath, { recursive: true });
      }
      const fallbackHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>FacturApp - Service Temporaire</title>
          <meta charset="utf-8">
        </head>
        <body>
          <div style="text-align: center; padding: 50px;">
            <h1>🔄 Service en cours de reconstruction...</h1>
            <p>Veuillez rafraîchir la page dans quelques instants.</p>
            <script>
              setTimeout(() => window.location.reload(), 10000);
            </script>
          </div>
        </body>
        </html>
      `;
      fs.writeFileSync(indexPath, fallbackHtml);
      console.log('🆘 Fallback HTML créé');
    }
  } else {
    console.log('✅ Build trouvé et prêt');
  }
}

// Vérifier le build au démarrage
ensureBuildExists();

// Relais des appels /api vers le backend (ex. Docker : BACKEND_INTERNAL_URL=http://backend:8001)
if (process.env.BACKEND_INTERNAL_URL) {
  const target = new URL(process.env.BACKEND_INTERNAL_URL);
  app.use('/api', (req, res) => {
    const proxyReq = http.request({
      hostname: target.hostname,
      port: target.port,
      path: req.originalUrl,
      method: req.method,
      headers: { ...req.headers, host: target.host }
    }, (proxyRes) => {
      res.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(res);
    });
    proxyReq.on('error', () => {
      if (!res.headersSent) res.status(502).json({ detail: 'Backend injoignable' });
    });
    req.pipe(proxyReq);
  });
}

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
  const indexPath = path.join(__dirname, 'build/index.html');
  if (fs.existsSync(indexPath)) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.sendFile(indexPath);
  } else {
    console.log('⚠️  index.html manquant, tentative de reconstruction...');
    ensureBuildExists();
    res.status(503).send(`
      <html>
        <head><title>Service en reconstruction</title></head>
        <body style="text-align: center; padding: 50px;">
          <h1>🔄 Service en cours de reconstruction...</h1>
          <p>Veuillez rafraîchir la page dans 15 secondes.</p>
          <script>setTimeout(() => window.location.reload(), 15000);</script>
        </body>
      </html>
    `);
  }
});

app.use((req, res) => {
  const indexPath = path.join(__dirname, 'build/index.html');
  if (fs.existsSync(indexPath)) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    res.sendFile(indexPath);
  } else {
    res.status(503).send(`
      <html>
        <head><title>Service temporairement indisponible</title></head>
        <body style="text-align: center; padding: 50px;">
          <h1>🔄 Service en cours de reconstruction...</h1>
          <p>Veuillez rafraîchir la page dans quelques instants.</p>
          <script>setTimeout(() => window.location.reload(), 10000);</script>
        </body>
      </html>
    `);
  }
});

// HOST=127.0.0.1 derrière un proxy (IIS) ; 0.0.0.0 par défaut pour Docker
app.listen(port, process.env.HOST || '0.0.0.0', () => {
  console.log(`FacturApp frontend server running on port ${port}`);
  console.log(`Health check available at http://localhost:${port}/health`);
});

module.exports = app;