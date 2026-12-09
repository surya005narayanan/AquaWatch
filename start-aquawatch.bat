@echo off
title AquaWatch Platform Launcher
echo ============================================================
echo   AquaWatch: Water Leakage Reporting & Conservation
echo ============================================================
echo.

cd /d "c:\MC"

echo [1/3] Checking PostgreSQL service on port 5433...
"C:\Program Files\PostgreSQL\18\bin\pg_isready.exe" -h 127.0.0.1 -p 5433 >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Starting local PostgreSQL cluster...
    start /B "" "C:\Program Files\PostgreSQL\18\bin\postgres.exe" -D "c:\MC\.pgdata" -p 5433 -h 127.0.0.1
    timeout /t 3 /nobreak >nul
) else (
    echo PostgreSQL is already running.
)

echo [2/3] Starting AquaWatch Full-Stack Server on port 5000...
cd server
start /B "" node src/index.js
timeout /t 2 /nobreak >nul

echo [3/3] Opening AquaWatch PWA in browser...
start http://localhost:5000

echo.
echo ============================================================
echo   AquaWatch is now active at: http://localhost:5000
echo   Admin Login:      admin@aquawatch.org   / admin123
echo   Technician Login: worker1@aquawatch.org / worker123
echo   Citizen Login:    citizen@aquawatch.org / citizen123
echo ============================================================
pause
