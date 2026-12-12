@echo off
cd /d "%~dp0..\.."
echo Starting Spatial Canvas Engine (Live Reload) on http://127.0.0.1:8769/templates/spatial-canvas-engine/index.html
start "" "http://127.0.0.1:8769/templates/spatial-canvas-engine/index.html"
where node >nul 2>nul && (node scripts\live_server.mjs) || (python -m http.server 8769 --bind 127.0.0.1)
