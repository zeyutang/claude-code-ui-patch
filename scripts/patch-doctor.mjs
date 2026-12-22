// Patch doctor: is THIS install, right now, in the state MY settings ask for?
//
// anchor-audit answers a different question. It normalizes a throwaway copy to
// native, re-applies with every setting forced on, and reports which anchors
// still bite. That is the right check after a Claude Code release, but it never
// looks at the live install's actual bytes and never uses the real settings, so
// a bundle that is silently out of step with the user's configuration passes it.
//
// This script closes that gap, and exists because of a failure mode the panel
// cannot show: every status dot read "current" while a patched feature was dead
// in the running webview. The dots compare disk against settings; they cannot
// see what the webview actually loaded, nor whether the dir being patched is the
// dir the extension host booted from. So the checks below are deliberately
// about disk truth and install identity, and the last section hands over to a
// runtime probe for the one question disk cannot answer.
//
// It never writes to the install it inspects: the at-target check runs against
// a throwaway copy in the system temp dir.
//
// Dev-only tooling: git-tracked for diagnosis, excluded from the VSIX via
// .vscodeignore (scripts/**), and intentionally absent from the README.
//
// Usage:
//   npm run patch-doctor
//   npm run patch-doctor -- --repo
//   node scripts/patch-doctor.mjs [--repo] [<install dir>]
//
// Settings come from the VS Code stable user dir for the platform. Override with
// $CCUP_USER_DIR (the "User" folder), or $CCUP_SETTINGS / $CCUP_KEYBINDINGS for
// the individual files, to point at a fork or a second profile. Installs are
// scanned under ~/.vscode/extensions unless $CCUP_EXTENSIONS is set.
//
// It asks the installed extension's own build, found beside those installs,
// since that one patches them. --repo asks this repo's out/ instead (compile
// first if src/ has moved on), a preview of what the next release would change
// here, which is no fault of the install's. With no build installed, this
// repo's stands in for it.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir, platform, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parkedOn } from "./parked.mjs";

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const REQUIRED = ["extension.js", "webview/index.js", "webview/index.css"];
// The Monaco chunk, which Claude Code 2.1.331 split out of index.js and
// index.css, the new look's stylesheet (2.1.333), and the copies of the
// webview script and its Monaco pair that an apply derives for that look;
// older builds have no such files.
const OPTIONAL = [
  "webview/monaco.js",
  "webview/monaco.css",
  "webview/newLook.css",
  "webview/ccup-new-look.js",
  "webview/ccup-new-look-monaco.js",
  "webview/ccup-new-look-monaco.css",
];
const LOOK_PREFIX = "newLook.";
const filesOf = (dir) => [
  ...REQUIRED,
  ...OPTIONAL.filter((rel) => existsSync(join(dir, rel))),
];
const VER_RE = /^anthropic\.claude-code-(\d+(?:\.\d+)*)/;
const OWN_RE = /^zeyutang\.claude-code-ui-patch-(\d+(?:\.\d+)*)/;
// The first line of a copy the patch derives for the new look, which names the
// build that wrote it.
const STAMP_RE = /^\/\*ccup:derived:[^*]*\*\//;

// Globals each toggle's injected code installs in the webview, for the runtime
// probe at the end. Keyed by the public setting name so this survives renames of
// the internal point ids. A note marks a global that appears only once the
// feature's surface has rendered, or only in some webviews, so its absence
// elsewhere proves nothing.
const PROBES = [
  ["chatFindBar", "window.__ccupFindCfg"],
  ["chatScrollToBottomDot", "window.__ccupScrollDot"],
  ["chatScrollToBottomDot", "window.__ccupPermGlide"],
  ["chatJumpToMessageButtons", "window.__ccupJumpMsg"],
  ["chatPromptHistoryButton", "window.__ccupPromptHist"],
  ["chatSessionCards", "window.__ccupSessionCards", "in the sidebar only"],
  ["chatDiffCardLineNumbers", "window.__ccupAbsLn"],
  ["chatMathRendering", "window.__ccupMathW"],
  ["chatMathRendering", "window.__ccupMathR"],
  [
    "chatDiffCardThemeSync",
    "window.__ccupThemeObs",
    "only after a diff card renders",
  ],
  [
    "chatInputHistoryMarkdown",
    "window.__ccupUserMd",
    "new look only, once a sent message renders",
  ],
];

function userDir() {
  if (process.env.CCUP_USER_DIR) return process.env.CCUP_USER_DIR;
  const p = platform();
  if (p === "darwin") {
    return join(homedir(), "Library", "Application Support", "Code", "User");
  }
  if (p === "win32") {
    return join(process.env.APPDATA ?? homedir(), "Code", "User");
  }
  return join(homedir(), ".config", "Code", "User");
}
const settingsPath =
  process.env.CCUP_SETTINGS ?? join(userDir(), "settings.json");
const keybindingsPath =
  process.env.CCUP_KEYBINDINGS ?? join(userDir(), "keybindings.json");

// Comments and trailing commas, the way VS Code writes them.
function parseJsonc(raw) {
  let out = "";
  let i = 0;
  let inStr = false;
  let esc = false;
  while (i < raw.length) {
    const ch = raw[i];
    if (inStr) {
      out += ch;
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      i++;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      i++;
      continue;
    }
    if (ch === "/" && raw[i + 1] === "/") {
      const nl = raw.indexOf("\n", i);
      i = nl < 0 ? raw.length : nl;
      continue;
    }
    if (ch === "/" && raw[i + 1] === "*") {
      const end = raw.indexOf("*/", i + 2);
      i = end < 0 ? raw.length : end + 2;
      continue;
    }
    out += ch;
    i++;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

function compareVersions(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

function readObsolete(base) {
  try {
    const raw = JSON.parse(readFileSync(join(base, ".obsolete"), "utf8"));
    return new Set(Object.keys(raw).filter((k) => raw[k] === true));
  } catch {
    return new Set();
  }
}

// Every extension on disk whose folder name `re` reads a version from and that
// holds `file`, newest first, each flagged with whether the extensions root has
// it pending deletion.
function scan(re, file) {
  const roots = (
    process.env.CCUP_EXTENSIONS ?? join(homedir(), ".vscode", "extensions")
  ).split(":");
  const found = [];
  for (const base of roots) {
    let entries = [];
    try {
      entries = readdirSync(base);
    } catch {
      continue;
    }
    const obsolete = readObsolete(base);
    for (const entry of entries) {
      const version = entry.match(re)?.[1];
      const dir = join(base, entry);
      if (version && existsSync(join(dir, file))) {
        found.push({ dir, version, obsolete: obsolete.has(entry) });
      }
    }
  }
  return found.sort((a, b) => compareVersions(b.version, a.version));
}

// Every Claude Code install on disk. findLatestClaudeExt picks the highest
// non-obsolete one, so that is the dir the patcher writes to.
function findInstalls(dirs) {
  if (dirs.length) {
    return dirs.map((dir) => ({
      dir,
      version: basename(dir).match(VER_RE)?.[1] ?? "unknown",
      obsolete: false,
    }));
  }
  return scan(VER_RE, "extension.js");
}

// The patcher is a VS Code extension module: hand it the real settings and let
// it report nowhere.
function loadPatcher(build, config, notices) {
  const conf = (ns) => ({
    get: (key, dflt) => {
      const full = ns ? `${ns}.${key}` : key;
      return full in config ? config[full] : dflt;
    },
    inspect: (key) => ({ globalValue: config[ns ? `${ns}.${key}` : key] }),
    update: async (key, value) => {
      const full = ns ? `${ns}.${key}` : key;
      if (value === undefined) delete config[full];
      else config[full] = value;
    },
  });
  const stub = {
    workspace: {
      getConfiguration: conf,
      onDidChangeConfiguration: () => ({ dispose() {} }),
    },
    window: {
      showErrorMessage: (m) => notices.push(m),
      showWarningMessage: (m) => notices.push(m),
      showInformationMessage: (m) => notices.push(m),
    },
    commands: {
      executeCommand: async () => {},
      registerCommand: () => ({ dispose() {} }),
    },
    extensions: {
      getExtension: () => undefined,
      onDidChange: () => ({ dispose() {} }),
    },
    EventEmitter: class {
      constructor() {
        this.event = () => ({ dispose() {} });
      }
      fire() {}
      dispose() {}
    },
    Disposable: { from: () => ({ dispose() {} }) },
    ConfigurationTarget: { Global: 1 },
  };
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? stub : load(request, ...rest);
  return require(join(build, "out", "patcher.js"));
}

// Each look's states, the new look's where the build ships it, under that
// look's own settings.
function states(P, ext) {
  const looks = existsSync(join(ext.dir, "webview", "newLook.css"))
    ? ["old", "new"]
    : ["old"];
  // A fresh cache per analyzer, so every read comes off disk rather than from
  // the map applyPatch seeds with its own intended output.
  return looks.flatMap((look) => {
    const label = (kind) => (s) => ({
      kind: look === "old" ? kind : `${kind} (new look)`,
      look,
      ...s,
    });
    const { sizes, toggles } = P.readLookSettings(look);
    return [
      ...P.analyze(ext, sizes, {}, undefined, look).map(label("size")),
      ...P.analyzeToggles(ext, toggles, undefined, look).map(label("toggle")),
      ...P.analyzeAlways(ext, undefined, look).map(label("always")),
      ...P.analyzeInjects(ext, undefined, look).map(label("inject")),
    ];
  });
}

// What an apply pass would do to the install as it stands. Zero changes is the
// healthy answer: the bytes on disk already are what the settings ask for. Any
// entry means the live bundle is out of step even if every dot reads current.
//
// A copy another build derived (an earlier version, or the same one before a
// reinstall) is derived afresh by a pass, which reports every point in it even
// where the text comes out the same. So a pass that reports anything runs once
// more with those copies under its own build's stamp, which leaves what really
// differs. A copy the two leave apart is named by its file, the order of its
// lines aside, since a pass puts back a line that was lost at the end.
function atTargetCheck(P, install) {
  const first = applyToCopy(P, install);
  const stamp = [...first.copies.values()][0]?.match(STAMP_RE)[0];
  if (!first.changed.length || !stamp) return first.changed;
  const second = applyToCopy(P, install, stamp);
  const lines = ({ copies }, rel) =>
    copies.get(rel)?.split("\n").sort().join("\n");
  const apart = [...first.copies.keys()].filter(
    (rel) => lines(first, rel) !== lines(second, rel),
  );
  return [...second.changed, ...apart.map((rel) => `${rel} differs`)];
}

// One apply pass over a throwaway copy of the install, its derived copies put
// under `stamp` first where one is given: what the pass reports, and the text
// it leaves in each derived copy.
function applyToCopy(P, install, stamp) {
  const work = mkdtempSync(join(tmpdir(), "ccup-doctor-"));
  const read = (rel) => readFileSync(join(work, rel), "utf8");
  const derived = () => filesOf(work).filter((rel) => STAMP_RE.test(read(rel)));
  try {
    mkdirSync(join(work, "webview"));
    for (const rel of filesOf(install.dir))
      copyFileSync(join(install.dir, rel), join(work, rel));
    for (const rel of stamp ? derived() : [])
      writeFileSync(
        join(work, rel),
        read(rel).replace(STAMP_RE, () => stamp),
      );
    // The math toggle syncs webfont FILES too, so carry them over or the copy
    // reports a font sync that the real install does not need.
    const fonts = join(install.dir, "webview", "fonts");
    if (existsSync(fonts)) {
      mkdirSync(join(work, "webview", "fonts"), { recursive: true });
      for (const f of readdirSync(fonts)) {
        copyFileSync(join(fonts, f), join(work, "webview", "fonts", f));
      }
    }
    const ext = { dir: work, version: install.version };
    const { sizes, toggles } = P.readLookSettings("old");
    const { changed } = P.applyPatch(ext, sizes, toggles, {});
    return {
      changed,
      copies: new Map(derived().map((rel) => [rel, read(rel)])),
    };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function mtimes(dir) {
  const out = [];
  for (const rel of [".vsixmanifest", ...filesOf(dir)]) {
    try {
      out.push({ rel, mtime: statSync(join(dir, rel)).mtime });
    } catch {
      out.push({ rel, mtime: undefined });
    }
  }
  return out;
}

function markerCounts(dir) {
  const counts = new Map();
  for (const rel of filesOf(dir)) {
    const found =
      readFileSync(join(dir, rel), "utf8").match(
        /\/\*(?:ccup|cc-ui-patch)[^*]*\*\//g,
      ) ?? [];
    for (const m of found) counts.set(m, (counts.get(m) ?? 0) + 1);
  }
  return counts;
}

const argv = process.argv.slice(2);
const installs = findInstalls(argv.filter((a) => a !== "--repo"));
if (!installs.length) {
  console.error(
    "No Claude Code install found. Pass one, or set $CCUP_EXTENSIONS.",
  );
  process.exit(2);
}

let config;
try {
  config = parseJsonc(readFileSync(settingsPath, "utf8"));
} catch (e) {
  console.error(`Could not read settings from ${settingsPath}: ${e.message}`);
  process.exit(2);
}

const own = scan(OWN_RE, join("out", "patcher.js")).find((i) => !i.obsolete);
const preview = !!own && argv.includes("--repo");
const build = own && !preview ? own.dir : root;

const notices = [];
const P = loadPatcher(build, config, notices);
await P.migrateLegacyKeys();
P.initMathAssets(build);
P.initFindKeys(keybindingsPath);

let failed = false;
const line = (text, ok, miss = "FAIL") =>
  console.log(`  ${text.padEnd(52)}${ok ? "ok" : miss}`);
// What a preview finds is still to come, not wrong.
const miss = preview ? "differs" : "FAIL";

console.log(`\nsettings     ${settingsPath}`);
console.log(
  `keybindings  ${keybindingsPath}${existsSync(keybindingsPath) ? "" : "  (absent: built-in chords)"}`,
);
console.log(
  `patcher      ${build}  (${build !== root ? "installed" : own ? "this repo" : "this repo, no installed build found"})`,
);

// Which install the patcher targets, and whether anything could be confused
// with it. Two live installs is normal for a few minutes after an update, but
// while it lasts the host is still running the older one and the panel reports
// on the newer, so a green dot says nothing about the running webview.
const live = installs.filter((i) => !i.obsolete);
console.log(`\ninstalls`);
for (const i of installs) {
  const tag =
    i === live[0] ? "  <- patch target" : i.obsolete ? "  (obsolete)" : "";
  console.log(`  ${i.version.padEnd(12)}${i.dir}${tag}`);
}
line(
  `installs     ${live.length} live, ${installs.length - live.length} obsolete`,
  live.length <= 1,
);
if (live.length > 1) {
  console.log(
    "    more than one live install: the host may be running a different",
  );
  console.log(
    "    one than the patcher writes to, so statuses can read green while",
  );
  console.log("    the running webview is native. Reload the window.");
  failed = true;
}

const target = live[0] ?? installs[0];
const ext = { dir: target.dir, version: target.version };

console.log(`\nClaude Code ${target.version}  ${target.dir}`);

// Forensics: the bundle files are rewritten in place by the patch, so an
// index.js older than the manifest it shipped with has never been patched.
for (const { rel, mtime } of mtimes(target.dir)) {
  console.log(`  ${rel.padEnd(20)}${mtime ? mtime.toISOString() : "(absent)"}`);
}

const st = states(P, ext);
// "native" is satisfied, not a finding: this build ships the feature, so there
// is no anchor to patch and no edit owed. It is listed anyway, without failing
// the run, because a point going native is worth noticing after an update.
// "inert" is satisfied too: the build gives that point nothing to write. A
// parked one is missing by decision (see parked.mjs), listed the same way.
const native = st.filter((s) => s.status === "native");
const parkedIds = new Set(parkedOn(target.version).flatMap((p) => p.ids));
const parked = st.filter((s) => s.status === "missing" && parkedIds.has(s.id));
const notCurrent = st.filter(
  (s) =>
    s.status !== "current" &&
    s.status !== "native" &&
    s.status !== "inert" &&
    !parked.includes(s),
);
line(
  `status       ${st.length - notCurrent.length - parked.length} current${parked.length ? `, ${parked.length} parked` : ""} of ${st.length}`,
  !notCurrent.length,
  miss,
);
for (const s of notCurrent) {
  console.log(
    `    ${s.status.toUpperCase()} ${s.kind} ${s.id}: ${s.label ?? ""}`,
  );
}
for (const s of native) {
  console.log(`    NATIVE ${s.kind} ${s.id}: ${s.label ?? ""} (built in here)`);
}
for (const s of parked) {
  console.log(`    PARKED ${s.kind} ${s.id}: ${s.label ?? ""}`);
}
if (notCurrent.length && !preview) failed = true;

const changed = atTargetCheck(P, target);
line(
  `at target    ${changed.length} edit${changed.length === 1 ? "" : "s"} ${preview ? "this repo's build" : "an apply pass"} would make`,
  !changed.length,
  miss,
);
for (const c of changed) console.log(`    would change: ${c}`);
if (changed.length && !preview) {
  console.log(
    "    the bytes on disk are not what the settings ask for, whatever the",
  );
  console.log(
    "    panel dots say. Reload the window if this extension was just updated,",
  );
  console.log("    else change any claudeCodeUiPatch setting to force a pass.");
  failed = true;
}

const counts = markerCounts(target.dir);
const total = [...counts.values()].reduce((a, b) => a + b, 0);
console.log(`  markers    ${counts.size} distinct, ${total} occurrences`);

// The one question disk cannot answer. Every check above can pass while the
// running webview executes an older copy of index.js, which is what a dead
// feature over green dots looks like.
console.log(`\nruntime probe`);
console.log(
  '  Run "Developer: Open Webview Developer Tools" on the Claude Code',
);
console.log(
  "  view and evaluate these. Defined means the patched bundle is the one",
);
console.log(
  "  actually running; all undefined means the webview loaded an older",
);
console.log("  copy and only a reload (or a forced rewrite) will help.");
// A point reporting "native" injects nothing, so its global is absent by design
// and probing for it would read as a false negative against the "all undefined"
// diagnosis above.
// Each look takes its own settings, and the window shows one look, so a
// probe names the look whose setting asks for it.
const nativeKeys = new Set(
  st.filter((s) => s.status === "native").map((s) => s.key),
);
for (const [key, global, note] of PROBES) {
  const looks = [
    config[`claudeCodeUiPatch.${key}`] && !nativeKeys.has(key) && "old look",
    config[`claudeCodeUiPatch.${LOOK_PREFIX}${key}`] && "new look",
  ].filter(Boolean);
  if (!looks.length) continue;
  const notes = [looks.join(", "), note].filter(Boolean).join("; ");
  console.log(`    ${global}   (${notes})`);
}

for (const n of notices) console.log(`\npatcher reported: ${n}`);
const differs = preview && (notCurrent.length || changed.length);
console.log(
  failed
    ? "\nFAIL"
    : differs
      ? "\nPreview only: run it without --repo to check this install."
      : "\nOK",
);
process.exit(failed ? 1 : 0);
