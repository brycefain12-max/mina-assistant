@echo off
setlocal EnableExtensions
title MINA Local AI Setup
color 0A
echo.
echo  MINA - LOCAL AI SETUP
echo  =====================
echo.
echo This installs Ollama and downloads MINA's local AI model.
echo Your computer will run the AI. No API key or subscription is needed.
echo.

where winget >nul 2>nul
if errorlevel 1 (
  echo Windows Package Manager (winget) was not found.
  echo Please install Ollama from https://ollama.com/download/windows
  echo Then run this file again.
  start "" "https://ollama.com/download/windows"
  pause
  exit /b 1
)

where ollama >nul 2>nul
if errorlevel 1 (
  echo Installing Ollama...
  winget install --id Ollama.Ollama -e --accept-package-agreements --accept-source-agreements
  if errorlevel 1 (
    echo Ollama installation did not complete. Please install it from ollama.com/download/windows.
    start "" "https://ollama.com/download/windows"
    pause
    exit /b 1
  )
)

echo.
echo Allowing MINA's website to connect to Ollama on this computer...
set "OLLAMA_ORIGINS=https://mina-personal-ai.onrender.com"
setx OLLAMA_ORIGINS "https://mina-personal-ai.onrender.com" >nul

echo.
echo Starting Ollama...
taskkill /IM ollama.exe /F >nul 2>nul
set "PATH=%PATH%;%LOCALAPPDATA%\Programs\Ollama"
where ollama >nul 2>nul
if errorlevel 1 (
  echo Ollama was installed, but Windows has not refreshed its command path.
  echo Close this window, restart Windows, then run this file again.
  pause
  exit /b 1
)
start "Ollama Local AI" /min cmd /c "ollama serve"
timeout /t 5 /nobreak >nul

echo.
echo Downloading MINA's AI model (about 2 GB)...
ollama pull qwen2.5:3b
if errorlevel 1 (
  echo Model download failed. Check your internet connection and run this file again.
  pause
  exit /b 1
)

echo.
echo ============================================
echo  MINA LOCAL AI IS INSTALLED
echo ============================================
echo.
echo 1. Keep this computer on and Ollama running.
echo 2. Open https://mina-personal-ai.onrender.com
echo 3. Allow the browser to connect to your local network if prompted.
echo 4. Wait for LOCAL AI READY, then chat or tap Mic.
echo.
echo If the page still says LOCAL AI OFFLINE, restart Windows and reopen MINA.
echo.
pause
