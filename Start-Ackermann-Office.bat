@echo off
title Ackermann 3D Working Studio Office
cd /d "F:\AI\ackermann-creator"

echo [Ackermann Office] Checking for stale server on port 48300...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":48300 " ^| findstr "LISTENING"') do (
    echo [Ackermann Office] Stopping previous server PID %%a...
    taskkill /F /PID %%a >nul 2>&1
)

echo [Ackermann Office] Starting Ackermann 3D Working Studio Office on http://127.0.0.1:48300 ...
start "" /B node "F:\AI\ackermann-creator\office-dashboard\server.mjs"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:48300"
echo [Ackermann Office] Running at http://127.0.0.1:48300 (Close this window or press Ctrl+C to stop)
pause >nul
