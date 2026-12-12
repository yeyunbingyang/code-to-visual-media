@echo off
cd /d "%~dp0..\..\..\.." || exit /b 1
echo Starting Gongbi GLB Sandbox on http://127.0.0.1:18778/templates/3D%%20Diorama/gongbi-glb-sandbox/index.html
python -m http.server 18778 --bind 127.0.0.1
