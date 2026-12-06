@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0" || exit /b 1
set "PORT=8765"
set "PYTHON=py -3"
py -3 --version >nul 2>nul
if not errorlevel 1 goto serve
set "PYTHON=python"
python --version >nul 2>nul
if not errorlevel 1 goto serve
echo 未检测到 Python 3，请安装后重试。
pause
exit /b 1

:serve
start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:%PORT%/'"
echo 模型预览正在启动...
%PYTHON% -m http.server %PORT% --bind 127.0.0.1
exit /b %errorlevel%
