@echo off
cd /d "%~dp0..\.."
echo Starting Map Sandbox 3D Courseware on http://127.0.0.1:8776/templates/map-sandbox/index.html
start "" "http://127.0.0.1:8776/templates/map-sandbox/index.html"
python -m http.server 8776 --bind 127.0.0.1
