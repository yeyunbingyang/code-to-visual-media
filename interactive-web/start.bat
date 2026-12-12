@echo off
cd /d "%~dp0"
echo Starting Unified 3D Courseware Hub (Live Reload) on http://127.0.0.1:8769/
start "" "http://127.0.0.1:8769/"
where node >nul 2>nul && (node scripts\live_server.mjs) || (python -m http.server 8769 --bind 127.0.0.1)
