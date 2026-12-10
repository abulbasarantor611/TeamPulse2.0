@echo off
title TeamPulse - Project Dependency and Risk Simulator
cd /d "%~dp0"
echo ============================================================
echo   TeamPulse - Local Startup Server
echo ============================================================
echo.
echo Starting local PostgreSQL + TeamPulse web server...
echo Open your browser at: http://localhost:3000
echo (Or http://teampulse.local if mapped in hosts on port 80)
echo.
if not exist ".next" (
  echo Building production bundle for first run...
  call npm run build
)
call npm run start
pause
