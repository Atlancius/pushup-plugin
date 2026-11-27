# Lance les evals Pushup sous Windows.
#
# Les scripts de préparation des cas (scaffold) sont en Bash. Sous Windows, « bash »
# désigne souvent celui de WSL (C:\Windows\System32\bash.exe), qui ne sait pas lire
# un chemin D:\... : on place le Bash de Git for Windows en tête du PATH, pour cette
# session PowerShell seulement.
#
# Usage, depuis la racine du plugin :
#   .\tools\run-evals.ps1                 # suite complète (avec et sans plugin)
#   .\tools\run-evals.ps1 --runs 1        # options supplémentaires transmises telles quelles

$ErrorActionPreference = 'Stop'

$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) { throw 'Git for Windows est requis (bash des scripts de préparation).' }

# git.exe est dans <Git>\cmd ou <Git>\bin ; bash.exe est dans <Git>\bin.
$gitRoot = Split-Path (Split-Path $git.Source)
$gitBin = Join-Path $gitRoot 'bin'
if (-not (Test-Path (Join-Path $gitBin 'bash.exe'))) { throw "bash.exe introuvable dans $gitBin" }
$env:PATH = "$gitBin;$env:PATH"

Set-Location (Split-Path $PSScriptRoot)
claude plugin eval . --trust-plugin --scaffold --allow-tools Edit Write @args
