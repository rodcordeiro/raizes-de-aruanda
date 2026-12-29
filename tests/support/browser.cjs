// Edge ou Chrome já instalado, controlado por CDP com o WebSocket do Node. Sem dependência nova.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const executable = [
  process.env.BROWSER_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(file => file && fs.existsSync(file));

/** Abre um navegador com perfil temporário. Cada `device()` tem cookies isolados. */
async function startBrowser() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'raizes-browser-'));
  const child = spawn(executable, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-component-update', '--disable-background-networking', 'about:blank',
  ], { stdio: 'ignore' });
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; !fs.existsSync(portFile) || !fs.readFileSync(portFile, 'utf8').includes('\n'); i++) {
    if (i === 400) { child.kill(); throw new Error('Navegador não iniciou'); }
    await wait(100);
  }
  const [port, target] = fs.readFileSync(portFile, 'utf8').split('\n');
  const socket = new WebSocket(`ws://127.0.0.1:${port}${target.trim()}`);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let serial = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (!id) return;
    const { resolve, reject } = pending.get(id);
    pending.delete(id);
    if (error) reject(new Error(error.message)); else resolve(result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    pending.set(++serial, { resolve, reject });
    socket.send(JSON.stringify({ id: serial, method, params, sessionId }));
  });

  async function device() {
    const { browserContextId } = await send('Target.createBrowserContext');
    /** `script` roda antes do código da página. `call` envia comandos CDP à aba. */
    const tab = async (url, script) => {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const call = (method, params) => send(method, params, sessionId);
      await call('Page.enable');
      // Aba oculta não desenha, e o React só revela conteúdo transmitido ao desenhar.
      await call('Emulation.setFocusEmulationEnabled', { enabled: true });
      if (script) await call('Page.addScriptToEvaluateOnNewDocument', { source: script });
      const evaluate = async expression => (await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
      const until = async (expression, limit = 30000) => {
        for (const end = Date.now() + limit; Date.now() < end; await wait(50)) {
          if (await evaluate(expression).catch(() => false)) return;
        }
        throw new Error(`Tempo esgotado: ${expression}\n${await evaluate('location.href + "\\n" + document.body.innerText')}`);
      };
      await call('Page.navigate', { url });
      return { call, evaluate, until, close: () => send('Target.closeTarget', { targetId }) };
    };
    return {
      tab,
      setCookies: (url, values) => send('Storage.setCookies', {
        browserContextId, cookies: Object.entries(values).map(([name, value]) => ({ name, value, url, httpOnly: true, sameSite: 'Lax' })),
      }),
      cookies: async () => Object.fromEntries((await send('Storage.getCookies', { browserContextId })).cookies.map(({ name, value }) => [name, value])),
    };
  }

  const stop = async () => {
    const exited = new Promise(resolve => child.once('exit', resolve));
    await send('Browser.close').catch(() => child.kill());
    await exited;
    await wait(300);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };
  return { device, stop };
}

module.exports = { executable, startBrowser };
