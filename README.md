# FleetMaster

Application web de gestion des outils et des missions des agents de tracking : missions, outils et entrepôts, cartes SIM, chauffeurs, abonnements véhicules, ainsi que la partie commerciale héritée de FacturApp (clients, devis, proformas, factures, caisse, rapports).

## Stack

- **Backend** : FastAPI + MongoDB (motor), authentification JWT. Tout le code est dans `backend/server.py`.
- **Frontend** : React 18 (Create React App + craco) et Tailwind CSS, dans `frontend/src` (sections, modales, hooks, contextes).
- **Docker** : `docker-compose.yml` lance MongoDB, le backend, le frontend et nginx.

La base s'appelle `billing_app` et peut encore contenir l'ancien schéma FacturApp : le backend convertit ces documents au nouveau format à la lecture (fonctions `normalize_*`). Ne pas renommer la base ni migrer le schéma sans plan dédié.

## Rôles

`admin`, `manager`, `comptable`, `technicien`, `utilisateur` (et `support`). Les droits par route sont définis par les helpers `admin_only()`, `manager_and_admin()`, `all_authenticated()`, etc. dans `server.py`.

## Lancer en local

Prérequis : Python 3.11+, Node 18+, MongoDB.

```bash
# Backend (port 8001)
cd backend
pip install -r requirements.txt
cp .env.example .env            # puis renseigner SECRET_KEY
export $(grep -v '^#' .env | xargs)
uvicorn server:app --reload --port 8001

# Premier administrateur
python create_admin.py admin@exemple.com 'motdepasse-solide'

# Frontend (port 3000)
cd ../frontend
yarn install
yarn dev
```

## Lancer avec Docker

```bash
echo "SECRET_KEY=$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')" > .env
docker compose up -d --build
```

- Frontend : http://localhost:3005
- API : http://localhost:8002 (documentation interactive sur `/docs`)

Au premier démarrage, `init_database.js` crée des comptes de démonstration (dont `admin@facturapp.rdc` / `admin123`). **Changez ces mots de passe avant toute mise en production**, par exemple avec `create_admin.py`.

## Variables d'environnement (backend)

| Variable | Rôle | Défaut |
|---|---|---|
| `MONGO_URL` | Connexion MongoDB | `mongodb://localhost:27017` |
| `DB_NAME` | Nom de la base | `billing_app` |
| `SECRET_KEY` | Signature des jetons JWT, **obligatoire en production** | clé aléatoire (les sessions sautent à chaque redémarrage) |
| `UPLOADS_DIR` | Dossier des avatars et logos | `backend/uploads` |

## Tests

```bash
cd backend
pip install -r requirements.txt -r requirements-dev.txt
pytest
```

Les tests actuels vérifient la sécurité de l'API (routes protégées, routes de debug supprimées) et ne nécessitent pas MongoDB.

## Documentation complémentaire

- [Installation locale](docs/installation-locale.md)
- [Installation Windows](docs/installation-windows.md)
- [Déploiement VPS](docs/deploiement-vps.md)
- [Déploiement Emergent](docs/deploiement-emergent.md)
