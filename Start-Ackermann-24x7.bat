@echo off
title Ackermann Studio — 24/7 Notebook Server
cd /d "%~dp0"

if not exist "line-bot\.env" (
  echo [WARN] line-bot\.env not found! Please copy your line-bot\.env from your main PC first.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\run-24x7.ps1"
pause
