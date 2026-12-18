import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import MarkdownIt from "markdown-it";

const root = path.resolve("docs/wiki");
const md = new MarkdownIt({ html: false });
const guides = new Map();
const files = new Map();
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const string = value => typeof value === "string" && value.trim().length > 0;

/** Recusa caminhos simbólicos e mantém os erros vinculados ao guia. */
function requireValid(condition, file, reason) {
  if (!condition) throw new Error(path.relative(process.cwd(), file) + ": " + reason);
}

/** Lê metadados antes de resolver referências entre módulos. */
function load(file, module) {
  const raw = fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  const header = raw.match(/^---\n([\s\S]+?)\n---\n/);
  const check = (ok, key) => requireValid(ok, file, "inválido: " + key);
  check(header, "cabeçalho YAML");
  let data;
  try {
    data = parse(header[1], { maxAliasCount: 0 });
  } catch (error) {
    throw new Error(file + ": " + error.message);
  }
  check(data && typeof data === "object" && !Array.isArray(data), "metadados");
  for (const key of ["id", "module", "title", "description", "updatedAt"]) {
    check(string(data[key]), key);
  }
  check(slug.test(data.id) && !guides.has(data.id), "id duplicado ou malformado " + data.id);
  check(data.module === module && slug.test(module), "module");
  check(Number.isSafeInteger(data.order), "order");
  for (const key of ["permissions", "keywords", "related"]) {
    check(Array.isArray(data[key]) && data[key].every(string), key);
  }
  const date = new Date(data.updatedAt);
  check(/^\d{4}-\d{2}-\d{2}$/.test(data.updatedAt) && Number.isFinite(+date)
    && date.toISOString().startsWith(data.updatedAt), "updatedAt");
  const body = raw.slice(header[0].length).trim();
  check(body, "conteúdo vazio");
  const tokens = md.parse(body, {});
  files.set(file, data);
  guides.set(data.id, { file, data, tokens });
}

/** Incorpora imagens privadas e resolve links somente para guias conhecidos. */
function processTokens(tokens, file, data) {
  const text = [];
  for (const token of tokens) {
    if (token.type === "image") {
      const src = token.attrGet("src");
      requireValid(/^imagens\/[\w.-]+\.(png|jpeg|jpg|webp)$/i.test(src), file, "imagem inválida " + src);
      const image = path.resolve(path.dirname(file), src);
      requireValid(fs.existsSync(image) && fs.statSync(image).isFile()
        && fs.realpathSync(image) === image, file, "imagem ausente ou fora do módulo " + src);
      const mime = path.extname(image).slice(1).toLowerCase().replace(/^jpg$/, "jpeg");
      token.attrSet("src", "data:image/" + mime + ";base64," + fs.readFileSync(image, "base64"));
    }
    if (token.type === "link_open") {
      const href = token.attrGet("href");
      if (!/^https?:\/\//i.test(href)) {
        const target = files.get(path.resolve(path.dirname(file), href));
        requireValid(target, file, "link local inválido " + href);
        requireValid(target.permissions.every(p => data.permissions.includes(p)), file,
          "link exige permissão adicional, use related: " + href);
        token.attrSet("href", "/admin/wiki/" + target.module + "/" + target.id);
      }
    }
    if (token.children) text.push(processTokens(token.children, file, data));
    else if (token.content) text.push(token.content);
  }
  return text.join(" ");
}

for (const name of fs.readdirSync(root, { recursive: true }).sort()) {
  const file = path.resolve(root, name);
  requireValid(!fs.lstatSync(file).isSymbolicLink(), file, "link simbólico");
  if (!name.endsWith(".md")) continue;
  const parts = name.split(path.sep);
  requireValid(parts.length === 2, file, "esperado <modulo>/<tarefa>.md");
  load(file, parts[0]);
}

requireValid(guides.size, root, "nenhum guia");
const index = Array.from(guides.values(), ({ file, data, tokens }) => {
  for (const id of data.related) requireValid(guides.has(id), file, "related desconhecido " + id);
  const text = processTokens(tokens, file, data);
  const html = md.renderer.render(tokens, md.options, {});
  return { ...data, text, html };
});
fs.writeFileSync(new URL("./generated.json", import.meta.url), JSON.stringify(index));
console.log("Wiki:", index.length, "guias válidos");
