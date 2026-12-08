// Seam 2 check and screenshot capture, with no dependencies: serves game/ with serve.ts, drives
// desktop Chrome headless over the DevTools protocol (Node's built-in WebSocket), loads the game
// and every scene in shots.json, fails on any console error or request outside localhost, and
// writes each scene as a JPEG into screenshots/ within the kit's limits.
//
//   node tools/capture-shots.mjs [--chrome <path>] [--live-shot <file.jpg>]
// --live-shot also saves a frame of the live game after Player 1 has sprinted right and shot.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const chromePath = args.includes('--chrome') ? args[args.indexOf('--chrome') + 1] : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SERVER_PORT = 8765;
const DEBUG_PORT = 9333;
const WIDTH = 1280;
const HEIGHT = 720;
const MAX_BYTES = 256 * 1024;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url) {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {}
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${url}`);
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
    } else if (data.method) {
      for (const fn of listeners) fn(data);
    }
  };
  return new Promise((resolve) => {
    ws.onopen = () => resolve({
      send(method, params = {}) {
        id += 1;
        ws.send(JSON.stringify({ id, method, params }));
        return new Promise((res, rej) => pending.set(id, { resolve: res, reject: rej }));
      },
      on(fn) { listeners.push(fn); },
      close() { ws.close(); },
    });
  });
}

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(SERVER_PORT)], { stdio: 'ignore' });
const profile = mkdtempSync(join(tmpdir(), 'pitchside-chrome-'));
const chrome = spawn(chromePath, [
  '--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`,
  `--window-size=${WIDTH},${HEIGHT}`, '--hide-scrollbars', '--force-device-scale-factor=1',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank',
], { stdio: 'ignore' });

let failed = false;
try {
  await waitFor(`http://127.0.0.1:${SERVER_PORT}/`);
  await waitFor(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
  const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
  const page = targets.find((t) => t.type === 'page');
  const cdp = await connect(page.webSocketDebuggerUrl);
  const problems = [];
  cdp.on(({ method, params }) => {
    if (method === 'Runtime.consoleAPICalled' && (params.type === 'error' || params.type === 'warning')) {
      problems.push(`console.${params.type}: ${params.args.map((a) => a.value ?? a.description).join(' ')}`);
    }
    if (method === 'Runtime.exceptionThrown') problems.push(`exception: ${params.exceptionDetails.exception?.description ?? params.exceptionDetails.text}`);
    if (method === 'Log.entryAdded' && params.entry.level === 'error') problems.push(`log: ${params.entry.text} ${params.entry.url ?? ''}`);
    if (method === 'Network.requestWillBeSent') {
      const url = new URL(params.request.url);
      const local = url.protocol === 'data:' || url.hostname === '127.0.0.1' || url.hostname === 'localhost';
      if (!local) problems.push(`outside request: ${params.request.url}`);
    }
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });

  const base = `http://127.0.0.1:${SERVER_PORT}/`;
  // The title screen and its menus must load cleanly.
  await cdp.send('Page.navigate', { url: base });
  await sleep(1200);
  // The live game (menus skipped): it must run a few seconds without a problem.
  await cdp.send('Page.navigate', { url: `${base}?play` });
  await sleep(1800);
  // Play a moment as Player 1: hold D and Shift, then press K.
  const key = (type, code, key, keyCode) => cdp.send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: keyCode });
  await key('keyDown', 'ShiftLeft', 'Shift', 16);
  await key('keyDown', 'KeyD', 'd', 68);
  await sleep(1500);
  await key('keyDown', 'KeyK', 'k', 75);
  await sleep(50);
  await key('keyUp', 'KeyK', 'k', 75);
  await sleep(250);
  if (args.includes('--live-shot')) {
    const frame = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
    writeFileSync(args[args.indexOf('--live-shot') + 1], Buffer.from(frame.data, 'base64'));
  }
  await key('keyUp', 'KeyD', 'd', 68);
  await key('keyUp', 'ShiftLeft', 'Shift', 16);
  const live = await cdp.send('Runtime.evaluate', { expression: 'document.title', returnByValue: true });
  console.log(`live game "${live.result.value}": ${problems.length ? 'PROBLEMS' : 'ok'}`);

  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  mkdirSync(join(root, 'screenshots'), { recursive: true });
  for (const { name, query } of shots) {
    await cdp.send('Page.navigate', { url: base + query });
    let ready = false;
    for (let i = 0; i < 100 && !ready; i += 1) {
      await sleep(100);
      const r = await cdp.send('Runtime.evaluate', { expression: 'document.documentElement.dataset.shotReady === "true"', returnByValue: true });
      ready = r.result.value === true;
    }
    if (!ready) problems.push(`${name}: scene never became ready`);
    let quality = 88;
    let bytes;
    do {
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
      bytes = Buffer.from(shot.data, 'base64');
      quality -= 6;
    } while (bytes.length > MAX_BYTES && quality > 30);
    writeFileSync(join(root, 'screenshots', name), bytes);
    console.log(`${name} (${query}): ${(bytes.length / 1024).toFixed(0)} KiB, quality ${quality + 6}`);
  }
  cdp.close();
  if (problems.length) {
    failed = true;
    console.error(problems.join('\n'));
  } else {
    console.log('no console error, no request outside localhost');
  }
} catch (err) {
  failed = true;
  console.error(err);
} finally {
  chrome.kill();
  server.kill();
  await sleep(300);
  rmSync(profile, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
