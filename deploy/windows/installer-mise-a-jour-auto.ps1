# Installe la mise a jour automatique de FleetMaster sur le VPS (a lancer une seule fois,
# dans PowerShell administrateur). Voir docs/deploiement-vps-windows.md.
#
# -Jeton : jeton GitHub "fine-grained" en lecture seule sur le depot (Contents: Read-only).
#          Il est chiffre pour cette machine (DPAPI) et n'est lisible que par les administrateurs.

#Requires -RunAsAdministrator
param(
    [Parameter(Mandatory = $true)][string]$Jeton,
    [string]$Depot = 'christiankass/fleetMaster',
    [string]$Branche = 'main',
    [int]$Minutes = 1
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Deploy = 'C:\fleetmaster\deploy'
New-Item -ItemType Directory -Force $Deploy, 'C:\fleetmaster\logs' | Out-Null

# 1. Verifier le jeton et recuperer le script de mise a jour depuis le depot
$entetes = @{ Authorization = "Bearer $Jeton"; 'User-Agent' = 'fleetmaster-vps'; Accept = 'application/vnd.github.raw' }
try {
    Invoke-WebRequest -UseBasicParsing -Headers $entetes -OutFile "$Deploy\mise-a-jour-auto.ps1" `
        "https://api.github.com/repos/$Depot/contents/deploy/windows/mise-a-jour-auto.ps1?ref=$Branche"
} catch {
    throw "Le jeton GitHub est refuse ou le depot est introuvable : $($_.Exception.Message)"
}
Write-Host 'Jeton GitHub valide.' -ForegroundColor Green

# 2. Enregistrer le jeton chiffre, lisible seulement par SYSTEM et les administrateurs
Add-Type -AssemblyName System.Security
$chiffre = [Security.Cryptography.ProtectedData]::Protect(
    [Text.Encoding]::UTF8.GetBytes($Jeton), $null, 'LocalMachine')
[IO.File]::WriteAllBytes("$Deploy\jeton-github.bin", $chiffre)
icacls "$Deploy\jeton-github.bin" /inheritance:r /grant:r 'SYSTEM:F' 'Administrators:F' | Out-Null

# 3. Configuration (dossier de Node.js : le compte SYSTEM n'a pas forcement le meme PATH)
$node = (Get-Command node.exe).Source
@{ depot = $Depot; branche = $Branche; dossierNode = (Split-Path $node) } |
    ConvertTo-Json | Set-Content "$Deploy\config.json" -Encoding UTF8

# 4. Tache planifiee : verifie GitHub toutes les $Minutes minutes
$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
    -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$Deploy\mise-a-jour-auto.ps1`""
$declencheur = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
    -RepetitionInterval (New-TimeSpan -Minutes $Minutes)
$compte = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$reglages = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1)
Register-ScheduledTask -TaskName 'FleetMaster-MiseAJour' -Action $action -Trigger $declencheur `
    -Principal $compte -Settings $reglages -Force | Out-Null

Start-ScheduledTask -TaskName 'FleetMaster-MiseAJour'
Write-Host "Mise a jour automatique installee : verification de GitHub toutes les $Minutes minutes." -ForegroundColor Green
Write-Host 'La premiere mise a jour a commence. Suivi : Get-Content C:\fleetmaster\logs\mise-a-jour.log -Wait'
