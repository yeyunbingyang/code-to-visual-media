@echo off
setlocal
cd /d "%~dp0"
if not exist "X:\AplayBox\Temp" mkdir "X:\AplayBox\Temp"
set "TEMP=X:\AplayBox\Temp"
set "TMP=%TEMP%"
set "NODE_DISABLE_COMPILE_CACHE=1"
node -e "process.exit(typeof WebSocket==='function' && Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 (
  echo Node.js 22.4+ https://nodejs.org/
  pause
  exit /b 1
)
node server.mjs
pause
