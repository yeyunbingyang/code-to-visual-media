@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0new-film.ps1" -Interactive
echo.
pause
