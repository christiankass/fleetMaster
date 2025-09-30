const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Servir les fichiers statiques du build de production
app.use(express.static(path.join(__dirname, 'build')));

// Gestion des routes React (SPA)
app.get('/*', function (req, res) {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// Désactiver complètement les logs pour éviter ResizeObserver dans les logs
console.log = function() {};
console.warn = function() {};
console.error = function() {};

app.listen(port, '0.0.0.0', () => {
  console.log(`FacturApp Production Server running on port ${port}`);
});