// Run from the web root after a production build. Requires the isolated SPEC-079 API harness.
const assert = require("node:assert/strict");
const http = require("node:http");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");
const { chromium } = require("playwright-core");

const api = "http://127.0.0.1:33792";
const web = "http://127.0.0.1:33794";
const headers = { "X-RBAC-Test": "isolated" };
const env = { ...process.env };
delete env.RBAC_TEST_PASSWORD;
let failure = 0;
let writes = 0;

// Observe server-side requests and inject a single fault on demand.
const proxy = http.createServer((req, res) => {
  if (!req.headers.authorization || !req.url.startsWith("/api/v1/")) return res.writeHead(404).end();
  if (req.method !== "GET") {
    writes++;
    if (failure) {
      const status = failure;
      failure = 0;
      if (status === -1) return req.socket.destroy();
      return res.writeHead(status, {"content-type":"application/json"}).end("{}");
    }
  }
  const upstream = http.request(api, {
    path: req.url,
    method: req.method,
    headers: { authorization: req.headers.authorization, ...(req.headers["content-type"] ? {"content-type": req.headers["content-type"]} : {}) },
  }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });
  upstream.on("error", () => res.destroy());
  req.pipe(upstream);
});

async function waitFor(url, child) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw Error("Local server exited");
    if (await fetch(url, { headers }).catch(() => null)) return;
    await delay(300);
  }
  throw Error("Local server startup timeout");
}

async function main() {
  assert.equal(process.env.RBAC_TEST_PORT, "33791");
  assert.ok(process.env.RBAC_TEST_PASSWORD);
  for (const url of [api, web]) {
    if (await fetch(url).catch(() => null)) throw Error("Test port already occupied");
  }
  const server = spawn(process.execPath, ["-r","ts-node/register/transpile-only","-r","tsconfig-paths/register","test/rbac-server.ts"], {
    cwd: path.resolve(process.env.RBAC_API_ROOT || "../api"),
    env: { ...process.env, NODE_ENV: "test" }, stdio: "inherit",
  });
  let next, browser, ready;
  try {
    await waitFor(api + "/__test/session/1", server);
    ready = true;
    proxy.listen(33793, "127.0.0.1");
    await once(proxy, "listening");
    next = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","33794"], {
      env: { ...env, NODE_ENV: "production", API_BASE_URL: "http://127.0.0.1:33793" }, stdio: "inherit",
    });
    await waitFor(web + "/admin/login", next);
    browser = await chromium.launch({ channel: "chrome", headless: true, env });
    const context = await browser.newContext({ viewport: {width:1280,height:900} });
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    const session = async id => {
      const { accessToken } = await (await fetch(api + "/__test/session/" + id, { headers })).json();
      await context.addCookies([{name:"raizes_access",value:accessToken,url:web,httpOnly:true}]);
      return accessToken;
    };
    const admin = await session(1);
    const visit = async route => {
      await page.goto(web + "/admin/" + route);
      await page.waitForLoadState("networkidle");
    };
    const button = name => page.getByRole("button", {name,exact:true});
    const text = value => page.getByText(value,{exact:false}).first().waitFor();
    const permission = async slug => {
      await page.getByLabel("Nova permissão").fill(slug);
      await button("Cadastrar permissão").click();
    };
    await visit("permissoes");
    await permission("qa:read");
    await text("Permissão disponível no catálogo");
    await permission("qa:read");
    await text("já existe");
    console.log("permission upsert OK");
    await visit("roles");
    await page.getByText("Nova role").click();
    await page.locator('[name=name]').fill("QA");
    await page.locator('[name=slug]').fill("qa");
    await button("Salvar role").click();
    await text("Role salva.");
    await page.getByRole("link",{name:"Editar QA"}).click();
    await page.locator('[name=name]').fill("QA editada");
    await button("Salvar role").click();
    await text("QA editada");
    await page.getByRole("link",{name:"Editar QA editada"}).click();
    const checkbox = page.getByRole("checkbox",{name:"qa:read"});
    await checkbox.check();
    const save = button("Salvar permissões");
    await save.click();
    await text("Permissões salvas.");
    await checkbox.uncheck();
    const before = writes;
    const concurrent = await fetch(api + "/api/v1/rbac/permissions", {
      method: "PUT", headers: { authorization:"Bearer "+admin, "content-type":"application/json" },
      body: JSON.stringify({slug:"qa:write"}),
    });
    assert.ok(concurrent.ok);
    await save.click();
    await text("Suas escolhas foram preservadas");
    await text("Adicionadas ao catálogo: qa:write");
    assert.equal(await checkbox.isChecked(),false);
    assert.equal(await save.isDisabled(),true);
    assert.equal(writes,before+1);
    page.once("dialog", dialog => dialog.accept());
    await button("Recarregar").click();
    await page.getByRole("checkbox",{name:"qa:write"}).waitFor();
    assert.ok(await checkbox.isChecked());
    console.log("create, edit, grant, catalog conflict OK");
    const roleId = new URL(page.url()).pathname.split("/").at(-1);
    await checkbox.uncheck();
    const edit = await fetch(api + "/api/v1/rbac/roles/" + roleId, {
      method:"PATCH", headers:{ authorization:"Bearer "+admin, "content-type":"application/json" },
      body:JSON.stringify({name:"QA concorrente"}),
    });
    assert.ok(edit.ok);
    const prior = writes;
    await save.click();
    await text("Suas escolhas foram preservadas");
    await text("QA concorrente");
    assert.equal(await checkbox.isChecked(),false);
    assert.equal(writes, prior+1);
    page.once("dialog", dialog => dialog.dismiss());
    await button("Recarregar").click();
    assert.equal(await checkbox.isChecked(),false);
    assert.equal(writes, prior+1);
    page.once("dialog", dialog => dialog.accept());
    await button("Recarregar").click();
    await page.getByText("QA concorrente ·", {exact:false}).waitFor();
    await page.locator('[name=name]').fill("QA editada");
    await button("Salvar role").click();
    await text("QA editada");
    await page.getByRole("link",{name:"Editar QA editada"}).click();
    console.log("role conflict OK");
    await checkbox.uncheck();
    for (const [status,message] of [[429,"Muitas tentativas"],[404,"Registro não encontrado"],[-1,"Não foi possível confirmar"]]) {
      failure = status;
      await save.click();
      await text(message);
      assert.equal(await checkbox.isChecked(),false);
      assert.equal(await page.getByText("Permissões salvas.").count(),0);
    }
    await session(2);
    const denied = writes;
    await save.click();
    await text("Acesso negado");
    assert.equal(writes,denied);
    await visit("roles");
    await text("Acesso negado");
    assert.equal(await page.getByRole("link",{name:"Roles",exact:true}).count(),0);
    await session(1);
    console.log("network, 429, 404, 403 OK");
    await visit("roles");
    await page.getByLabel("Nome ou usuário").fill("viewer");
    await button("Buscar usuário").click();
    await button("Pessoa Teste (viewer)").click();
    await button("Atribuir QA editada (qa)").click();
    await text("QA editada atribuída.");
    await text("Permissões efetivas: qa:read");
    await button("Revogar QA editada (qa)").click();
    await text("QA editada revogada.");
    await page.getByRole("link",{name:"Excluir QA editada"}).click();
    await page.getByRole("checkbox").check();
    await button("Excluir role").click();
    await text("Role excluída.");
    console.log("assign, revoke, delete OK");
    await visit("permissoes");
    failure = 401;
    await permission("qa:expired");
    await page.waitForURL("**/admin/login**",{timeout:9000});
    console.log("401 OK");
  } finally {
    await browser?.close();
    next?.kill();
    proxy.close();
    if (ready) await fetch(api + "/__test/stop", {method:"POST", headers}).catch(() => null);
    else server.kill();
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
