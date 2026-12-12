@echo off
chcp 65001 >nul
cd /d "%~dp0.." || exit /b 1
set PORT=8775
start "Papercraft Diorama Preview Server" /min cmd /c "py -m http.server %PORT% --bind 127.0.0.1"
timeout /t 2 >nul
start "" "http://127.0.0.1:%PORT%/"
echo.
echo Papercraft Diorama Courseware Template is running at http://127.0.0.1:%PORT%/
echo Structure sampler: http://127.0.0.1:%PORT%/structures.html
echo Keep this window open while previewing.
pause
