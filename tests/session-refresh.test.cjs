// Regras de sessão (SPEC-080 A18 a A23) pelo que o navegador observa: cookies, status e destino.
const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, redirectOf } = require('./support/app.cjs');
const { executable, startBrowser } = require('./support/browser.cjs');

const PAGE = '/admin/session/refresh';
const STATE = '/admin/session/state';
const REFRESH = 'POST /api/v1/auth/refresh', LOGIN = 'POST /api/v1/auth/login', LOGOUT = 'POST /api/v1/auth/logout';
const ME = 'GET /api/v1/users/me', PROFILE = 'PATCH /api/v1/users/me';
let app, api;

before(async () => {
  app = await startApp();
  api = app.api;
}, { timeout: 300000 });
after(() => app?.stop());
beforeEach(() => api.reset());

const signedIn = () => app.device(api.open());
const renew = (device, headers) => device.request(STATE, { method: 'POST', headers: { origin: app.origin, ...headers } });
const cookiesOf = device => Object.fromEntries(device.jar);
const form = values => { const data = new FormData(); for (const [key, value] of Object.entries(values)) data.set(key, value); return data; };
const signIn = (device, password = 'senha-atual') =>
  device.action('/admin/login', 'login', [{ error: '' }, form({ username: 'sintetico', password })]);
const opens = async device => (await (await device.request('/admin/pontos')).text()).includes('Pessoa Sintética');

test('A20: login vale 15 dias e cada renovação passa a valer 10, em cookies HttpOnly', async () => {
  const device = app.device();
  const entered = await signIn(device);
  assert.equal(await redirectOf(entered), '/admin/pontos');
  const check = (response, days) => {
    const [access, refresh, ...rest] = response.headers.getSetCookie();
    assert.deepEqual(rest, []);
    assert.match(access, /^raizes_access=access.*Max-Age=3600;.*HttpOnly/i);
    assert.match(refresh, new RegExp(`^raizes_refresh=refresh.*Max-Age=${days * 86400};.*HttpOnly`, 'i'));
  };
  check(entered, 15);

  api.expireAccess();
  const panel = await device.request('/admin/linhas');
  assert.equal(await redirectOf(panel), `${PAGE}?next=%2Fadmin%2Flinhas`);
  const renewed = await renew(device);
  check(renewed, 10);
  assert.equal(renewed.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await renewed.json(), { state: 'renewed' }, 'a resposta não pode levar tokens ao navegador');
  assert.ok(await opens(device));
});

test('nenhum GET renova nem apaga a sessão', async () => {
  const device = signedIn();
  api.expireAccess();
  const cookies = cookiesOf(device);
  assert.equal((await device.request(PAGE)).status, 200);
  assert.deepEqual(await (await device.request(STATE)).json(), { state: 'expired' });
  assert.deepEqual(cookiesOf(device), cookies);
  assert.equal(api.count(REFRESH), 0);
});

test('A21: de duas renovações simultâneas uma vence, e a perdedora não altera cookies', async () => {
  for (const [mode, status] of [['redis', 409], ['legacy', 401]]) {
    api.reset();
    api.mode = mode;
    const device = signedIn();
    api.expireAccess();
    api.delays[REFRESH] = 200;
    const responses = await Promise.all([renew(device), renew(device)]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, status], mode);
    const loser = responses.find(r => r.status !== 200);
    assert.deepEqual(loser.headers.getSetCookie(), [], mode);
    assert.ok(await opens(device), mode);
  }
});

test('A23: indisponibilidade no acesso ou na renovação preserva os cookies e a sessão volta sozinha', async () => {
  for (const fault of [[503, 'session_unavailable'], [503, 'access_pending'], [429], [500], 'drop']) {
    api.reset();
    const device = signedIn();
    const cookies = cookiesOf(device);
    api.faults[ME] = fault;
    const panel = await device.request('/admin/linhas');
    assert.match(await redirectOf(panel), /^\/admin\/session\/refresh/, String(fault));
    assert.deepEqual(await (await device.request(STATE)).json(), { state: 'unavailable' });

    api.faults = { [REFRESH]: fault };
    api.expireAccess();
    const response = await renew(device);
    assert.equal(response.status, 503, String(fault));
    assert.deepEqual(cookiesOf(device), cookies, String(fault));

    api.faults = {};
    assert.equal((await renew(device)).status, 200);
    assert.ok(await opens(device));
  }
});

test('sessão encerrada ou refresh recusado pede login sem que a recusa apague cookies', async () => {
  for (const prepare of [
    () => api.sessions.clear(), // session_invalid
    () => { api.now = 20_000; }, // refresh_obsolete, já rotacionado
    () => { api.mode = 'legacy'; api.legacyRefresh = 'outro'; }, // 401 sem code
  ]) {
    api.reset();
    const device = signedIn();
    const cookies = cookiesOf(device);
    await renew(app.device({ accessToken: cookies.raizes_access, refreshToken: cookies.raizes_refresh }));
    prepare();
    const response = await renew(device);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { state: 'refused' });
    assert.deepEqual(cookiesOf(device), cookies);
  }
  const visitor = app.device();
  assert.equal(await redirectOf(await visitor.request('/admin/pontos')), '/admin/login');
  assert.equal(await redirectOf(await visitor.request(PAGE)), '/admin/login');
});

test('renovação de outra origem é recusada antes de chegar à API', async () => {
  const device = signedIn();
  for (const headers of [{ origin: 'https://externo.invalid' }, { origin: 'null' }, { origin: '' }, { 'sec-fetch-site': 'cross-site' }]) {
    assert.equal((await renew(device, headers)).status, 403, JSON.stringify(headers));
  }
  assert.equal(api.count(REFRESH), 0);
  assert.equal((await renew(device, { origin: 'https://publico.invalid', 'x-forwarded-host': 'publico.invalid' })).status, 200);
});

test('o retorno da recuperação nunca sai do painel nem volta às rotas de sessão', async () => {
  const device = signedIn();
  for (const [next, expected] of [
    ['/admin/linhas?page=2', '/admin/linhas?page=2'],
    ...['https://externo.invalid/admin/x', '//externo.invalid/', '/admin/\\externo.invalid', '/admin/%2e%2e//externo.invalid',
      '/admin/../fora', '/admin/login', PAGE, STATE].map(value => [value, '/admin/pontos']),
  ]) {
    const html = await (await device.request(`${PAGE}?next=${encodeURIComponent(next)}`)).text();
    assert.ok(html.includes(`\\"target\\":\\"${expected}\\"`), next);
  }
});

test('A18: sair encerra só a sessão atual na API, mesmo com o access vencido', async () => {
  for (const expired of [false, true]) {
    api.reset();
    const [here, there] = [signedIn(), signedIn()];
    const stolen = app.device({ accessToken: here.jar.get('raizes_access'), refreshToken: here.jar.get('raizes_refresh') });
    if (expired) api.expired.add(here.jar.get('raizes_access'));
    assert.equal(await redirectOf(await here.action('/admin/pontos', 'logout')), '/admin/login');
    assert.deepEqual(cookiesOf(here), {});
    assert.equal((await renew(stolen)).status, 401, 'a sessão encerrada não pode renovar');
    assert.ok(await opens(there), 'o outro dispositivo continua conectado');
  }
});

test('sair sem confirmação da API limpa este navegador e avisa, sem afirmar o encerramento', async () => {
  for (const fault of [[503, 'session_unavailable'], [404], 'drop']) {
    api.reset();
    const device = signedIn();
    api.faults[LOGOUT] = fault;
    const target = await redirectOf(await device.action('/admin/pontos', 'logout'));
    assert.equal(target, '/admin/login?aviso=saida', String(fault));
    assert.deepEqual(cookiesOf(device), {});
    assert.match(await (await device.request(target)).text(), /não foi possível confirmar o encerramento da sessão/);
  }
});

test('login recusado explica a causa e preserva os cookies existentes', async () => {
  const device = signedIn();
  const cookies = cookiesOf(device);
  api.expireAccess();
  for (const [fault, message] of [
    [[401], /Usuário ou senha inválidos/], [[503, 'session_unavailable'], /temporariamente indisponível/],
    [[503, 'access_pending'], /sendo atualizado/], ['drop', /Não foi possível entrar agora/],
  ]) {
    api.faults[LOGIN] = fault;
    assert.match(await (await signIn(device)).text(), message);
    assert.deepEqual(cookiesOf(device), cookies);
  }
});

const change = (device, values) => device.action('/admin/perfil', 'changePassword', [{ error: '' }, form({
  currentPassword: 'senha-atual', newPassword: 'nova', newPasswordConfirm: 'nova', ...values,
})]);

test('troca de senha sem resultado confirmado orienta a não repetir e preserva cookies', async () => {
  for (const fault of [[503, 'access_pending'], [500], 'lose']) {
    api.reset();
    const device = signedIn();
    const cookies = cookiesOf(device);
    api.faults[PROFILE] = fault;
    assert.match(await (await change(device)).text(), /A senha pode já ter sido trocada.*Não repita a troca/);
    assert.deepEqual(cookiesOf(device), cookies);
    assert.equal(api.count(PROFILE), 1);
  }
});

test('troca de senha recusada explica o motivo e mantém a sessão; os casos locais nem chegam à API', async () => {
  const device = signedIn();
  for (const [values, message] of [
    [{ currentPassword: '' }, /Informe a senha atual/], [{ newPassword: '', newPasswordConfirm: '' }, /Informe a nova senha/],
    [{ newPassword: '   ', newPasswordConfirm: '   ' }, /apenas espaços/], [{ newPasswordConfirm: 'outra' }, /não coincide/],
  ]) assert.match(await (await change(device, values)).text(), message);
  assert.equal(api.count(PROFILE), 0);
  assert.match(await (await change(device, { currentPassword: 'errada' })).text(), /Senha atual incorreta/);
  assert.ok(await opens(device));
});

test('A18 e A28: o perfil só troca a senha, nunca envia nome e exige novo login em todos os aparelhos', async () => {
  api.user.permissions = [];
  const device = signedIn(), other = signedIn();
  const html = await (await device.request('/admin/perfil')).text();
  assert.match(html, /<input(?=[^>]*id="name")(?=[^>]*readOnly)[^>]*>/i);
  assert.doesNotMatch(html, /<input[^>]* name="name"/);
  assert.equal(await redirectOf(await change(device, { name: 'Nome Forjado' })), '/admin/login?aviso=senha');
  assert.deepEqual(api.profile, { currentPassword: 'senha-atual', newPassword: 'nova' });
  assert.deepEqual(cookiesOf(device), {});
  assert.match(await (await device.request('/admin/login?aviso=senha')).text(), /Senha trocada\. Entre com a senha nova\./);
  assert.ok(!await opens(other), 'as outras sessões também terminam');
  assert.match(await (await signIn(device)).text(), /Usuário ou senha inválidos/);
  assert.equal(await redirectOf(await signIn(device, 'nova')), '/admin/pontos');
});

describe('no navegador', { skip: executable ? false : 'Edge ou Chrome não encontrado; informe BROWSER_PATH' }, () => {
  let browser;
  before(async () => { browser = await startBrowser(); }, { timeout: 60000 });
  after(() => browser?.stop());

  const NO_LOCKS = 'Object.defineProperty(Navigator.prototype, "locks", { get: () => undefined })';
  const AT_LINES = 'location.pathname === "/admin/linhas" && document.body.innerText.includes("Pessoa Sintética")';
  const AT_LOGIN = 'location.pathname === "/admin/login" && !!document.querySelector("#username")';
  const click = text => `[...document.querySelectorAll("button")].find(b => b.textContent.trim() === ${JSON.stringify(text)}).click()`;
  async function visitor(tokens = api.open()) {
    const device = await browser.device();
    await device.setCookies(app.origin, { raizes_access: tokens.accessToken, raizes_refresh: tokens.refreshToken });
    return device;
  }
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const arrived = async (route, total) => {
    for (const end = Date.now() + 30000; api.count(route) < total; await pause(50)) assert.ok(Date.now() < end, `${route} não chegou ${total}x`);
  };
  const lines = () => app.origin + '/admin/linhas';

  test('A21: duas abas vencidas voltam à própria página com uma sessão válida, com e sem Web Locks', async () => {
    for (const [mode, script, renewals] of [
      ['redis', undefined, 1], ['redis', NO_LOCKS, 2], ['legacy', undefined, 1], ['legacy', NO_LOCKS, 2],
    ]) {
      api.reset();
      api.mode = mode;
      const label = `${mode}, ${script ? 'sem' : 'com'} Web Locks`;
      const device = await visitor();
      const pages = ['/admin/linhas', '/admin/pontos'];
      const at = page => `location.pathname === "${page}" && document.body.innerText.includes("Pessoa Sintética")`;
      const tabs = await Promise.all(pages.map(page => device.tab(app.origin + page, script)));
      await Promise.all(tabs.map((tab, i) => tab.until(at(pages[i]))));
      api.expireAccess();
      // A vencedora só recebe a resposta quando a outra aba já está disputando, e depois da recusa dela.
      let release;
      const disputed = new Promise(resolve => { release = resolve; });
      api.delays[REFRESH] = async status => { if (status === 201) { await disputed; await pause(1000); } };
      await Promise.all(tabs.map(tab => tab.evaluate('window.stale = true; setTimeout(() => location.reload())')));
      if (script) await arrived(REFRESH, 2);
      else await tabs[0].until('!window.stale && navigator.locks.query().then(({ held, pending }) => held.length === 1 && pending.length === 1)');
      release();
      await Promise.all(tabs.map((tab, i) => tab.until(`!window.stale && ${at(pages[i])}`)));
      assert.equal(api.count(REFRESH), renewals, label);
      const [session] = api.sessions.values();
      assert.equal((await device.cookies()).raizes_refresh, session.current, label);
      assert.equal(await tabs[0].evaluate('document.cookie'), '', 'cookies HttpOnly');
      for (const tab of tabs) await tab.close();
    }
  });

  test('A23: durante a queda a tela oferece nova tentativa e, na volta, recupera sem login', async () => {
    const device = await visitor();
    const before = await device.cookies();
    api.faults[ME] = [503, 'session_unavailable'];
    const tab = await device.tab(lines());
    await tab.until('document.body.innerText.includes("Tentar novamente")');
    assert.equal(await tab.evaluate('document.body.innerText.includes("Pessoa Sintética")'), false);
    assert.deepEqual(await device.cookies(), before);
    api.faults = {};
    await tab.evaluate(click('Tentar novamente'));
    await tab.until(AT_LINES);
    await tab.close();
  });

  test('A22: com a resposta vencedora perdida, só este dispositivo pede login, após até dez segundos', async () => {
    const other = signedIn();
    const device = await visitor();
    api.expired.add((await device.cookies()).raizes_access);
    api.faults[REFRESH] = 'lose';
    const tab = await device.tab(lines());
    await tab.until('document.body.innerText.includes("Tentar novamente")');
    assert.equal(api.count(REFRESH), 1);
    api.faults = {};
    const start = Date.now();
    await tab.evaluate(click('Tentar novamente'));
    await tab.until('document.body.innerText.includes("Sua sessão terminou")', 20000);
    const elapsed = Date.now() - start;
    assert.ok(elapsed > 9000 && elapsed < 14000, `esperou ${elapsed} ms`);
    assert.ok(await opens(other));
    await tab.close();
  });

  test('uma renovação atrasada não sobrescreve o login feito em outra aba nem desfaz a saída', async () => {
    const device = await visitor();
    const panel = await device.tab(lines());
    const loginTab = await device.tab(app.origin + '/admin/login', 'window.__login = true');
    await panel.until(AT_LINES);
    api.expireAccess();
    await loginTab.evaluate(`location.replace("/admin/login")`);
    await loginTab.until(AT_LOGIN);
    api.delays[REFRESH] = 3000;
    const late = await device.tab(lines());
    await arrived(REFRESH, 1);
    await loginTab.evaluate(`(() => {
      const set = (id, value) => { document.getElementById(id).value = value; };
      set("username", "sintetico"); set("password", "senha-atual");
      document.querySelector("form").requestSubmit();
    })()`);
    await loginTab.until('location.pathname === "/admin/pontos"');
    await late.until(AT_LINES);
    const newest = [...api.sessions.values()].at(-1);
    assert.equal(api.sessions.size, 2);
    assert.equal((await device.cookies()).raizes_refresh, newest.current, 'vale a sessão do login mais recente');

    api.expireAccess();
    api.calls = [];
    const again = await device.tab(lines());
    await arrived(REFRESH, 1);
    await panel.evaluate(click('Sair'));
    await panel.until(AT_LOGIN);
    assert.deepEqual(await device.cookies(), {});
    assert.equal(api.sessions.size, 1, 'a sessão renovada foi encerrada; a anterior era de outro login');
    for (const tab of [panel, loginTab, late, again]) await tab.close();
  });
});
