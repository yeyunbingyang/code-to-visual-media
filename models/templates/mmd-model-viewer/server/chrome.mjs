import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

// Windows 上同一配置目录会复用已有 GPU 进程。工作台独用工程库下的配置与缓存。
export const gpuFlag = '--force-high-performance-gpu';
export function openStudio(home, url) {
  const chrome = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean)
    .map((dir) => path.join(dir, 'Google/Chrome/Application/chrome.exe'))
    .find((file)=>fs.existsSync(file));
  const fallback=()=>spawn('rundll32.exe',['url.dll,FileProtocolHandler',url], {windowsHide:true,stdio:'ignore'}).unref();
  if(!chrome) return fallback();
  const cache=path.join(home,'cache');
  const child=spawn(chrome,[gpuFlag,'--user-data-dir='+path.join(home,'chrome-studio'),
    '--disk-cache-dir='+path.join(cache,'chrome'),'--no-first-run','--no-default-browser-check',
    '--disable-background-networking','--app='+url],
    {env:{...process.env,TEMP:cache,TMP:cache},detached:true,stdio:'ignore',windowsHide:true});
  child.once('error',fallback);
  child.unref();
}
