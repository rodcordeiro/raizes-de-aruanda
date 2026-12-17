// Regression at the HTTP boundary: Next.js behind a gateway routing /api/* to Nest.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
let api, gateway, web, origin, refreshCalls = 0, mode = 'ok', logs = '';
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const close = server => new Promise(resolve => server?.close(resolve));
function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

before(async () => {
  api = http.createServer(async (req, res) => {
    if (req.url === '/api/v1/auth/refresh' && req.method === 'POST') {
      refreshCalls++;
      let raw = ''; for await (const chunk of req) raw += chunk;
      assert.deepEqual(JSON.parse(raw), { refreshToken: 'fixture-refresh' });
      if (mode === 'invalid') return json(res, 401, { message: 'Unauthorized' });
      if (mode === 'malformed') return json(res, 201, {});
      if (mode === 'network') return res.destroy();
      return json(res, 201, { accessToken: 'fixture-new-access', refreshToken: 'fixture-new-refresh' });
    }
    if (req.url === '/api/v1/users/me') {
      return req.headers.authorization === 'Bearer fixture-new-access'
        ? json(res, 200, { id: 1, name: 'Fixture User', username: 'fixture', permissions: ['ponto:read'] })
        : json(res, 401, { message: 'Unauthorized' });
    }
    if (req.url.startsWith('/api/v1/lines') || req.url.startsWith('/api/v1/points')) return json(res, 200, []);
    return json(res, 404, { message: `Cannot ${req.method} ${req.url}`, error: 'Not Found', statusCode: 404 });
  });
  const apiPort = await listen(api);
  const reservation = http.createServer(); const webPort = await listen(reservation); await close(reservation);
  web = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '--webpack', '-H', '127.0.0.1', '-p', String(webPort)], {
    cwd: root, env: { ...process.env, API_BASE_URL: `http://127.0.0.1:${apiPort}`, NEXT_TELEMETRY_DISABLED: '1' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  for (const stream of [web.stdout, web.stderr]) stream.on('data', chunk => { logs = (logs + chunk).slice(-10000); });
  gateway = http.createServer((req, res) => {
    const port = req.url.startsWith('/api/') ? apiPort : webPort;
    const upstream = http.request({ hostname: '127.0.0.1', port, path: req.url, method: req.method, headers: req.headers }, incoming => {
      res.writeHead(incoming.statusCode, incoming.headers); incoming.pipe(res);
    });
    upstream.on('error', () => { res.writeHead(502); res.end(); });
    req.pipe(upstream);
  });
  origin = `http://127.0.0.1:${await listen(gateway)}`;
  for (let i = 0; i < 150; i++) {
    if (web.exitCode !== null) throw new Error(logs);
    if (/Ready in/.test(logs)) return;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error('Next did not start: ' + logs);
}, { timeout: 40000 });
after(async () => {
  web?.kill('SIGTERM');
  gateway?.closeAllConnections(); api?.closeAllConnections();
  if (gateway) await close(gateway); if (api) await close(api);
});
const request = (pathname, cookie = '') => fetch(origin + pathname, { redirect: 'manual', headers: { cookie } });
const pathOf = response => new URL(response.headers.get('location'), origin).pathname;
// App Router can stream a redirect as a meta refresh after the 200 headers.
async function pageRedirect(response) {
  if (response.status === 307) return pathOf(response);
  assert.equal(response.status, 200);
  const body = await response.text();
  const meta = body.match(/<meta http-equiv="refresh" content="[^"]*;url=([^"]+)"/i);
  const digest = body.match(/NEXT_REDIRECT;(?:replace|push);([^;]+);307;/);
  assert.ok(meta || digest, 'expected a streamed redirect');
  return new URL((meta || digest)[1], origin).pathname;
}
const fixture = 'raizes_refresh=fixture-refresh';

test('expired session redirects to refresh on the frontend, not to Nest 404', async () => {
  const expired = await request('/admin/pontos', 'raizes_access=fixture-expired; ' + fixture);
  const destination = await pageRedirect(expired);
  const refreshed = await request(destination, fixture);
  assert.notEqual(refreshed.status, 404, 'refresh must not reach the backend /api namespace');
  assert.equal(destination, '/admin/session/refresh');
  assert.equal(await pageRedirect(await request('/admin/pontos', fixture)), destination);
  assert.equal(refreshed.status, 303);
  assert.equal(pathOf(refreshed), '/admin/pontos');
  assert.match(refreshed.headers.get('set-cookie'), /raizes_access=fixture-new-access/);
  assert.match(refreshed.headers.get('set-cookie'), /raizes_refresh=fixture-new-refresh/);
  assert.match(refreshed.headers.get('set-cookie'), /HttpOnly/i);
  assert.equal(refreshCalls, 1);
  const panel = await request('/admin/pontos', 'raizes_access=fixture-new-access; raizes_refresh=fixture-new-refresh');
  assert.equal(panel.status, 200);
  const html = await panel.text();
  assert.match(html, /Fixture User/);
  assert.doesNotMatch(html, /NEXT_REDIRECT;replace;\/admin\/session\/refresh/);
});

test('missing session goes directly to login without an API refresh', async () => {
  const before = refreshCalls;
  const expired = await request('/admin/pontos');
  assert.equal(await pageRedirect(expired), '/admin/login');
  assert.equal(refreshCalls, before);
  assert.equal((await request('/admin/login')).status, 200);
});

test('expired or invalid refresh recovers at login and clears cookies', async () => {
  for (const failure of ['invalid', 'malformed', 'network']) {
    mode = failure;
    const result = await request('/admin/session/refresh', fixture);
    assert.equal(result.status, 303, failure);
    assert.equal(pathOf(result), '/admin/login');
    assert.match(result.headers.get('set-cookie'), /raizes_access=;/);
    assert.match(result.headers.get('set-cookie'), /raizes_refresh=;/);
  }
  mode = 'ok';
});

test('direct navigation without refresh cookie clears stale session and returns login', async () => {
  const result = await request('/admin/session/refresh');
  assert.equal(result.status, 303);
  assert.equal(pathOf(result), '/admin/login');
  assert.match(result.headers.get('set-cookie'), /raizes_access=;/);
  assert.match(result.headers.get('set-cookie'), /raizes_refresh=;/);
});

test('refresh only accepts local admin return URLs', async () => {
  for (const [next, expected] of [
    ['/admin/linhas?ok=1', '/admin/linhas?ok=1'],
    ['//external.invalid/', '/admin/pontos'],
    ['/admin/../outside', '/admin/pontos'],
    ['/admin/session/refresh', '/admin/pontos'],
  ]) {
    const result = await request('/admin/session/refresh?next=' + encodeURIComponent(next), fixture);
    assert.equal(result.status, 303);
    assert.equal(result.headers.get('location'), expected);
    assert.equal(result.headers.get('cache-control'), 'no-store');
  }
});
