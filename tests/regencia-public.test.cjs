// Node's built-in test runner exercises the actual server page and API adapter.
// TypeScript is already a development dependency; resolve the app's @ alias for SSR.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { renderToStaticMarkup } = require('react-dom/server');

const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return resolve.call(this, request.startsWith('@/') ? path.join(__dirname, '../src', request.slice(2)) : request, ...args);
};
for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText, filename);
}

const HomePage = require('../src/app/page.tsx').default;

const line = (id, nome) => ({ id, nome, categoria: { id: 1, nome: 'Orixá' }, ordem_xire: null });
const lines = [line(1, 'Omulu'), line(2, 'Oxum'), line(3, 'Logun Edé')];
const current = (orixas, ano = 2026) => ({ ano, regencia: { orixas } });
const response = data => new Response(JSON.stringify(data), { status: 200 });

async function page(t, { catalog = lines, regencia, buscar } = {}) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const pathname = new URL(url).pathname;
    calls.push(pathname);
    assert.equal(init.cache, 'no-store');
    assert.equal(init.headers.has('Authorization'), false);
    if (pathname === '/api/v1/lines') return response(catalog);
    if (pathname === '/api/v1/points') return response([]);
    assert.equal(pathname, '/api/v1/regencias/current');
    return typeof regencia === 'function' ? regencia() : response(regencia);
  });
  const html = renderToStaticMarkup(await HomePage({ searchParams: Promise.resolve({ buscar }) }));
  const main = html.match(/<main id="main">([\s\S]*?)<\/main>/)[1];
  return { html, main, text: main.replace(/<[^>]+>/g, ''), calls };
}

test('home preserves catalog and ritual links, and regents in API order', async t => {
  const { main, html, text, calls } = await page(t, { regencia: current([lines[1], lines[0], lines[2]]) });
  assert.match(text, /Regência de 2026: Oxum, Omulu e Logun Edé\./);
  assert.match(main, /href="\/\?buscar=Logun%20Ed%C3%A9"[^>]*>Logun Edé<\/a>/);
  assert.match(main, /href="\/ordem-ritualistica"/);
  assert.match(main, /href="\/xire"/);
  assert.match(html, /id="nav-sheet"/);
  assert.deepEqual(calls, ['/api/v1/lines', '/api/v1/regencias/current']);
});

test('one regent uses natural punctuation', async t => {
  const { text } = await page(t, { regencia: current([lines[0]]) });
  assert.match(text, /Regência de 2026: Omulu\./);
});

test('two regents use e; ambiguous, missing or conflicting catalog identities never link', async t => {
  const { main, text } = await page(t, {
    catalog: [...lines, line(4, 'Ómulu')],
    regencia: current([lines[0], { id: 8, nome: 'Oxum' }, { id: 9, nome: 'Ausente' }]),
  });
  assert.match(text, /Regência de 2026: Omulu, Oxum e Ausente\./);
  assert.doesNotMatch(main, /href="\/\?buscar=/);
});

test('two matching regents link without comma', async t => {
  const { text, main } = await page(t, { regencia: current([lines[0], lines[1]]) });
  assert.match(text, /Regência de 2026: Omulu e Oxum\./);
  assert.match(main, /href="\/\?buscar=Omulu"/);
  assert.match(main, /href="\/\?buscar=Oxum"/);
});

test('API year determines rollover and empty state, never falls back', async t => {
  const { main, text } = await page(t, { regencia: { ano: 2027, regencia: null } });
  assert.match(text, /Regência de 2027 ainda não definida\./);
  assert.doesNotMatch(main, /2026|Omulu|Não foi possível/);
});

test('network, HTTP or invalid responses leave home available with distinct error', async t => {
  for (const [name, regencia] of Object.entries({
    network: () => Promise.reject(new Error('network')),
    http: () => new Response('', { status: 500 }),
    missing: { ano: 2026 },
    nullBody: null,
    zeroYear: current([lines[0]], 0),
    empty: current([]),
    duplicate: current([lines[0], lines[0]]),
    badName: current([{ id: 1, nome: ' ' }]),
    badId: current([{ id: 0, nome: 'Omulu' }]),
  })) {
    await t.test(name, async sub => {
      const { main } = await page(sub, { regencia });
      assert.match(main, /Não foi possível carregar a regência do ano\./);
      assert.doesNotMatch(main, /ainda não definida/);
      assert.match(main, /href="\/xire"/);
      assert.match(main, /href="\/ordem-ritualistica"/);
    });
  }
});

test('search skips the public regency endpoint', async t => {
  const { main, calls } = await page(t, { buscar: 'Omulu' });
  assert.match(main, /Nenhum ponto encontrado/);
  assert.deepEqual(calls, ['/api/v1/lines', '/api/v1/points']);
});
