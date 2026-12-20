import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backend = path.join(root, 'backend');
const frontend = path.join(root, 'frontend');
const isWindows = process.platform === 'win32';
const python = isWindows
  ? path.join(root, '.venv', 'Scripts', 'python.exe')
  : path.join(root, '.venv', 'bin', 'python');

for (const [label, file] of [
  ['Python environment', python],
  ['Frontend dependencies', path.join(frontend, 'node_modules', 'vite', 'bin', 'vite.js')],
]) {
  if (!existsSync(file)) {
    console.error(`${label} are missing. Follow the one-time setup in README.md, then run npm run dev again.`);
    process.exit(1);
  }
}

async function findAvailablePort(startPort) {
  for (let port = startPort; port < startPort + 20; port += 1) {
    const available = await new Promise((resolve) => {
      const server = net.createServer();
      server.once('error', () => resolve(false));
      server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
    });
    if (available) return port;
  }
  throw new Error(`No free API port found between ${startPort} and ${startPort + 19}.`);
}

const children = [];
const apiPortPromise = findAvailablePort(8000);
const apiPort = await apiPortPromise;

let frontendProcess;
if (isWindows) {
  frontendProcess = spawn(
    process.env.ComSpec || 'cmd.exe',
    ['/d', '/s', '/c', 'npm run dev -- --host 127.0.0.1'],
    {
      cwd: frontend,
      env: { ...process.env, VITE_API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
      stdio: 'inherit',
      windowsHide: true,
    },
  );
} else {
  frontendProcess = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1'], {
    cwd: frontend,
    env: { ...process.env, VITE_API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
    stdio: 'inherit',
  });
}
children.push(frontendProcess);

console.log(`\nVidyora is starting. Frontend: http://localhost:5173  |  API health: http://127.0.0.1:${apiPort}/health  |  API docs: http://127.0.0.1:${apiPort}/docs\n`);

const backendProcess = spawn(
  python,
  ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(apiPort)],
  {
    cwd: backend,
    // The backend loads backend/.env itself. Do not inject the old SQLite demo URL here.
    env: { ...process.env },
    stdio: 'inherit',
  },
);
children.push(backendProcess);

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.pid || child.exitCode !== null) continue;
    if (isWindows) {
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true });
    } else {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(code), 250);
}

for (const child of children) {
  child.on('error', (error) => {
    console.error(`Could not start a Vidyora service: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping && code !== 0) stop(code || 1);
  });
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
