import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const MAP_FILE = path.join(SRC, "i18n", "route-namespaces.json");
const AREA_FILE = path.join(SRC, "i18n", "area-messages.tsx");
const APP_DIR = path.join(SRC, "app", "[locale]");
const AREAS = ["staff", "admin"];
const WRITE = process.argv.includes("--write");
const FIX_COMMAND =
  "Ejecuta node scripts/check-route-messages.mjs --write y revisa el diff de src/i18n/route-namespaces.json";

const norm = (file) => file.split(path.sep).join("/");
const rel = (file) => norm(path.relative(ROOT, file));
const out = (text) => process.stdout.write(`${text}\n`);
const errors = [];
const warnings = [];

function walk(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, found);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

const IMPORT_PATTERN = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
const TYPE_IMPORT_PATTERN =
  /\b(?:import|export)\s+type\s+[^;]*?from\s*["'][^"']+["']/g;
const CALL_PATTERN = /\buseTranslations\s*(?:<[^>()]*>)?\s*\(/g;
const LITERAL_PATTERN =
  /\buseTranslations\s*(?:<[^>()]*>)?\s*\(\s*(["'])([A-Za-z0-9_.-]+)\1\s*\)/g;
const ALIAS_PATTERN = /useTranslations\s+as\s+/;
const USE_MESSAGES_PATTERN = /\buseMessages\s*\(/;
const ROUTE_MESSAGES_PATTERN = /<RouteMessages\s+entry="([^"]+)"/g;

const files = walk(SRC);
const info = new Map();

for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  const runtime = text.replace(TYPE_IMPORT_PATTERN, "");
  const imports = [...runtime.matchAll(IMPORT_PATTERN)].map((m) => m[1]);
  const calls = [...text.matchAll(CALL_PATTERN)].length;
  const literals = [...text.matchAll(LITERAL_PATTERN)].map((m) => m[2]);
  info.set(file, { text, imports, calls, literals });

  if (calls !== literals.length) {
    errors.push(
      `${rel(file)}: ${calls} llamadas a useTranslations y ${literals.length} con literal (usa siempre un literal de texto)`
    );
  }
  if (ALIAS_PATTERN.test(text)) {
    errors.push(`${rel(file)}: useTranslations con alias no está permitido`);
  }
  if (
    USE_MESSAGES_PATTERN.test(text) &&
    !norm(file).includes("/src/i18n/")
  ) {
    errors.push(`${rel(file)}: useMessages solo se permite en src/i18n`);
  }
}

function resolveImport(from, spec) {
  let base;
  if (spec.startsWith("@/")) {
    base = path.join(SRC, spec.slice(2));
  } else if (spec.startsWith(".")) {
    base = path.resolve(path.dirname(from), spec);
  } else {
    return null;
  }
  const candidates = [
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ];
  return (
    candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile()) ?? null
  );
}

const closureCache = new Map();

function closure(entries) {
  const key = entries.join("|");
  if (closureCache.has(key)) {
    return closureCache.get(key);
  }
  const seen = new Set();
  const literals = new Map();
  const stack = [...entries];
  while (stack.length > 0) {
    const file = stack.pop();
    if (seen.has(file) || !info.has(file)) {
      continue;
    }
    seen.add(file);
    const data = info.get(file);
    for (const literal of data.literals) {
      if (!literals.has(literal)) {
        literals.set(literal, new Set());
      }
      literals.get(literal).add(file);
    }
    for (const spec of data.imports) {
      const target = resolveImport(file, spec);
      if (target && !seen.has(target)) {
        stack.push(target);
      }
    }
  }
  closureCache.set(key, literals);
  return literals;
}

const covers = (declared, literal) =>
  declared.some((d) => literal === d || literal.startsWith(`${d}.`));

function minimal(paths) {
  const sorted = [...new Set(paths)].sort();
  return sorted.filter(
    (p) => !sorted.some((q) => q !== p && p.startsWith(`${q}.`))
  );
}

function readBase() {
  const text = fs.readFileSync(AREA_FILE, "utf8");
  const match = text.match(/base:\s*\{\s*include:\s*\[([^\]]*)\]/);
  if (!match) {
    errors.push("src/i18n/area-messages.tsx: no se puede leer areas.base.include");
    return [];
  }
  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
}

const BASE = readBase();
const catalogs = {
  es: JSON.parse(fs.readFileSync(path.join(ROOT, "messages", "es.json"), "utf8")),
  en: JSON.parse(fs.readFileSync(path.join(ROOT, "messages", "en.json"), "utf8")),
};

function getPath(tree, dotted) {
  let current = tree;
  for (const key of dotted.split(".")) {
    if (typeof current !== "object" || current === null) {
      return undefined;
    }
    current = current[key];
  }
  return current;
}

function leaves(value, prefix = "", found = []) {
  if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      leaves(child, prefix ? `${prefix}.${key}` : key, found);
    }
  } else {
    found.push(prefix);
  }
  return found;
}

function sizeKB(paths) {
  const tree = {};
  for (const p of minimal(paths)) {
    const value = getPath(catalogs.es, p);
    if (value === undefined) {
      continue;
    }
    const keys = p.split(".");
    let target = tree;
    for (const key of keys.slice(0, -1)) {
      target = target[key] ??= {};
    }
    target[keys[keys.length - 1]] = value;
  }
  return Buffer.byteLength(JSON.stringify(tree)) / 1024;
}

function entryName(kind, file) {
  const route = norm(path.relative(APP_DIR, file)).replace(
    new RegExp(`/?${kind}\\.tsx$`),
    ""
  );
  return `${kind}/${route}`;
}

const rootLayout = path.join(APP_DIR, "layout.tsx");
const rootLiterals = closure([rootLayout]);
for (const [literal, origin] of rootLiterals) {
  if (!covers(BASE, literal)) {
    errors.push(
      `layout raíz: ${literal} (usado en ${[...origin].map(rel).join(", ")}) no está cubierto por la capa base`
    );
  }
}

const sources = {};
for (const area of AREAS) {
  const dir = path.join(APP_DIR, area);
  const layoutFile = path.join(dir, "layout.tsx");
  const areaFiles = walk(dir);
  const extras = areaFiles.filter((f) =>
    /\/(error|loading|not-found)\.tsx$/.test(norm(f))
  );
  const pages = areaFiles
    .filter((f) => f.endsWith(`${path.sep}page.tsx`))
    .sort();
  sources[`layout/${area}`] = { layout: layoutFile, extras, pages };
}

const layoutNeeds = {};
const pageNeeds = {};
for (const area of AREAS) {
  const { layout, pages } = sources[`layout/${area}`];
  const layoutLiterals = closure([layout]);
  layoutNeeds[area] = minimal(
    [...layoutLiterals.keys()].filter((l) => !covers(BASE, l))
  );
  for (const page of pages) {
    const literals = closure([page]);
    pageNeeds[entryName("page", page)] = {
      area,
      file: page,
      paths: minimal(
        [...literals.keys()].filter(
          (l) => !covers(BASE, l) && !covers(layoutNeeds[area], l)
        )
      ),
    };
  }
}

const generated = {};
for (const area of AREAS) {
  generated[`layout/${area}`] = layoutNeeds[area];
}
for (const [name, data] of Object.entries(pageNeeds)) {
  generated[name] = data.paths;
}
const sortedKeys = Object.keys(generated).sort();
const generatedJson = `${JSON.stringify(
  Object.fromEntries(sortedKeys.map((k) => [k, generated[k]])),
  null,
  2
)}\n`;

if (WRITE) {
  fs.writeFileSync(MAP_FILE, generatedJson);
  out(`Escrito ${rel(MAP_FILE)} (${sortedKeys.length} entradas)`);
}

const map = JSON.parse(fs.readFileSync(MAP_FILE, "utf8"));
const declaredAll = Object.values(map).flat();

for (const area of AREAS) {
  const { layout, extras, pages } = sources[`layout/${area}`];
  const layoutDeclared = [...BASE, ...(map[`layout/${area}`] ?? [])];

  for (const [literal, origin] of closure([layout, ...extras])) {
    if (!covers(layoutDeclared, literal)) {
      errors.push(
        `layout ${area}: falta ${literal} (usado en ${[...origin].map(rel).join(", ")})`
      );
    }
  }

  for (const page of pages) {
    const name = entryName("page", page);
    const declared = [...layoutDeclared, ...(map[name] ?? [])];
    if (!(name in map)) {
      errors.push(`${rel(page)}: falta la entrada ${name} en route-namespaces.json`);
    }
    for (const [literal, origin] of closure([page])) {
      if (!covers(declared, literal)) {
        errors.push(
          `página ${name}: falta ${literal} (usado en ${[...origin].map(rel).join(", ")})`
        );
      }
    }
  }
}

const checkedFiles = AREAS.flatMap((area) => {
  const { layout, pages } = sources[`layout/${area}`];
  return [layout, ...pages];
});

for (const file of checkedFiles) {
  const kind = path.basename(file, ".tsx");
  const expected = entryName(kind, file);
  const entries = [...info.get(file).text.matchAll(ROUTE_MESSAGES_PATTERN)].map(
    (m) => m[1]
  );
  if (entries.length !== 1 || entries[0] !== expected) {
    errors.push(
      `${rel(file)}: debe contener exactamente un <RouteMessages entry="${expected}"> (encontrado: ${entries.join(", ") || "ninguno"})`
    );
  }
  if (/<AreaIntlProvider\s+area="(staff|admin)"/.test(info.get(file).text)) {
    errors.push(`${rel(file)}: AreaIntlProvider area staff o admin ya no se usa`);
  }
}

for (const declared of new Set(declaredAll)) {
  const esValue = getPath(catalogs.es, declared);
  const enValue = getPath(catalogs.en, declared);
  const valid = (v) => typeof v === "object" && v !== null;
  if (!valid(esValue) || !valid(enValue)) {
    errors.push(`ruta declarada ${declared} no existe como grupo en es.json y en.json`);
    continue;
  }
  const esLeaves = new Set(leaves(esValue));
  const enLeaves = new Set(leaves(enValue));
  for (const leaf of esLeaves) {
    if (!enLeaves.has(leaf)) {
      errors.push(`${declared}.${leaf} falta en en.json`);
    }
  }
  for (const leaf of enLeaves) {
    if (!esLeaves.has(leaf)) {
      errors.push(`${declared}.${leaf} falta en es.json`);
    }
  }
}

const usedEverywhere = new Set();
for (const [file, data] of info) {
  for (const literal of data.literals) {
    usedEverywhere.add(literal);
    for (const [locale, catalog] of Object.entries(catalogs)) {
      const value = getPath(catalog, literal);
      if (typeof value !== "object" || value === null) {
        errors.push(
          `${rel(file)}: useTranslations("${literal}") no existe en ${locale}.json`
        );
      }
    }
  }
}

for (const [name, declared] of Object.entries(map)) {
  for (const d of declared) {
    const used = [...usedEverywhere].some(
      (l) => l === d || l.startsWith(`${d}.`) || d.startsWith(`${l}.`)
    );
    if (!used) {
      warnings.push(`${name}: ${d} no es usado por ningún archivo`);
    }
  }
}

for (const area of AREAS) {
  const { pages } = sources[`layout/${area}`];
  for (const page of pages) {
    const name = entryName("page", page);
    const kb = sizeKB([...BASE, ...(map[`layout/${area}`] ?? []), ...(map[name] ?? [])]);
    out(`${name.padEnd(48)} ${kb.toFixed(1).padStart(6)} KB de mensajes`);
  }
}

for (const warning of warnings) {
  process.stderr.write(`aviso: ${warning}\n`);
}

if (errors.length > 0) {
  for (const error of [...new Set(errors)]) {
    process.stderr.write(`error: ${error}\n`);
  }
  process.stderr.write(`${FIX_COMMAND}\n`);
  process.exit(1);
}

out("check-route-messages: correcto");
