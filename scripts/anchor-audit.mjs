// Anchor audit: which of the patcher's edits still land on an installed Claude
// Code build. Every release reshuffles the minified bundle, and a drifted
// anchor fails one of two ways. Either the point's status flips to "missing",
// which the extension reports: a setting in use by a red dot and the banner in
// the panel, and a red status bar item where Claude Code shows its look, and an
// always-applied fix by name under its look's rows in the panel. Or the edit
// is skipped SILENTLY, because two places degrade on purpose rather than
// half-apply: the absolute-line-number block behind chatDiffCardLineNumbers
// (six fragments, all or nothing), and the permission-popup auto-scroll guard
// riding the scroll-to-bottom button. A status sweep alone therefore
// under-reports (Claude Code 2.1.245 broke three things and named one), so
// this also checks every marker the patcher can emit against the ones that
// actually landed.
//
// The audit patches a THROWAWAY COPY in the system temp dir. It never writes to
// the install it is auditing.
//
// Dev-only tooling: git-tracked for post-update checks, excluded from the VSIX
// via .vscodeignore (scripts/**), and intentionally absent from the README.
//
// Usage:
//   npm run anchor-audit
//   node scripts/anchor-audit.mjs [<install dir> ...]
//
// With no arguments it audits every anthropic.claude-code-* install under
// ~/.vscode/extensions (override with $CCUP_EXTENSIONS, colon-separated),
// newest first, and diffs the newest one's marker counts against the version
// before it. That comparison is the sharpest signal available and it is why an
// .obsolete leftover from an update is worth auditing rather than skipping: it
// is the last build known to work. The hover gate, owed once per native :hover,
// is checked against each install's own stylesheet instead (see HOVER_KEY).
// Exits nonzero on any finding. What is missing by decision is not one: it is
// listed as parked (see parked.mjs) for as long as it stays missing.
//
// It exercises out/patcher.js, so compile first if src/ has moved on.
//
// What it does not cover: whether a landed edit still behaves (see
// scripts/repro/ for the runtime canaries), and byte-identical restore.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { parkedOn } from "./parked.mjs";

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const REQUIRED = ["extension.js", "webview/index.js", "webview/index.css"];
// The Monaco chunk, which Claude Code 2.1.331 split out of index.js and
// index.css, the new look's stylesheet (2.1.333), which takes the new look's
// set, and the copies of the webview script and its Monaco pair that an apply
// derives for that look; older builds have no such files.
const OPTIONAL = [
  "webview/monaco.js",
  "webview/monaco.css",
  "webview/newLook.css",
  "webview/ccup-new-look.js",
  "webview/ccup-new-look-monaco.js",
  "webview/ccup-new-look-monaco.css",
];
const NEW_LOOK_CSS = "webview/newLook.css";
// The chunk's markers count with the file it came out of in the version diff,
// so an edit that followed Monaco into the chunk reads as kept, not lost.
const ORIGIN = {
  "webview/monaco.js": "webview/index.js",
  "webview/monaco.css": "webview/index.css",
  "webview/ccup-new-look-monaco.js": "webview/ccup-new-look.js",
  "webview/ccup-new-look-monaco.css": NEW_LOOK_CSS,
};
const filesOf = (dir) => [
  ...REQUIRED,
  ...OPTIONAL.filter((rel) => existsSync(join(dir, rel))),
];
// The patcher's own vendored acorn, for the module parse of the syntax check.
const acorn = () => require(join(root, "out", "derive.js")).loadAcorn();
const VER_RE = /^anthropic\.claude-code-(\d+(?:\.\d+)*)/;

function compareVersions(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d;
  }
  return 0;
}

// Installs to audit, newest first. Explicit dirs win, and take their version
// from the folder name, so a copy parked anywhere still reports something;
// they are put newest first as well, since the version diff reads the first
// two as newer and older.
function findInstalls(argv) {
  if (argv.length) {
    const known = (i) => i.version !== "unknown";
    const dirs = argv.map((dir) => ({
      dir,
      version: basename(dir).match(VER_RE)?.[1] ?? "unknown",
    }));
    return [
      ...dirs
        .filter(known)
        .sort((a, b) => compareVersions(b.version, a.version)),
      ...dirs.filter((i) => !known(i)),
    ];
  }
  const roots = (
    process.env.CCUP_EXTENSIONS ?? join(homedir(), ".vscode", "extensions")
  ).split(":");
  const found = [];
  for (const base of roots) {
    let entries = [];
    try {
      entries = readdirSync(base);
    } catch {
      continue; // root not present on this machine
    }
    for (const entry of entries) {
      const version = entry.match(VER_RE)?.[1];
      const dir = join(base, entry);
      if (version && existsSync(join(dir, "extension.js"))) {
        found.push({ dir, version });
      }
    }
  }
  return found.sort((a, b) => compareVersions(b.version, a.version));
}

// The patcher is a VS Code extension module: hand it just enough API to read
// settings out of a plain object and to report nothing anywhere.
function loadPatcher(config, notices) {
  const conf = (ns) => ({
    get: (key, dflt) => {
      const full = ns ? `${ns}.${key}` : key;
      return full in config ? config[full] : dflt;
    },
    inspect: (key) => ({ globalValue: config[ns ? `${ns}.${key}` : key] }),
    update: async () => {},
  });
  const stub = {
    workspace: {
      getConfiguration: conf,
      onDidChangeConfiguration: () => ({ dispose() {} }),
    },
    window: {
      showErrorMessage: (m) => notices.push(m),
      showWarningMessage: (m) => notices.push(m),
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
  return require(join(root, "out", "patcher.js"));
}

// Every setting on, so nothing is skipped for being unwanted: each number goes
// to its schema maximum (never the default, and never the 0/1 "off" value),
// each boolean to true, the align enum to its last choice, and each font family
// to a placeholder (only the injection's presence is under test). The chord
// settings stay empty so the find bar bakes its built-in defaults, which keeps
// the audit independent of the machine's keybindings.json. The native
// claudeCode.useCtrlEnterToSend comes along because ctrlEnterEverywhere folds
// it into the plan-comment toggle, and VS Code's editor scrollbars go hidden
// because the editor scrollbar fix writes nothing at their default.
// Both looks' settings, each look's set in a section of its own.
function everythingOn() {
  const conf = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
    .contributes.configuration;
  const props = Object.assign(
    {},
    ...(Array.isArray(conf) ? conf : [conf]).map((b) => b.properties),
  );
  const config = {
    "claudeCode.useCtrlEnterToSend": true,
    "editor.scrollbar.vertical": "hidden",
    "editor.scrollbar.horizontal": "hidden",
  };
  for (const [key, schema] of Object.entries(props)) {
    if (schema.type === "boolean") config[key] = true;
    else if (schema.type === "number") config[key] = schema.maximum;
    else if (schema.enum) config[key] = schema.enum[schema.enum.length - 1];
    else config[key] = /Keys$/.test(key) ? "" : "AuditFont";
  }
  return config;
}

// Every marker the patcher can emit, read out of the compiled patcher so this
// never needs maintaining: the string and template literals, the escaped copies
// inside the readback regexes (some markers appear only there), and the
// concrete tags handed to the absLn/math fragment builders (whose own literal
// is interpolated, so the per-tag markers have to be rebuilt here).
function expectedMarkers() {
  const src = readFileSync(join(root, "out", "patcher.js"), "utf8");
  const markers = new Set();
  // A marker anything can emit is a plain comment literal, /*ccup:<word>*/.
  // This scan also turns up forms that are not one: an interpolated template
  // (rebuilt per concrete tag below) and the alternations that read a whole
  // family of markers back out of a bundle, e.g. /*ccup:rawMd(?:Hook|Pre)*/.
  const LITERAL = /^\/\*(?:ccup|cc-ui-patch)[\w:-]*\*\/$/;
  const add = (m) => {
    if (LITERAL.test(m)) markers.add(m);
    return m;
  };
  const quoted = /["'`]\/\*(?:ccup|cc-ui-patch)[^"'`]*?\*\//g;
  for (const m of src.match(quoted) ?? []) {
    add(m.slice(1).match(/^\/\*[\s\S]*?\*\//)[0]);
  }
  const escaped = /\\\/\\\*(?:ccup|cc-ui-patch)[^\\]*?\\\*\\\//g;
  for (const m of src.match(escaped) ?? []) add(m.replace(/\\(.)/g, "$1"));
  for (const [, tag] of src.matchAll(/absLnFrag\(\s*"([-\w]+)"/g)) {
    add(`/*ccup:absLn:${tag}*/`);
  }
  for (const [, tag] of src.matchAll(/mathFrag\(\s*"([-\w]+)"/g)) {
    add(`/*ccup:math:${tag}*/`);
  }
  for (const [, tag] of src.matchAll(/uceEdit\(\s*"([-\w]+)"/g)) {
    add(`/*ccup:uce:${tag}*/`);
  }
  for (const m of OLD_FORM_MARKERS) markers.delete(m);
  if (process.platform !== "darwin") {
    for (const m of MAC_MARKERS) markers.delete(m);
  }
  return markers;
}

// Markers the patcher only reads, in the regexes that strip forms older builds
// wrote, and never emits any more. They turn up in the literal scan above like
// any other, so they are dropped from the expected set by name.
const OLD_FORM_MARKERS = ["/*ccup-uce*/"];

// Markers the patcher bakes on macOS only: the recall keys' caret chords stand
// in for the Cmd+Up/Down the recall pair takes there, while other platforms
// keep Ctrl+Home/End. An audit run elsewhere owes none of them.
const MAC_MARKERS = ["/*ccup:histKeysCaret*/", "/*ccup:histKeysCaretEnd*/"];

// Markers a point emits only while it still has to patch the feature in. When a
// Claude Code build absorbs the feature the point reports "native" (see nativeOn
// in the patcher) and emits nothing, so these are expected to be absent on that
// install and must not count as drift. Keyed by point id; add an entry whenever
// a point gains a nativeOn.
const NATIVE_MARKERS = {
  diffThemeSync: ["/*ccup-theme*/"],
  // The new look on 2.1.333 and 2.1.334 shows the cache's minutes itself.
  cacheTime: [
    "/*ccup:cacheTime*/",
    "/*ccup:cacheTimeEnd*/",
    "/*ccup:cacheTimeCss*/",
  ],
  chatMath: [
    "/*ccup:math:wrapA*/",
    "/*ccup:math:wrapB*/",
    "/*ccup:math:code*/",
    "/*ccup:mathEnd*/",
    "/*ccup:mathKatexStart*/",
    "/*ccup:mathKatexEnd*/",
    "/*ccup:mathHelperStart*/",
    "/*ccup:mathHelperEnd*/",
    "/*ccup:mathCss*/",
  ],
};

// Markers a point emits only on a build that gives it something to write. An
// "inert" point owes none there: the math size on a build without native math,
// where the math css line carries the size for the bundled renderer instead,
// the inline math spans fix, which amends the native math guard, both halves
// of bookmark notes, which amend the Bookmarks pane (2.1.286 on), the
// credential warning dismissal, which amends that warning (2.1.322 on), the
// autocompact card dismissal, which amends that card (2.1.334 on), and
// the input box redraw fix, which amends a selection subscription that
// 2.1.332 dropped, and the compacted history's points for the view, of which
// a build takes one set: the rows and the decision swap before the chat made
// a compaction row of a loaded summary itself (2.1.332), the decision's
// refinement and the row's details since, and the side bar chat's focus key,
// which follows the page's blur report (2.1.348 on). Keyed by point id; add
// an entry whenever a point gains an inert hook.
const INERT_MARKERS = {
  // The end marker is the host half's too, which its own markers account for.
  compactStitch: ["/*ccup:cst:row*/", "/*ccup:cst:tail*/", "/*ccup:cstEnd*/"],
  compactStitchCut: [
    "/*ccup:cstCut:method*/",
    "/*ccup:cstCut:open*/",
    "/*ccup:cstCut:close*/",
    "/*ccup:cstCutEnd*/",
  ],
  compactStitchMeta: [
    "/*ccup:cstMeta:make*/",
    "/*ccup:cstMeta:makeTail*/",
    "/*ccup:cstMeta:show*/",
    "/*ccup:cstMeta:showTail*/",
    "/*ccup:cstMetaEnd*/",
  ],
  mentionRedraw: ["/*ccup:mentionRedraw*/", "/*ccup:mentionRedrawEnd*/"],
  // Claude Code keeps a session's view and its folds itself from 2.1.339,
  // and a blank it opened in the history keeps its place too.
  viewKeep: [
    "/*ccup:viewKeep:save*/",
    "/*ccup:viewKeep:folds*/",
    "/*ccup:viewKeep:back*/",
    "/*ccup:viewKeepEnd*/",
  ],
  untitledStays: ["/*ccup:untitledStays*/", "/*ccup:untitledStaysEnd*/"],
  chatMathSize: ["/*ccup:mathSize*/"],
  mathSpans: [
    "/*ccup:mathSpans:long*/",
    "/*ccup:mathSpans:before*/",
    "/*ccup:mathSpans:after*/",
    "/*ccup:mathSpans:shape*/",
    "/*ccup:mathSpans:paren*/",
    "/*ccup:mathSpans:evidence*/",
    "/*ccup:mathSpans:pre*/",
    "/*ccup:mathSpansEnd*/",
  ],
  bookmarkNote: [
    "/*ccup:bnote:schema*/",
    "/*ccup:bnote:text*/",
    "/*ccup:bnote:btn*/",
    "/*ccup:bnoteEnd*/",
  ],
  bookmarkNoteHost: ["/*ccup:bnote:schema*/", "/*ccup:bnoteEnd*/"],
  credentialDismiss: [
    "/*ccup:cdis:gate*/",
    "/*ccup:cdis:close*/",
    "/*ccup:cdisEnd*/",
  ],
  autoCardDismiss: [
    "/*ccup:adis:open*/",
    "/*ccup:adis:gate*/",
    "/*ccup:adis:hold*/",
    "/*ccup:adis:press*/",
    "/*ccup:adis:close*/",
    "/*ccup:adisEnd*/",
  ],
  sideBarFocus: ["/*ccup:sideBarFocus*/", "/*ccup:sideBarFocusEnd*/"],
};
// The markers a point's per-file entries share (see MONACO_JS in the
// patcher): owed while one entry has them to write, and exempt only once
// every entry reads inert (from 2.1.333 Claude Code frees its diff editors
// itself).
const INERT_GROUPS = [
  {
    ids: ["diffEdFree", "diffEdFreeMonaco"],
    markers: ["/*ccup:diffEdFree*/", "/*ccup:diffEdFreeEnd*/"],
  },
];

// Markers a size point emits only through its alternate form (see AltForm in
// the patcher), which serves a build whose native value is no longer the
// literal the point swaps in place. On a build the point still patches in place
// they are not owed, so they leave that install's expected set; the analyzer
// flags each point the alternate form serves. Keyed by point id; add an entry
// whenever a point gains an alternate form.
const ALT_MARKERS = {
  diffCard: ["/*ccup:diffFont*/", "/*ccup:diffFontEnd*/"],
  text: ["/*ccup:planText*/", "/*ccup:planSizeEnd*/"],
  code: ["/*ccup:planCode*/", "/*ccup:planSizeEnd*/"],
  preview: ["/*ccup:planQuote*/", "/*ccup:planSizeEnd*/"],
  input: ["/*ccup:planInput*/", "/*ccup:planSizeEnd*/"],
  badge: ["/*ccup:planBadge*/", "/*ccup:planSizeEnd*/"],
};

// The closing brace of the permission box's Enter gate, a fragment of its own
// that only a build leaving that branch unbraced takes (see uceBuild). It is
// left out of the counts, where it would read as drift each time a release
// changes its mind: 2.1.339 dropped the braces and 2.1.354 brought them back.
const BRACE_RE = /\/\*ccup:uce:perm\*\/\}\/\*ccup:uceEnd\*\//g;

// "<file> <marker>" -> occurrences. Counts, not just presence, so a block that
// loses some of its fragments shows up in the version-to-version diff.
function inventory(dir) {
  const counts = new Map();
  for (const rel of filesOf(dir)) {
    const found =
      readFileSync(join(dir, rel), "utf8")
        .replace(BRACE_RE, "")
        .match(/\/\*(?:ccup|cc-ui-patch)[^*]*\*\//g) ?? [];
    for (const marker of found) {
      const key = `${rel} ${marker}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

// How many KaTeX fonts the copy's stylesheet loads, and which of them are not
// on disk after the apply, read with a pattern of its own that takes any
// relative source form. The copy starts without webview/fonts, so a font is
// there only when the patcher read its source: the fonts of its own math css
// line, or a build's own that it put back. A form it cannot read is one whose
// fonts it never restores, and Claude Code 2.1.314's ./fonts/ was one whose
// fonts it removed on every pass.
function mathFontsOnDisk(dir) {
  const css = readFileSync(join(dir, "webview", "index.css"), "utf8");
  const named = new Set();
  const src = /url\(\s*["']?([^"')]*KaTeX_[\w-]+\.woff2)[^)]*\)/g;
  for (const [, url] of css.matchAll(src)) {
    if (!/^[a-z][\w+.-]*:/i.test(url) && !url.startsWith("/")) named.add(url);
  }
  const missing = [...named].filter(
    (url) => !existsSync(join(dir, "webview", url)),
  );
  return { named: named.size, missing };
}

// The hover gate (hiddenCursorHover) owes one marker per :hover of the native
// stylesheet rather than one per anchor, so its count follows the build: 2.1.317
// dropped the image thumbnail's remove button and its two :hover rules, and the
// count fell from 232 to 230 with nothing missed. It is checked against the
// native stylesheet of its own install instead of against the previous build.
const HOVER_KEY = "webview/index.css /*ccup:nohover*/";
// Markers only a build whose transcript reader can parse a large
// transcript's end alone owes (Claude Code 2.1.345 on): the compacted
// history's reads of the switch that keeps that read whole.
const WHOLE_MARKERS = ["/*ccup:cst:whole*/", "/*ccup:cst:wholeTail*/"];
// The copies of native rules the patch writes into the new look's stylesheet
// (the raw markdown view's host), whose markers that stylesheet alone owes.
const LOOK_COPY_RE = /\/\*ccup:rawMdLook\*\/[\s\S]*?\/\*ccup:rawMdLookEnd\*\//g;
const LOOK_COPY_MARKERS = ["/*ccup:rawMdLook*/", "/*ccup:rawMdLookEnd*/"];
// Markers only a build with the new look owes: those copies, the host's switch
// to the look's script and that script's to its Monaco pair, the wheel
// latch's sites for the look's own scrollers, the settings written for that
// look alone (the response's type and its code's size, the sent messages'
// Markdown, the prompt cache's time left, the status chips on a Focus view
// group's row, a suggested task started in the side bar), the raw Markdown
// button in a reply's action row, and the look's copy button pin in a reply
// holding math and at rest.
const NEW_LOOK_MARKERS = [
  ...LOOK_COPY_MARKERS,
  "/*ccup:rawMdAct*/",
  "/*ccup:lookScript*/",
  "/*ccup:lookScriptEnd*/",
  "/*ccup:lookChunk*/",
  "/*ccup:lookChunkEnd*/",
  "/*ccup:replyEm*/",
  "/*ccup:replyFamily*/",
  "/*ccup:replyCode*/",
  "/*ccup:userMd*/",
  "/*ccup:userMdEnd*/",
  "/*ccup:userMdCss*/",
  "/*ccup:cacheTime*/",
  "/*ccup:cacheTimeEnd*/",
  "/*ccup:cacheTimeCss*/",
  "/*ccup:foldChipsOf*/",
  "/*ccup:foldChipsStay*/",
  "/*ccup:foldChipsHold*/",
  "/*ccup:foldChipsLet*/",
  "/*ccup:foldChipsOfEnd*/",
  "/*ccup:foldChipsStart*/",
  "/*ccup:foldChipsEnd*/",
  "/*ccup:taskHere*/",
  "/*ccup:taskHereEnd*/",
  "/*ccup:copyFit*/",
  "/*ccup:copyFitCss*/",
  "/*ccup:copyRestCss*/",
  "/*ccup:wheelLatch:sidePane*/",
  "/*ccup:wheelLatch:noticeList*/",
  "/*ccup:wheelLatch:noticeWell*/",
  "/*ccup:wheelLatch:dockedLine*/",
  "/*ccup:wheelLatch:flyout*/",
  "/*ccup:wheelLatch:popup*/",
  "/*ccup:wheelLatch:startColumn*/",
  "/*ccup:wheelLatch:givesWay*/",
];
// The same gate over each stylesheet the build ships, the Monaco one, the new
// look's, and the new look's copy of the Monaco one included. A copy owes what
// the native sheet it copies holds.
const HOVER_SHEETS = [
  "webview/index.css",
  "webview/monaco.css",
  NEW_LOOK_CSS,
  "webview/ccup-new-look-monaco.css",
];
const HOVER_FROM = {
  "webview/ccup-new-look-monaco.css": "webview/monaco.css",
};
const hoverKey = (rel) => `${rel} /*ccup:nohover*/`;

// The :hover pseudo-classes a native stylesheet holds in its selectors, counted
// apart from the patcher's tokenizer so the two cross-check: comments, strings,
// and at-rule preludes such as @media (hover:hover) left out, and so is a :hover
// after a pseudo-element in the same compound, which the gate leaves alone.
function gateableHovers(css) {
  const bare = css
    .replace(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, "")
    .replace(/@[^{};]*([{;])/g, "$1");
  let n = 0;
  for (const m of bare.matchAll(/:hover(?![-\w])/g)) {
    const from = Math.max(
      ...[" ", ">", "+", "~", ",", "(", "{", "}"].map((c) =>
        bare.lastIndexOf(c, m.index - 1),
      ),
    );
    if (!bare.slice(from + 1, m.index).includes("::")) n++;
  }
  return n;
}

// Each look's states, the new look's where the build ships it, each tagged
// with its look (a point both looks take reports in each).
function pointStates(P, ext, looks) {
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

function auditInstall(P, install, expected) {
  const work = mkdtempSync(join(tmpdir(), "ccup-audit-"));
  try {
    mkdirSync(join(work, "webview"));
    const files = filesOf(install.dir);
    for (const rel of files) {
      copyFileSync(join(install.dir, rel), join(work, rel));
    }
    const ext = { dir: work, version: install.version };
    P.initMathAssets(root);
    P.initFindKeys(join(work, "no-keybindings.json"));

    // The install arrives patched, so normalize to native first: which anchors
    // are patchable at all is a question about the stock bundle.
    P.restorePatch(ext, {});
    const looks = existsSync(join(work, NEW_LOOK_CSS))
      ? ["old", "new"]
      : ["old"];
    const states = pointStates(P, ext, looks);
    const parked = parkedOn(install.version);
    const isParked = (s) => parked.some((p) => p.ids.includes(s.id));
    const gone = states.filter((s) => s.status === "missing");
    const unpatchable = gone.filter((s) => !isParked(s));
    // A sheet the apply derives owes the native :hovers of the sheet it copies.
    const owedHovers = new Map(
      HOVER_SHEETS.map((rel) => [rel, HOVER_FROM[rel] ?? rel])
        .filter(
          ([rel, from]) =>
            existsSync(join(work, from)) &&
            (rel === from || looks.includes("new")),
        )
        .map(([rel, from]) => [
          rel,
          gateableHovers(readFileSync(join(work, from), "utf8")),
        ]),
    );

    const { sizes, toggles } = P.readLookSettings("old");
    P.applyPatch(ext, sizes, toggles, {});
    const applied = pointStates(P, ext, looks);
    // Anything the apply left off its target, missing anchors aside: the point
    // was patchable and still did not reach the requested state. "native" is on
    // target by definition: this build ships the feature, so there is no edit.
    const stale = applied.filter(
      (s) =>
        s.status !== "current" &&
        s.status !== "missing" &&
        s.status !== "native" &&
        s.status !== "inert",
    );
    const native = applied.filter((s) => s.status === "native");
    const inert = applied.filter((s) => s.status === "inert");
    // A native point emits none of its markers, legitimately, so they drop out
    // of this install's expected set and out of the regression diff below.
    // Otherwise absorbing a feature upstream would read as anchor drift forever.
    // An inert one has nothing to write here, so the same goes for its markers.
    const exempt = new Set([
      ...native.flatMap((s) => NATIVE_MARKERS[s.id] ?? []),
      ...inert.flatMap((s) => INERT_MARKERS[s.id] ?? []),
      ...INERT_GROUPS.filter((g) =>
        g.ids.every((id) => inert.some((s) => s.id === id)),
      ).flatMap((g) => g.markers),
      ...(looks.includes("new") ? [] : NEW_LOOK_MARKERS),
      // The scroll-to-bottom button's guard on the permission glide, where
      // the chat drops that glide itself for a view scrolled away (2.1.339).
      ...(P.permYankGuardNative?.(
        readFileSync(join(work, "webview/index.js"), "utf8"),
      )
        ? ["/*ccup:permYankGuard*/"]
        : []),
      // The compacted history's whole read, owed where a transcript reader
      // reads the switch that keeps its read whole (2.1.345 on).
      ...(P.compactStitchWholeReads?.(
        readFileSync(join(work, "extension.js"), "utf8"),
      )
        ? []
        : WHOLE_MARKERS),
    ]);
    // An alternate-form marker is owed once any point it belongs to is served
    // by that form here (planSizeEnd is shared by the five plan points).
    const altOwed = new Set(
      applied.filter((s) => s.alt).flatMap((s) => ALT_MARKERS[s.id] ?? []),
    );
    for (const m of Object.values(ALT_MARKERS).flat()) {
      if (!altOwed.has(m)) exempt.add(m);
    }

    const counts = inventory(work);
    const landed = new Set([...counts.keys()].map((k) => k.split(" ")[1]));
    // A parked feature owes nothing while none of it lands. One that lands
    // again, whole or in part, is checked like any other.
    for (const m of parked.flatMap((p) => p.markers)) {
      if (!landed.has(m)) exempt.add(m);
    }
    const missing = [...expected].filter(
      (m) => !landed.has(m) && !exempt.has(m),
    );
    const broken = [];
    for (const rel of filesOf(work).filter((f) => f.endsWith(".js"))) {
      const src = readFileSync(join(work, rel), "utf8");
      try {
        new Script(src, { filename: rel });
      } catch (e) {
        // Since 2.1.331 the webview bundle and its Monaco chunk are ES modules
        // (import.meta, export), which only parse as a module.
        try {
          acorn().parse(src, { ecmaVersion: "latest", sourceType: "module" });
        } catch (m) {
          broken.push(`${rel}: ${m.message || e.message}`);
        }
      }
    }
    return {
      ...install,
      total: states.length,
      unpatchable,
      parked: parked.map((p) => ({
        ...p,
        back: p.markers.some((m) => landed.has(m)),
      })),
      parkedPoints: gone.length - unpatchable.length,
      stale,
      native,
      inert,
      exempt,
      missing,
      // Counted against the same set as the denominator: an exempt marker a
      // second point shares and lands (the compacted history's end marker)
      // would otherwise put the count above what is expected.
      landed: [...landed].filter((m) => expected.has(m) && !exempt.has(m))
        .length,
      counts,
      broken,
      fonts: mathFontsOnDisk(work),
      // A copy the patch makes of a native rule (the raw view's host in the
      // new look, see LOOK_COPY_RE) carries the rule's gate too, which no
      // native :hover owes.
      hovers: [...owedHovers].map(([rel, owed]) => ({
        rel,
        owed,
        gated:
          (counts.get(hoverKey(rel)) ?? 0) -
          [...readFileSync(join(work, rel), "utf8").matchAll(LOOK_COPY_RE)]
            .map((m) => m[0].split(HOVER_KEY.split(" ")[1]).length - 1)
            .reduce((a, b) => a + b, 0),
      })),
    };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// Markers the previous build emitted that this one emits fewer of. The
// direction matters: a marker gaining occurrences is a new feature, losing
// them is drift.
function regressions(older, newer) {
  // Counts with the Monaco chunk's folded into the file it came out of.
  const folded = (counts) => {
    const m = new Map();
    for (const [key, n] of counts) {
      const [rel, marker] = key.split(" ");
      const k = `${ORIGIN[rel] ?? rel} ${marker}`;
      m.set(k, (m.get(k) ?? 0) + n);
    }
    return m;
  };
  const was = folded(older.counts);
  const now = folded(newer.counts);
  const lost = [];
  for (const [key, before] of was) {
    const after = now.get(key) ?? 0;
    // Not drift when the newer build ships the feature itself: the marker is
    // absent because nothing needed injecting.
    if (newer.exempt.has(key.split(" ")[1])) continue;
    // Owed per native :hover, so checked per install and sheet instead.
    if (key === HOVER_KEY || key.endsWith(` ${HOVER_KEY.split(" ")[1]}`))
      continue;
    if (after < before) lost.push({ key, was: before, now: after });
  }
  return lost;
}

const argv = process.argv.slice(2);
const installs = findInstalls(argv);
if (!installs.length) {
  console.error(
    "No Claude Code install found. Pass one, or set $CCUP_EXTENSIONS.",
  );
  process.exit(2);
}

// Status column at 47, but never flush against a label that outgrew it.
const pad = (s) => s.padEnd(46) + (s.length >= 46 ? "  " : "");

const notices = [];
const P = loadPatcher(everythingOn(), notices);
const expected = expectedMarkers();
const results = installs.map((i) => auditInstall(P, i, expected));
let failed = false;

for (const r of results) {
  console.log(`\nClaude Code ${r.version}  ${r.dir}`);
  const bad = r.unpatchable.length;
  const prk = r.parkedPoints;
  const nat = r.native.length;
  const inr = r.inert.length;
  console.log(
    pad(
      `  points     ${r.total - bad - prk - nat - inr} patchable, ${bad} unpatchable${prk ? `, ${prk} parked` : ""}${nat ? `, ${nat} native` : ""}${inr ? `, ${inr} inert` : ""}`,
    ) + (bad ? "FAIL" : "ok"),
  );
  for (const s of r.unpatchable) {
    console.log(`    ${s.kind} ${s.id}: ${s.label}`);
  }
  for (const s of r.stale) {
    console.log(
      `    ${s.kind} ${s.id} did not apply (${s.status}): ${s.label}`,
    );
  }
  for (const s of r.native) {
    console.log(`    ${s.kind} ${s.id} built in here: ${s.label}`);
  }
  for (const s of r.inert) {
    console.log(`    ${s.kind} ${s.id} has nothing to write here: ${s.label}`);
  }
  // Exempted markers are not owed on this install, so they leave the denominator
  // rather than sitting in it as a permanent shortfall.
  const want = [...expected].filter((m) => !r.exempt.has(m)).length;
  console.log(
    `  markers    ${r.landed} landed of ${want} expected`.padEnd(46) +
      (r.missing.length ? "FAIL" : "ok"),
  );
  for (const m of r.missing) console.log(`    never landed: ${m}`);
  const back = r.parked.some((p) => p.back);
  if (r.parked.length)
    console.log(
      `  parked     ${r.parked.length} left out by decision`.padEnd(46) +
        (back ? "FAIL" : "ok"),
    );
  for (const p of r.parked) {
    console.log(
      p.back
        ? `    ${p.name} lands again: take it out of scripts/parked.mjs`
        : `    ${p.name}, since ${p.since}`,
    );
  }
  let hoversOff = false;
  for (const { rel, owed, gated } of r.hovers) {
    const off = gated !== owed;
    hoversOff ||= off;
    const sheet =
      rel === "webview/index.css" ? "" : ` (${rel.split("/").pop()})`;
    console.log(
      pad(`  hovers     ${gated} gated of ${owed} native :hover${sheet}`) +
        (off ? "FAIL" : "ok"),
    );
  }
  console.log(
    `  syntax     patched bundle parses`.padEnd(46) +
      (r.broken.length ? "FAIL" : "ok"),
  );
  for (const b of r.broken) console.log(`    ${b}`);
  const { named, missing: gone } = r.fonts;
  console.log(
    pad(`  fonts      ${named - gone.length} of ${named} math fonts on disk`) +
      (gone.length ? "FAIL" : "ok"),
  );
  for (const f of gone) console.log(`    not on disk: ${f}`);
  if (
    bad ||
    r.stale.length ||
    r.missing.length ||
    back ||
    hoversOff ||
    r.broken.length ||
    gone.length
  ) {
    failed = true;
  }
}

if (results.length > 1) {
  const [newer, older] = results;
  const lost = regressions(older, newer);
  console.log(`\n${newer.version} against ${older.version}`);
  console.log(
    `  markers    ${lost.length} regressed`.padEnd(46) +
      (lost.length ? "FAIL" : "ok"),
  );
  for (const l of lost) console.log(`    ${l.key}: ${l.was} -> ${l.now}`);
  if (lost.length) failed = true;
} else {
  console.log("\nOnly one install audited, so no version-to-version diff.");
}

for (const n of notices) console.log(`\npatcher reported: ${n}`);
console.log(failed ? "\nFAIL" : "\nOK");
process.exit(failed ? 1 : 0);
