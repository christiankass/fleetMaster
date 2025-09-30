// Script pour désactiver définitivement l'overlay webpack
const fs = require('fs');
const path = require('path');

// Trouver et modifier le fichier webpack dev server
const nodeModulesPath = path.join(__dirname, 'node_modules');
const webpackDevServerPath = path.join(nodeModulesPath, 'webpack-dev-server');

// Chemins possibles pour les fichiers overlay
const overlayPaths = [
  path.join(webpackDevServerPath, 'client', 'overlay.js'),
  path.join(webpackDevServerPath, 'lib', 'utils', 'createDomain.js'),
  path.join(nodeModulesPath, '@pmmmwh', 'react-refresh-webpack-plugin', 'overlay', 'index.js'),
  path.join(nodeModulesPath, 'react-dev-utils', 'webpackHotDevClient.js'),
  path.join(nodeModulesPath, 'react-dev-utils', 'errorOverlayWebpackPlugin.js'),
];

overlayPaths.forEach(overlayPath => {
  if (fs.existsSync(overlayPath)) {
    try {
      let content = fs.readFileSync(overlayPath, 'utf8');
      
      // Remplacer le code d'overlay par une version qui ne fait rien
      const disabledOverlay = `
// Overlay désactivé pour éviter ResizeObserver errors
module.exports = function() { return null; };
if (typeof window !== 'undefined') {
  window.__webpack_overlay__ = false;
}
console.log('Webpack overlay désactivé : ${overlayPath}');
`;
      
      // Sauvegarder l'original et remplacer
      const backupPath = overlayPath + '.original';
      if (!fs.existsSync(backupPath)) {
        fs.writeFileSync(backupPath, content);
      }
      
      fs.writeFileSync(overlayPath, disabledOverlay);
      console.log(`✅ Overlay désactivé: ${overlayPath}`);
    } catch (error) {
      console.warn(`⚠️ Impossible de modifier: ${overlayPath} - ${error.message}`);
    }
  }
});

console.log('🎉 Désactivation complète des overlays webpack terminée');