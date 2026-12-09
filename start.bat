@echo off
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
set PORT=8770
where node >nul 2>nul
if %errorlevel%==0 (
  start "Code to Visual Media Portal" /min cmd /c "node docs\map\scripts\portal-server.mjs --port %PORT%"
) else (
  start "Code to Visual Media Portal" /min cmd /c "py -m http.server %PORT% --bind 127.0.0.1"
)
timeout /t 2 >nul
start "" "http://127.0.0.1:%PORT%/"
echo.
echo Code to Visual Media Unified Portal is running at http://127.0.0.1:%PORT%/
echo (Unified Node portal server supports one-click auto-start & live embedding for all studios)
echo Keep this window open while browsing.
pause
