@echo off
title Ackermann Studio — LINE Bot & ngrok Launcher
cd /d "F:\AI\ackermann-creator"

if not exist "line-bot\.env" (
  echo [WARN] line-bot\.env not found! Copying from line-bot\.env.example...
  copy "line-bot\.env.example" "line-bot\.env" >nul
  echo Please open line-bot\.env and paste your LINE_CHANNEL_SECRET and LINE_CHANNEL_ACCESS_TOKEN first!
  notepad "line-bot\.env"
)

echo Starting Ackermann LINE Bot Server on port 48310...
start "Ackermann LINE Server (48310)" cmd /k "cd /d F:\AI\ackermann-creator && node line-bot\server.mjs"

timeout /t 2 /nobreak >nul
echo Starting ngrok HTTPS tunnel for port 48310...
echo Copy the Forwarding https://xxxx.ngrok-free.app URL + /webhook into LINE Developers Console!
start "Ackermann LINE ngrok Tunnel" cmd /k "ngrok http 48310"
