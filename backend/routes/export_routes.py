"""
Routes d'export pour FacturApp
Export de la base de données, du code source et de la documentation
"""
import json
import zipfile
import io
import os
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response, StreamingResponse

router = APIRouter(prefix="/api/export", tags=["export"])

def get_documentation_content():
    """Retourne le contenu de la documentation d'installation"""
    return f"""# FacturApp - Guide d'Installation

## 📋 Table des matières
1. [Prérequis](#prérequis)
2. [Installation de MongoDB](#installation-de-mongodb)
3. [Installation du Backend](#installation-du-backend)
4. [Installation du Frontend](#installation-du-frontend)
5. [Configuration](#configuration)
6. [Import des données](#import-des-données)
7. [Démarrage en production](#démarrage-en-production)
8. [Configuration Nginx](#configuration-nginx)
9. [Dépannage](#dépannage)

---

## 🔧 Prérequis

### Système
- **OS**: Ubuntu 20.04+ / Debian 11+ / CentOS 8+
- **RAM**: Minimum 2 GB
- **Disque**: Minimum 10 GB

### Logiciels requis
- **Python**: 3.9 ou supérieur
- **Node.js**: 18.x ou supérieur
- **MongoDB**: 5.0 ou supérieur
- **npm** ou **yarn**

### Vérifier les versions
```bash
python3 --version
node --version
npm --version
mongod --version
```

---

## 🍃 Installation de MongoDB

### Ubuntu/Debian
```bash
# Importer la clé GPG
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Ajouter le dépôt
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Installer
sudo apt-get update
sudo apt-get install -y mongodb-org

# Démarrer MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

### Vérifier que MongoDB fonctionne
```bash
mongosh --eval "db.runCommand({{ ping: 1 }})"
```

---

## ⚙️ Installation du Backend

### 1. Extraire les fichiers
```bash
unzip facturapp_source.zip -d /var/www/facturapp
cd /var/www/facturapp/backend
```

### 2. Créer un environnement virtuel
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Installer les dépendances
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Configurer les variables d'environnement
```bash
cp .env.example .env
nano .env
```

Contenu du fichier `.env`:
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=billing_app
JWT_SECRET=CHANGEZ_CETTE_CLE_SECRETE_TRES_LONGUE
ENVIRONMENT=production
```

**⚠️ Important**: Générez une clé JWT sécurisée:
```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

### 5. Tester le backend
```bash
uvicorn server:app --host 0.0.0.0 --port 8001
```

---

## 🎨 Installation du Frontend

### 1. Accéder au dossier frontend
```bash
cd /var/www/facturapp/frontend
```

### 2. Installer les dépendances
```bash
npm install
# ou avec yarn
yarn install
```

### 3. Configurer les variables d'environnement
```bash
cp .env.example .env
nano .env
```

Contenu du fichier `.env`:
```
REACT_APP_BACKEND_URL=http://votre-domaine.com:8001
```

### 4. Build pour la production
```bash
npm run build
# ou avec yarn
yarn build
```

---

## 📥 Import des données

### Méthode 1: Import JSON (recommandé)
```python
import json
from pymongo import MongoClient

# Charger les données exportées
with open('facturapp_database.json', 'r') as f:
    data = json.load(f)

# Connexion MongoDB
client = MongoClient('mongodb://localhost:27017')
db = client['billing_app']

# Importer chaque collection
for collection_name, collection_data in data['collections'].items():
    if collection_data['data']:
        db[collection_name].insert_many(collection_data['data'])
        print(f"Importé {{len(collection_data['data'])}} documents dans {{collection_name}}")

print("Import terminé!")
```

### Méthode 2: Créer un utilisateur admin
```python
from pymongo import MongoClient
import bcrypt
from uuid import uuid4
from datetime import datetime

client = MongoClient('mongodb://localhost:27017')
db = client['billing_app']

hashed_password = bcrypt.hashpw('admin123'.encode(), bcrypt.gensalt()).decode()
admin = {{
    "id": str(uuid4()),
    "email": "admin@facturapp.com",
    "nom": "Admin",
    "prenom": "Super",
    "hashed_password": hashed_password,
    "role": "admin",
    "actif": True,
    "date_creation": datetime.utcnow()
}}

db.users.insert_one(admin)
print("Utilisateur admin créé!")
print("Email: admin@facturapp.com")
print("Mot de passe: admin123")
```

---

## 🚀 Démarrage en production

### Avec Supervisor (recommandé)

```bash
sudo apt-get install supervisor
```

Créer `/etc/supervisor/conf.d/facturapp.conf`:
```ini
[program:facturapp-backend]
directory=/var/www/facturapp/backend
command=/var/www/facturapp/backend/venv/bin/uvicorn server:app --host 0.0.0.0 --port 8001
user=www-data
autostart=true
autorestart=true
stderr_logfile=/var/log/facturapp/backend.err.log
stdout_logfile=/var/log/facturapp/backend.out.log
```

```bash
sudo mkdir -p /var/log/facturapp
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start all
```

---

## 🌐 Configuration Nginx

```nginx
server {{
    listen 80;
    server_name votre-domaine.com;

    location / {{
        root /var/www/facturapp/frontend/build;
        index index.html;
        try_files $uri $uri/ /index.html;
    }}

    location /api {{
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }}
}}
```

### SSL avec Certbot
```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d votre-domaine.com
```

---

## 🔍 Dépannage

### Le backend ne démarre pas
```bash
tail -f /var/log/facturapp/backend.err.log
```

### Permissions
```bash
sudo chown -R www-data:www-data /var/www/facturapp
sudo chmod -R 755 /var/www/facturapp
```

---

**Version**: 1.0.0  
**Dernière mise à jour**: {datetime.now().strftime("%Y-%m-%d")}
"""
