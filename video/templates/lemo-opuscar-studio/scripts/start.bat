@echo off
chcp 65001 >nul
cd /d "%~dp0.." || exit /b 1
set PORT=8787
start "Lemo-Opuscar Studio Server" /min cmd /c "py -m http.server %PORT% --bind 127.0.0.1"
timeout /t 1 >nul
start "" "http://127.0.0.1:%PORT%/"
echo.
echo Lemo-Opuscar Studio is running at http://127.0.0.1:%PORT%/
echo Keep this window open while previewing.
pause
