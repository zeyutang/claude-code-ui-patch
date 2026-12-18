// Renders the README's figures, assets/img/gallery/<figure>.png: the
// configuration panel on each look's tab, and the gallery of what each entry of
// the new look's set does, on Claude Code's own webview with mock content, the
// native form beside the patched one where the two differ.
//
//   npm run compile && npm run gallery
//   npm run gallery -- find-bar,heredoc
//
// $CCUP_GALLERY_OUT names another directory to write to, to compare a render
// with the one in place.
//
// The webview comes from the newest Claude Code install under
// ~/.vscode/extensions, or from $CCUP_BUNDLE (a webview directory). The install
// is only read: the render works on two copies in the system temp dir, one
// restored to its native text and one as an apply writes it under the gallery's
// settings (theme.mjs). The configuration panel's page comes from the panel's
// own code, for a patcher that sees only the patched copy. The figures
// (figures.mjs) then run on their stage (stage.mjs) through
// scripts/cdp-driver.mjs, each in a browser of its own, a few at a time.
//
// Dev-only tooling: git-tracked, excluded from the VSIX via .vscodeignore
// (scripts/**). It exercises out/patcher.js, so compile first if src/ has moved
// on.
import { spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FIGURES } from "./figures.mjs";
import { SETTINGS } from "./theme.mjs";

const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const OUT =
  process.env.CCUP_GALLERY_OUT ?? join(ROOT, "assets", "img", "gallery");
const BROWSERS = 4;

// The compiled patcher and panel, with a vscode stand-in that reads settings
// out of `config`.
const config = {};
function loadModules() {
  const conf = (ns) => ({
    get: (key, dflt) => config[ns ? `${ns}.${key}` : key] ?? dflt,
    inspect: (key) => ({ globalValue: config[ns ? `${ns}.${key}` : key] }),
  });
  const require = createRequire(import.meta.url);
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode"
      ? { workspace: { getConfiguration: conf } }
      : load(request, ...rest);
  try {
    return {
      P: require(join(ROOT, "out", "patcher.js")),
      panel: require(join(ROOT, "out", "panel.js")),
    };
  } finally {
    Module._load = load;
  }
}

function installDir() {
  if (process.env.CCUP_BUNDLE) return dirname(process.env.CCUP_BUNDLE);
  const base = join(homedir(), ".vscode", "extensions");
  const dirs = readdirSync(base)
    .filter((d) => d.startsWith("anthropic.claude-code-"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!dirs.length) throw new Error(`no Claude Code install under ${base}`);
  return join(base, dirs[dirs.length - 1]);
}

// The install's two copies, under <work>/native and <work>/patched.
function copyInstall(work, P) {
  const dir = installDir();
  const version = basename(dir).match(/claude-code-([\d.]+)/)?.[1] ?? "0";
  if (!existsSync(join(dir, "webview", "newLook.css")))
    throw new Error(`Claude Code ${version} has no new look`);
  P.initMathAssets(ROOT);
  P.initFindKeys(join(work, "no-keybindings.json"));
  for (const form of ["native", "patched"]) {
    const ext = { dir: join(work, form), version };
    mkdirSync(ext.dir);
    for (const rel of ["extension.js", "package.json", "webview"])
      cpSync(join(dir, rel), join(ext.dir, rel), { recursive: true });
    P.restorePatch(ext, {}); // the install arrives patched
    if (form === "native") continue;
    Object.assign(config, SETTINGS);
    P.applyPatch(ext, P.readSizes(), P.readToggles(), {});
  }
  return version;
}

// The configuration panel's page as the panel builds it, at <work>/panel.html.
// Its patcher finds the patched copy alone: a stand-in context whose extension
// sits in a folder holding just that copy, so the patcher's own scan and
// analysis run on it (a Patcher constructed on the live install could apply
// to it). The snapshot it takes is what the panel shows.
function writePanelPage(work, version, { P, panel }) {
  const base = join(work, "extensions");
  mkdirSync(base);
  symlinkSync(
    join(work, "patched"),
    join(base, `anthropic.claude-code-${version}-darwin-arm64`),
  );
  const kept = new Map();
  const context = {
    extensionUri: { fsPath: join(base, "zeyutang.claude-code-ui-patch") },
    globalState: {
      get: (key) => kept.get(key),
      update: async (key, value) => void kept.set(key, value),
      keys: () => [...kept.keys()],
    },
  };
  const patcher = Object.assign(Object.create(P.Patcher.prototype), {
    context,
    pendingReload: new Set(),
    activationPx: new Map(),
    lateIds: new Set(),
    faults: new Map(),
    stockCapture: {},
    emitter: { fire() {} },
  });
  patcher.refresh();
  const page = Object.assign(Object.create(panel.PatchPanel.prototype), {
    panel: { webview: { cspSource: "'self'" } },
  });
  writeFileSync(join(work, "panel.html"), page.html(patcher.snapshot()));
}

const wanted = process.argv[2]?.split(",") ?? Object.keys(FIGURES);
const unknown = wanted.filter((name) => !(name in FIGURES));
if (unknown.length) {
  console.error(`no such figure: ${unknown.join(", ")}`);
  console.error(`figures: ${Object.keys(FIGURES).join(", ")}`);
  process.exit(2);
}

const work = mkdtempSync(join(tmpdir(), "ccup-gallery-"));
let ok = true;
try {
  const modules = loadModules();
  const version = copyInstall(work, modules.P);
  writePanelPage(work, version, modules);
  console.log(`Claude Code ${version}`);
  // Each figure in a browser of its own, since a browser's glyph caches carry
  // from one page to the next and a figure drawn after others can differ in
  // its text's antialiasing.
  const queue = [...wanted];
  const codes = [];
  const draw = (name) =>
    new Promise((done) => {
      const args = [
        join(ROOT, "scripts", "cdp-driver.mjs"),
        join(ROOT, "scripts", "gallery", "stage.mjs"),
      ];
      const env = {
        ...process.env,
        CCUP_GALLERY_WORK: work,
        CCUP_GALLERY_FIGURES: name,
        CCUP_GALLERY_OUT: OUT,
      };
      spawn(process.execPath, args, { env, stdio: "inherit" }).on("exit", done);
    });
  await Promise.all(
    Array.from({ length: Math.min(BROWSERS, queue.length) }, async () => {
      for (let name; (name = queue.shift());) codes.push(await draw(name));
    }),
  );
  ok = codes.every((code) => code === 0);
} finally {
  rmSync(work, { recursive: true, force: true });
}
process.exit(ok ? 0 : 1);
