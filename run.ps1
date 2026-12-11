<#
  MindSignal - start everything (FastAPI ML service + Express/React app)
  powershell -ExecutionPolicy Bypass -File .\run.ps1
  Press Ctrl+C to stop; the ML service is stopped automatically.
#>
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$venvPython = Join-Path $PSScriptRoot 'ml_service\.venv\Scripts\python.exe'
if (-not (Test-Path $venvPython)) { throw 'Python environment not found. Run .\setup.ps1 first.' }
if (-not (Test-Path (Join-Path $PSScriptRoot 'ml_service\artifacts\model.joblib'))) { throw 'Trained model not found. Run .\setup.ps1 first (it trains the model).' }
if (-not (Test-Path (Join-Path $PSScriptRoot 'node_modules'))) { throw 'Node packages not found. Run .\setup.ps1 first.' }

# Ensure SQLite database is present and seeded
$dbFile = Join-Path $PSScriptRoot 'prisma\dev.db'
if (-not (Test-Path $dbFile)) {
    Write-Host 'SQLite database not detected. Running migrations and seed...' -ForegroundColor Yellow
    npx prisma generate
    npx prisma migrate deploy
    npx tsx prisma/seed.ts
}

$logDir = Join-Path $PSScriptRoot 'ml_service\artifacts'
$ml = Start-Process -FilePath $venvPython `
    -ArgumentList @('-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '8000') `
    -WorkingDirectory (Join-Path $PSScriptRoot 'ml_service') `
    -RedirectStandardOutput (Join-Path $logDir 'uvicorn.out.log') `
    -RedirectStandardError  (Join-Path $logDir 'uvicorn.err.log') `
    -WindowStyle Hidden -PassThru

try {
    Write-Host 'Starting ML service on http://127.0.0.1:8000 ...' -ForegroundColor Cyan
    $ready = $false
    for ($i = 0; $i -lt 60; $i++) {
        if ($ml.HasExited) { throw "ML service exited early. See $logDir\uvicorn.err.log" }
        try {
            $h = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/health' -TimeoutSec 2
            if ($h.model_loaded) { $ready = $true; Write-Host "ML service ready (model $($h.model_version))" -ForegroundColor Green; break }
        } catch { }
        Start-Sleep -Seconds 1
    }
    if (-not $ready) { throw "ML service did not become ready. See $logDir\uvicorn.err.log" }

    Write-Host 'Starting MindSignal on http://localhost:3000  (Ctrl+C to stop)' -ForegroundColor Cyan
    npm run dev
}
finally {
    if ($ml -and -not $ml.HasExited) { Stop-Process -Id $ml.Id -Force -ErrorAction SilentlyContinue; Write-Host 'ML service stopped.' }
}
