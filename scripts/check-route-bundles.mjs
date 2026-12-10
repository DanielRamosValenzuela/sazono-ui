import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const budgetsFile = path.join(root, "scripts", "route-budgets.json");
const statsFile = path.join(root, ".next", "diagnostics", "route-bundle-stats.json");
const buildIdFile = path.join(root, ".next", "BUILD_ID");
const args = new Set(process.argv.slice(2));
const strict = args.has("--strict");
const init = args.has("--init");
const out = (text) => process.stdout.write(`${text}
`);
const FRESHNESS_SLACK_MS = 60_000;
const BUDGET_MARGIN_KB = 3;
const HTML_MARGIN_KB = 2;
const HTML_ROUTES = [
  "staff",
  "staff/caja",
  "staff/kitchen",
  "staff/menu",
  "staff/printing",
  "admin",
  "admin/team",
  "admin/reports",
];

const SOURCE_BOUNDARIES = [
  {
    label: "bill-pay-dialog",
    specifier: /(^|\/)bill-pay-dialog$/,
    scope: "src/",
    allowed: ["src/features/bill-payment/ui/lazy-bill-pay-dialog.ts"],
    hint: "importar BillPayDialog desde lazy-bill-pay-dialog",
  },
  {
    label: "modifier-groups-editor",
    specifier: /(^|\/)modifier-groups-editor$/,
    scope: "src/widgets/menu-studio/",
    allowed: ["src/widgets/menu-studio/ui/lazy-dialogs.tsx"],
    hint: "importar ModifierGroupsEditor desde ./lazy-dialogs",
  },
  {
    label: "qr-experience/ui/menu-view",
    specifier: /(^|\/)qr-experience\/ui\/menu-view$/,
    scope: "src/widgets/menu-studio/",
    allowed: ["src/widgets/menu-studio/ui/lazy-dialogs.tsx"],
    hint: "importar MenuView desde ./lazy-dialogs",
  },
  {
    label: "info-tip",
    specifier: /(^|\/)info-tip$/,
    scope: "src/",
    allowed: ["src/shared/ui/lazy-info-tip.tsx", "src/shared/ui/info-tip.test.ts", "src/shared/ui/lazy-info-tip.test.ts"],
    hint: "usar LazyInfoTip de shared/ui/lazy-info-tip",
  },
  {
    label: "terminal-charges-block",
    specifier: /(^|\/)terminal-charges-block$/,
    scope: "src/",
    allowed: [
      "src/widgets/floor-console/ui/lazy-dialogs.ts",
      "src/widgets/floor-console/ui/terminal-charges-block.test.ts",
    ],
    hint: "importar TerminalChargesBlock desde ./lazy-dialogs",
  },
  {
    label: "driver.js",
    specifier: /^driver\.js(\/.*)?$/,
    scope: "src/",
    allowed: ["src/features/help/ui/lazy-tour.ts"],
    hint: "cargar driver.js solo desde src/features/help/ui/lazy-tour.ts",
  },
  {
    label: "help-panel",
    specifier: /(^|\/)help-panel$/,
    scope: "src/",
    allowed: ["src/features/help/ui/lazy-help-panel.ts"],
    hint: "importar HelpPanel desde lazy-help-panel",
  },
  {
    label: "view-as-banner",
    specifier: /(^|\/)view-as-banner$/,
    scope: "src/",
    allowed: [
      "src/widgets/admin-shell/ui/lazy-view-as.ts",
      "src/widgets/admin-shell/ui/view-as-banner.test.ts",
    ],
    hint: "importar ViewAsBanner desde lazy-view-as",
  },
  {
    label: "view-as-end-gate",
    specifier: /(^|\/)view-as-end-gate$/,
    scope: "src/",
    allowed: ["src/widgets/admin-shell/ui/lazy-view-as.ts"],
    hint: "importar ViewAsEndGate desde lazy-view-as",
  },
  {
    label: "staff-access-reset-dialog",
    specifier: /(^|\/)staff-access-reset-dialog$/,
    scope: "src/",
    allowed: [
      "src/widgets/platform-dashboard/ui/lazy-staff-access-reset-dialog.ts",
      "src/widgets/platform-dashboard/ui/staff-access-reset-dialog.test.ts",
    ],
    hint: "importar StaffAccessResetDialog desde lazy-staff-access-reset-dialog",
  },
];

const STATIC_IMPORT =
  /(?:^|\n)\s*(?:import|export)\s+(type\s+)?(?:[^;'"]*?\sfrom\s+)?["']([^"']+)["']/g;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function toPosix(file) {
  return file.split(path.sep).join("/");
}

function checkSourceBoundaries() {
  const violations = [];
  for (const file of walk(path.join(root, "src"))) {
    const rel = toPosix(path.relative(root, file));
    const text = fs.readFileSync(file, "utf8");
    for (const match of text.matchAll(STATIC_IMPORT)) {
      if (match[1]) {
        continue;
      }
      for (const boundary of SOURCE_BOUNDARIES) {
        if (
          rel.startsWith(boundary.scope) &&
          boundary.specifier.test(match[2]) &&
          !boundary.allowed.includes(rel)
        ) {
          violations.push(
            `${rel}: import estático de ${boundary.label} anula la carga diferida (${boundary.hint})`,
          );
        }
      }
    }
  }
  return violations;
}

function gzipSize(file) {
  return zlib.gzipSync(fs.readFileSync(file)).length;
}

function kb(bytes) {
  return bytes / 1024;
}

function readStats() {
  if (!fs.existsSync(statsFile) || !fs.existsSync(buildIdFile)) {
    return { reason: "stats ausentes o viejos: ejecutar npx next build (Turbopack; --webpack no escribe este archivo)" };
  }
  if (
    fs.statSync(statsFile).mtimeMs <
    fs.statSync(buildIdFile).mtimeMs - FRESHNESS_SLACK_MS
  ) {
    return { reason: "stats ausentes o viejos: ejecutar npx next build (Turbopack; --webpack no escribe este archivo)" };
  }
  const stats = JSON.parse(fs.readFileSync(statsFile, "utf8"));
  const sizes = new Map();
  const counts = new Map();
  const routes = [];
  for (const entry of stats) {
    const chunks = entry.firstLoadChunkPaths.map((chunk) =>
      chunk.split("\\").join("/"),
    );
    let total = 0;
    for (const chunk of chunks) {
      const file = path.join(root, chunk);
      if (!fs.existsSync(file)) {
        return { reason: "stats ausentes o viejos: ejecutar npx next build (Turbopack; --webpack no escribe este archivo)" };
      }
      if (!sizes.has(chunk)) {
        sizes.set(chunk, gzipSize(file));
      }
      counts.set(chunk, (counts.get(chunk) ?? 0) + 1);
      total += sizes.get(chunk);
    }
    routes.push({ route: entry.route, gzKB: kb(total) });
  }
  let shared = 0;
  for (const [chunk, count] of counts) {
    if (count >= stats.length - 2) {
      shared += sizes.get(chunk);
    }
  }
  return { routes, sharedKB: kb(shared) };
}

async function readHtml() {
  const sizes = {};
  const baseUrl = process.env.ROUTE_HTML_BASE_URL;
  for (const route of HTML_ROUTES) {
    const file = path.join(root, ".next", "server", "app", "es", `${route}.html`);
    if (fs.existsSync(file)) {
      sizes[`/es/${route}`] = kb(gzipSize(file));
    } else if (baseUrl) {
      const response = await fetch(`${baseUrl}/es/${route}`);
      const body = Buffer.from(await response.arrayBuffer());
      sizes[`/es/${route}`] = kb(zlib.gzipSync(body).length);
    }
  }
  return sizes;
}

function pad(value, width) {
  return String(value).padEnd(width);
}

function readBudgets() {
  if (!fs.existsSync(budgetsFile)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(budgetsFile, "utf8"));
}

async function main() {
  const violations = checkSourceBoundaries();
  if (violations.length > 0) {
    console.error(violations.join("\n"));
    console.error("Límites estáticos: FALLA");
    process.exit(1);
  }
  out("Límites estáticos: OK");

  const measured = readStats();
  if (measured.reason) {
    out(measured.reason);
    process.exit(strict ? 2 : 0);
  }

  if (init) {
    const budgets = {
      bundler: "turbopack",
      routes: {},
      sharedByAllBaselineKB: Math.ceil(measured.sharedKB),
      sharedByAllMaxKB: Math.ceil(measured.sharedKB) + BUDGET_MARGIN_KB,
      htmlGzMaxKB: {},
    };
    for (const [route, size] of Object.entries(await readHtml())) {
      budgets.htmlGzMaxKB[route] = Math.ceil(size) + HTML_MARGIN_KB;
    }
    for (const row of [...measured.routes].sort((a, b) => a.route.localeCompare(b.route))) {
      const baselineKB = Math.ceil(row.gzKB);
      budgets.routes[row.route] = {
        baselineKB,
        maxKB: baselineKB + BUDGET_MARGIN_KB,
      };
    }
    fs.writeFileSync(budgetsFile, `${JSON.stringify(budgets, null, 2)}\n`);
    out(`Presupuestos escritos en scripts/route-budgets.json (${measured.routes.length} rutas)`);
    return;
  }

  const budgets = readBudgets();
  if (!budgets) {
    out("scripts/route-budgets.json no existe: ejecutar node scripts/check-route-bundles.mjs --init");
    process.exit(strict ? 2 : 0);
  }

  let failed = false;
  out(`${pad("ruta", 44)}${pad("KB", 8)}${pad("base", 8)}${pad("techo", 8)}dif`);
  for (const row of measured.routes) {
    const budget = budgets.routes[row.route];
    if (!budget) {
      out(`${pad(row.route, 44)}${pad(row.gzKB.toFixed(1), 8)}sin presupuesto`);
      continue;
    }
    const over = row.gzKB > budget.maxKB;
    failed = failed || over;
    out(
      `${pad(row.route, 44)}${pad(row.gzKB.toFixed(1), 8)}${pad(budget.baselineKB, 8)}${pad(budget.maxKB, 8)}${(row.gzKB - budget.baselineKB).toFixed(1)}${over ? "  EXCEDIDO" : ""}`,
    );
  }
  const sharedOver = measured.sharedKB > budgets.sharedByAllMaxKB;
  failed = failed || sharedOver;
  out(
    `${pad("compartido por todas", 44)}${pad(measured.sharedKB.toFixed(1), 8)}${pad(budgets.sharedByAllBaselineKB ?? "-", 8)}${pad(budgets.sharedByAllMaxKB, 8)}${sharedOver ? "  EXCEDIDO" : ""}`,
  );

  const html = await readHtml();
  for (const [route, max] of Object.entries(budgets.htmlGzMaxKB ?? {})) {
    if (html[route] === undefined) {
      out(`${pad(route, 44)}html no encontrado`);
      continue;
    }
    const over = html[route] > max;
    failed = failed || over;
    out(
      `${pad(`${route} (html gzip)`, 44)}${pad(html[route].toFixed(1), 8)}${pad("", 8)}${pad(max, 8)}${over ? "  EXCEDIDO" : ""}`,
    );
  }

  if (failed) {
    console.error("Presupuestos: hay rutas sobre el techo");
    process.exit(strict ? 1 : 0);
  }
  out("Presupuestos: OK");
}

await main();
