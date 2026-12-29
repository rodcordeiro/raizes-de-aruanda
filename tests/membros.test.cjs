// Cadastro de filhos (SPEC-080 A01 a A03, A12, A15, A16, A38, A42) pelo que a pessoa vê e pelo que chega à API.
const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./support/app.cjs');
const { executable, startBrowser } = require('./support/browser.cjs');
const { mockMembers } = require('./support/members.cjs');

const HOME = '/admin/membros';
const LIST = 'GET /api/v1/members', CREATE = 'POST /api/v1/members';
const EDITOR = ['member:read', 'member:edit'];
let app, api, store;

before(async () => {
  app = await startApp();
  api = app.api;
}, { timeout: 300000 });
after(() => app?.stop());
beforeEach(() => {
  api.reset();
  store = mockMembers(api);
  Object.assign(api.user, { id: 1, permissions: EDITOR, permissionsAvailable: true });
});

const reachedMembers = () => api.calls.filter(call => call.route.includes('/members'));
/** Texto da página como o servidor o envia, sem os comentários e as marcações do React. */
const pageOf = async path => {
  const html = await (await app.device(api.open()).request(path)).text();
  return { html, text: html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') };
};
/** Data civil em São Paulo, deslocada em anos e dias. */
const civil = (years = 0, days = 0) => {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()).split('-').map(Number);
  return new Date(Date.UTC(y + years, m - 1, d + days)).toISOString().slice(0, 10);
};

test('sem member:read literal não há menu, página nem consulta, mesmo por acesso direto', async () => {
  const { id, name } = store.add();
  for (const user of [
    { permissions: ['ponto:read'] }, { permissions: ['member:*'] }, { permissions: ['member:edit'] },
    { permissions: [] }, { permissions: EDITOR, permissionsAvailable: false },
  ]) {
    Object.assign(api.user, { permissionsAvailable: true }, user);
    for (const path of [HOME, `${HOME}/novo`, `${HOME}/${id}`, `${HOME}/${id}/editar`]) {
      const { html, text } = await pageOf(path);
      assert.match(text, /Acesso negado/, `${path} ${JSON.stringify(user)}`);
      assert.ok(!html.includes(`href="${HOME}"`) && !html.includes(name), path);
    }
    const device = app.device(api.open());
    assert.match(await (await device.action(HOME, 'searchMembers', [{ q: '', status: '', page: 1 }])).text(), /"kind":"denied"/);
  }
  assert.deepEqual(reachedMembers(), []);
});

test('quem só consulta abre a ficha, mas não cadastra nem altera, inclusive chamando a ação direto', async () => {
  const { id, name } = store.add();
  api.user.permissions = ['member:read'];
  assert.ok((await pageOf(HOME)).html.includes(`href="${HOME}"`), 'menu');
  assert.ok(!(await pageOf(HOME)).text.includes('Novo filho'));
  const detail = await pageOf(`${HOME}/${id}`);
  assert.ok(detail.text.includes(name) && !detail.text.includes('Editar ficha'));
  for (const path of [`${HOME}/novo`, `${HOME}/${id}/editar`]) assert.match((await pageOf(path)).text, /Acesso negado/);

  const device = app.device(api.open());
  assert.match(await (await device.action(HOME, 'createMember', [{ name: 'Intrusa' }, 'chave-sintetica'])).text(), /"kind":"denied"/);
  assert.match(await (await device.action(HOME, 'updateMember', [id, 1, {}, { name: 'Intrusa' }])).text(), /"kind":"denied"/);
  assert.equal(store.sent.length, 0);
});

test('a ficha mostra responsável e conferente do menor, e descarta campos fora do contrato', async () => {
  const { id } = store.add({
    name: 'Caio Exemplo', birthDate: '2012-05-14', age: 14, joinedOn: '2020-02-01',
    guardian: { name: 'Rui Exemplo', relationship: 'Pai', phone: null, whatsapp: '11900000011', verifiedOn: '2026-01-31', verifiedBy: { id: 9, name: 'Conferente Exemplo' } },
    periods: [{ id: 1, startedOn: '2020-02-01', endedOn: '2021-03-02' }, { id: 2, startedOn: '2022-04-03', endedOn: null }],
    access: { loginEnabled: true, hasCredentials: true, blocked: false, disabled: false }, guides: [{ name: 'Guia Sigilosa', line: { id: 21, name: 'Caboclos' } }],
  });
  const { html, text } = await pageOf(`${HOME}/${id}`);
  for (const expected of ['Ativo · 14 anos', '14/05/2012', `${id} (não muda)`, 'Rui Exemplo Parentesco Pai', 'WhatsApp (11) 90000-0011',
    'Conferido em 31/01/2026 por Conferente Exemplo', 'Desde 01/02/2020, encerrado em 02/03/2021.', 'Desde 03/04/2022, em andamento.', 'Login Habilitado Bloqueio manual Sem bloqueio Cadastro Habilitado']) {
    assert.ok(text.includes(expected), expected);
  }
  const editor = await pageOf(`${HOME}/${id}/editar`);
  assert.ok(editor.html.includes('Rui Exemplo'));
  for (const page of [html, editor.html]) assert.ok(!page.includes('Guia Sigilosa'), 'dado restrito não pode chegar ao navegador');
});

test('cadastro legado aparece como incompleto e sem situação, nunca como ativo', async () => {
  const { id } = store.add({ name: 'Legado Exemplo', birthDate: null, age: null, phone: null, emergencyContact: null, status: null, periods: [], registrationIncomplete: true });
  const { text } = await pageOf(`${HOME}/${id}`);
  for (const expected of ['Situação não informada · Idade não informada', 'Falta informar: data de nascimento, telefone ou WhatsApp, contato de emergência',
    'Nenhum período registrado', 'Login Sem credenciais']) assert.ok(text.includes(expected), expected);
  assert.doesNotMatch(text, /Situação atual Ativo/);
});

test('ficha religiosa: atribuições para quem consulta e guias só com member:guides', async () => {
  const { id } = store.add({ hierarchyId: 3, functionIds: [1, 5], coroaLineIds: [11, 13], ajuntoLineIds: [12], guides: [{ name: 'Guia Sigilosa', lineId: 21 }] });
  api.user.permissions = ['member:read'];
  const reader = await pageOf(`${HOME}/${id}`);
  for (const expected of ['Ativo · Egbomi · 36 anos', 'Coroa Oxum, Oxalá Ajuntó Ogun Hierarquia Egbomi Funções ritualísticas Ogã Cargos administrativos Secretário']) {
    assert.ok(reader.text.includes(expected), expected);
  }
  assert.ok(!reader.html.includes('Caboclos') && !reader.html.includes('Guias') && !reader.text.includes('Ver alterações'));

  api.user.permissions = [...EDITOR, 'member:guides'];
  assert.match((await pageOf(`${HOME}/${id}`)).text, /Ver alterações.*Guias.*Nome do guia Linha Guia Sigilosa Caboclos/);
});

test('acesso: cada restrição aparece à parte, e as ações exigem member:access', async () => {
  const account = { loginEnabled: false, hasCredentials: true, blocked: false, disabled: false };
  const { id } = store.add({ status: 'afastado', access: { ...account, blocked: true, disabled: true } });
  const { id: free } = store.add({ access: { ...account, loginEnabled: true } });
  const { text } = await pageOf(`${HOME}/${id}`);
  assert.ok(text.includes('Login Indisponível Bloqueio manual Bloqueado Cadastro Desabilitado Situação na Casa Afastado: impede o login'), text);
  assert.doesNotMatch(text, /Desbloquear login|Reabilitar cadastro/);
  const device = app.device(api.open());
  assert.match(await (await device.action(`${HOME}/${free}`, 'commandAccess', [free, 1, 'block', 'chave-sintetica'])).text(), /"kind":"denied"/);
  assert.equal(store.commands.length, 0);

  api.user.permissions = ['member:read', 'member:access'];
  assert.match((await pageOf(`${HOME}/${id}`)).text, /Desbloquear login.*Reabilitar cadastro/);
  const other = (await pageOf(`${HOME}/${free}`)).text;
  assert.match(other, /Bloquear login.*Desabilitar cadastro/);
  assert.doesNotMatch(other, /Excluir/);
  const { id: person } = store.add();
  assert.doesNotMatch((await pageOf(`${HOME}/${person}`)).text, /Bloquear login/, 'sem credenciais não há login a bloquear');
});

test('situação: ações só com member:status, e o histórico oculta o motivo da licença de quem não pode ver', async () => {
  const event = { id: 1, periodId: 5, action: 'licenciar', status: 'licenciado', effectiveOn: '2026-12-01', leaveCategory: 'saude', expectedReturnOn: '2027-03-01',
    firstGiraOn: null, acceptedOn: null, registeredAt: '2026-12-02T22:32:00.000Z', registeredBy: { id: 1, name: 'Pessoa Sintética' } };
  const { id } = store.add({ status: 'licenciado', periods: [{ id: 5, startedOn: '2015-05-04', endedOn: null }], transitions: [event], possibleTransitions: [{ action: 'reativar', earliestOn: '2026-12-01' }] });
  const { id: active } = store.add();
  const { id: waiting } = store.add({ status: 'afastado', possibleTransitions: [{ action: 'desligar', earliestOn: null }], returnEligibility: { eligibleOn: '2027-04-02', eligible: false } });
  const reader = await pageOf(`${HOME}/${id}`);
  assert.ok(reader.text.includes('1º período Em licença 01/12/2026 02/12/2026, 19:32 por Pessoa Sintética Previsão de retorno: 01/03/2027'), reader.text);
  assert.ok(!/saude|Tratamento de saúde/.test(reader.html) && !reader.text.includes('Reativar'));
  assert.match((await pageOf(`${HOME}/${active}/situacao`)).text, /Acesso negado/);
  const device = app.device(api.open());
  assert.match(await (await device.action(`${HOME}/${active}`, 'commandTransition', [active, 1, { action: 'afastar', effectiveOn: '2026-12-01' }, 'chave-sintetica'])).text(), /"kind":"denied"/);
  assert.equal(store.commands.length, 0);

  api.user.permissions = ['member:read', 'member:status'];
  const manager = (await pageOf(`${HOME}/${id}`)).text;
  assert.ok(manager.includes('Motivo: Tratamento de saúde') && manager.includes('Reativar') && !manager.includes('Alterar situação'));
  assert.match((await pageOf(`${HOME}/${active}`)).text, /Alterar situação/);
  const suspended = (await pageOf(`${HOME}/${waiting}`)).text;
  assert.ok(suspended.includes('Retorno possível a partir de 02/04/2027.') && !suspended.includes('Reativar') && suspended.includes('Alterar situação'), 'antes do prazo só pode desligar');
  const waitingForm = (await pageOf(`${HOME}/${waiting}/situacao`)).text;
  assert.match(waitingForm, /Desligamento/);
  assert.doesNotMatch(waitingForm, /Licença|Suspensão/);
});

test('desligamento e novo ingresso conferem permissão, prazo, confirmação e preservam a identidade', async () => {
  api.user.permissions = ['member:read', 'member:status'];
  const active = store.add({ name: 'Pessoa sintética', access: { loginEnabled: true, hasCredentials: true, blocked: false, disabled: false } });
  const device = app.device(api.open());
  const effectiveOn = '2026-01-01';
  await device.action(`${HOME}/${active.id}`, 'commandTransition', [active.id, 1, { action: 'desligar', effectiveOn }, 'desligar-sintetico']);
  assert.equal(active.status, 'desligado');
  assert.equal(active.periods[0].endedOn, effectiveOn);
  assert.equal(active.access.loginEnabled, false);
  assert.doesNotMatch((await pageOf(`${HOME}/${active.id}`)).text, /Registrar novo ingresso/);
  Object.assign(active, { possibleTransitions: [{ action: 'novo_ingresso', earliestOn: '2026-07-01' }], returnEligibility: { eligible: true, eligibleOn: '2026-07-01' }, settingsRevision: 3 });
  assert.match((await pageOf(`${HOME}/${active.id}`)).text, /Registrar novo ingresso/);
  const command = { action: 'novo_ingresso', effectiveOn: '2026-08-03', settingsRevision: 3, threeGirasAttested: true, firstGiraOn: '2026-07-05', acceptedOn: '2026-08-02', hierarchyId: 3, functionIds: [1], confirmed: true };
  const count = store.commands.length;
  await device.action(`${HOME}/${active.id}`, 'commandTransition', [active.id, 2, { ...command, confirmed: false }, 'ingresso-invalido']);
  assert.equal(store.commands.length, count);
  await device.action(`${HOME}/${active.id}`, 'commandTransition', [active.id, 2, command, 'ingresso-sintetico']);
  assert.equal(active.status, 'ativo');
  assert.equal(active.periods.length, 2);
  assert.equal(active.periods[1].startedOn, command.effectiveOn);
  assert.equal(active.hierarchy.id, 3);
  assert.equal(active.access.loginEnabled, true);
  assert.equal(store.members.get(active.id), active);
});

test('sem member:guides, a ação direta não envia guias', async () => {
  const { id } = store.add();
  const device = app.device(api.open());
  const draft = { name: 'Pessoa', guides: '[{"name":"Intrusa","lineId":"21"}]' };
  assert.match(await (await device.action(`${HOME}/${id}/editar`, 'updateMember', [id, 1, { name: 'Pessoa' }, draft])).text(), /"kind":"denied"/);
  assert.match(await (await device.action(`${HOME}/novo`, 'createMember', [draft, 'chave-sintetica'])).text(), /"kind":"denied"/);
  assert.equal(store.sent.length, 0);
});

test('alterações: exigem edição, dizem o que mudou e ocultam os valores restritos', async () => {
  const { id } = store.add({ name: 'Ana Exemplo' });
  const line = { id: 21, name: 'Caboclos' };
  const entry = (n, operation, changes) => ({ id: String(n), operation, actor: { id: 1, username: 'curimba.admin' }, createdAt: '2026-12-28T22:32:00.000Z', changes });
  store.audits.set(id, [
    entry(9, 'update', [{ field: 'phone', before: '11900000009', after: '11900000001' }, { field: 'coroa', before: [], after: [{ id: 11, name: 'Oxum' }] }]),
    entry(8, 'update', [{ field: 'guides', before: [], after: [{ name: 'Guia Sigilosa', line }] }]),
    entry(7, 'transition', [{ field: 'status', before: 'ativo', after: 'licenciado' }, { field: 'effectiveOn', after: '2026-12-01' }, { field: 'leaveCategory', after: 'saude' }]),
    entry(6, 'invite', [{ field: 'username', restricted: true }]),
    entry(5, 'block', [{ field: 'accessBlocked', before: false, after: true }, { field: 'novidade', after: 'Valor Desconhecido' }]),
    ...Array.from({ length: 20 }, (_, n) => entry(100 + n, 'update', [{ field: 'email', before: null, after: 'a@exemplo.org' }])),
    entry(1, 'create', [{ field: 'name', after: 'Ana Exemplo' }]),
  ]);
  api.user.permissions = ['member:read', 'member:guides'];
  assert.match((await pageOf(`${HOME}/${id}/auditoria`)).text, /Acesso negado/);
  assert.equal(api.calls.filter(call => call.route.endsWith('/audit')).length, 0);

  api.user.permissions = EDITOR;
  const { html, text } = await pageOf(`${HOME}/${id}/auditoria`);
  for (const expected of ['26 registros · exibindo 1–25', '28/12/2026, 19:32 curimba.admin Ficha alterada Telefone: (11) 90000-0009 → (11) 90000-0001', 'Coroa: vazio → Oxum',
    'Lista de guias alterada', 'Situação alterada Situação: Ativo → Em licença Data efetiva: 01/12/2026 Motivo da licença registrado',
    'Nome de usuário alterado', 'Login bloqueado Bloqueio manual: não → sim', 'Outro dado alterado']) assert.ok(text.includes(expected), expected);
  for (const hidden of ['Guia Sigilosa', 'Caboclos', 'saude', 'Valor Desconhecido']) assert.ok(!html.includes(hidden), hidden);
  assert.match((await pageOf(`${HOME}/${id}/auditoria?pagina=2`)).text, /Cadastro criado Nome completo: Ana Exemplo Sem valor anterior\./);

  api.user.permissions = [...EDITOR, 'member:guides', 'member:status'];
  const full = (await pageOf(`${HOME}/${id}/auditoria`)).text;
  assert.ok(full.includes('Guias: vazio → Guia Sigilosa (Caboclos)') && full.includes('Motivo da licença: Tratamento de saúde'));
});

test('ficha inexistente e API fora têm mensagens próprias', async () => {
  const { id, name } = store.add();
  assert.match((await pageOf(`${HOME}/999`)).text, /Filho não encontrado.*Voltar à lista/);
  for (const fault of [[500], [503], 'drop']) {
    api.faults[`GET /api/v1/members/${id}`] = fault;
    const { text } = await pageOf(`${HOME}/${id}`);
    assert.match(text, /Não foi possível consultar.*Tentar de novo/, String(fault));
    assert.ok(!text.includes(name) && !text.includes('não encontrado'));
  }
});

test('prazo de retorno exige consulta e member:settings, na tela, no menu da lista e na ação direta', async () => {
  for (const permissions of [EDITOR, ['member:settings'], ['member:read', 'member:*']]) {
    api.user.permissions = permissions;
    assert.match((await pageOf(`${HOME}/prazo`)).text, /Acesso negado/);
    assert.ok(!(await pageOf(HOME)).html.includes(`${HOME}/prazo`));
    const device = app.device(api.open());
    assert.match(await (await device.action(`${HOME}/prazo`, 'saveSettings', [0, 1, 'chave-sintetica'])).text(), /"kind":"denied"/);
  }
  assert.equal(api.calls.filter(call => call.route.includes('member-settings')).length, 0);
  api.user.permissions = ['member:read', 'member:settings'];
  assert.ok((await pageOf(HOME)).html.includes(`${HOME}/prazo`));
  assert.match((await pageOf(`${HOME}/prazo`)).html, /value="6"/);
  api.faults['GET /api/v1/member-settings'] = [500];
  assert.match((await pageOf(`${HOME}/prazo`)).text, /Não foi possível consultar o prazo agora.*Tentar de novo/);
});

describe('no navegador', { skip: executable ? false : 'Edge ou Chrome não encontrado; informe BROWSER_PATH' }, () => {
  let browser;
  before(async () => { browser = await startBrowser(); }, { timeout: 60000 });
  after(() => browser?.stop());

  const button = text => `[...document.querySelectorAll("button, a")].find(b => b.textContent.trim() === ${JSON.stringify(text)})`;
  const id = field => `campo-${field.replace('.', '-')}`;
  /** Abre uma aba com sessão válida e atalhos para o que a pessoa faz na tela. */
  async function open(path) {
    const device = await browser.device();
    const tokens = api.open();
    await device.setCookies(app.origin, { raizes_access: tokens.accessToken, raizes_refresh: tokens.refreshToken });
    const tab = await device.tab(app.origin + path);
    const sees = text => tab.until(`document.body?.innerText.includes(${JSON.stringify(text)})`);
    const click = async text => { await tab.until(`!!${button(text)} && !${button(text)}.disabled`); await tab.evaluate(`${button(text)}.click()`); };
    const type = async (target, value) => {
      await tab.until(`!!document.getElementById("${target}")`);
      await tab.evaluate(`(() => {
        const field = document.getElementById("${target}");
        const proto = field.tagName === "SELECT" ? HTMLSelectElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(field, ${JSON.stringify(value)});
        field.dispatchEvent(new Event(field.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
      })()`);
    };
    const fill = async values => { for (const [field, value] of Object.entries(values)) await type(id(field), value); };
    const value = field => tab.evaluate(`document.getElementById("${id(field)}").value`);
    const text = () => tab.evaluate('document.body.innerText');
    // Antes de o React assumir o formulário, digitar e clicar não têm efeito.
    const ready = () => tab.until(`Object.keys(document.querySelector("form.membros-form, form.membros-filters") ?? {}).some(key => key.startsWith("__reactProps"))`);
    await ready();
    return { ...tab, device, sees, click, type, fill, value, text, ready };
  }
  const search = async (tab, term) => { await tab.type('membros-busca', term); await tab.click('Filtrar'); };
  /** Clica em um botão do modal aberto, esperando ele abrir e liberar o botão. */
  const clickInDialog = async (tab, text) => {
    const target = `[...document.querySelectorAll("dialog[open] button")].find(b => b.textContent.trim() === "${text}" && !b.disabled)`;
    await tab.until(`!!${target}`);
    await tab.evaluate(`${target}.click()`);
  };
  /** Conclui as duas etapas do cadastro novo. */
  const register = async tab => { await tab.click('Continuar'); await tab.click('Cadastrar filho'); };
  const adult = { name: 'Dora Exemplo', birthDate: '1998-07-20', phone: '(11) 90000-0100', 'emergencyContact.name': 'Eva Exemplo', 'emergencyContact.relationship': 'Mãe', 'emergencyContact.whatsapp': '11 90000-0101' };

  test('busca por apelido, conflito ao salvar mantém o rascunho e a volta traz a lista filtrada', async () => {
    const { id: ana } = store.add({ name: 'Ana Exemplo da Silva', socialName: 'Aninha', email: 'ana@exemplo.org' });
    store.add({ name: 'Bento Exemplo' });
    const tab = await open(HOME);
    await tab.sees('Bento Exemplo');
    await search(tab, 'aninha');
    await tab.sees('1 filho ·');
    assert.ok(!(await tab.text()).includes('Bento Exemplo'));
    assert.equal(await tab.evaluate('location.href + JSON.stringify(history.state) + JSON.stringify(localStorage) + document.title').then(all => /aninha/i.test(all)), false,
      'a busca não pode ir para endereço, histórico ou armazenamento permanente');

    await tab.click('Abrir ficha');
    await tab.click('Editar ficha');
    await tab.ready();
    await tab.fill({ email: 'novo@exemplo.org', phone: '(11) 90000-0009' });
    store.edit(ana, { name: 'Ana Exemplo Souza', phone: '11900000008' });
    await tab.click('Salvar ficha');
    await tab.sees('Outra pessoa alterou esta ficha');
    assert.equal(await tab.value('email'), 'novo@exemplo.org');
    assert.equal(await tab.value('phone'), '(11) 90000-0009');
    assert.equal(store.members.get(ana).email, 'ana@exemplo.org', 'nada foi salvo');

    await tab.click('Comparar com a versão atual');
    await tab.sees('Nome completo: agora está “Ana Exemplo Souza”. Atualizado no formulário.');
    await tab.sees('Telefone: agora está “(11) 90000-0008”. Você digitou “(11) 90000-0009”, que vai substituir esse valor.');
    assert.equal(await tab.value('name'), 'Ana Exemplo Souza');
    assert.equal(await tab.value('email'), 'novo@exemplo.org');
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    assert.deepEqual(store.sent.at(-1), { email: 'novo@exemplo.org', phone: '(11) 90000-0009', revision: 2 });
    assert.equal(store.members.get(ana).name, 'Ana Exemplo Souza', 'a alteração da outra pessoa permanece');

    await tab.click('Voltar à lista');
    await tab.sees('1 filho ·');
    assert.equal(await tab.evaluate('document.getElementById("membros-busca").value'), 'aninha');
    assert.equal(store.searches.at(-1).q, 'aninha');
    await tab.close();
  });

  test('descartar o rascunho após o conflito exige confirmação e adota a versão atual', async () => {
    const { id: member } = store.add({ name: 'Ana Exemplo' });
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.fill({ name: 'Meu rascunho' });
    store.edit(member, { name: 'Versão atual' });
    await tab.click('Salvar ficha');
    await tab.click('Comparar com a versão atual');
    await tab.click('Descartar o que digitei');
    await tab.until('document.querySelector("dialog.admin-dialog").open');
    await tab.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await tab.until('!document.querySelector("dialog.admin-dialog").open');
    assert.equal(await tab.value('name'), 'Meu rascunho', 'cancelar não descarta');
    await tab.click('Descartar o que digitei');
    await tab.click('Descartar e usar a versão atual');
    await tab.sees('O formulário mostra a versão atual.');
    assert.equal(await tab.value('name'), 'Versão atual');
    assert.equal(store.sent.length, 1);
    await tab.close();
  });

  test('perder a resposta do cadastro e repetir não duplica a pessoa', async () => {
    const tab = await open(`${HOME}/novo`);
    await tab.fill(adult);
    api.faults[CREATE] = 'lose';
    await register(tab);
    await tab.sees('não será cadastrada duas vezes');
    assert.equal(await tab.value('name'), 'Dora Exemplo');
    assert.equal(store.members.size, 1);

    api.faults = {};
    await tab.click('Voltar');
    await tab.fill({ name: 'Dora Corrigida' });
    await register(tab);
    await tab.sees('Uma tentativa anterior já cadastrou esta pessoa');
    await tab.click('Voltar');
    await tab.fill({ name: 'Dora Exemplo' });
    await register(tab);
    await tab.sees('Filho cadastrado.');
    assert.equal(store.members.size, 1);
    assert.equal(store.keys.size, 1);
    assert.deepEqual(store.sent[0], {
      name: 'Dora Exemplo', birthDate: '1998-07-20', phone: '(11) 90000-0100',
      emergencyContact: { name: 'Eva Exemplo', relationship: 'Mãe', phone: null, whatsapp: '11 90000-0101' },
    });
    await tab.close();
  });

  test('dois cliques seguidos enviam um único cadastro', async () => {
    const tab = await open(`${HOME}/novo`);
    await tab.fill(adult);
    api.delays[CREATE] = 500;
    await tab.click('Continuar');
    await tab.sees('Etapa 2 de 2');
    await tab.evaluate('(() => { const form = document.querySelector("form.membros-form"); form.requestSubmit(); form.requestSubmit(); })()');
    await tab.sees('Filho cadastrado.');
    assert.equal(api.count(CREATE), 1);
    await tab.close();
  });

  test('edição gravada sem resposta: a comparação reconhece que já está salva', async () => {
    const { id: member } = store.add({ name: 'Ana Exemplo' });
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.fill({ name: 'Ana Corrigida' });
    api.faults[`PATCH /api/v1/members/${member}`] = 'lose';
    await tab.click('Salvar ficha');
    await tab.sees('não foi possível confirmar se a alteração foi salva');
    api.faults = {};
    await tab.click('Comparar com a versão atual');
    await tab.sees('já tem tudo o que você digitou');
    assert.equal(store.sent.length, 1);
    await tab.close();
  });

  test('menor exige responsável com conferência, e quem faz 18 anos hoje não', async () => {
    const tab = await open(`${HOME}/novo`);
    const { birthDate, ...rest } = adult;
    await tab.click('Continuar');
    await tab.sees('Corrija estes campos na etapa Cadastro:');
    assert.equal(await tab.evaluate('document.activeElement.id'), 'campo-name', 'foco no primeiro campo inválido');
    assert.equal(await tab.evaluate('document.getElementById(document.activeElement.getAttribute("aria-describedby")).textContent'), 'Informe o nome completo.');

    await tab.fill({ ...rest, birthDate: civil(-18, 1) });
    await tab.sees('17 anos. Informe também o responsável legal.');
    await tab.click('Continuar');
    await tab.sees('Nome do responsável: Informe o nome.');
    assert.equal(await tab.evaluate('document.activeElement.id'), 'campo-guardian-name');
    await tab.fill({ 'guardian.name': 'Rui Exemplo', 'guardian.relationship': 'Pai', 'guardian.phone': '11900000011' });
    await tab.click('Continuar');
    await tab.sees('Informe a data em que a Casa conferiu o responsável.');
    await tab.fill({ 'guardian.verifiedOn': civil(0, 1) });
    await tab.click('Continuar');
    await tab.sees('A data não pode ser futura.');
    assert.equal(store.sent.length, 0, 'nada inválido chega à API');

    await tab.fill({ birthDate: civil(-18) });
    await tab.sees('18 anos.');
    await register(tab);
    await tab.sees('Filho cadastrado.');
    assert.equal(store.sent[0].guardian, undefined, 'dados do responsável não seguem quando ele não se aplica');
    await tab.close();
  });

  test('responsável do menor também como contato de emergência', async () => {
    const tab = await open(`${HOME}/novo`);
    await tab.fill({ name: 'Caio Exemplo', birthDate: civil(-10), whatsapp: '11900000010',
      'guardian.name': 'Rui Exemplo', 'guardian.relationship': 'Pai', 'guardian.phone': '11900000011', 'guardian.verifiedOn': civil() });
    await tab.click('Copiar dados do responsável');
    await register(tab);
    await tab.sees('Conferido em');
    const rui = { name: 'Rui Exemplo', relationship: 'Pai', phone: '11900000011', whatsapp: null };
    assert.deepEqual(store.sent[0].emergencyContact, rui);
    assert.deepEqual(store.sent[0].guardian, { ...rui, verifiedOn: civil() });
    await tab.close();
  });

  test('legado aceita complementação parcial, mas não apagar o que já tinha', async () => {
    const { id: member } = store.add({ name: 'Legado Exemplo', birthDate: null, age: null, emergencyContact: null, status: null, registrationIncomplete: true });
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.fill({ phone: '' });
    await tab.click('Salvar ficha');
    await tab.sees('Telefone: Informe telefone, WhatsApp ou os dois.');
    await tab.fill({ phone: '11900000077' });
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    assert.deepEqual(store.sent, [{ phone: '11900000077', revision: 1 }]);
    await tab.close();
  });

  test('recusa de campo pela API volta ao campo, e sessão vencida mantém o rascunho até salvar', async () => {
    const { id: member } = store.add();
    const patch = `PATCH /api/v1/members/${member}`;
    const save = api.routes[patch];
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.fill({ joinedOn: '2001-01-01' });
    api.routes[patch] = () => [400, { statusCode: 400, code: 'member_dates_invalid', message: 'fixture', fields: ['joinedOn'] }];
    await tab.click('Salvar ficha');
    await tab.sees('Data de ingresso: Confira este campo.');
    assert.equal(await tab.evaluate('document.activeElement.id'), 'campo-joinedOn');

    api.routes[patch] = save;
    api.expireAccess();
    await tab.click('Salvar ficha');
    await tab.sees('Sua sessão terminou e nada foi salvo');
    assert.equal(await tab.value('joinedOn'), '2001-01-01');
    const other = await tab.device.tab(app.origin + HOME);
    await other.until('document.body?.innerText.includes("1 filho ·")');
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    assert.equal(store.members.get(member).joinedOn, '2001-01-01');
    await tab.close();
  });

  test('ficha em abas: teclado, endereço e recarga', async () => {
    const { id: member } = store.add({ joinedOn: '2015-05-04' });
    const tab = await open(HOME);
    await tab.click('Abrir ficha');
    await tab.sees('Dados pessoais');
    assert.ok(!(await tab.text()).includes('Data de ingresso'), 'a outra aba fica oculta');
    await tab.until('!!document.getElementById("aba-cadastro") && Object.keys(document.getElementById("aba-cadastro")).some(key => key.startsWith("__reactProps"))');
    await tab.evaluate('document.getElementById("aba-cadastro").focus()');
    await tab.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    await tab.sees('04/05/2015');
    assert.equal(await tab.evaluate('document.activeElement.id + document.activeElement.getAttribute("aria-selected")'), 'aba-religiaotrue');
    assert.ok(!(await tab.text()).includes('Dados pessoais'));
    assert.equal(await tab.evaluate('location.pathname + location.search'), `${HOME}/${member}?aba=religiao`);
    await tab.evaluate('window.stale = true; location.reload()');
    await tab.until('!window.stale && document.body?.innerText.includes("04/05/2015")');
    await tab.close();
  });

  test('edição em abas: salvar em Religião abre Cadastro no campo inválido, sem perder nada', async () => {
    const { id: member } = store.add({ name: 'Ana Exemplo' });
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.fill({ name: '', birthDate: '', email: 'novo@exemplo.org' });
    await tab.click('Religião');
    await tab.fill({ joinedOn: '2015-05-04' });
    await tab.click('Salvar ficha');
    await tab.sees('Corrija estes campos na aba Cadastro:');
    await tab.sees('Cadastro · 2 erros');
    assert.equal(await tab.evaluate('document.activeElement.id'), 'campo-name');
    assert.equal(store.sent.length, 0);
    await tab.fill({ name: 'Ana Corrigida', birthDate: '1990-03-12' });
    await tab.click('Religião');
    assert.equal(await tab.value('joinedOn'), '2015-05-04');
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    await tab.sees('04/05/2015');
    assert.deepEqual(store.sent, [{ name: 'Ana Corrigida', email: 'novo@exemplo.org', joinedOn: '2015-05-04', revision: 1 }]);
    await tab.close();
  });

  test('cadastro em etapas: ir e voltar mantém os dados e só o fim envia, uma vez', async () => {
    const tab = await open(`${HOME}/novo`);
    await tab.fill(adult);
    await tab.click('Continuar');
    await tab.sees('Etapa 2 de 2');
    assert.equal(await tab.evaluate('document.activeElement.id'), 'membros-etapa');
    await tab.fill({ joinedOn: '2020-02-01' });
    await tab.click('Voltar');
    await tab.sees('Etapa 1 de 2');
    assert.equal(await tab.value('name'), 'Dora Exemplo');
    await tab.click('Continuar');
    assert.equal(await tab.value('joinedOn'), '2020-02-01');
    assert.equal(api.count(CREATE), 0, 'nada é enviado antes do fim');
    await tab.click('Cadastrar filho');
    await tab.sees('Filho cadastrado.');
    assert.equal(api.count(CREATE), 1);
    assert.equal(store.sent[0].name + store.sent[0].joinedOn, 'Dora Exemplo2020-02-01');
    await tab.close();
  });

  test('prazo de retorno: recusa inválidos, confirma o zero e trata teto, conflito e resposta perdida', async () => {
    api.user.permissions = ['member:read', 'member:settings'];
    const tab = await open(`${HOME}/prazo`);
    for (const value of ['-1', '1,5', '', 'seis']) {
      await tab.type('prazo-meses', value);
      await tab.click('Salvar prazo');
      await tab.sees('Informe um número inteiro de meses, a partir de 0.');
      assert.equal(await tab.evaluate('document.activeElement.id'), 'prazo-meses');
    }
    await tab.type('prazo-meses', '0');
    await tab.click('Salvar prazo');
    await tab.sees('De 6 meses para 0 meses.');
    await tab.sees('o novo ingresso continua obrigatório');
    await tab.evaluate('[...document.querySelectorAll("dialog[open] button")].find(b => b.textContent.trim() === "Cancelar").click()');
    assert.equal(store.settingsSent.length, 0, 'sem confirmação nada é enviado');

    await tab.type('prazo-meses', '99999');
    await tab.click('Salvar prazo');
    await tab.click('Mudar prazo');
    await tab.sees('Informe até 90000 meses.');

    store.settings = { returnWaitMonths: 9, revision: 2 };
    await tab.type('prazo-meses', '0');
    await tab.click('Salvar prazo');
    await tab.click('Mudar prazo');
    await tab.sees('Outra pessoa alterou o prazo');
    await tab.click('Conferir o prazo atual');
    await tab.sees('O prazo atual é de 9 meses.');
    assert.equal(await tab.evaluate('document.getElementById("prazo-meses").value'), '0');
    assert.equal(store.settings.returnWaitMonths, 9);

    api.faults['PUT /api/v1/member-settings'] = 'lose';
    await tab.click('Salvar prazo');
    await tab.sees('De 9 meses para 0 meses.');
    await tab.click('Mudar prazo');
    await tab.sees('não foi possível confirmar');
    api.faults = {};
    await tab.click('Salvar prazo');
    await tab.click('Mudar prazo');
    await tab.sees('Prazo salvo.');
    assert.deepEqual(store.settings, { returnWaitMonths: 0, revision: 3 }, 'a repetição não grava de novo');
    await tab.close();
  });

  test('atribuições: escolher, remover e salvar envia só o que mudou, com guias conferidos', async () => {
    api.user.permissions = [...EDITOR, 'member:guides'];
    const { id: member } = store.add({ hierarchyId: 1, functionIds: [5], coroaLineIds: [11, 13], ajuntoLineIds: [12], guides: [{ name: 'Guia Um', lineId: 21 }] });
    const tab = await open(`${HOME}/${member}/editar`);
    const press = label => tab.evaluate(`document.querySelector('[aria-label="${label}"]').click()`);
    await tab.click('Religião');
    await press('Remover Oxum da coroa');
    await tab.type('campo-coroaLineIds', '12');
    await press('Adicionar à coroa');
    await tab.fill({ hierarchyId: '3' });
    await tab.evaluate(`[...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'Axogun').querySelector('input').click()`);
    await tab.click('Adicionar outro guia');
    await tab.type('guia-1-nome', 'Guia Dois');
    await tab.click('Cadastro');
    await tab.click('Salvar ficha');
    await tab.sees('Guias: Guia 2: informe o nome e a linha, ou remova o guia.');
    assert.equal(await tab.evaluate('document.activeElement.id'), 'campo-guides');
    assert.equal(store.sent.length, 0);
    await tab.type('guia-1-linha', '22');
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    assert.deepEqual(store.sent, [{ hierarchyId: 3, functionIds: [2, 5], coroaLineIds: [13, 12],
      guides: [{ name: 'Guia Um', lineId: 21 }, { name: 'Guia Dois', lineId: 22 }], revision: 1 }]);
    await tab.close();
  });

  test('sem member:guides, a edição não mostra guias e salvar não os altera', async () => {
    const { id: member } = store.add({ guides: [{ name: 'Guia Sigilosa', lineId: 21 }] });
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.click('Religião');
    await tab.fill({ hierarchyId: '3' });
    const page = await tab.evaluate('document.documentElement.outerHTML');
    assert.ok(!page.includes('Guia Sigilosa') && !page.includes('Adicionar guia'));
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    assert.deepEqual(store.sent, [{ hierarchyId: 3, revision: 1 }]);
    assert.equal(store.members.get(member).guides.length, 1);
    await tab.close();
  });

  test('catálogo fora: vínculos aparecem, o resto pode ser salvo e carregar de novo mantém o rascunho', async () => {
    api.user.permissions = [...EDITOR, 'member:guides'];
    const { id: member } = store.add({ hierarchyId: 3, functionIds: [1], coroaLineIds: [11], guides: [{ name: 'Guia Um', lineId: 21 }] });
    api.faults['GET /api/v1/lines'] = [500];
    api.faults['GET /api/v1/members/assignment-options'] = [503];
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.fill({ email: 'novo@exemplo.org' });
    await tab.click('Religião');
    await tab.sees('Coroa, ajuntó e guias atuais serão mantidos.');
    for (const kept of ['Oxum', 'Egbomi', 'Ogã', 'Guia Um (Caboclos)']) await tab.sees(kept);
    await tab.fill({ joinedOn: '2015-05-04' });
    api.faults = {};
    await tab.click('Carregar de novo');
    await tab.sees('Opções carregadas.');
    assert.equal(await tab.value('joinedOn') + await tab.value('hierarchyId'), '2015-05-043');
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    assert.deepEqual(store.sent, [{ joinedOn: '2015-05-04', email: 'novo@exemplo.org', revision: 1 }]);
    await tab.close();
  });

  test('perder a permissão de guias no meio da edição retira os guias da tela na comparação', async () => {
    api.user.permissions = [...EDITOR, 'member:guides'];
    const { id: member } = store.add({ guides: [{ name: 'Guia Sigilosa', lineId: 21 }] });
    const tab = await open(`${HOME}/${member}/editar`);
    await tab.click('Religião');
    await tab.type('guia-0-nome', 'Guia Mudada');
    await tab.fill({ hierarchyId: '3' });
    store.edit(member, { hierarchyId: 1 });
    await tab.click('Salvar ficha');
    await tab.sees('Outra pessoa alterou esta ficha');
    api.user.permissions = EDITOR;
    await tab.click('Comparar com a versão atual');
    await tab.sees('Hierarquia: agora está “Abiã”. Você digitou “Egbomi”, que vai substituir esse valor.');
    assert.ok(!(await tab.evaluate('document.body.innerText + [...document.querySelectorAll("input")].map(i => i.value)')).includes('Guia '));
    await tab.click('Salvar ficha');
    await tab.sees('Ficha salva.');
    assert.deepEqual(store.sent.at(-1), { hierarchyId: 3, revision: 2 });
    await tab.close();
  });

  test('cadastro novo com atribuições e filtro da lista por hierarquia', async () => {
    store.add({ name: 'Bento Exemplo', hierarchyId: 1 });
    const tab = await open(`${HOME}/novo`);
    await tab.fill(adult);
    await tab.click('Continuar');
    await tab.type('campo-ajuntoLineIds', '12');
    await tab.evaluate(`document.querySelector('[aria-label="Adicionar ao ajuntó"]').click()`);
    await tab.fill({ hierarchyId: '3' });
    await tab.click('Cadastrar filho');
    await tab.sees('Filho cadastrado.');
    const { hierarchyId, ajuntoLineIds, functionIds, guides } = store.sent[0];
    assert.deepEqual({ hierarchyId, ajuntoLineIds, functionIds, guides }, { hierarchyId: 3, ajuntoLineIds: [12], functionIds: undefined, guides: undefined });

    await tab.click('Voltar à lista');
    await tab.sees('2 filhos ·');
    await tab.type('membros-hierarquia', '3');
    await tab.click('Filtrar');
    await tab.sees('1 filho ·');
    assert.ok((await tab.text()).includes('Dora Exemplo'));
    assert.deepEqual(store.searches.at(-1), { page: '1', pageSize: '25', hierarchyId: '3' });
    await tab.close();
  });

  test('bloqueio: cancelar não envia, confirmar muda só o acesso, e a resposta perdida não repete', async () => {
    api.user.permissions = ['member:read', 'member:access'];
    const { id: member } = store.add({ name: 'Ana Exemplo', status: 'licenciado', access: { loginEnabled: true, hasCredentials: true, blocked: false, disabled: false } });
    const route = `POST /api/v1/members/${member}/access`;
    const tab = await open(HOME);
    const visit = async () => { await tab.evaluate(`window.stale = true; location.assign("${HOME}/${member}")`); await tab.until('!window.stale && Object.keys(document.getElementById("aba-cadastro") ?? {}).some(key => key.startsWith("__reactProps"))'); };
    const inDialog = text => clickInDialog(tab, text);
    await visit();
    await tab.click('Bloquear login');
    await tab.sees('Bloquear o login de Ana Exemplo?');
    await tab.sees('A situação na Casa não muda: Em licença.');
    await inDialog('Cancelar');
    assert.equal(api.count(route), 0);

    api.faults[route] = 'lose';
    await tab.click('Bloquear login');
    await inDialog('Bloquear login');
    await tab.sees('Repetir a mesma ação agora é seguro');
    api.faults = {};
    await tab.click('Bloquear login');
    await inDialog('Bloquear login');
    await tab.sees('Login bloqueado.');
    await tab.sees('Desbloquear login');
    assert.equal(store.members.get(member).revision, 2, 'a repetição não grava de novo');
    assert.equal(store.members.get(member).status, 'licenciado');
    assert.deepEqual(store.commands.at(-1), { revision: 1, action: 'block' });

    await tab.click('Desbloquear login');
    await tab.sees('As sessões anteriores não voltam');
    store.edit(member, { email: 'outra@exemplo.org' });
    await inDialog('Desbloquear login');
    await tab.sees('A ficha mudou desde que você abriu esta tela, e nada foi feito.');
    assert.equal(store.members.get(member).access.blocked, true);
    await tab.click('Atualizar ficha');
    await tab.until('location.pathname.endsWith("' + member + '") && !document.querySelector(".admin-alert--error")');
    await visit();
    await tab.click('Desabilitar cadastro');
    await tab.sees('Nenhum dado é apagado.');
    api.faults[route] = [503, 'access_pending'];
    await inDialog('Desabilitar cadastro');
    await tab.sees('A restrição foi salva, mas o encerramento das sessões ainda não foi confirmado.');
    api.faults = {};

    store.lastAdmin = member;
    await visit();
    await tab.click('Desabilitar cadastro');
    await inDialog('Desabilitar cadastro');
    await tab.sees('Esta mudança deixaria a Casa sem administrador com acesso');
    assert.equal(store.members.get(member).access.disabled, false);
    await tab.close();
  });

  test('alterar situação: previsão futura só na licença, data efetiva nunca futura, conflito mantém o digitado', async () => {
    api.user.permissions = ['member:read', 'member:status'];
    const { id: member } = store.add({ name: 'Ana Exemplo', possibleTransitions: ['licenciar', 'afastar', 'suspender', 'desligar'].map(action => ({ action, earliestOn: '2015-05-04' })) });
    const tab = await open(`${HOME}/${member}/situacao`);
    assert.ok((await tab.text()).includes('Desligamento'), 'desligar é oferecido pela API');
    await tab.type('situacao-action', 'afastar');
    await tab.type('situacao-effectiveOn', '2026-08-31');
    await tab.sees('O retorno só será possível a partir de 28/02/2027');
    await tab.sees('todas as sessões abertas serão encerradas');
    assert.equal(await tab.evaluate('!!document.getElementById("situacao-expectedReturnOn")'), false);
    await tab.type('situacao-effectiveOn', civil(0, 1));
    await tab.click('Registrar afastamento');
    await tab.sees('A data não pode ser futura.');
    assert.equal(await tab.evaluate('document.activeElement.id'), 'situacao-effectiveOn');
    await tab.type('situacao-effectiveOn', '2010-01-01');
    await tab.click('Registrar afastamento');
    await tab.sees('Informe uma data a partir de 04/05/2015.');

    await tab.type('situacao-action', 'licenciar');
    await tab.type('situacao-effectiveOn', civil());
    await tab.click('Registrar licença');
    await tab.sees('Escolha o motivo.');
    await tab.type('situacao-leaveCategory', 'saude');
    await tab.type('situacao-expectedReturnOn', civil(1));
    assert.equal(store.commands.length, 0, 'nada inválido chega à API');
    store.edit(member, { email: 'outra@exemplo.org' });
    await tab.click('Registrar licença');
    await tab.sees('A ficha mudou desde que você abriu esta tela, e nada foi feito. O que você digitou continua aqui.');
    await tab.click('Conferir a situação atual');
    await tab.sees('A situação atual é Ativo.');
    assert.equal(await tab.evaluate('document.getElementById("situacao-expectedReturnOn").value'), civil(1));
    await tab.click('Registrar licença');
    await tab.sees('Licença registrada.');
    await tab.sees('Motivo: Tratamento de saúde');
    assert.deepEqual(store.commands.at(-1), { revision: 2, action: 'licenciar', effectiveOn: civil(), leaveCategory: 'saude', expectedReturnOn: civil(1) });
    await tab.close();
  });

  test('afastar: último administrador é recusado e sessões pendentes não parecem falha', async () => {
    api.user.permissions = ['member:read', 'member:status'];
    const { id: member } = store.add({ name: 'Bento Exemplo' });
    store.lastAdmin = member;
    const tab = await open(`${HOME}/${member}/situacao`);
    await tab.type('situacao-action', 'suspender');
    await tab.click('Registrar suspensão');
    await tab.sees('Esta mudança deixaria a Casa sem administrador com acesso');
    assert.equal(store.members.get(member).status, 'ativo');
    api.faults[`POST /api/v1/members/${member}/transitions`] = [503, 'access_pending'];
    await tab.click('Registrar suspensão');
    await tab.sees('A restrição foi salva, mas o encerramento das sessões ainda não foi confirmado.');
    await tab.close();
  });

  test('reativar: cancelar não envia, confirmar envia uma vez, e recusa mantém a data', async () => {
    api.user.permissions = ['member:read', 'member:status'];
    const { id: member } = store.add({ name: 'Ana Exemplo', status: 'suspenso', possibleTransitions: [{ action: 'reativar', earliestOn: '2026-10-02' }],
      returnEligibility: { eligibleOn: '2026-10-02', eligible: true }, access: { loginEnabled: false, hasCredentials: true, blocked: true, disabled: false } });
    const route = `POST /api/v1/members/${member}/transitions`;
    const tab = await open(HOME);
    await tab.evaluate(`window.stale = true; location.assign("${HOME}/${member}")`);
    await tab.until('!window.stale && Object.keys(document.getElementById("aba-cadastro") ?? {}).some(key => key.startsWith("__reactProps"))');
    const inDialog = text => clickInDialog(tab, text);
    await tab.click('Reativar');
    await tab.sees('Retorno possível desde 02/10/2026.');
    await tab.sees('O bloqueio manual, se houver, será removido. O login volta a ficar disponível.');
    await inDialog('Cancelar');
    assert.equal(api.count(route), 0);
    await tab.click('Reativar');
    await tab.type('reativar-data', '2026-10-01');
    await inDialog('Reativar filho');
    await tab.sees('Informe uma data a partir de 02/10/2026.');
    await tab.type('reativar-data', '2026-10-05');
    api.faults[route] = [409, 'member_return_not_eligible'];
    await inDialog('Reativar filho');
    await tab.sees('O prazo de retorno ainda não terminou, e nada foi feito.');
    assert.equal(await tab.evaluate('document.getElementById("reativar-data").value'), '2026-10-05');
    api.faults = {};
    api.delays[route] = 300;
    await inDialog('Reativar filho');
    await tab.sees('Filho reativado.');
    assert.deepEqual(store.commands, [{ revision: 1, action: 'reativar', effectiveOn: '2026-10-05', confirmed: true }]);
    await tab.close();
  });

  test('aviso de saída só com alterações, e a seleção some ao sair da conta ou trocar de pessoa', async () => {
    const { id: member } = store.add({ name: 'Ana Exemplo' });
    const tab = await open(`${HOME}/${member}/editar`);
    const blocked = () => tab.evaluate('!window.dispatchEvent(new Event("beforeunload", { cancelable: true }))');
    assert.equal(await blocked(), false);
    await tab.fill({ name: 'Outro nome' });
    await tab.sees('Alterações não salvas.');
    assert.equal(await blocked(), true);
    await tab.fill({ name: 'Ana Exemplo' });
    assert.equal(await blocked(), false);

    await tab.evaluate(`location.assign("${HOME}")`);
    await tab.until('!!document.getElementById("membros-busca")');
    await tab.ready();
    await search(tab, 'ana');
    await tab.sees('1 filho ·');
    api.user.id = 2;
    await tab.evaluate('window.stale = true; location.reload()');
    await tab.until('!window.stale && document.body?.innerText.includes("1 filho ·")');
    assert.equal(store.searches.at(-1).q, undefined, 'outra pessoa na mesma aba não herda a busca');
    await search(tab, 'ana');
    await tab.sees('Limpar filtros');
    await tab.click('Sair');
    await tab.until('location.pathname === "/admin/login"');
    assert.equal(await tab.evaluate('sessionStorage.length'), 0);
    await tab.close();
  });

  test('lista distingue carga, falha, vazio e sem resultado, e lembra a página', async () => {
    api.delays[LIST] = 1500;
    const tab = await open(HOME);
    await tab.sees('Carregando filhos…');
    await tab.sees('Nenhum filho cadastrado ainda.');
    api.delays = {};
    await search(tab, 'ninguém');
    await tab.sees('Nenhum filho corresponde aos filtros.');
    api.faults[LIST] = [500];
    await tab.click('Limpar filtros');
    await tab.sees('Não foi possível consultar os filhos agora.');
    assert.ok(!(await tab.text()).includes('Nenhum filho'), 'falha não pode parecer lista vazia');

    api.faults = {};
    for (let i = 1; i <= 26; i++) store.add({ name: `Pessoa ${String(i).padStart(2, '0')}`, status: i === 26 ? null : 'ativo' });
    await tab.click('Tentar de novo');
    await tab.sees('26 filhos · exibindo 1–25');
    await tab.click('Próxima');
    await tab.sees('Pessoa 26');
    await tab.sees('Situação não informada');
    await tab.click('Abrir ficha');
    await tab.click('Voltar à lista');
    await tab.sees('26 filhos · exibindo 26–26');

    // A página guardada deixou de existir: a lista vai para a última que existe.
    store.members.delete(store.add().id);
    store.members.delete([...store.members.keys()].at(-1));
    await tab.evaluate('window.stale = true; location.reload()');
    await tab.until('!window.stale && document.body?.innerText.includes("25 filhos · exibindo 1–25")');
    api.delays[LIST] = 300;
    await tab.type('membros-situacao', 'ativo');
    await tab.click('Filtrar');
    await tab.until('!!document.querySelector("[aria-busy=true]")');
    await tab.until('!document.querySelector("[aria-busy=true]")');
    assert.deepEqual(store.searches.at(-1), { page: '1', pageSize: '25', status: 'ativo' });

    api.user.permissions = ['ponto:read'];
    await tab.click('Filtrar');
    await tab.sees('Acesso negado.');
    assert.ok(!(await tab.text()).includes('Pessoa 01'), 'perder a permissão descarta os dados da tela');
    await tab.close();
  });

  test('em 370 px nada ultrapassa a largura da tela e os alvos de toque têm 44 px', async () => {
    const { id: member } = store.add({ name: 'Nome Muito Comprido '.repeat(8), email: `${'a'.repeat(80)}@exemplo.org`, coroaLineIds: [11], guides: [{ name: 'g'.repeat(200), lineId: 21 }] });
    store.audits.set(member, [{ id: '1', operation: 'update', actor: { id: 1, username: 'u'.repeat(60) }, createdAt: '2026-12-28T22:32:00.000Z', changes: [{ field: 'name', before: 'x'.repeat(200), after: 'y' }] }]);
    api.user.permissions = [...EDITOR, 'member:settings', 'member:guides', 'member:access', 'member:status'];
    for (const path of [HOME, `${HOME}/prazo`, `${HOME}/${member}`, `${HOME}/${member}?aba=religiao`, `${HOME}/${member}/auditoria`, `${HOME}/${member}/situacao`, `${HOME}/${member}/editar`]) {
      const record = path.startsWith(`${HOME}/${member}`) && !path.endsWith('/editar');
      const tab = await open(record ? HOME : path);
      await tab.call('Emulation.setDeviceMetricsOverride', { width: 370, height: 800, deviceScaleFactor: 1, mobile: true });
      if (record) await tab.evaluate(`location.assign("${path}")`);
      await tab.sees(path.endsWith('/prazo') ? 'Prazo em meses' : path.endsWith('/situacao') ? 'Nova situação' : 'Nome Muito');
      assert.equal(await tab.evaluate('document.documentElement.scrollWidth'), 370, path);
      assert.deepEqual(await tab.evaluate(`[...document.querySelectorAll("main .admin-btn, main .admin-tab, main input, main select")]
        .filter(e => e.type !== "checkbox" && e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.outerHTML)`), [], path);
      await tab.close();
    }
  });
});
