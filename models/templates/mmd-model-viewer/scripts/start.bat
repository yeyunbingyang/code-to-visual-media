@echo off
setlocal
cd /d "%~dp0.."
set "NEXT_TELEMETRY_DISABLED=1"
if not defined MMD_HOME set "MMD_HOME=X:\MMD-Studio"
set "TEMP=%MMD_HOME%\cache"
set "TMP=%TEMP%"
set "npm_config_cache=%TEMP%\npm"
if not exist "%TEMP%" mkdir "%TEMP%"
if not exist "%TEMP%" goto fail
if not exist "node_modules\next\package.json" goto install
if not exist "node_modules\fflate\package.json" goto install
if not exist "node_modules\pinyin-pro\package.json" goto install
if not exist ".next\BUILD_ID" goto build
if exist "dist\index.html" goto run
goto build
:install
call npm ci --no-audit --no-fund || goto fail
:build
call npm run build || goto fail
:run
node server\start.mjs %*
if errorlevel 1 goto fail
exit /b 0
:fail
pause
exit /b 1
