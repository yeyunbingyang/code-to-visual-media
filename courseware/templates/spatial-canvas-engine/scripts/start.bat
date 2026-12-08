@echo off
cd /d "%~dp0..\.."
echo Starting Spatial Canvas Engine on http://127.0.0.1:8769/templates/spatial-canvas-engine/index.html
start "" "http://127.0.0.1:8769/templates/spatial-canvas-engine/index.html"
python -m http.server 8769 --bind 127.0.0.1
