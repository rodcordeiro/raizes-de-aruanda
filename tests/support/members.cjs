// Filhos na API simulada, conforme o catálogo api-endpoints/members.md. Dados sintéticos.
const fail = (status, code, extra) => [status, { statusCode: status, message: code ?? 'fixture', error: 'fixture', ...(code && { code }), ...extra }];
const digits = value => value?.replace(/[\s().-]/g, '') || null;
const contact = value => value && { ...value, phone: digits(value.phone), whatsapp: digits(value.whatsapp) };

const OPTIONS = {
  hierarchies: [{ id: 1, name: 'Abiã' }, { id: 3, name: 'Egbomi' }],
  functions: [{ id: 1, kind: 'ritual', name: 'Ogã' }, { id: 2, kind: 'ritual', name: 'Axogun' }, { id: 5, kind: 'administrative', name: 'Secretário' }],
};
const LINES = [[11, 'Oxum', 'Orixá'], [12, 'Ogun', 'Orixá'], [13, 'Oxalá', 'Orixá'], [21, 'Caboclos', 'Guia'], [22, 'Preto-velho', 'Guia']]
  .map(([id, nome, categoria]) => ({ id, nome, saudacao: null, ordem_xire: null, categoria: { id: categoria === 'Guia' ? 2 : 1, nome: categoria } }));
const possible = (...actions) => actions.map(action => ({ action, earliestOn: null }));
const FROM = {
  ativo: possible('licenciar', 'afastar', 'suspender', 'desligar'), licenciado: possible('reativar', 'desligar'),
  afastado: possible('desligar'), suspenso: possible('desligar'), desligado: [], null: possible('informar_ativo'),
};
const TO = { licenciar: 'licenciado', afastar: 'afastado', suspender: 'suspenso', reativar: 'ativo', informar_ativo: 'ativo', desligar: 'desligado', novo_ingresso: 'ativo' };
const pick = (items, id) => { const { id: found, name, nome, kind } = items.find(item => item.id === id); return { id: found, name: name ?? nome, ...(kind && { kind }) }; };
/** Troca os IDs enviados pelos nomes, como a API devolve. */
function assign({ hierarchyId, functionIds, coroaLineIds, ajuntoLineIds, guides, ...rest } = {}) {
  return {
    ...rest,
    ...(hierarchyId !== undefined && { hierarchy: hierarchyId && pick(OPTIONS.hierarchies, hierarchyId) }),
    ...(functionIds && { functions: functionIds.map(id => pick(OPTIONS.functions, id)) }),
    ...(coroaLineIds && { coroa: coroaLineIds.map(id => pick(LINES, id)) }),
    ...(ajuntoLineIds && { ajunto: ajuntoLineIds.map(id => pick(LINES, id)) }),
    ...(guides && { guides: guides.map(({ name, lineId, line }) => ({ name, line: line ?? pick(LINES, lineId) })) }),
  };
}

/** Registra as rotas em `api` e devolve o estado. `edit()` simula a gravação de outra pessoa. */
function mockMembers(api) {
  const store = { members: new Map(), sent: [], commands: [], keys: new Map(), searches: [], audits: new Map() };
  api.routes['GET /api/v1/members/assignment-options'] = () => [200, OPTIONS];
  api.routes['GET /api/v1/lines'] = () => [200, LINES];
  const base = 'GET /api/v1/members';

  function route(member) {
    const path = `/api/v1/members/${member.id}`;
    // Envia os guias a todos: a web também precisa descartá-los sem `member:guides`.
    api.routes[`GET ${path}`] = () => [200, member];
    api.routes[`GET ${path}/audit`] = ({ url }) => {
      const all = store.audits.get(member.id) ?? [], page = Number(url.searchParams.get('page')), size = Number(url.searchParams.get('pageSize'));
      return [200, { items: all.slice((page - 1) * size, page * size), total: all.length, page, pageSize: size }];
    };
    api.routes[`POST ${path}/access`] = command(member, ({ access }, { action }) => {
      if (store.lastAdmin === member.id && ['block', 'disable'].includes(action)) return [409, { code: 'LAST_ADMIN_PROTECTED', message: 'fixture' }];
      access[/block/.test(action) ? 'blocked' : 'disabled'] = ['block', 'disable'].includes(action);
    });
    api.routes[`POST ${path}/transitions`] = command(member, (_, { revision, confirmed, ...event }) => {
      if (store.lastAdmin === member.id && ['afastar', 'suspender', 'desligar'].includes(event.action)) return [409, { code: 'LAST_ADMIN_PROTECTED', message: 'fixture' }];
      if (!member.possibleTransitions.some(({ action }) => action === event.action)) return fail(409, 'member_transition_not_allowed');
      if (event.action === 'reativar' && !confirmed) return fail(400);
      if (event.action === 'novo_ingresso') {
        if (!confirmed || event.threeGirasAttested !== true || event.settingsRevision !== member.settingsRevision || !member.returnEligibility?.eligible || event.firstGiraOn < member.returnEligibility.eligibleOn || event.acceptedOn < event.firstGiraOn || event.effectiveOn < event.acceptedOn || !Array.isArray(event.functionIds) || !('hierarchyId' in event)) return fail(400);
        Object.assign(member, assign({ hierarchyId: event.hierarchyId, functionIds: event.functionIds }));
        member.periods.push({ id: member.periods.at(-1).id + 1, startedOn: event.effectiveOn, endedOn: null });
        member.access.blocked = false;
        member.returnEligibility = null;
      }
      if (event.action === 'desligar') {
        member.periods.at(-1).endedOn = event.effectiveOn;
        member.access.blocked = true;
      }
      member.status = TO[event.action];
      member.possibleTransitions = FROM[member.status];
      member.transitions.push({ id: member.transitions.length + 1, periodId: member.periods.at(-1).id, status: member.status, leaveCategory: null, expectedReturnOn: null,
        firstGiraOn: null, acceptedOn: null, registeredAt: '2026-12-28T22:32:00.000Z', registeredBy: { id: 1, name: 'Pessoa Sintética' }, ...event });
    });
    api.routes[`PATCH ${path}`] = ({ body: { revision, ...changes } }) => {
      store.sent.push(structuredClone({ revision, ...changes }));
      if (revision !== member.revision) return fail(409, 'member_revision_conflict');
      store.edit(member.id, changes);
      return [200, { id: member.id, revision: member.revision }];
    };
  }
  store.add = values => {
    const id = Math.max(100, ...store.members.keys()) + 1;
    const member = {
      id, revision: 1, name: `Pessoa ${id}`, socialName: null, birthDate: '1990-03-12', phone: '11900000001', whatsapp: null,
      email: null, joinedOn: null, emergencyContact: { name: 'Bia Exemplo', relationship: 'Irmã', phone: '11900000002', whatsapp: null },
      guardian: null, age: 36, status: 'ativo', periods: [{ id, startedOn: null, endedOn: null }], transitions: [], possibleTransitions: FROM.ativo, returnEligibility: null, settingsRevision: 1, access: { loginEnabled: false, hasCredentials: false, blocked: false, disabled: false },
      hierarchy: null, functions: [], coroa: [], ajunto: [], guides: [], registrationIncomplete: false, ...assign(values),
    };
    store.members.set(id, member);
    route(member);
    return member;
  };
  const online = member => {
    const { access } = member;
    access.loginEnabled = access.hasCredentials && !access.blocked && !access.disabled && !['afastado', 'suspenso', 'desligado'].includes(member.status);
  };
  /** Comando com chave: a repetição idêntica devolve o primeiro resultado. */
  const command = (member, apply) => ({ body, headers }) => {
    const key = headers['idempotency-key'], payload = JSON.stringify(body);
    if (!/^[\x21-\x7e]{8,255}$/.test(key ?? '')) return fail(400, 'idempotency_key_required');
    store.commands.push(structuredClone(body));
    const previous = store.keys.get(key);
    if (previous) return previous.payload === payload ? [200, previous.result] : fail(409, 'idempotency_key_conflict');
    if (body.revision !== member.revision) return fail(409, 'member_revision_conflict');
    const refused = apply(member, body);
    if (refused) return refused;
    member.revision++;
    online(member);
    const result = { id: member.id, revision: member.revision, blocked: member.access.blocked, disabled: member.access.disabled, status: member.status, periodId: 1 };
    store.keys.set(key, { payload, result });
    return [200, result];
  };
  store.edit = (id, changes) => {
    const member = store.members.get(id);
    for (const key of ['phone', 'whatsapp']) if (key in changes) changes[key] = digits(changes[key]);
    if (changes.emergencyContact) changes.emergencyContact = contact(changes.emergencyContact);
    if (changes.guardian) changes.guardian = { ...contact(changes.guardian), verifiedBy: { id: 1, name: 'Pessoa Sintética' } };
    Object.assign(member, assign(changes), { revision: member.revision + 1 });
  };

  api.routes[base] = ({ url }) => {
    const query = Object.fromEntries(url.searchParams);
    store.searches.push(query);
    const term = (query.q ?? '').toLowerCase();
    const page = Number(query.page), pageSize = Number(query.pageSize);
    const found = [...store.members.values()]
      .filter(m => [m.name, m.socialName ?? ''].some(value => value.toLowerCase().includes(term)) && (!query.status || m.status === query.status)
        && (!query.hierarchyId || m.hierarchy?.id === Number(query.hierarchyId)))
      .sort((a, b) => a.name.localeCompare(b.name));
    const items = found.slice((page - 1) * pageSize, page * pageSize)
      .map(({ id, name, socialName, age, hierarchy, status }) => ({ id, name, socialName, age, hierarchy, status }));
    return [200, { items, total: found.length, page, pageSize }];
  };
  api.routes['POST /api/v1/members'] = ({ body, headers }) => {
    const key = headers['idempotency-key'], payload = JSON.stringify(body);
    if (!/^[\x21-\x7e]{8,255}$/.test(key ?? '')) return fail(400, 'idempotency_key_required');
    store.sent.push(structuredClone(body));
    const previous = store.keys.get(key);
    if (previous) return previous.payload === payload ? [201, previous.result] : fail(409, 'idempotency_key_conflict');
    const member = store.add({ ...body, phone: digits(body.phone), whatsapp: digits(body.whatsapp) });
    if (body.guardian) member.guardian.verifiedBy = { id: 1, name: 'Pessoa Sintética' };
    const result = { id: member.id, revision: 1 };
    store.keys.set(key, { payload, result });
    return [201, result];
  };

  store.settings = { returnWaitMonths: 6, revision: 1 };
  store.settingsSent = [];
  const settings = '/api/v1/member-settings', settingsKeys = new Map();
  api.routes[`GET ${settings}`] = () => [200, store.settings];
  api.routes[`PUT ${settings}`] = ({ body, headers }) => {
    const key = headers['idempotency-key'], payload = JSON.stringify(body);
    if (!/^[\x21-\x7e]{8,255}$/.test(key ?? '')) return fail(400, 'idempotency_key_required');
    store.settingsSent.push(body);
    const previous = settingsKeys.get(key);
    if (previous) return previous.payload === payload ? [200, previous.result] : fail(409, 'idempotency_key_conflict');
    if (body.revision !== store.settings.revision) return fail(409, 'member_settings_revision_conflict');
    if (body.returnWaitMonths > 90000) return fail(400, 'member_wait_out_of_range', { fields: ['returnWaitMonths'], max: 90000 });
    store.settings = { returnWaitMonths: body.returnWaitMonths, revision: body.revision + 1 };
    settingsKeys.set(key, { payload, result: store.settings });
    return [200, store.settings];
  };
  return store;
}

module.exports = { mockMembers };
