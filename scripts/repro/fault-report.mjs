// Scenario for scripts/cdp-driver.mjs: the patch fault reports (always
// applied), by which a patch that sits in Claude Code's files and fails in
// the chat reaches the status bar item and the panel. The host half runs
// first, in a Node process of its own that loads the whole host bundle as an
// apply writes it under a stand-in vscode, and hands a page's messages to the
// comms class a chat view has. The page half runs on the REAL webview bundle
// booted against a stub host in the new look with Focus view on, whose
// session has one group of tool calls with a failed one among them, on pages
// broken one way each. The checks:
//   host    a report handed to the view's comms runs this extension's command
//           with the point, the code and the look, and goes no further, while
//           another message goes on as it came; package.json names the
//           command's activation event
//   sound   a page whose patches work reports nothing, its group filtered and
//           read back
//   calls   with the look's status function telling no failed call, no chip is
//           drawn, and the page reports the chips' code "calls" once
//   rows    with the rows' ids gone from the page, a pressed chip leaves the
//           group whole, is let go of, and the page reports "rows" once
//   filter  with the engine folding nothing (its walk over the group's rows
//           broken, as the one that stopped at an agent's report was), the
//           same comes of it
//   opens   with the press on the group's row doing nothing, the chip is let
//           go of, and the page reports "opens" once
//   folds   a group its reader opened that folds with no press of theirs is
//           reported as "folds" from the third time on, and one they fold is
//           not
//   error   a script of this extension that throws is reported by its point
//           from the third time on, and the page's own errors are not
//   check   a patch's check of its own work is asked once where it finds it
//           right, twice where it finds it wrong, a second apart, and reported
//           only where it is wrong both times, and one that throws counts as
//           an error
//   old     the old look's script carries the report as its own look
//
//   node scripts/cdp-driver.mjs scripts/repro/fault-report.mjs 760 1000
//
// The patched bundles are the compiled patcher's own output for the install
// (faultPageWebview over foldChipsWebview, and faultHostBundle, out/, so
// compile first), so the scenario runs exactly what an apply writes and
// doubles as the drift canary. The install is the newest under
// ~/.vscode/extensions or $CCUP_BUNDLE (the webview directory, with
// extension.js beside it).
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const SELF = fileURLToPath(import.meta.url);
const ROOT = dirname(dirname(dirname(SELF)));
const REPORT = {
  type: "ccup_fault",
  point: "foldChips",
  code: "rows",
  look: "new",
};

// ---------------------------------------------------------------------------
// The child: load a host bundle and hand its comms two messages.
//   node fault-report.mjs --host <bundle.js> <class>
// ---------------------------------------------------------------------------
if (process.argv[2] === "--host") {
  const [file, className] = process.argv.slice(3);
  const src = readFileSync(file, "utf8");
  const permissive = () => {
    const f = function () {};
    return new Proxy(f, {
      get: (t, k) => {
        if (k === Symbol.toPrimitive) return () => "";
        if (k === "then" || k === Symbol.iterator) return undefined;
        if (!(k in t)) t[k] = permissive();
        return t[k];
      },
      apply: () => permissive(),
      construct: () => permissive(),
    });
  };
  // Every member the bundle reads off its vscode aliases (esbuild's interop
  // copies own property names only), with the command service recorded.
  const aliases = new Set();
  for (const m of src.matchAll(
    /([\w$]+)=(?:[\w$]+\()?require\("vscode"\)(?:,1\))?/g,
  ))
    aliases.add(m[1]);
  const vscode = {};
  for (const a of aliases) {
    const re = new RegExp(
      `(?<![\\w$.])${a.replace(/\$/g, "\\$")}\\.([A-Za-z_$][\\w$]*)`,
      "g",
    );
    for (const m of src.matchAll(re)) vscode[m[1]] ??= permissive();
  }
  // The way in asks whether the user's shell is still to be read.
  vscode.env ??= permissive();
  vscode.env.shell = "/bin/zsh";
  const ran = [];
  vscode.commands = {
    executeCommand: async (...args) => void ran.push(args),
    registerCommand: permissive(),
  };
  vscode.EventEmitter = class {
    event = () => ({ dispose() {} });
    fire() {}
    dispose() {}
  };
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? vscode : load(request, ...rest);
  writeFileSync(
    `${file}.loaded.js`,
    `${src}\n;module.exports.__ccup=${className};\n`,
  );
  const Comms = require(`${file}.loaded.js`).__ccup;
  // A view's comms with the members its way in reads, any other a stand-in.
  const queued = [];
  const own = Object.assign(Object.create(Comms.prototype), {
    receivesQueued: 0,
    receiveQueue: Promise.resolve(),
    shutDown: false,
    fromClientStream: { enqueue: (m) => void queued.push(m) },
  });
  const self = new Proxy(own, {
    get: (t, k) => {
      if (!(k in t)) t[k] = permissive();
      return Reflect.get(t, k, self);
    },
  });
  const out = { ran, queued };
  try {
    await Comms.prototype.fromClient.call(self, REPORT);
    await Comms.prototype.fromClient.call(self, {
      type: "cancel_request",
      targetRequestId: "r1",
    });
  } catch (e) {
    out.error = String(e?.stack ?? e);
  }
  process.stdout.write(`\n@@FAULT@@${JSON.stringify(out)}\n`, () =>
    process.exit(0),
  );
  await new Promise(() => {});
}

// ---------------------------------------------------------------------------
// The parent.
// ---------------------------------------------------------------------------

// The compiled patcher. It reads vscode only inside functions, so an empty
// stand-in is enough to load the module.
function loadPatcher() {
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? {} : load(request, ...rest);
  try {
    return require(join(ROOT, "out", "patcher.js"));
  } finally {
    Module._load = load;
  }
}

function liveBundleDir() {
  if (process.env.CCUP_BUNDLE) return process.env.CCUP_BUNDLE;
  const root = join(homedir(), ".vscode", "extensions");
  const dirs = readdirSync(root)
    .filter((d) => d.startsWith("anthropic.claude-code-"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!dirs.length) throw new Error(`no Claude Code install under ${root}`);
  return join(root, dirs[dirs.length - 1], "webview");
}

// The pieces of both points in an installed copy.
const STRIP = [
  /\n?\/\*ccup:foldChipsStart\*\/[\s\S]*?\/\*ccup:foldChipsEnd\*\//g,
  /\/\*ccup:foldChips(?:Of|Stay|Hold|Let)\*\/[\s\S]*?\/\*ccup:foldChipsOfEnd\*\//g,
  /\/\*ccup:fault:(?:page|host)\*\/[\s\S]*?\/\*ccup:faultEnd\*\//g,
];
const strip = (c) => STRIP.reduce((s, re) => s.replace(re, ""), c);

// The host half, on the class a chat view's comms have: the one that extends
// the class the fragment sits in.
function hostChecks(P, host, check) {
  const D = require(join(ROOT, "out", "derive.js"));
  const patched = P.faultHostBundle(host);
  if (!check("host: the patcher finds its site", !!patched)) return;
  const [cls] = D.unitsWith(
    patched,
    "/*ccup:fault:host*/",
    "class ",
    D.isClass,
    400000,
  );
  const name = cls?.id?.name;
  const view = new RegExp(
    `class ([\\w$]+) extends ${String(name).replace(/\$/g, "\\$")}\\{`,
  ).exec(patched)?.[1];
  if (!check("host: the view's comms extend its class", !!view, view)) return;
  const tmp = mkdtempSync(join(tmpdir(), "ccup-fault-"));
  try {
    const file = join(tmp, "host.js");
    writeFileSync(file, patched);
    const stdout = execFileSync(
      process.execPath,
      [SELF, "--host", file, view],
      {
        env: { PATH: process.env.PATH, HOME: tmp, CLAUDE_CONFIG_DIR: tmp },
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      },
    ).toString();
    const mark = "\n@@FAULT@@";
    const { ran, queued, error } = JSON.parse(
      stdout.slice(stdout.lastIndexOf(mark) + mark.length),
    );
    check(
      "host: a report runs this extension's command and goes no further",
      !error &&
        ran.length === 1 &&
        ran[0][0] === P.FAULT_COMMAND &&
        JSON.stringify(ran[0][1]) ===
          JSON.stringify({
            point: REPORT.point,
            code: REPORT.code,
            look: REPORT.look,
          }) &&
        !queued.some((m) => m.type === REPORT.type),
      error?.split("\n")[0] ?? JSON.stringify(ran),
    );
    check(
      "host: another message goes on as it came",
      queued.length === 1 && queued[0].type === "cancel_request",
      JSON.stringify(queued),
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  check(
    "host: a report starts this extension, and the Command Palette doesn't list it",
    pkg.activationEvents.includes(`onCommand:${P.FAULT_COMMAND}`) &&
      !pkg.contributes.commands.some((c) => c.command === P.FAULT_COMMAND),
    pkg.activationEvents.join(", "),
  );
}

const R = "73737373-7373-4373-8373-737373737373";

// One group of six calls, the third failed, with an agent's report among
// them.
function transcript() {
  const msgs = [];
  let n = 0;
  const base = (type) => ({
    type,
    uuid: `73737373-0000-4000-8000-${(n++).toString(16).padStart(12, "0")}`,
    session_id: R,
    parent_tool_use_id: null,
    timestamp: new Date(Date.now() - (300 - n) * 1000).toISOString(),
  });
  const asst = (content) =>
    msgs.push({
      ...base("assistant"),
      message: {
        id: `msg_${n}`,
        type: "message",
        role: "assistant",
        model: "claude-fable-5",
        content,
        stop_reason: "end_turn",
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    });
  const user = (content, extra = {}) =>
    msgs.push({
      ...base("user"),
      message: { role: "user", content },
      ...extra,
    });
  user([{ type: "text", text: "Look into it zqprompt." }]);
  for (let k = 0; k < 6; k++) {
    const id = `toolu_F${k}`;
    asst([
      {
        type: "tool_use",
        id,
        name: "Bash",
        input: { command: `echo ${k}`, description: `Step ${k}` },
      },
    ]);
    user([
      {
        type: "tool_result",
        tool_use_id: id,
        content: k === 2 ? "Exit code 1" : "ok",
        is_error: k === 2,
      },
    ]);
    if (k === 0)
      user(
        'Another Claude session sent a message:\n<agent-message from="a1">\nDone.\n</agent-message>',
        {
          is_meta: true,
          origin: { kind: "peer", from: "a1", senderTaskId: "a1" },
        },
      );
  }
  asst([{ type: "text", text: "Done zqfinal." }]);
  return msgs;
}

const VARS = `:root{--vscode-editor-font-family:monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;--vscode-font-family:system-ui;
--vscode-font-size:13px;--vscode-foreground:#cccccc;--vscode-descriptionForeground:#9d9d9d;
--vscode-sideBar-background:#181818;--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;
--vscode-errorForeground:#f85149;--vscode-charts-red:#f14c4c;--vscode-charts-yellow:#cca700;
--vscode-charts-green:#89d185;--vscode-widget-border:#313131;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}`;

const page = () => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css">
<style>${VARS}</style></head><body class="vscode-dark" data-look="new">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script src="/messages.js"></script>
<script>
window.__faults = [];
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const R = "${R}", NOW = Date.now();
const SESSION = { id: R, summary: "Faults", customTitle: "Faults", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop", isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  displayName: "Default", description: "", supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "ccup_fault") window.__faults.push(msg);
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false, focusViewEnabled: true } };
        break;
      case "get_claude_state":
        resp = { type: "get_claude_state_response", config: { experimentGates: {}, models: [MODEL], unavailable_models: [] } };
        break;
      case "list_sessions_request":
        resp = { type: "list_sessions_response", sessions: [{ ...SESSION }], folderKey: "k" };
        break;
      case "get_session_groups":
        resp = { type: "get_session_groups_response", groups: [] };
        break;
      case "get_code_colors":
        resp = { type: "get_code_colors_response", colors: {}, boldKeywords: false, thumbColors: {}, ownColors: {} };
        break;
      case "engine_ui_state":
        resp = { available: false };
        setTimeout(() => deliver({ type: "request", channelId: msg.channelId,
          requestId: "s" + msg.requestId, request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response", messages: r.sessionId === R ? window.MESSAGES : [], sessionDiffs: [] };
        break;
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
</script>
<script type="module" src="/wv/look.js"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// What the page shows of the group: its chips, whether it is open, and how
// many of its rows show.
const GROUP = `(() => {
  const r = document.querySelector('[data-testid="focus-fold-row"]');
  let shown = 0;
  for (let s = r.nextElementSibling; s && !s.matches('[data-testid="focus-fold-end-row"]'); s = s.nextElementSibling)
    if (!s.hasAttribute("hidden") && s.getBoundingClientRect().height > 0) shown++;
  const open = r.getAttribute("aria-expanded") === "true";
  const bs = [...r.querySelectorAll(":scope>.ccup-fold-chips>button")];
  return { chips: bs.length, pressed: bs.filter((b) => b.getAttribute("aria-pressed") === "true").length,
    open, shown: open ? shown : 0 };
})()`;

// Each broken page: the script as it is written, and one thing changed in it.
const swap = (from, to) => (s) => {
  if (s.split(from).length !== 2) throw new Error(`not one ${from}`);
  return s.replace(from, () => to);
};
const BREAKS = {
  sound: (s) => s,
  calls: swap(
    "globalThis.__ccupFoldStatus=",
    "globalThis.__ccupFoldStatus=()=>void 0;globalThis.__was=",
  ),
  rows: (s) =>
    s
      .replaceAll('"data-bookmark-uuid":', '"data-bookmark-x":')
      .replaceAll('"data-row-id":', '"data-row-x":'),
  filter: (s) => {
    const at = s.indexOf("const rowsOf = (row) => {");
    if (at < 0) throw new Error("no rowsOf");
    return s.replace(
      "const rowsOf = (row) => {",
      () => "const rowsOf = (row) => {\n        if (row) return [];",
    );
  },
  opens: (s) => s.replaceAll("row.click();", "void 0;"),
  folds: (s) => s,
  error: (s) =>
    swap(
      "const views = new WeakSet();",
      'const views = new WeakSet();\n    addEventListener("zqchips", () => null.zq);',
    )(s) +
    `\n(function(){window.__ccupJumpMsg=1;addEventListener("zqown",function(){null.zq})})();` +
    `\naddEventListener("zqpage",function(){null.zq});`,
};

export async function run(ctx) {
  const dir = liveBundleDir();
  console.log(`bundle: ${dir}`);
  const P = loadPatcher();
  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  const hostFile = join(dir, "..", ["extension", "js"].join("."));
  hostChecks(P, readFileSync(hostFile, "utf8"), check);
  const J = (o) => JSON.stringify(o);
  const old = strip(readFileSync(join(dir, "index.js"), "utf8"));
  const oldPage = P.faultPageWebview(old, "old");
  check(
    "old: the old look's script carries the report as its own look",
    !!oldPage && oldPage.includes('"look":"old"') && strip(oldPage) === old,
  );
  if (!existsSync(join(dir, "newLook.css"))) {
    console.log("no new look on this build: the page half stops here");
    return ok;
  }
  const jsFile = existsSync(join(dir, "ccup-new-look.js"))
    ? "ccup-new-look.js"
    : "index.js";
  const native = strip(readFileSync(join(dir, jsFile), "utf8"));
  const chips = P.foldChipsWebview(native);
  const patched = chips ? P.faultPageWebview(chips, "new") : null;
  if (!check("the patcher builds the page half and the chips", !!patched))
    return false;

  const msgs = J(transcript());
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const send = (type, body) =>
      res
        .writeHead(200, { "content-type": type, "cache-control": "no-store" })
        .end(body);
    if (url.pathname === "/wv/look.js")
      return send(TYPES[".js"], BREAKS[mode](patched));
    if (url.pathname === "/messages.js")
      return send(TYPES[".js"], `window.MESSAGES = ${msgs};`);
    if (!url.pathname.startsWith("/wv/")) return send("text/html", page());
    try {
      const rel = url.pathname.slice(4);
      return send(
        TYPES[extname(rel)] ?? "application/octet-stream",
        readFileSync(join(dir, rel === "look.css" ? "newLook.css" : rel)),
      );
    } catch {
      return res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const ev = (s) => ctx.evaluate(s);
  const until = async (expr, ms = 10000) => {
    for (let t = 0; t < ms; t += 50) {
      if (await ev(expr)) return true;
      await ctx.sleep(50);
    }
    return !!(await ev(expr));
  };
  let mode = "sound";
  const boot = async (to) => {
    mode = to;
    await ctx.navigate(`http://127.0.0.1:${server.address().port}/?mode=${to}`);
    await until(`document.body.innerText.includes("zqfinal")`);
    await ctx.sleep(700);
  };
  const press = async () => {
    await ev(
      `document.querySelector(".ccup-fold-chips>button[data-kind=failed]")?.click()`,
    );
    await ctx.sleep(300);
  };
  const reported = (point, code) =>
    J([{ type: "ccup_fault", point, code, look: "new" }]);

  try {
    await boot("sound");
    await press();
    const sound = await ev(GROUP);
    await ctx.sleep(2600);
    check(
      "sound: a page whose patches work reports nothing, its group filtered",
      sound.open &&
        sound.shown === 1 &&
        sound.pressed === 1 &&
        J(await ev(GROUP)) === J(sound) &&
        (await ev(`window.__faults.length`)) === 0,
      `${J(sound)}, ${J(await ev(`window.__faults`))}`,
    );

    await boot("calls");
    await ctx.sleep(1500);
    check(
      "calls: with no failed call told, no chip is drawn, and that is reported once",
      (await ev(GROUP)).chips === 0 &&
        J(await ev(`window.__faults`)) === reported("foldChips", "calls"),
      `${J(await ev(GROUP))}, ${J(await ev(`window.__faults`))}`,
    );

    for (const [to, what] of [
      ["rows", "with the rows' ids gone"],
      ["filter", "with nothing folded"],
    ]) {
      await boot(to);
      await press();
      const pressed = await ev(GROUP);
      await ctx.sleep(2600);
      const after = await ev(GROUP);
      check(
        `${to}: ${what}, the chip over the whole group is let go of, and that is reported once`,
        pressed.open &&
          pressed.pressed === 1 &&
          pressed.shown > 1 &&
          after.open &&
          after.pressed === 0 &&
          after.shown === pressed.shown &&
          J(await ev(`window.__faults`)) === reported("foldChips", "rows"),
        `${J(pressed)} then ${J(after)}, ${J(await ev(`window.__faults`))}`,
      );
    }

    await boot("opens");
    await press();
    const shut = await ev(GROUP);
    await ctx.sleep(2600);
    check(
      "opens: with the row's press doing nothing, the chip is let go of, and that is reported once",
      !shut.open &&
        shut.pressed === 1 &&
        (await ev(GROUP)).pressed === 0 &&
        J(await ev(`window.__faults`)) === reported("foldChips", "opens"),
      `${J(shut)} then ${J(await ev(GROUP))}, ${J(await ev(`window.__faults`))}`,
    );

    // The look folding a group itself, stood in for by its row's own handler
    // run with no press, as the turn's end runs it natively.
    await boot("folds");
    const row = `document.querySelector('[data-testid="focus-fold-row"]')`;
    const reads = [];
    for (const by of ["reader", "reader", "reader", "look", "look", "look"]) {
      await ev(`${row}.click()`);
      await ctx.sleep(by === "look" ? 1200 : 200);
      await ev(
        by === "look"
          ? `(() => { const r = ${row}; r[Object.keys(r).find((k) => k.startsWith("__reactProps$"))].onClick({}); })()`
          : `${row}.click()`,
      );
      await ctx.sleep(250);
      reads.push([(await ev(GROUP)).open, await ev(`window.__faults.length`)]);
    }
    check(
      "folds: groups the reader folds are not reported, and ones that fold by themselves are from the third on",
      J(reads) ===
        J([
          [false, 0],
          [false, 0],
          [false, 0],
          [false, 0],
          [false, 0],
          [false, 1],
        ]) && J(await ev(`window.__faults`)) === reported("foldChips", "folds"),
      `${J(reads)}, ${J(await ev(`window.__faults`))}`,
    );

    await boot("error");
    const throws = async (type, times) => {
      for (let k = 0; k < times; k++)
        await ev(`setTimeout(() => dispatchEvent(new Event("${type}")))`);
      await ctx.sleep(150);
      return J(await ev(`window.__faults`));
    };
    const others = await throws("zqpage", 4);
    const twice = await throws("zqown", 2);
    const thrice = await throws("zqown", 3);
    check(
      "error: a script of this extension is reported from its third error on, the page's own code never",
      others === "[]" &&
        twice === "[]" &&
        thrice === reported("jumpMsg", "error"),
      `${others}, ${twice}, ${thrice}`,
    );
    const many = await throws("zqchips", 3);
    check(
      "error: one of many lines is told from the one ahead of it",
      many.includes('"foldChips","code":"error"'),
      many,
    );

    // Asked how often, by what they answer: right, wrong the first time
    // alone, wrong every time, and three that throw.
    await boot("sound");
    const asked = `window.__asked = {};
      const ask = (code, wrong) => __ccupCheck("jumpMsg", code, () => {
        (__asked[code] ??= []).push(Math.round(performance.now() - from));
        return wrong(__asked[code].length);
      });
      const from = performance.now();
      ask("rows", () => false);
      ask("calls", (n) => n === 1);
      ask("opens", () => true);
      for (let k = 0; k < 3; k++) ask("error", () => null.zq);`;
    await ev(`(() => { ${asked} })()`);
    await until(`window.__faults.length > 1`, 4000);
    await ctx.sleep(1200);
    const looks = await ev(`window.__asked`);
    const told = (await ev(`window.__faults`)).map((f) => f.code).sort();
    check(
      "check: what is found wrong a second apart is reported, and nothing is asked more than that takes",
      looks.rows.length === 1 &&
        looks.calls.length === 2 &&
        looks.opens.length === 2 &&
        looks.error.length === 3 &&
        looks.rows[0] >= 990 &&
        looks.opens[1] - looks.opens[0] >= 990 &&
        J(told) === J(["error", "opens"]),
      `${J(looks)}, ${J(told)}`,
    );
  } finally {
    server.close();
  }
  return ok;
}
