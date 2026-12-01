@echo off
title Ackermann GARAGE - Tokyo Midnight Pixel Office Monitor
echo ============================================================
echo   Ackermann GARAGE :: Tokyo Midnight Pixel Office Monitor
echo   URL: http://127.0.0.1:48300
echo ============================================================
echo.

cd /d "F:\AI\ackermann-creator"

:: Open browser shortly after server starts
start "" cmd /c "timeout /t 1 /nobreak >nul & start http://127.0.0.1:48300"

node "F:\AI\ackermann-creator\office-dashboard\server.mjs"

if errorlevel 2 (
  echo.
  echo [INFO] Office Monitor is already running on port 48300. Opening browser...
  start http://127.0.0.1:48300
)
pause
