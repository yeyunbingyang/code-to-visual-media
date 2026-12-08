@echo off
cd /d "%~dp0"
echo Starting Unified 3D Courseware Hub on http://127.0.0.1:8769/
start "" "http://127.0.0.1:8769/"
python -m http.server 8769 --bind 127.0.0.1
