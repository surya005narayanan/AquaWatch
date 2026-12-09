# AquaWatch Platform Launcher (PowerShell)
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  AquaWatch: Water Leakage Reporting & Conservation" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

Set-Location "c:\MC"

# 1. Check PostgreSQL
Write-Host "`n[1/3] Verifying PostgreSQL on port 5433..." -ForegroundColor Yellow
$pgReady = & "C:\Program Files\PostgreSQL\18\bin\pg_isready.exe" -h 127.0.0.1 -p 5433 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Starting local PostgreSQL daemon..." -ForegroundColor Gray
    Start-Process -FilePath "C:\Program Files\PostgreSQL\18\bin\postgres.exe" -ArgumentList "-D `"$PSScriptRoot\.pgdata`" -p 5433 -h 127.0.0.1" -WindowStyle Hidden
    Start-Sleep -Seconds 3
} else {
    Write-Host "PostgreSQL is online and accepting connections." -ForegroundColor Green
}

# 2. Check and start server
Write-Host "[2/3] Checking AquaWatch server on port 5000..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:5000/api/health" -TimeoutSec 2 -ErrorAction Stop
    Write-Host "AquaWatch server is already running ($($health.status))." -ForegroundColor Green
} catch {
    Write-Host "Starting AquaWatch server..." -ForegroundColor Gray
    Start-Process -FilePath "node" -ArgumentList "src/index.js" -WorkingDirectory "$PSScriptRoot\server" -WindowStyle Hidden
    Start-Sleep -Seconds 2
}

# 3. Launch browser
Write-Host "[3/3] Opening AquaWatch PWA in browser..." -ForegroundColor Yellow
Start-Process "http://localhost:5000"

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host "  AquaWatch is LIVE at http://localhost:5000" -ForegroundColor Green
Write-Host "  Demo Credentials:" -ForegroundColor White
Write-Host "    Admin:      admin@aquawatch.org   / admin123" -ForegroundColor White
Write-Host "    Technician: worker1@aquawatch.org / worker123" -ForegroundColor White
Write-Host "    Citizen:    citizen@aquawatch.org / citizen123" -ForegroundColor White
Write-Host "============================================================`n" -ForegroundColor Green
