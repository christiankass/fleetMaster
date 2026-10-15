# Mise a jour automatique de FleetMaster sur le VPS Windows.
# Lance toutes les 5 minutes par la tache planifiee "FleetMaster-MiseAJour" (compte SYSTEM),
# installee par installer-mise-a-jour-auto.ps1.
#
# Si la branche main a change sur GitHub : telecharge le code, construit l'application a cote
# du site en ligne, puis remplace la version en ligne en quelques secondes. Si la construction
# echoue, le site en ligne n'est pas touche. Si l'application ne repond plus apres la
# mise a jour, l'ancienne version est remise en place.

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Racine   = 'C:\fleetmaster'
$Deploy   = Join-Path $Racine 'deploy'
$App      = Join-Path $Racine 'app'
$Source   = Join-Path $Deploy 'source'       # copie de travail ou l'on construit
$Precedent = Join-Path $Deploy 'precedent'   # sauvegarde pour revenir en arriere
$Python   = Join-Path $Racine 'venv\Scripts\python.exe'
$Journal  = Join-Path $Racine 'logs\mise-a-jour.log'
$FichierVersion = Join-Path $Deploy 'version-en-ligne.txt'
$FichierEchec   = Join-Path $Deploy 'version-en-echec.txt'

function Ecrire([string]$message) {
    "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $message" | Add-Content -Path $Journal -Encoding UTF8
}

# Lance une commande en ajoutant sa sortie au journal ; renvoie le code de sortie.
function Lancer([string]$ligne, [string]$dossier) {
    Push-Location $dossier
    try {
        cmd.exe /c "$ligne >> `"$Journal`" 2>&1"
        return $LASTEXITCODE
    } finally {
        Pop-Location
    }
}

# Copie miroir avec robocopy (codes 0 a 7 = succes).
function Miroir([string]$de, [string]$vers, [string[]]$options) {
    $code = Lancer "robocopy `"$de`" `"$vers`" /MIR /NP /NFL /NDL /NJH /R:2 /W:2 $($options -join ' ')" $Racine
    if ($code -ge 8) { throw "robocopy $de -> $vers a echoue (code $code)" }
}

function Attendre-Application {
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 3
        try {
            $api = Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 'http://127.0.0.1:8105/api/health'
            $web = Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 'http://127.0.0.1:3105/'
            if ($api.StatusCode -eq 200 -and $web.StatusCode -eq 200) { return $true }
        } catch { }
    }
    return $false
}

$config = Get-Content (Join-Path $Deploy 'config.json') -Raw | ConvertFrom-Json
$env:Path = "$($config.dossierNode);$env:Path"
$npm = Join-Path $config.dossierNode 'npm.cmd'

Add-Type -AssemblyName System.Security
$octets = [IO.File]::ReadAllBytes((Join-Path $Deploy 'jeton-github.bin'))
$jeton = [Text.Encoding]::UTF8.GetString(
    [Security.Cryptography.ProtectedData]::Unprotect($octets, $null, 'LocalMachine'))
$entetes = @{ Authorization = "Bearer $jeton"; 'User-Agent' = 'fleetmaster-vps'; Accept = 'application/vnd.github+json' }

try {
    $sha = (Invoke-RestMethod -Headers $entetes "https://api.github.com/repos/$($config.depot)/commits/$($config.branche)").sha
} catch {
    Ecrire "GitHub injoignable ou jeton refuse : $($_.Exception.Message)"
    exit 1
}

$enLigne = if (Test-Path $FichierVersion) { (Get-Content $FichierVersion -Raw).Trim() } else { '' }
$enEchec = if (Test-Path $FichierEchec) { (Get-Content $FichierEchec -Raw).Trim() } else { '' }
if ($sha -eq $enLigne -or $sha -eq $enEchec) { exit 0 }

Ecrire "=== Nouvelle version $sha (en ligne : $enLigne)"

try {
    # 1. Telecharger et extraire le code
    $zip = Join-Path $Deploy 'code.zip'
    $tmp = Join-Path $Deploy 'tmp'
    if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
    Invoke-WebRequest -UseBasicParsing -Headers $entetes -OutFile $zip `
        "https://api.github.com/repos/$($config.depot)/zipball/$sha"
    Expand-Archive $zip -DestinationPath $tmp -Force
    $extrait = (Get-ChildItem $tmp -Directory | Select-Object -First 1).FullName
    Miroir $extrait $Source @('/XD', 'node_modules', 'build', '__pycache__', 'uploads')
    Remove-Item $zip, $tmp -Recurse -Force

    # 2. Construire l'application web a cote du site en ligne
    $env:REACT_APP_BACKEND_URL = ''; $env:CI = 'false'; $env:GENERATE_SOURCEMAP = 'false'
    $frontSource = Join-Path $Source 'frontend'
    if ((Lancer "`"$npm`" install --no-audit --no-fund" $frontSource) -ne 0) { throw 'npm install a echoue' }
    if ((Lancer "`"$npm`" run build" $frontSource) -ne 0) { throw 'la construction (npm run build) a echoue' }
} catch {
    Ecrire "ECHEC avant mise en ligne, le site n'a pas ete touche : $($_.Exception.Message)"
    Set-Content $FichierEchec $sha
    exit 1
}

# 3. Sauvegarder la version en ligne, puis la remplacer
$reqSource = Join-Path $Source 'backend\requirements.txt'
$reqApp    = Join-Path $App 'backend\requirements.txt'
$dependancesChangees = -not (Test-Path $reqApp) -or
    ((Get-FileHash $reqSource).Hash -ne (Get-FileHash $reqApp).Hash)

Miroir (Join-Path $App 'backend')  (Join-Path $Precedent 'backend')  @('/XD', 'uploads', '__pycache__')
Miroir (Join-Path $App 'frontend') (Join-Path $Precedent 'frontend') @('/XD', 'node_modules')

try {
    Stop-Service FleetMaster-Web, FleetMaster-API -Force  # -Force : le service Web depend de l'API
    Miroir (Join-Path $Source 'backend')  (Join-Path $App 'backend')  @('/XD', 'uploads', '__pycache__', '/XF', '.env')
    Miroir (Join-Path $Source 'frontend') (Join-Path $App 'frontend') @('/XF', '.env')
    if ($dependancesChangees) {
        if ((Lancer "`"$Python`" -m pip install -r `"$reqApp`"" $Racine) -ne 0) { throw 'pip install a echoue' }
    }
    Start-Service FleetMaster-API, FleetMaster-Web
    if (-not (Attendre-Application)) { throw "l'application ne repond pas apres la mise a jour" }
} catch {
    Ecrire "ECHEC pendant la mise en ligne : $($_.Exception.Message). Retour a la version precedente."
    Stop-Service FleetMaster-Web, FleetMaster-API -Force -ErrorAction SilentlyContinue
    Miroir (Join-Path $Precedent 'backend')  (Join-Path $App 'backend')  @('/XD', 'uploads', '__pycache__', '/XF', '.env')
    Miroir (Join-Path $Precedent 'frontend') (Join-Path $App 'frontend') @('/XD', 'node_modules', '/XF', '.env')
    Start-Service FleetMaster-API, FleetMaster-Web
    Set-Content $FichierEchec $sha
    exit 1
}

Set-Content $FichierVersion $sha
if (Test-Path $FichierEchec) { Remove-Item $FichierEchec }

# Le script se met lui-meme a jour avec la version du depot
$nouveauScript = Join-Path $Source 'deploy\windows\mise-a-jour-auto.ps1'
if (Test-Path $nouveauScript) { Copy-Item $nouveauScript (Join-Path $Deploy 'mise-a-jour-auto.ps1') -Force }

Ecrire "Version $sha en ligne."
