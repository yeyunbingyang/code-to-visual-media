@echo off
chcp 65001 >nul
cd /d "%~dp0.." || exit /b 1
set PORT=8784
start "Motion Studio 2D Rigging Server" /min cmd /c "py -m http.server %PORT% --bind 127.0.0.1"
timeout /t 2 >nul
start "" "http://127.0.0.1:%PORT%/"
echo.
echo Motion Studio (2D Layered Bone Animation) is running at http://127.0.0.1:%PORT%/
echo Keep this window open while previewing.
pause
