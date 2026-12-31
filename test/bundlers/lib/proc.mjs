import { spawn } from 'node:child_process';
import net from 'node:net';

// Starts a command in its own process group so a timeout can stop all of it.
// Only processes started here are stopped.
export function startProcess(command, args, { cwd, env = {} } = {}) {
  const child = spawn(command, args, {
    cwd,
    detached: true,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  const keep = (chunk) => {
    output = (output + chunk.toString()).slice(-20000);
  };
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  const done = new Promise((resolve) => {
    child.on('error', (error) => resolve({ code: -1, error: error.message }));
    child.on('close', (code, signal) => resolve({ code, signal }));
  });
  return {
    child,
    done,
    output: () => output,
    kill: () => killGroup(child),
  };
}

export function killGroup(child) {
  if (!child.pid) return;
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    // The group is already gone
  }
}

// Runs a command to the end, or until the time limit. Returns the outcome.
export async function runWithLimit(command, args, { cwd, timeoutMs, env }) {
  const proc = startProcess(command, args, { cwd, env });
  let timer;
  const limit = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), timeoutMs);
  });
  const outcome = await Promise.race([
    proc.done.then((result) => ({ ...result, timedOut: false })),
    limit,
  ]);
  clearTimeout(timer);
  proc.kill();
  await proc.done;
  return { ...outcome, output: proc.output() };
}

export function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

export async function waitForHttp(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await fetch(url);
      return true;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
  return false;
}
