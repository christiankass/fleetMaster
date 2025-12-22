#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BUILD_PATH = path.join(__dirname, 'build');
const INDEX_PATH = path.join(BUILD_PATH, 'index.html');
const CHECK_INTERVAL = 30000; // Vérifier toutes les 30 secondes

console.log('🐕 FacturApp Build Watchdog démarré');
console.log(`📂 Surveillance: ${INDEX_PATH}`);

function ensureBuild() {
  if (!fs.existsSync(INDEX_PATH)) {
    console.log('⚠️  Build manquant détecté! Reconstruction...');
    try {
      execSync('npm run build', { 
        cwd: __dirname, 
        stdio: 'inherit',
        env: { 
          ...process.env, 
          REACT_APP_BACKEND_URL: 'https://invoice-manager-236.preview.emergentagent.com'
        }
      });
      console.log('✅ Build reconstruit par le watchdog');
    } catch (error) {
      console.error('❌ Erreur watchdog:', error.message);
      
      // Créer un fallback basique
      if (!fs.existsSync(BUILD_PATH)) {
        fs.mkdirSync(BUILD_PATH, { recursive: true });
      }
      
      const fallbackHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>FacturApp - Service en reconstruction</title>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .container { max-width: 500px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .spinner { border: 4px solid #f3f3f3; border-top: 4px solid #3498db; border-radius: 50%; width: 40px; height: 40px; animation: spin 2s linear infinite; margin: 20px auto; }
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🔄 FacturApp en cours de reconstruction</h1>
            <div class="spinner"></div>
            <p>Le service est temporairement en cours de reconstruction.</p>
            <p>Rafraîchissement automatique dans <span id="countdown">15</span> secondes...</p>
          </div>
          <script>
            let count = 15;
            const countdown = setInterval(() => {
              document.getElementById('countdown').textContent = --count;
              if (count <= 0) {
                clearInterval(countdown);
                window.location.reload();
              }
            }, 1000);
          </script>
        </body>
        </html>
      `;
      
      fs.writeFileSync(INDEX_PATH, fallbackHtml);
      console.log('🆘 HTML de fallback créé par watchdog');
    }
  } else {
    console.log('✅ Build OK');
  }
}

// Vérification initiale
ensureBuild();

// Surveillance continue
setInterval(() => {
  console.log('🔍 Vérification build...', new Date().toLocaleTimeString());
  ensureBuild();
}, CHECK_INTERVAL);

console.log(`⏰ Surveillance active - vérification toutes les ${CHECK_INTERVAL/1000}s`);