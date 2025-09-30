#!/bin/bash
echo "🔄 Passage en mode PRODUCTION pour éliminer les erreurs ResizeObserver webpack..."

# Arrêter le frontend dev
echo "⏹️ Arrêt du serveur de développement..."
sudo supervisorctl stop frontend

# Construire le frontend en production
echo "🏗️ Construction du build de production..."
cd /app/frontend
yarn build

# Lancer le serveur de production
echo "🚀 Démarrage du serveur de production..."
nohup node serve-production.js > /var/log/frontend-production.log 2>&1 &

echo "✅ Frontend en mode PRODUCTION démarré sur port 3000"
echo "📝 Logs disponibles dans /var/log/frontend-production.log"
echo "🎉 Plus d'erreurs ResizeObserver webpack !"

# Vérifier que le serveur fonctionne
sleep 3
if pgrep -f "serve-production.js" > /dev/null; then
    echo "✅ Serveur de production démarré avec succès"
    echo "🌐 Application disponible sur https://garage-manager-12.preview.emergentagent.com"
else
    echo "❌ Erreur démarrage serveur de production"
fi