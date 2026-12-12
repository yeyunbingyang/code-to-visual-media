@echo off
cd /d "%~dp0..\.."
echo Starting Popup Book 3D Courseware on http://127.0.0.1:8777/templates/popup-book/index.html
start "" "http://127.0.0.1:8777/templates/popup-book/index.html"
python -m http.server 8777 --bind 127.0.0.1
