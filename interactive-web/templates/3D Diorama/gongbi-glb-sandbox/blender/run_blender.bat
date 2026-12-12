@echo off
echo Rebuilding Full 5-Zone Jiangnan Garden GLB with Blender 5.2.0 LTS...
"X:\blender-5.2.0-windows-x64\blender.exe" --background --python "%~dp0build_garden_full.py"
echo Done! Output: assets\garden_full.glb
