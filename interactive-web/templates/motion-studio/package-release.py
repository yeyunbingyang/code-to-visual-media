from pathlib import Path
import zipfile,subprocess,json
root=Path(__file__).parent
out=root.parent/'out'
out.mkdir(exist_ok=True)
subprocess.run(["node","release-check.cjs","--selftest"],cwd=root,check=True)
version=json.loads((root/"package.json").read_text())["version"]
for name in [f"Motion-Assets-v{version}.zip",f"Motion-Project-v{version}.zip"]:
 dest=out/name
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
  for f in sorted(root.rglob('*')):
   rel=f.relative_to(root)
   if not f.is_file() or 'node_modules' in f.parts:continue
   if rel.parts[0]=='lessons':continue
   if rel.parts[0]=='history' and not f.name.endswith('v0.6.0.html'):continue
   if 'Assets' in name and not (rel.parts[0] in ['psd','assets','masks','source','docs'] or f.name.startswith('Motion-Goal')):continue
   z.write(f,rel)
 with zipfile.ZipFile(dest) as z:
  assert z.testzip() is None
  assert len([n for n in z.namelist() if n.endswith('.psd')])==4
  print(dest,len(z.namelist()),dest.stat().st_size)
