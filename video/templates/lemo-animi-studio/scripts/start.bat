@echo off
chcp 65001 >nul
cd /d "%~dp0.." || exit /b 1
set PORT=8777
set PYTHONUTF8=1
start "Lemo-Animi Studio Server" /min cmd /c "python -X utf8 scripts\server.py --port %PORT%"
timeout /t 2 >nul
start "" "http://127.0.0.1:%PORT%/"
echo.
echo Lemo-Animi Studio is running at http://127.0.0.1:%PORT%/
echo Keep this window open while previewing.
pause
