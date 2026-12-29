// API simulada com estado, servidor Next real e gateway como em produção (/api/* vai à API).
// Dados sintéticos. startApp() gera o build antes de subir; SKIP_BUILD=1 reaproveita o que já existe em .next.
// Com mais de um arquivo usando startApp(), execute com --test-concurrency=1: os builds dividem a mesma pasta.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const fail = (status, code) => [status, { statusCode: status, message: code ?? 'fixture', error: 'fixture', ...(code && { code }) }];

/** Reproduz o contrato de sessão do catálogo api-endpoints/auth.md nos modos redis e legacy. */
function createApi() {
  const api = {
    mode: 'redis',
    now: 0, // milissegundos somados ao relógio
    calls: [], // { route, token }
    faults: {}, // 'POST /rota': [status, code] | 'drop' (nem processa) | 'lose' (processa e perde a resposta)
    delays: {}, // 'POST /rota': ms entre processar e responder, ou (status) => Promise
    routes: {}, // rotas extras: 'GET /api/v1/x': ({ user, body, url, headers }) => [status, corpo]
    user: { id: 1, name: 'Pessoa Sintética', username: 'sintetico', password: 'senha-atual', permissions: ['ponto:read'], permissionsAvailable: true },
    sessions: new Map(),
    expired: new Set(),
  };
  let serial = 0;
  const issue = sid => {
    const session = api.sessions.get(sid);
    const n = ++serial;
    Object.assign(session, { access: `access.${sid}.${n}`, current: `refresh.${sid}.${n}` });
    return { accessToken: session.access, refreshToken: session.current, expires: 0, authenticated: true };
  };
  /** Abre uma sessão, como em outro login. No modo legacy só o último refresh vale. */
  api.open = () => {
    const sid = `s${++serial}`;
    api.sessions.set(sid, {});
    const tokens = issue(sid);
    api.legacyRefresh = tokens.refreshToken;
    return tokens;
  };
  api.expireAccess = () => { for (const session of api.sessions.values()) api.expired.add(session.access); };
  api.count = route => api.calls.filter(call => call.route === route).length;
  api.reset = () => {
    Object.assign(api, { mode: 'redis', now: 0, calls: [], faults: {}, delays: {}, routes: {}, legacyRefresh: undefined });
    api.user.password = 'senha-atual';
    api.sessions.clear();
    api.expired.clear();
  };

  const bearer = token => {
    const sid = token?.split('.')[1];
    if (!token?.startsWith('access.') || api.expired.has(token)) return fail(401);
    if (api.mode === 'redis' && !api.sessions.has(sid)) return fail(401, 'session_invalid');
    return sid;
  };
  const refresh = token => {
    const sid = token?.split('.')[1];
    if (api.mode === 'legacy') {
      if (token !== api.legacyRefresh) return fail(401);
      const tokens = issue(sid);
      api.legacyRefresh = tokens.refreshToken;
      return [201, tokens];
    }
    const session = api.sessions.get(sid);
    if (!session) return fail(401, 'session_invalid');
    const now = Date.now() + api.now;
    if (token === session.current) {
      Object.assign(session, { previous: token, rotatedAt: now });
      return [201, issue(sid)];
    }
    if (token === session.previous && now - session.rotatedAt < 15_000) return fail(409, 'refresh_conflict');
    api.sessions.delete(sid);
    return fail(401, 'refresh_obsolete');
  };
  const handle = (route, token, body, url, headers) => {
    if (route === 'GET /api/health') return [200, { version: '0.0.0' }];
    if (/^GET \/api\/v1\/(lines|points|categories)$/.test(route)) return api.routes[route]?.({ url }) ?? [200, []];
    if (route === 'POST /api/v1/auth/login') {
      return body.username === api.user.username && body.password === api.user.password ? [200, api.open()] : fail(401);
    }
    if (route === 'POST /api/v1/auth/refresh') return refresh(body.refreshToken);
    if (route === 'POST /api/v1/auth/invitations/accept') return api.routes[route]?.({ body }) ?? fail(404, 'invitation_invalid');
    const sid = bearer(token);
    if (Array.isArray(sid)) return sid;
    if (route === 'POST /api/v1/auth/logout') {
      if (api.mode === 'redis') api.sessions.delete(sid);
      api.legacyRefresh = undefined;
      return [204];
    }
    const { password, ...user } = api.user;
    if (route === 'GET /api/v1/users/me') return [200, user];
    if (route === 'PATCH /api/v1/users/me') {
      api.profile = body;
      if (body.currentPassword !== password) return [400, { statusCode: 400, message: 'Senha atual incorreta.' }];
      if (body.newPassword) {
        api.user.password = body.newPassword;
        api.sessions.clear();
        api.legacyRefresh = undefined;
      }
      return [200, user];
    }
    return api.routes[route]?.({ user, body, url, headers }) ?? fail(404);
  };

  api.server = http.createServer(async (req, res) => {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const url = new URL(req.url, 'http://api');
    const route = `${req.method} ${url.pathname}`;
    const token = req.headers.authorization?.slice(7);
    api.calls.push({ route, token });
    const fault = api.faults[route];
    if (fault === 'drop') return res.destroy();
    const [status, body, responseHeaders] = Array.isArray(fault) ? fail(...fault) : handle(route, token, raw && JSON.parse(raw), url, req.headers);
    if (fault === 'lose') return res.destroy();
    const delay = api.delays[route];
    if (typeof delay === 'function') await delay(status);
    else if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    res.writeHead(status, responseHeaders ?? { 'content-type': 'application/json' });
    res.end(responseHeaders && Buffer.isBuffer(body) ? body : body === undefined ? undefined : JSON.stringify(body));
  });
  return api;
}

/** Sobe API, Next e gateway. `device()` devolve um navegador HTTP com cookies próprios. */
async function startApp() {
  const api = createApi();
  const apiPort = await listen(api.server);
  const reservation = http.createServer();
  const webPort = await listen(reservation);
  await new Promise(resolve => reservation.close(resolve));

  let logs = '';
  const env = { ...process.env, NODE_ENV: 'production', API_BASE_URL: `http://127.0.0.1:${apiPort}`, NEXT_TELEMETRY_DISABLED: '1' };
  if (!process.env.SKIP_BUILD) {
    const build = spawn('npm run build', { cwd: root, env, shell: true });
    for (const stream of [build.stdout, build.stderr]) stream.on('data', chunk => { logs = (logs + chunk).slice(-10000); });
    const code = await new Promise(resolve => build.on('exit', resolve));
    if (code) { await new Promise(resolve => api.server.close(resolve)); throw new Error('Build falhou: ' + logs); }
    logs = '';
  }
  const web = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '-H', '127.0.0.1', '-p', String(webPort)], {
    cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const stream of [web.stdout, web.stderr]) stream.on('data', chunk => { logs = (logs + chunk).slice(-10000); });

  const gateway = http.createServer((req, res) => {
    const port = req.url.startsWith('/api/') ? apiPort : webPort;
    const upstream = http.request({ hostname: '127.0.0.1', port, path: req.url, method: req.method, headers: req.headers }, incoming => {
      res.writeHead(incoming.statusCode, incoming.headers);
      incoming.pipe(res);
    });
    upstream.on('error', () => res.destroy());
    req.pipe(upstream);
  });
  const origin = `http://127.0.0.1:${await listen(gateway)}`;

  const stop = async () => {
    // No Windows o Next deixa um processo filho; encerrar só a árvore iniciada aqui.
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(web.pid), '/T', '/F']);
    else web.kill('SIGTERM');
    for (const server of [gateway, api.server]) {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  };
  for (let i = 0; !/Ready in/.test(logs); i++) {
    if (web.exitCode !== null || i === 200) { await stop(); throw new Error('Next não iniciou: ' + logs); }
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  function device(tokens) {
    const jar = new Map();
    if (tokens) jar.set('raizes_access', tokens.accessToken).set('raizes_refresh', tokens.refreshToken);
    const request = async (pathname, { headers, ...init } = {}) => {
      const cookie = [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
      const response = await fetch(origin + pathname, { redirect: 'manual', ...init, headers: { cookie, ...headers } });
      for (const line of response.headers.getSetCookie()) {
        const [, name, value] = line.match(/^([^=]+)=([^;]*)/);
        if (/Max-Age=0/i.test(line)) jar.delete(name); else jar.set(name, value);
      }
      return response;
    };
    /** Chama a Server Action pelo protocolo do Next, a partir de uma página que a contém. FormData vai no último argumento. */
    const action = async (page, name, args = []) => {
      const manifest = JSON.parse(fs.readFileSync(path.join(root, '.next/server/server-reference-manifest.json'), 'utf8'));
      const id = Object.keys(manifest.node).find(key => manifest.node[key].exportedName === name);
      if (!id) throw new Error(`Server Action não encontrada: ${name}`);
      const body = new FormData();
      const encoded = args.map((arg, index) => {
        if (!(arg instanceof FormData)) return arg;
        for (const [key, value] of arg) body.append(`_${index + 1}_${key}`, value);
        return `$K${(index + 1).toString(16)}`;
      });
      body.append('0', JSON.stringify(encoded));
      return request(page, { method: 'POST', headers: { origin, 'next-action': id }, body });
    };
    return { jar, request, action };
  }

  return { api, origin, device, stop, logs: () => logs };
}

/** Destino de um redirecionamento, inclusive o que o App Router envia no corpo após o 200. */
async function redirectOf(response) {
  const header = response.headers.get('x-action-redirect')?.split(';')[0] ?? response.headers.get('location');
  if (header) return header.replace(/^https?:\/\/[^/]+/, '');
  const digest = (await response.text()).match(/NEXT_REDIRECT;(?:replace|push);([^;]+);307;/);
  return digest?.[1];
}

module.exports = { startApp, redirectOf };
