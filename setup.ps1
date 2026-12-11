<#
  MindSignal - one-time setup (Windows PowerShell 5.1+ or PowerShell 7)
  Run from the project folder:   powershell -ExecutionPolicy Bypass -File .\setup.ps1
  Optional: -SkipTraining   (reuse an existing ml_service\artifacts model)
#>
param([switch]$SkipTraining)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }

# ---- 1. Prerequisites --------------------------------------------------------
Step 'Checking prerequisites'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 18+ is required. Install it from https://nodejs.org and re-run.' }
if (-not (Get-Command npm -ErrorAction SilentlyContinue))  { throw 'npm was not found. Reinstall Node.js.' }

$pyCmd = $null
foreach ($candidate in @(@('py', '-3'), @('python'), @('python3'))) {
    if (Get-Command $candidate[0] -ErrorAction SilentlyContinue) { $pyCmd = $candidate; break }
}
if (-not $pyCmd) { throw 'Python 3.10+ is required. Install it from https://www.python.org/downloads/ (tick "Add python.exe to PATH").' }
$pyExe  = $pyCmd[0]
$pyArgs = @(); if ($pyCmd.Count -gt 1) { $pyArgs = $pyCmd[1..($pyCmd.Count - 1)] }

$pyVersion = (& $pyExe @pyArgs -c "import sys; print('%d.%d' % sys.version_info[:2])").Trim()
if ([version]$pyVersion -lt [version]'3.10') { throw "Python $pyVersion found; Python 3.10 or newer is required." }
Write-Host "Node $(node --version), npm $(npm --version), Python $pyVersion"

$dataset = Join-Path $PSScriptRoot 'ml_service\data\Student_Social_Media_And_Mental_Health_Impact.csv'
if (-not (Test-Path $dataset)) { throw "Dataset not found: $dataset`nPlace Student_Social_Media_And_Mental_Health_Impact.csv in ml_service\data\ and re-run." }

# ---- 2. Python environment ---------------------------------------------------
Step 'Creating Python virtual environment (ml_service\.venv)'
$venvPython = Join-Path $PSScriptRoot 'ml_service\.venv\Scripts\python.exe'
if (-not (Test-Path $venvPython)) { & $pyExe @pyArgs -m venv (Join-Path $PSScriptRoot 'ml_service\.venv'); if ($LASTEXITCODE -ne 0) { throw 'Could not create the virtual environment.' } }

Step 'Installing Python packages (scikit-learn, FastAPI, SHAP, ...)'
& $venvPython -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw 'pip upgrade failed.' }
& $venvPython -m pip install -r (Join-Path $PSScriptRoot 'ml_service\requirements.txt')
if ($LASTEXITCODE -ne 0) { throw 'pip install failed.' }

# ---- 3. Train the Random Forest ----------------------------------------------
if (-not $SkipTraining) {
    Step 'Training and evaluating the Random Forest (takes a few minutes)'
    Push-Location (Join-Path $PSScriptRoot 'ml_service')
    try { & $venvPython train.py; if ($LASTEXITCODE -ne 0) { throw 'Training failed - see the messages above.' } }
    finally { Pop-Location }
} else {
    Step 'Skipping training (-SkipTraining)'
}

# ---- 4. Node dependencies ----------------------------------------------------
Step 'Installing Node packages'
npm install
if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }

if (-not (Test-Path '.env') -and (Test-Path '.env.example')) {
    Copy-Item '.env.example' '.env'
    Write-Host 'Created .env from .env.example (contains ADMIN_SIGNUP_CODE and initial admin credentials).'
}

# ---- 5. Database Setup (SQLite + Prisma) --------------------------------------
Step 'Generating Prisma Client'
npx prisma generate
if ($LASTEXITCODE -ne 0) { throw 'Prisma generate failed.' }

Step 'Applying SQLite Database Migrations'
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Deploy had warnings, applying via prisma migrate dev...'
    npx prisma migrate dev --name init
}

Step 'Seeding Initial Administrator Account from .env (0 fake students/assessments)'
npx tsx prisma/seed.ts
if ($LASTEXITCODE -ne 0) { throw 'Prisma seed failed.' }

Write-Host "`nSetup complete! Initial admin account seeded." -ForegroundColor Green
Write-Host "Start the full stack with:  powershell -ExecutionPolicy Bypass -File .\run.ps1" -ForegroundColor Green

