@echo off
chcp 65001 >nul
cd /d "%~dp0.." || exit /b 1
set PORT=8770
start "Code to Visual Media Map" /min cmd /c "py -m http.server %PORT% --bind 127.0.0.1"
timeout /t 2 >nul
start "" "http://127.0.0.1:%PORT%/"
echo.
echo Code to Visual Media Project Map is running at http://127.0.0.1:%PORT%/
echo Keep this window open while browsing.
pause
