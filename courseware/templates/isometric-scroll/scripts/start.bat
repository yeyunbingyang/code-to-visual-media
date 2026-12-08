@echo off
cd /d "%~dp0..\.."
echo Starting Isometric Ancient Scroll Courseware on http://127.0.0.1:8778/templates/isometric-scroll/index.html
start "" "http://127.0.0.1:8778/templates/isometric-scroll/index.html"
python -m http.server 8778 --bind 127.0.0.1
