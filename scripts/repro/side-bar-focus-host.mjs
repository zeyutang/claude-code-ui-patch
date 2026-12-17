// Plain Node scenario (no browser): the always-on sideBarFocus point, whose
// host fragment keeps the context key that package.json's Cmd+W binding reads
// (hide the secondary side bar from Claude Code's chat there, rather than
// close an editor tab). The checks fall in groups:
//   page      the chat's page still reports its focus as the fragment
//             expects: the request webview_focused as its window takes focus,
//             the message webview_blurred as it loses focus
//   fragment  the fragment, cut out of the host bundle as an apply writes it,
//             sits at the head of the provider's resolveWebviewView and, run
//             on a stand-in view with a stand-in vscode, sets the key on each
//             report, clears it as the view hides, as it is disposed and as it
//             first resolves, wires a view once however often it resolves,
//             and never throws
//   binding   package.json's Cmd+W binding names the key and the container
//             that this build's package.json gives the chat in the secondary
//             side bar, and its when clause, evaluated over workbench states,
//             hides the bar where the chat holds focus, or the bar itself
//             (its title, its tabs, a view VS Code draws in it) whichever
//             container is active, and leaves Cmd+W alone wherever else focus
//             is, another extension's webview view in the bar included, and
//             while the bar is maximized
//
//   node scripts/repro/side-bar-focus-host.mjs
//
// On a build whose page sends no blur report (before 2.1.348) the point reads
// inert: the scenario checks that the builder writes nothing there and runs
// the binding group alone, where only the bar's own focus hides it. The
// bundle is the compiled patcher's own output for the live install
// (sideBarFocusHost, out/, so compile first), so the scenario runs exactly
// what an apply writes and doubles as the drift canary. The live install is
// found under ~/.vscode/extensions (newest Claude Code install) or via
// $CCUP_BUNDLE (the webview directory, with extension.js and package.json
// beside it).
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { createContext, runInContext } from "node:vm";

const require = createRequire(import.meta.url);
const root = path.dirname(
  path.dirname(path.dirname(fileURLToPath(import.meta.url))),
);

// The compiled patcher. It reads vscode only inside functions, so an empty
// stand-in is enough to load the module.
function loadPatcher() {
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? {} : load(request, ...rest);
  try {
    return require(path.join(root, "out", "patcher.js"));
  } finally {
    Module._load = load;
  }
}

function liveBundleDir() {
  if (process.env.CCUP_BUNDLE) return process.env.CCUP_BUNDLE;
  const base = path.join(homedir(), ".vscode", "extensions");
  const dirs = readdirSync(base)
    .filter((d) => d.startsWith("anthropic.claude-code-"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!dirs.length) throw new Error(`no Claude Code install under ${base}`);
  return path.join(base, dirs[dirs.length - 1], "webview");
}

const MARK = "/*ccup:sideBarFocus*/";
const END = "/*ccup:sideBarFocusEnd*/";

let passed = 0;
let total = 0;
function check(name, cond, detail) {
  total++;
  if (cond) passed++;
  console.log(
    `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
  );
}

// A stand-in event: listeners in order, each subscription disposable.
function emitter() {
  const subs = [];
  const event = (fn) => {
    const s = { fn, disposed: false, dispose: () => void (s.disposed = true) };
    subs.push(s);
    return s;
  };
  const fire = (v) => {
    for (const s of subs) if (!s.disposed) s.fn(v);
  };
  return { event, fire, subs };
}

// A stand-in WebviewView: the members the fragment touches.
function makeView() {
  const msg = emitter();
  const vis = emitter();
  const gone = emitter();
  const view = {
    visible: true,
    webview: { onDidReceiveMessage: msg.event },
    onDidChangeVisibility: vis.event,
    onDidDispose: gone.event,
  };
  return { view, msg, vis, gone };
}

// The fragment's statement, run in a context of its own whose vscode records
// each command it is asked to run.
function makeHost(statement, param, { throwing = false } = {}) {
  const calls = [];
  const vscode = {
    commands: {
      executeCommand: (...args) => {
        if (throwing) throw new Error("no command service");
        calls.push(args);
        return Promise.resolve();
      },
    },
  };
  const ctx = createContext({
    require: (m) => (m === "vscode" ? vscode : require(m)),
  });
  const resolve = (view) => {
    ctx[param] = view;
    runInContext(statement, ctx);
  };
  return { calls, resolve };
}

// A when clause over a workbench state, for the subset the binding uses:
// `key`, `!key`, `key == 'value'`, `&&`, `||` and parentheses, with `&&`
// binding tighter than `||` as in VS Code. Anything else throws.
function evalWhen(expr, state) {
  const toks = expr.match(/\s*(\(|\)|&&|\|\||==|!|'[^']*'|[\w.:-]+)/g);
  if (!toks || toks.join("").replace(/\s+/g, "") !== expr.replace(/\s+/g, ""))
    throw new Error(`when clause outside the subset: ${expr}`);
  const t = toks.map((s) => s.trim());
  let i = 0;
  const or = () => {
    let v = and();
    while (t[i] === "||") {
      i++;
      v = and() || v;
    }
    return v;
  };
  const and = () => {
    let v = unary();
    while (t[i] === "&&") {
      i++;
      v = unary() && v;
    }
    return v;
  };
  const unary = () => {
    if (t[i] === "!") {
      i++;
      return !unary();
    }
    if (t[i] === "(") {
      i++;
      const v = or();
      if (t[i++] !== ")") throw new Error("unbalanced parentheses");
      return v;
    }
    const key = t[i++];
    if (t[i] === "==") {
      i++;
      const lit = t[i++];
      if (!/^'.*'$/.test(lit)) throw new Error(`unquoted value ${lit}`);
      return state[key] === lit.slice(1, -1);
    }
    return !!state[key];
  };
  const v = or();
  if (i !== t.length) throw new Error(`trailing tokens in ${expr}`);
  return v;
}

const P = loadPatcher();
const dir = liveBundleDir();
const hostRaw = readFileSync(
  path.join(path.dirname(dir), ["extension", "js"].join(".")),
  "utf8",
);
const web = readFileSync(path.join(dir, "index.js"), "utf8");
const claudePkg = JSON.parse(
  readFileSync(path.join(path.dirname(dir), "package.json"), "utf8"),
);
const ownPkg = JSON.parse(
  readFileSync(path.join(root, "package.json"), "utf8"),
);
const KEY = P.sideBarFocusKey;
const inert = P.sideBarFocusInert(hostRaw, web);
console.log(`Claude Code ${claudePkg.version}, context key ${KEY}`);

// page
if (inert) {
  check(
    "this build's page sends no blur report, so the point writes nothing",
    P.sideBarFocusHost(hostRaw, web) === null,
  );
} else {
  check(
    "the page reports a blur as webview_blurred",
    /addEventListener\("blur",\(\)=>[\w$]+\.postMessage\(\{type:"webview_blurred"\}\)\)/.test(
      web,
    ),
  );
  check(
    "the page reports its window's focus through notifyWebviewFocused",
    /addEventListener\("focus",\(\)=>\{[\w$]+\.notifyWebviewFocused\(\)/.test(
      web,
    ),
  );
  check(
    "notifyWebviewFocused sends the request webview_focused",
    /notifyWebviewFocused\([\w$]*\)\{[^}]*sendRequest\(\{type:"webview_focused"/.test(
      web,
    ),
  );
}

// fragment
if (!inert) {
  const host = P.sideBarFocusHost(hostRaw, web);
  check("the point builds on this bundle", typeof host === "string");
  if (typeof host === "string") {
    const at = host.indexOf(MARK);
    const count = host.split(MARK).length - 1;
    const head =
      /(?<![\w$.])resolveWebviewView\(([\w$]+),[\w$]+,[\w$]+\)\{$/.exec(
        host.slice(Math.max(0, at - 200), at),
      );
    check(
      "one fragment, at the head of resolveWebviewView",
      count === 1 && !!head,
      `${count} fragments`,
    );
    const param = head?.[1] ?? "e";
    const statement = host.slice(at + MARK.length, host.indexOf(END, at));
    check(
      "the fragment passes the view and the context key",
      statement.endsWith(`)(${param},${JSON.stringify(KEY)});`),
    );
    const set = (calls) =>
      calls
        .filter((c) => c[0] === "setContext" && c[1] === KEY)
        .map((c) => c[2]);

    const h = makeHost(statement, param);
    const a = makeView();
    h.resolve(a.view);
    check(
      "a view's first resolve clears the key and wires the view",
      JSON.stringify(set(h.calls)) === "[false]" &&
        a.msg.subs.length === 1 &&
        a.vis.subs.length === 1 &&
        a.gone.subs.length === 1,
      JSON.stringify(set(h.calls)),
    );
    h.calls.length = 0;
    a.msg.fire({
      type: "request",
      channelId: "",
      requestId: "r1",
      request: { type: "webview_focused", hasScreenReader: false },
    });
    check(
      "webview_focused sets the key",
      JSON.stringify(set(h.calls)) === "[true]",
    );
    h.calls.length = 0;
    a.msg.fire({ type: "webview_blurred" });
    check(
      "webview_blurred clears the key",
      JSON.stringify(set(h.calls)) === "[false]",
    );
    h.calls.length = 0;
    a.msg.fire({
      type: "request",
      requestId: "r2",
      request: { type: "webview_focused", isCardClick: true },
    });
    check(
      "a click in a card (webview_focused) sets the key",
      JSON.stringify(set(h.calls)) === "[true]",
    );
    h.calls.length = 0;
    for (const m of [
      { type: "request", requestId: "r3", request: { type: "init" } },
      { type: "typed_text_focus", hasKeyboard: true },
      { type: "card_shown" },
      null,
      "webview_blurred",
    ])
      a.msg.fire(m);
    check("other messages leave the key alone", h.calls.length === 0);
    h.resolve(a.view);
    check(
      "a second resolve of the same view wires nothing more",
      h.calls.length === 0 && a.msg.subs.length === 1,
    );
    a.vis.fire();
    check("a visibility change to shown leaves the key", h.calls.length === 0);
    a.view.visible = false;
    a.vis.fire();
    check(
      "hiding the view clears the key",
      JSON.stringify(set(h.calls)) === "[false]",
    );
    h.calls.length = 0;
    a.gone.fire();
    check(
      "disposing the view clears the key and drops its listeners",
      JSON.stringify(set(h.calls)) === "[false]" &&
        a.msg.subs[0].disposed &&
        a.vis.subs[0].disposed,
    );
    h.calls.length = 0;
    a.msg.fire({ type: "request", request: { type: "webview_focused" } });
    check(
      "a disposed view's late report changes nothing",
      h.calls.length === 0,
    );
    const b = makeView();
    h.resolve(b.view);
    b.msg.fire({ type: "request", request: { type: "webview_focused" } });
    check(
      "another view is wired on its own",
      JSON.stringify(set(h.calls)) === "[false,true]",
      JSON.stringify(set(h.calls)),
    );

    let threw = false;
    try {
      const x = makeHost(statement, param, { throwing: true });
      const v = makeView();
      x.resolve(v.view);
      v.msg.fire({ type: "webview_blurred" });
      v.gone.fire();
      const y = makeHost(statement, param);
      y.resolve({
        webview: {
          onDidReceiveMessage: () => {
            throw new Error("disposed webview");
          },
        },
      });
      y.resolve(null);
    } catch {
      threw = true;
    }
    check("a failing command or a broken view never throws", !threw);
  }
}

// binding
const binds = (ownPkg.contributes?.keybindings ?? []).filter(
  (k) => k.command === "workbench.action.closeAuxiliaryBar",
);
check(
  "package.json binds Cmd+W (Ctrl+W) to hiding the secondary side bar, once",
  binds.length === 1 && binds[0].mac === "cmd+w" && binds[0].key === "ctrl+w",
);
const when = binds[0]?.when ?? "";
const containers = (
  claudePkg.contributes?.viewsContainers?.secondarySidebar ?? []
).filter((c) =>
  (claudePkg.contributes?.views?.[c.id] ?? []).some(
    (v) => v.id === "claudeVSCodeSidebarSecondary",
  ),
);
const container = containers[0]
  ? `workbench.view.extension.${containers[0].id}`
  : undefined;
check(
  "this build puts its chat in the secondary side bar, in the container the binding names",
  containers.length === 1 &&
    when.includes(`activeAuxiliary == '${container}'`) &&
    hostRaw.includes(
      'registerWebviewViewProvider("claudeVSCodeSidebarSecondary"',
    ),
  container,
);
check("the binding reads the fragment's context key", when.includes(KEY));
// Workbench states: the chat holding focus in a visible bar, then one
// difference each.
const chat = {
  activeAuxiliary: container,
  auxiliaryBarVisible: true,
  [KEY]: !inert,
};
const cases = [
  ["the chat holds focus", chat, !inert],
  [
    "the bar's title or tabs hold focus",
    { ...chat, [KEY]: false, auxiliaryBarFocus: true },
    true,
  ],
  [
    "an editor holds focus",
    { ...chat, [KEY]: false, editorAreaFocus: true },
    false,
  ],
  [
    "an editor holds focus, the key left set",
    { ...chat, editorAreaFocus: true },
    false,
  ],
  [
    "the primary side bar holds focus, the key left set",
    { ...chat, sideBarFocus: true },
    false,
  ],
  [
    "the panel holds focus, the key left set",
    { ...chat, panelFocus: true },
    false,
  ],
  ["the bar is maximized", { ...chat, auxiliaryBarMaximized: true }, false],
  ["the bar is hidden", { ...chat, auxiliaryBarVisible: false }, false],
  [
    "another container is the bar's active one",
    { ...chat, activeAuxiliary: "workbench.panel.chat" },
    false,
  ],
  [
    "a view VS Code draws in another container of the bar holds focus",
    {
      ...chat,
      [KEY]: false,
      activeAuxiliary: "workbench.panel.chat",
      auxiliaryBarFocus: true,
    },
    true,
  ],
  [
    "another extension's webview view in the bar holds focus",
    {
      ...chat,
      [KEY]: false,
      activeAuxiliary: "workbench.view.extension.other-webview-container",
    },
    false,
  ],
  [
    "the bar's own view holds focus while the bar is maximized",
    {
      ...chat,
      [KEY]: false,
      auxiliaryBarFocus: true,
      auxiliaryBarMaximized: true,
    },
    false,
  ],
  [
    "the Agents view's chat holds focus, were it drawn in the bar",
    { ...chat, [KEY]: false, auxiliaryBarFocus: true, inAgentsChatPart: true },
    false,
  ],
  [
    "the Agents view's chat holds focus, the key left set",
    { ...chat, editorAreaFocus: true, inAgentsChatPart: true },
    false,
  ],
  ["nothing of Claude Code's holds focus", { ...chat, [KEY]: false }, false],
];
for (const [name, state, want] of cases) {
  let got;
  try {
    got = evalWhen(when, state);
  } catch (e) {
    got = String(e.message);
  }
  check(
    `${want ? "hides" : "leaves Cmd+W alone"}: ${name}`,
    got === want,
    `${got}`,
  );
}

console.log(`${passed}/${total} checks passed`);
process.exit(passed === total ? 0 : 1);
