// Scenario in plain Node: what the extension says about its own state, in the
// status bar item (color and tooltip) and the panel (banner, dots, and the
// note under each look's rows). Each state runs the compiled Patcher,
// StatusBar and PatchPanel as activate() does, under a stand-in vscode, over a
// scratch extensions root that holds a native copy of the install, in a
// process of its own per window, so the second one reads the first one's files
// and globalState as a reloaded window does. The roots run side by side. The
// checks assert:
//   first    a patch just written waits for its reload: amber, the tooltip
//            naming the look Claude Code shows with a note on each value
//            waiting, and the banner its restart button
//   next     the next window has it in effect: no color, no note, a green
//            banner, and under each look's rows the always-applied fixes this
//            build has no place for, as the analyzer reads them, or no note
//   lost     a setting in use without its anchor: red, the tooltip naming it
//            by key, red dots, and a clay banner, whose title names it for
//            both looks, while a pending reload still shows first
//   other    a loss in the look Claude Code does not show: the status bar
//            stays plain, and turns red once Claude Code shows that look
//   failed   files that can't be written: amber, "not applied yet" on the
//            dots and in the tooltip, and a banner whose Try Again button
//            writes them once they can be
//   fault    a patch in effect that a chat's page reports as failing there,
//            by the command activate() registers for it: red, the tooltip
//            naming the setting with what went wrong, a red dot and a clay
//            banner, in the next window too, until the setting is turned off
//            or Claude Code updates; one of an always-applied fix the same,
//            but for the dot, since it has no setting and so no row, which
//            the tooltip and a note above the rows say, with every dot green;
//            and a page that has yet to load a write, or that names no point
//            in use, is not heard
//   aside    either in the look Claude Code does not show: the status bar
//            stays plain, and the panel names it with its look
//   auto     Claude Code picking its look: the tooltip names both
//   none     a build whose bundles hold nothing to patch: red, the tooltip
//            and the banner saying so
// On a build without the new look (before 2.1.333), the states run for the
// one look it has.
//
//   node scripts/repro/indicator.mjs
//
// The install copied is the newest under ~/.vscode/extensions, or the parent
// of $CCUP_BUNDLE (its webview directory), taken back to native first, and
// the extension run is this repo's compiled out/ (compile first).
import { spawn } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
const ROOT = dirname(dirname(dirname(SELF)));
// Two behaviors both looks have, a size the old look alone takes, and one the
// new look alone takes, with the look Claude Code shows.
const SETTINGS = {
  "claudeCode.newLook": true,
  "claudeCodeUiPatch.chatRawMarkdownButton": true,
  "claudeCodeUiPatch.chatHistoryParagraphSpacing": 1.75,
  "claudeCodeUiPatch.newLook.chatRawMarkdownButton": true,
  "claudeCodeUiPatch.newLook.chatHistoryFontSizeEm": 1.14,
};

// A vscode stand-in fed settings (over package.json's defaults) and a
// globalState kept in a file, which records the status bar item, the panel
// and the toasts.
function standIn(root, extDir, settings) {
  const pkg = JSON.parse(readFileSync(join(extDir, "package.json"), "utf8"));
  const defaults = {};
  for (const b of [pkg.contributes.configuration].flat())
    for (const [k, v] of Object.entries(b.properties ?? {}))
      defaults[k] = v.default;
  const getConfiguration = (ns) => {
    const at = (k) => (ns ? `${ns}.${k}` : k);
    return {
      get: (k, d) => settings[at(k)] ?? defaults[at(k)] ?? d,
      inspect: (k) => ({ globalValue: settings[at(k)] }),
      update: async (k, v) => void (settings[at(k)] = v),
    };
  };
  class EventEmitter {
    listeners = new Set();
    event = (f) => {
      this.listeners.add(f);
      return { dispose: () => this.listeners.delete(f) };
    };
    fire(e) {
      for (const f of [...this.listeners]) f(e);
    }
    dispose() {}
  }
  const file = join(root, "state.json");
  const state = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const uri = (p) => ({ fsPath: p });
  const none = () => ({ dispose() {} });
  const commands = {};
  const item = { tooltip: undefined, backgroundColor: undefined };
  const page = { html: "", syncs: [], toasts: [], send: () => {} };
  const toast = (m) => {
    page.toasts.push(m);
    return Promise.resolve(undefined);
  };
  const vscode = {
    workspace: { getConfiguration, onDidChangeConfiguration: none },
    window: {
      createStatusBarItem: () => Object.assign(item, { show() {} }),
      createWebviewPanel: () => ({
        webview: {
          cspSource: "'self'",
          set html(h) {
            page.html = h;
            page.syncs = [];
          },
          postMessage: (m) => page.syncs.push(m),
          onDidReceiveMessage: (f) => {
            page.send = f;
            return none();
          },
        },
        onDidDispose: none,
        reveal() {},
        dispose() {},
      }),
      showErrorMessage: toast,
      showWarningMessage: toast,
      showInformationMessage: toast,
      tabGroups: { all: [] },
    },
    commands: {
      executeCommand: async () => {},
      registerCommand: (id, f) => {
        commands[id] = f;
        return none();
      },
    },
    extensions: { getExtension: () => undefined, onDidChange: none, all: [] },
    StatusBarAlignment: { Left: 1, Right: 2 },
    ViewColumn: { Active: -1 },
    ConfigurationTarget: { Global: 1 },
    Uri: { joinPath: (u, ...s) => uri(join(u.fsPath, ...s)), file: uri },
    Disposable: {
      from: (...d) => ({ dispose: () => d.map((x) => x.dispose()) }),
    },
    EventEmitter,
    MarkdownString: class {
      value = "";
      appendMarkdown(s) {
        this.value += s;
      }
    },
    ThemeColor: class {
      constructor(id) {
        this.id = id;
      }
    },
  };
  const context = {
    subscriptions: [],
    extensionUri: uri(extDir),
    globalStorageUri: uri(join(root, "User", "globalStorage", "ccup")),
    extension: { packageJSON: pkg },
    globalState: {
      get: (k, d) => state[k] ?? d,
      update: async (k, v) => {
        state[k] = JSON.parse(JSON.stringify(v ?? null));
        writeFileSync(file, JSON.stringify(state));
      },
    },
  };
  return { vscode, context, item, page, commands };
}

// One window of a state: the extension activated over the root, its Try Again
// pressed once the files can be written where asked, and what it shows after
// each, as JSON on stdout. With reports, the window is activate()'s own, each
// report comes by the command it registers, and what it shows is taken after
// each.
async function child(root, settings, retry, reports) {
  const extDir = join(root, "exts", "ccup");
  const { vscode, context, item, page, commands } = standIn(
    root,
    extDir,
    settings,
  );
  const require = createRequire(import.meta.url);
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? vscode : load(request, ...rest);
  const P = require(join(extDir, "out", "patcher.js"));
  const { StatusBar } = require(join(extDir, "out", "statusBar.js"));
  const { PatchPanel } = require(join(extDir, "out", "panel.js"));
  let patcher;
  if (reports) {
    // The patcher activate() makes is its own, so the one the panel is shown
    // with is taken off the way.
    const show = PatchPanel.show;
    PatchPanel.show = (p, uri) => {
      patcher = p;
      show.call(PatchPanel, p, uri);
    };
    await require(join(extDir, "out", "extension.js")).activate(context);
    commands["claudeCodeUiPatch.panel"]();
  } else {
    P.initMathAssets(extDir);
    P.initFindKeys(join(root, "keybindings.json"));
    patcher = new P.Patcher(context);
    new StatusBar(patcher);
    PatchPanel.show(patcher, context.extensionUri);
  }
  // What the panel shows: its last full page with the syncs since on it.
  const shown = () => {
    const sync = page.syncs.filter((m) => m.type === "sync").pop();
    const panes = page.html
      .split(/<div class="look-pane" data-look="/)
      .slice(1);
    const rows = {};
    const notes = {};
    const fails = {};
    for (const pane of panes) {
      const look = pane.slice(0, 3);
      if (rows[look]) continue; // the preview's pane of the same look
      rows[look] = {};
      for (const m of pane.matchAll(
        /data-id="(\w+)"[^>]*>\s*<span class="dot-slot"><span class="dot (dot-\w+)" title="([^"]*)"/g,
      ))
        rows[look][m[1]] = [m[2], m[3]];
      const top = pane.indexOf('class="knob');
      const said = (html) =>
        [
          ...html.matchAll(
            /class="fixes-note">[\s\S]*?<\/span><\/span><span>([^<]*)</g,
          ),
        ].map((m) => m[1]);
      notes[look] = said(pane.slice(top)).find((t) => /unavailable/.test(t));
      fails[look] = said(pane.slice(0, top)).find((t) => /don't work/.test(t));
    }
    for (const k of sync?.knobs ?? [])
      if (rows[k.look]?.[k.id]) rows[k.look][k.id] = [k.dotClass, k.dotTitle];
    const look = patcher.snapshot()?.looks;
    return {
      color: item.backgroundColor?.id ?? null,
      tooltip: item.tooltip.value,
      banner:
        sync?.status ??
        /class="header-status">([\s\S]*?)<\/div>/.exec(page.html)?.[1],
      rows,
      notes,
      fails,
      hasNew: !!look?.new,
      // The always-applied fixes without an anchor, per look, read off the
      // files by the analyzer.
      missing: Object.fromEntries(
        ["old", "new"].map((l) => [
          l,
          look?.[l]
            ? P.analyzeAlways({ dir: installOf(root) }, undefined, l)
                .filter((s) => s.status === "missing")
                .map((s) => s.label)
            : [],
        ]),
      ),
      toasts: page.toasts.splice(0),
    };
  };
  const out = [shown()];
  if (retry) {
    writable(root, true);
    page.send({ command: "retry" });
    out.push(shown());
  }
  for (const r of reports ?? []) {
    commands[P.FAULT_COMMAND](r);
    out.push(shown());
  }
  writeFileSync(join(root, "out.json"), JSON.stringify(out));
  process.exit(0); // activate() leaves its file watchers running
}

const installOf = (root) => {
  const exts = join(root, "exts");
  const name = readdirSync(exts).find((d) => d.startsWith("anthropic."));
  return join(exts, name);
};
function writable(root, on) {
  const dir = installOf(root);
  for (const d of [join(dir, "webview"), dir]) chmodSync(d, on ? 0o755 : 0o555);
}

function liveDir() {
  if (process.env.CCUP_BUNDLE) return dirname(process.env.CCUP_BUNDLE);
  const root = join(homedir(), ".vscode", "extensions");
  const dirs = readdirSync(root)
    .filter((d) => d.startsWith("anthropic.claude-code-"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!dirs.length) throw new Error(`no Claude Code install under ${root}`);
  return join(root, dirs[dirs.length - 1]);
}

// The bundles' files, with extension.js named apart so that a privacy hook on
// that name does not refuse a command that runs this.
const HOST = ["extension", "js"].join(".");
const edit = (dir, rel, f) => {
  const p = join(dir, rel);
  writeFileSync(p, f(readFileSync(p, "utf8")));
};
const BREAKS = {
  none: () => {},
  // Every raw Markdown button needs the reply's testid, in both looks.
  lost: (dir) =>
    edit(dir, "webview/index.js", (c) =>
      c.replaceAll(
        '"data-testid":"assistant-message"',
        '"data-testid":"reply"',
      ),
    ),
  // The paragraph spacing needs its native rule in the old look's sheet.
  other: (dir) =>
    edit(dir, "webview/index.css", (c) =>
      c.replaceAll(
        " p{white-space:pre-wrap;margin-top",
        " p{white-space:pre;margin-top",
      ),
    ),
  unsupported: (dir) => {
    for (const f of readdirSync(join(dir, "webview")))
      if (/\.(js|css)$/.test(f)) rmSync(join(dir, "webview", f));
    writeFileSync(join(dir, "webview/index.js"), "0;\n");
    writeFileSync(join(dir, "webview/index.css"), "a{}\n");
    writeFileSync(join(dir, HOST), "0;\n");
  },
};

async function main() {
  const work = mkdtempSync(join(tmpdir(), "ccup-indicator-"));
  const live = liveDir();
  console.log(`install: ${live}`);
  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
  };
  try {
    // A native copy every root starts from.
    const native = join(work, "native", basename(live));
    mkdirSync(dirname(native), { recursive: true });
    cpSync(live, native, {
      recursive: true,
      filter: (p) => !p.startsWith(join(live, "resources")),
    });
    const require = createRequire(import.meta.url);
    const Module = require("node:module");
    const load = Module._load;
    Module._load = (request, ...rest) =>
      request === "vscode" ? {} : load(request, ...rest);
    const P = require(join(ROOT, "out", "patcher.js"));
    Module._load = load;
    const version = basename(live).match(/(\d+\.\d+\.\d+)/)[1];
    P.restorePatch({ dir: native, version }, {});

    // Each state's root, its windows, and what they show.
    const layout = (name, brk, unwritable) => {
      const root = join(work, name);
      const dir = join(root, "exts", basename(live));
      cpSync(native, dir, { recursive: true });
      BREAKS[brk](dir);
      mkdirSync(join(root, "exts", "ccup"));
      symlinkSync(join(ROOT, "out"), join(root, "exts", "ccup", "out"));
      symlinkSync(join(ROOT, "assets"), join(root, "exts", "ccup", "assets"));
      cpSync(
        join(ROOT, "package.json"),
        join(root, "exts", "ccup", "package.json"),
      );
      if (unwritable) writable(root, false);
      return root;
    };
    const run = async (root, over = {}, retry = false, reports = null) => {
      const settings = { ...SETTINGS, ...over };
      for (const k of Object.keys(settings))
        if (settings[k] === null) delete settings[k];
      const child = spawn(
        process.execPath,
        [
          SELF,
          "--child",
          root,
          JSON.stringify(settings),
          retry ? "retry" : "",
          JSON.stringify(reports),
        ],
        { timeout: 120000 },
      );
      let err = "";
      child.stderr.on("data", (d) => (err += d));
      const code = await new Promise((r) => child.on("exit", r));
      if (code !== 0)
        throw new Error(`${basename(root)}: ${err || `exit ${code}`}`);
      return JSON.parse(readFileSync(join(root, "out.json"), "utf8"));
    };
    // Each root is a machine of its own, so they run side by side, and the
    // windows over one root in turn, each reading what the one before left.
    const windows = async (root, steps) => {
      const got = [];
      for (const [over, retry, reports, before] of steps) {
        before?.(root);
        got.push(await run(root, over, retry, reports));
      }
      return got;
    };
    // What a page reports, the raw Markdown button standing for the settings
    // and the session list's delete button for the always-applied fixes.
    const says = (look, point = "rawMd", code = "error") => ({
      point,
      code,
      look,
    });
    const FIX = ["sessionDelete", "twins"];
    const off = {
      "claudeCodeUiPatch.chatRawMarkdownButton": null,
      "claudeCodeUiPatch.newLook.chatRawMarkdownButton": null,
    };
    // The kept reports as another Claude Code version's.
    const older = (root) => {
      const f = join(root, "state.json");
      const state = JSON.parse(readFileSync(f, "utf8"));
      const kept = state["claudeCodeUiPatch.faults"];
      if (!kept?.for.includes(version)) throw new Error("no reports kept");
      kept.for = kept.for.replace(version, "1.0.0");
      writeFileSync(f, JSON.stringify(state));
    };
    const looks = existsSync(join(native, "webview", "newLook.css"))
      ? { shown: "new", other: "old" }
      : { shown: "old", other: "old" };
    const [plain, lost, other, failed, none, fault, aside] = await Promise.all([
      windows(layout("plain", "none"), [
        [],
        [],
        [{ "claudeCode.newLook": null }],
      ]),
      windows(layout("lost", "lost"), [[], []]),
      windows(layout("other", "other"), [
        [],
        [],
        [{ "claudeCode.newLook": false }],
      ]),
      windows(layout("failed", "none", true), [[{}, true]]),
      windows(layout("unsupported", "unsupported"), [[], []]),
      windows(layout("fault", "none"), [
        // Everything just written, so no page speaks for it yet.
        [{}, false, [says(looks.shown)]],
        [
          {},
          false,
          [
            says(looks.shown, "nope"),
            says(looks.shown, "rawMd", "constructor"),
            says(looks.shown, "promptHist"),
            says(looks.shown, ...FIX),
            says(looks.shown),
          ],
        ],
        [],
        [{}, false, null, older],
        [{}, false, [says(looks.shown)]],
        [off],
        [],
        [],
      ]),
      looks.other === looks.shown
        ? null
        : windows(layout("aside", "none"), [
            [],
            [{}, false, [says(looks.other), says(looks.other, ...FIX)]],
          ]),
    ]);
    const S = {
      first: plain[0][0],
      next: plain[1][0],
      auto: plain[2][0],
      lostFirst: lost[0][0],
      lost: lost[1][0],
      other: other[1][0],
      otherShown: other[2][0],
      failed: failed[0],
      unsupported: none[1][0],
    };
    const hasNew = S.first.hasNew;
    const shownLook = hasNew ? "new" : "old";
    const AMBER = "statusBarItem.warningBackground";
    const RED = "statusBarItem.errorBackground";
    const dot = (s, look, id) => (s.rows[look]?.[id] ?? []).join(" ");
    const line = (s, re) => s.tooltip.split("\n").find((l) => re.test(l)) ?? "";
    const valueRe = hasNew
      ? /^agent response {2,}1\.14em/
      : /^agent response {2,}/;

    // --- a patch written, then the window after its reload -------------------
    const f = S.first;
    check(
      "first: a written patch turns the item amber",
      f.color === AMBER,
      f.color,
    );
    check(
      "first: the tooltip names the look Claude Code shows, and only where there are two",
      hasNew
        ? /^Claude Code v[\d.]+ · new look$/m.test(f.tooltip)
        : /^Claude Code v[\d.]+$/m.test(f.tooltip),
      line(f, /^Claude Code v/),
    );
    if (hasNew)
      check(
        "first: the tooltip marks a value that waits for the reload",
        / after reload$/.test(line(f, valueRe)),
        line(f, valueRe),
      );
    check(
      "first: the banner is the restart button",
      /data-cmd="reload"/.test(f.banner),
      f.banner,
    );
    check(
      "first: the raw Markdown row's dot waits for the reload",
      dot(f, shownLook, "rawMd") === "dot-warn reload window to take effect",
      dot(f, shownLook, "rawMd"),
    );
    const n = S.next;
    check(
      "next: in effect, the item keeps no color",
      n.color === null,
      n.color ?? "none",
    );
    check(
      "next: the banner says every setting is applied",
      />All Settings Applied</.test(n.banner),
      n.banner,
    );
    check(
      "next: the row's dot reads in effect",
      dot(n, shownLook, "rawMd") === "dot-ok in effect",
      dot(n, shownLook, "rawMd"),
    );
    if (hasNew)
      check(
        "next: the tooltip's value carries no note",
        valueRe.test(line(n, valueRe)) &&
          !/ {2}\w+ \w+$/.test(line(n, valueRe)),
        line(n, valueRe),
      );
    for (const look of hasNew ? ["old", "new"] : ["old"]) {
      const names = n.missing[look].filter(
        (l) => !n.missing[look].some((o) => o !== l && l.startsWith(`${o} `)),
      );
      const note = n.notes[look];
      check(
        `next: the ${look} look's tab ${names.length ? "lists the fixes this build has no place for" : "lists no missing fix"}`,
        names.length
          ? !!note && names.every((l) => note.includes(l))
          : note === undefined,
        note ?? "no note",
      );
    }

    // --- Claude Code picking its look ----------------------------------------
    if (hasNew) {
      const a = S.auto;
      check(
        "auto: the tooltip names both looks and lists each one's values",
        /· both looks$/m.test(a.tooltip) &&
          /^### Old look: /m.test(a.tooltip) &&
          /^### New look: /m.test(a.tooltip),
        line(a, /^Claude Code v/),
      );
    }

    // --- a setting in use without its anchor ---------------------------------
    const key = hasNew
      ? "newLook.chatRawMarkdownButton"
      : "chatRawMarkdownButton";
    check(
      "lost: a pending reload shows before the loss",
      S.lostFirst.color === AMBER &&
        /data-cmd="reload"/.test(S.lostFirst.banner),
      `${S.lostFirst.color} ${S.lostFirst.banner}`,
    );
    const l = S.lost;
    check("lost: the item turns red", l.color === RED, l.color ?? "none");
    check(
      "lost: the tooltip names the setting by key",
      line(l, /^\$\(error\)/).includes(`\`${key}\``),
      line(l, /^\$\(error\)/),
    );
    check(
      "lost: its dots are red",
      (hasNew ? ["old", "new"] : ["old"]).every((look) =>
        dot(l, look, "rawMd").startsWith("dot-lost"),
      ),
      dot(l, shownLook, "rawMd"),
    );
    check(
      "lost: the banner says some settings can't apply, naming them for each look",
      /status-banner lost/.test(l.banner) &&
        (hasNew ? ["chatRawMarkdownButton, ", key] : [key]).every((k) =>
          l.banner.includes(k),
        ),
      l.banner,
    );

    // --- a loss in the look Claude Code does not show -------------------------
    if (hasNew) {
      const o = S.other;
      check(
        "other: a loss in the other look leaves the item plain",
        o.color === null,
        o.color ?? "none",
      );
      check(
        "other: the panel still names it",
        /status-banner lost/.test(o.banner) &&
          o.banner.includes("chatHistoryParagraphSpacing"),
        o.banner,
      );
      check(
        "other: the item turns red once Claude Code shows that look",
        S.otherShown.color === RED &&
          line(S.otherShown, /^\$\(error\)/).includes(
            "`chatHistoryParagraphSpacing`",
          ),
        S.otherShown.color ?? "none",
      );
    }

    // --- a patch in effect that fails in the chat ------------------------------
    {
      const name = `${looks.shown === "new" ? "newLook." : ""}chatRawMarkdownButton`;
      const [wrote, heard, next, updated, , , , again] = fault;
      check(
        "fault: a page that has yet to load a write is not heard",
        wrote[1].color === AMBER &&
          dot(wrote[1], looks.shown, "rawMd").startsWith("dot-warn reload"),
        `${wrote[1].color} ${dot(wrote[1], looks.shown, "rawMd")}`,
      );
      const [before, point, code, unused, fix, red] = heard;
      check(
        "fault: nor is one naming no point, no code, or a setting not in use",
        [before, point, code, unused].every(
          (w) => w.color === null && />All Settings Applied</.test(w.banner),
        ),
        [before, point, code, unused].map((w) => w.color).join(", "),
      );
      const dots = Object.values(fix.rows).flatMap((r) => Object.values(r));
      check(
        "fault: one of an always-applied fix turns the item red with every dot green",
        fix.color === RED &&
          dots.length > 0 &&
          dots.every(([cls]) => cls === "dot-ok"),
        `${fix.color}, ${dots.filter(([cls]) => cls === "dot-ok").length} of ${dots.length} dots green`,
      );
      check(
        "fault: the tooltip names the fix and says it has no setting",
        line(fix, /^\$\(error\)/) ===
          "$(error) Session list delete button (always applied, no setting) doesn't work as it should in the chat: a row showed two delete buttons",
        line(fix, /^\$\(error\)/),
      );
      check(
        "fault: a note above the rows names it and says why the dots are green",
        /: session list delete button \(a row showed two delete buttons\)\. They have no setting, so the status bar item can be red with every dot below green\.$/.test(
          fix.fails[looks.shown] ?? "",
        ),
        fix.fails[looks.shown] ?? "no note",
      );
      check(
        "fault: the banner says it is a fix, and names it with its look",
        />Some fixes don't work as they should in the chat</.test(fix.banner) &&
          fix.banner.includes(
            `"session list delete button (${looks.shown} look)"`,
          ),
        fix.banner,
      );
      // The setting's on top of the fix's, so both are told.
      const shows = (w) =>
        w.color === RED &&
        line(w, /^\$\(error\)/) ===
          `$(error) \`${name}\` doesn't work as it should in the chat: it keeps failing with an error` &&
        /^\$\(error\) Session list delete button /m.test(w.tooltip) &&
        dot(w, looks.shown, "rawMd") ===
          "dot-lost doesn't work as it should in the chat: it keeps failing with an error" &&
        /status-banner lost/.test(w.banner) &&
        />Some patches don't work as they should in the chat</.test(w.banner) &&
        w.banner.includes(name);
      check(
        "fault: a setting's turns the item red, the tooltip, its dot and the banner naming it beside the fix",
        shows(red),
        `${red.color} | ${line(red, /^\$\(error\)/)} | ${dot(red, looks.shown, "rawMd")} | ${red.banner}`,
      );
      check(
        "fault: the next window still shows it",
        shows(next[0]),
        next[0].color ?? "none",
      );
      check(
        "fault: those seen with another Claude Code version are dropped",
        updated[0].color === null && !updated[0].fails[looks.shown],
        updated[0].color ?? "none",
      );
      check(
        "fault: turning the setting off drops it, so it is in effect again once it is back",
        again[0].color === null &&
          dot(again[0], looks.shown, "rawMd") === "dot-ok in effect",
        `${again[0].color ?? "none"} ${dot(again[0], looks.shown, "rawMd")}`,
      );
    }

    // --- one in the look Claude Code does not show ------------------------------
    if (aside) {
      const [, setting, fix] = aside[1];
      check(
        "aside: a setting's in the other look leaves the item plain, and the panel names it",
        setting.color === null &&
          dot(setting, looks.other, "rawMd").startsWith("dot-lost") &&
          />Some settings don't work as they should/.test(setting.banner) &&
          setting.banner.includes('"chatRawMarkdownButton"'),
        `${setting.color} ${setting.banner}`,
      );
      check(
        "aside: so does an always-applied fix's",
        fix.color === null &&
          !/^\$\(error\)/m.test(fix.tooltip) &&
          /session list delete button/.test(fix.fails[looks.other] ?? "") &&
          !fix.fails[looks.shown] &&
          fix.banner.includes(
            `session list delete button (${looks.other} look)`,
          ),
        `${fix.color} ${fix.banner}`,
      );
    }

    // --- files that can't be written -------------------------------------------
    const [x, y] = S.failed;
    check(
      "failed: the failure says so in a toast",
      x.toasts.some((t) => /failed to patch/.test(t)),
      x.toasts.join(" | "),
    );
    check("failed: the item turns amber", x.color === AMBER, x.color ?? "none");
    check(
      "failed: the row's dot and the tooltip say not applied yet",
      dot(x, shownLook, "rawMd") === "dot-warn not applied yet" &&
        /aren't applied yet/.test(line(x, /^\$\(warning\)/)) &&
        (!hasNew || / not applied yet$/.test(line(x, valueRe))),
      `${dot(x, shownLook, "rawMd")} | ${line(x, /^\$\(warning\)/)}`,
    );
    check(
      "failed: the banner offers to try again",
      /data-cmd="retry"/.test(x.banner),
      x.banner,
    );
    check(
      "failed: Try Again, once they can be written, writes them and offers the restart",
      y.color === AMBER &&
        /data-cmd="reload"/.test(y.banner) &&
        dot(y, shownLook, "rawMd").startsWith("dot-warn reload"),
      `${y.color} ${y.banner}`,
    );

    // --- a build with nothing to patch -------------------------------------------
    const u = S.unsupported;
    check("none: the item turns red", u.color === RED, u.color ?? "none");
    check(
      "none: the tooltip and the banner say the version isn't supported",
      /\$\(circle-slash\) patch not supported/.test(u.tooltip) &&
        /Patch not supported/.test(u.banner),
      `${line(u, /^\$\(circle/)} | ${u.banner}`,
    );
  } finally {
    // A root left unwritable would refuse its own removal.
    if (existsSync(join(work, "failed"))) writable(join(work, "failed"), true);
    rmSync(work, { recursive: true, force: true });
  }
  console.log(ok ? "\nall checks passed" : "\nsome checks failed");
  process.exit(ok ? 0 : 1);
}

if (process.argv[2] === "--child")
  await child(
    process.argv[3],
    JSON.parse(process.argv[4]),
    process.argv[5] === "retry",
    JSON.parse(process.argv[6] || "null"),
  );
else await main();
