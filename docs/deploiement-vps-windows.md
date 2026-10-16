# Déploiement sur le VPS Windows Server

FleetMaster est en ligne sur **https://fleetmaster.exadgroup.org**, sur un VPS Windows Server 2025
partagé avec d'autres applications (sites IIS, MailEnable, MySQL, ERP sous pm2…). Rien de tout cela n'a été modifié.

## Architecture

| Élément | Où | Détail |
|---|---|---|
| DNS | LWS, zone `exadgroup.org` | enregistrement A `fleetmaster` → IP du VPS |
| IIS | site `FleetMaster` (pool `FleetMaster`) | `C:\fleetmaster\iis\web.config` : redirection http → https puis proxy vers `127.0.0.1:3105` (URL Rewrite + ARR) |
| Certificat | win-acme | Let's Encrypt pour `fleetmaster.exadgroup.org`, renouvelé par la tâche planifiée win-acme |
| Application web | service `FleetMaster-Web` (NSSM) | `node server.js` dans `C:\fleetmaster\app\frontend`, écoute `127.0.0.1:3105`, relaie `/api` vers l'API |
| API | service `FleetMaster-API` (NSSM) | `uvicorn server:app` (venv `C:\fleetmaster\venv`), écoute `127.0.0.1:8105` |
| Base | service `MongoDB` | MongoDB Community, `127.0.0.1:27017`, base `fleetmaster` |
| Journaux | `C:\fleetmaster\logs` | `api.log`, `web.log` (rotation à 10 Mo) |

Seuls les ports 80 et 443 (IIS) sont exposés. Les ports 3105, 8105 et 27017 n'écoutent que sur `127.0.0.1`.
La clé `SECRET_KEY` de l'API est propre au serveur : elle est stockée dans la configuration NSSM du service
(`C:\nssm\nssm.exe get FleetMaster-API AppEnvironmentExtra`) et n'est versionnée nulle part.

## Mise à jour automatique

Une tâche planifiée du VPS (`FleetMaster-MiseAJour`, compte SYSTEM) vérifie GitHub toutes les minutes (une mise à jour en cours n'est jamais relancée en double).
Quand la branche `main` a changé (une PR fusionnée), elle télécharge le code, construit l'application
à côté du site en ligne (`C:\fleetmaster\deploy\source`), puis remplace la version en ligne.
Aucun PC n'est nécessaire. Seul le dossier `C:\fleetmaster` est concerné.

- Si la construction échoue, le site en ligne n'est pas touché.
- Si l'application ne répond plus après la mise à jour, l'ancienne version est remise en place.
- Une version en échec n'est pas retentée ; la suivante le sera.
- Journal : `Get-Content C:\fleetmaster\logs\mise-a-jour.log -Tail 50`.
- Version en ligne : `C:\fleetmaster\deploy\version-en-ligne.txt`.
- Arrêter : supprimer le jeton sur GitHub (effet immédiat), ou
  `Unregister-ScheduledTask FleetMaster-MiseAJour -Confirm:$false` sur le VPS.

### Installation (une seule fois)

1. Sur GitHub : Settings → Developer settings → Personal access tokens → **Fine-grained tokens** →
   Generate new token. Repository access : *Only select repositories* → `fleetMaster`.
   Permissions : **Contents : Read-only**. Copier le jeton.
2. Sur le VPS, dans PowerShell administrateur (le jeton est demandé, puis collé ; il reste masqué).
   Ne jamais le coller dans un chat ni le montrer sur une capture :

```powershell
$t = [Net.NetworkCredential]::new('', (Read-Host 'Jeton GitHub' -AsSecureString)).Password   # saisie masquée
Invoke-WebRequest -UseBasicParsing -OutFile C:\fleetmaster\installer-maj.ps1 -Headers @{ Authorization = "Bearer $t"; Accept = 'application/vnd.github.raw' } https://api.github.com/repos/christiankass/fleetMaster/contents/deploy/windows/installer-mise-a-jour-auto.ps1
& C:\fleetmaster\installer-maj.ps1 -Jeton $t; Remove-Item C:\fleetmaster\installer-maj.ps1; Remove-Variable t
```

Le jeton est chiffré pour la machine (`C:\fleetmaster\deploy\jeton-github.bin`, lisible par SYSTEM et
les administrateurs seulement). Quand il expire, relancer l'installation avec un nouveau jeton.

## Mettre à jour l'application à la main

Depuis le PC de développement (dépôt à jour sur `main`) :

```bash
git archive --format=zip -o fleetmaster.zip main
scp fleetmaster.zip Administrator@<IP du VPS>:C:/fleetmaster/fleetmaster.zip
```

Puis sur le VPS (PowerShell administrateur) :

```powershell
Stop-Service FleetMaster-Web, FleetMaster-API -Force   # -Force : le service Web dépend de l'API
Expand-Archive C:\fleetmaster\fleetmaster.zip -DestinationPath C:\fleetmaster\app -Force   # garde node_modules, build, uploads
Remove-Item C:\fleetmaster\fleetmaster.zip
C:\fleetmaster\venv\Scripts\python.exe -m pip install -r C:\fleetmaster\app\backend\requirements.txt
cd C:\fleetmaster\app\frontend
$env:REACT_APP_BACKEND_URL = ''; $env:CI = 'false'; $env:GENERATE_SOURCEMAP = 'false'
npm install --no-audit --no-fund
npm run build
Start-Service FleetMaster-API, FleetMaster-Web
```

## Commandes utiles (VPS)

```powershell
Get-Service MongoDB, FleetMaster-API, FleetMaster-Web          # état des services
Get-Content C:\fleetmaster\logs\api.log -Tail 50               # journal de l'API
Restart-Service FleetMaster-API, FleetMaster-Web               # redémarrage
# créer ou réinitialiser un administrateur
$env:MONGO_URL = 'mongodb://127.0.0.1:27017'; $env:DB_NAME = 'fleetmaster'
C:\fleetmaster\venv\Scripts\python.exe C:\fleetmaster\app\backend\create_admin.py <email> <mot_de_passe>
```
