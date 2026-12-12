@echo off
cd /d "%~dp0\..\.."
echo Starting Gongbi GLB Sandbox on http://127.0.0.1:18778/templates/gongbi-glb-sandbox/index.html
python -m http.server 18778 --bind 127.0.0.1
