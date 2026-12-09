import http from "node:http";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");

const portArgIdx = process.argv.indexOf("--port");
const PORT = portArgIdx >= 0 && process.argv[portArgIdx + 1]
  ? Number(process.argv[portArgIdx + 1])
  : Number(process.env.PORT || 8770);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav"
};

const SERVICES = {
  "lemo-animi-studio": {
    port: 8777,
    cwd: path.join(REPO_ROOT, "video", "templates", "lemo-animi-studio"),
    cmd: process.platform === "win32" ? "python" : "python3",
    args: ["-X", "utf8", "scripts/server.py", "--port", "8777"],
    env: { PYTHONUTF8: "1" }
  },
  "mmd-model-viewer": {
    port: 8765,
    cwd: path.join(REPO_ROOT, "models", "templates", "mmd-model-viewer"),
    cmd: process.execPath,
    args: ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "8765"],
    env: {}
  },
  "scene-blocking-studio": {
    port: 8773,
    cwd: path.join(REPO_ROOT, "models", "templates", "scene-blocking-studio"),
    cmd: process.execPath,
    args: ["server/index.mjs", "--production"],
    env: {}
  }
};

const children = new Map();
const startingPromises = new Map();

function checkPort(port, timeoutMs = 600) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(val);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(port, "127.0.0.1");
  });
}

async function waitForPort(port, maxMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (await checkPort(port, 500)) return true;
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function getServicesStatus() {
  const out = {};
  await Promise.all(
    Object.entries(SERVICES).map(async ([id, cfg]) => {
      const online = await checkPort(cfg.port, 500);
      if (online) out[id] = { status: "online", port: cfg.port, url: `http://127.0.0.1:${cfg.port}/` };
      else if (startingPromises.has(id)) out[id] = { status: "starting", port: cfg.port, url: `http://127.0.0.1:${cfg.port}/` };
      else out[id] = { status: "offline", port: cfg.port, url: `http://127.0.0.1:${cfg.port}/` };
    })
  );
  return out;
}

async function startService(id) {
  const cfg = SERVICES[id];
  if (!cfg) return { ok: false, error: `Unknown service: ${id}` };
  if (await checkPort(cfg.port, 500)) {
    return { ok: true, id, port: cfg.port, status: "online", url: `http://127.0.0.1:${cfg.port}/` };
  }
  if (startingPromises.has(id)) {
    return startingPromises.get(id);
  }

  const p = (async () => {
    try {
      const child = spawn(cfg.cmd, cfg.args, {
        cwd: cfg.cwd,
        env: { ...process.env, ...cfg.env },
        stdio: "ignore",
        windowsHide: true
      });
      children.set(id, child);
      child.once("exit", () => {
        if (children.get(id) === child) children.delete(id);
      });

      const ready = await waitForPort(cfg.port, 16000);
      if (ready) {
        return { ok: true, id, port: cfg.port, status: "online", url: `http://127.0.0.1:${cfg.port}/` };
      }
      return { ok: false, id, port: cfg.port, status: "offline", error: "服务启动超时，请检查本地依赖环境。" };
    } catch (err) {
      return { ok: false, id, port: cfg.port, status: "offline", error: String(err?.message || err) };
    } finally {
      startingPromises.delete(id);
    }
  })();

  startingPromises.set(id, p);
  return p;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsed = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
    const pathname = decodeURIComponent(parsed.pathname);

    if (pathname === "/api/services/status" && req.method === "GET") {
      const services = await getServicesStatus();
      sendJson(res, 200, { ok: true, portalServer: true, services });
      return;
    }

    if (pathname === "/api/services/start" && req.method === "POST") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      let body = {};
      try { body = JSON.parse(raw || "{}"); } catch {}
      const result = await startService(body.id);
      sendJson(res, result.ok ? 200 : 500, result);
      return;
    }

    let relPath = pathname === "/" ? "/index.html" : pathname;
    const safePath = path.resolve(REPO_ROOT, "." + relPath);
    if (!safePath.startsWith(REPO_ROOT)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    let finalPath = safePath;
    if (fs.existsSync(finalPath) && fs.statSync(finalPath).isDirectory()) {
      finalPath = path.join(finalPath, "index.html");
    }

    if (!fs.existsSync(finalPath)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(finalPath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=60"
    });
    fs.createReadStream(finalPath).pipe(res);
  } catch (err) {
    sendJson(res, 500, { ok: false, error: String(err?.message || err) });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Code to Visual Media Unified Portal running at http://127.0.0.1:${PORT}/`);
});

function cleanup() {
  for (const child of children.values()) {
    try { child.kill(); } catch {}
  }
  server.close(() => process.exit(0));
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
