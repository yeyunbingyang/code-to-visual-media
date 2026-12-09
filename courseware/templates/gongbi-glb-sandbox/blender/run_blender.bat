@echo off
echo Running Blender 5.2.0 LTS headless modeling and GLB export...
"X:\blender-5.2.0-windows-x64\blender.exe" --background --python "%~dp0build_garden_mvp.py"
pause
