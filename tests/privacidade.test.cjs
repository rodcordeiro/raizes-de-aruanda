// Bloqueio e exibição do aviso de privacidade. Todo conteúdo abaixo é sintético e só existe neste teste.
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

const source = require('../src/content/aviso-privacidade.json');
const versioned = structuredClone(source);
const { NextRequest } = require('next/server');
const { privacyNoticePending } = require('../src/lib/privacy-notice.ts');
const { middleware, config } = require('../src/middleware.ts');
const { PublicShell } = require('../src/components/public-shell.tsx');
const privacy = require('../src/app/privacidade/page.tsx');

const pending = { situacao: 'pendente', aprovacao: { responsavel: null, data: null }, canal: { email: null }, secoes: [], procedimento: [] };
const approved = {
  situacao: 'aprovado',
  aprovacao: { responsavel: 'Pessoa Sintética', data: '2020-02-29' },
  canal: { email: 'canal@sintetico.invalid' },
  secoes: [{ titulo: 'Seção sintética', paragrafos: ['Parágrafo <b>sintético</b>.'] }],
  procedimento: ['Passo sintético um', 'Passo sintético dois'],
};
const use = (t, content) => {
  Object.assign(source, structuredClone(content));
  t.after(() => Object.assign(source, structuredClone(versioned)));
};
const visit = pathname => middleware(new NextRequest(`http://localhost${pathname}`));
const shell = () => renderToStaticMarkup(PublicShell({ lines: [], children: 'conteúdo' }));
const incomplete = {
  situacao: { ...approved, situacao: 'pendente' },
  'aprovacao.responsavel': { ...approved, aprovacao: { ...approved.aprovacao, responsavel: ' ' } },
  'aprovacao.data': { ...approved, aprovacao: { ...approved.aprovacao, data: null } },
  'canal.email': { ...approved, canal: { email: null } },
  secoes: { ...approved, secoes: [{ titulo: 'Seção sintética', paragrafos: [] }] },
  procedimento: { ...approved, procedimento: [] },
};

test('arquivo versionado está pendente e vazio ou aprovado e completo', () => {
  if (versioned.situacao === 'aprovado') {
    assert.deepEqual(privacyNoticePending(versioned), []);
  } else {
    assert.deepEqual(versioned, pending);
  }
});

test('sem aprovação ou com item faltando: 404, sem link e sem metadados', async t => {
  for (const [item, content] of [['pendente', pending], ...Object.entries(incomplete)]) {
    await t.test(item, async sub => {
      use(sub, content);
      if (item !== 'pendente') assert.deepEqual(privacyNoticePending(), [item]);
      assert.equal(visit('/privacidade').status, 404);
      await assert.rejects(privacy.default(), error => error.digest === 'NEXT_HTTP_ERROR_FALLBACK;404');
      assert.deepEqual(privacy.generateMetadata(), {});
      assert.doesNotMatch(shell(), /privacidade/i);
    });
  }
});

test('data inexistente ou futura e e-mail malformado mantêm o bloqueio', () => {
  for (const data of ['2021-02-29', '2021-13-01', '01/02/2021', '9999-01-01']) {
    assert.deepEqual(privacyNoticePending({ ...approved, aprovacao: { ...approved.aprovacao, data } }), ['aprovacao.data']);
  }
  for (const email of ['canal', 'a b@sintetico.invalid', 'a@sintetico.invalid?bcc=b']) {
    assert.deepEqual(privacyNoticePending({ ...approved, canal: { email } }), ['canal.email']);
  }
  assert.equal(privacyNoticePending(null).length, 6);
});

test('aprovado e completo: página e link aparecem, mesmo com a API fora', async t => {
  use(t, approved);
  t.mock.method(globalThis, 'fetch', () => Promise.reject(new Error('network')));
  assert.equal(visit('/privacidade').status, 200);
  assert.ok(config.matcher.includes('/privacidade'));
  assert.match(shell(), /href="\/privacidade"[^>]*>Aviso de privacidade<\/a>/);

  const html = renderToStaticMarkup(await privacy.default());
  assert.equal(html.match(/<h1/g).length, 1);
  assert.match(html, /<h2>Seção sintética<\/h2><p>Parágrafo &lt;b&gt;sintético&lt;\/b&gt;\.<\/p>/);
  assert.match(html, /href="mailto:canal@sintetico\.invalid"/);
  assert.match(html, /<li>Passo sintético um<\/li><li>Passo sintético dois<\/li>/);
  assert.match(html, /<time dateTime="2020-02-29">29\/02\/2020<\/time>/);
  assert.doesNotMatch(html, /Pessoa Sintética/);
  assert.equal(privacy.generateMetadata().alternates.canonical, '/privacidade');
});

test('rotas administrativas seguem com x-pathname', () => {
  const response = visit('/admin/pontos');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-middleware-request-x-pathname'), '/admin/pontos');
});
