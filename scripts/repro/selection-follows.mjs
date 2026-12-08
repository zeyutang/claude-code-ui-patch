// Scenario for scripts/cdp-driver.mjs: the always-on selection fix, on the
// REAL webview bundle booted as the sidebar against a stub host that lists
// three sessions and boots on the first. The host reports an editor
// selection, the view switches sessions, and the checks read the input box's
// selection chip ("N lines selected", or a file's name), natively and
// patched:
//   native    a session picked from the Session history list shows the
//             selection it had when the view last showed it, or none, and so
//             does one the host opens in the view (the gap the point fills;
//             once these stop holding, Claude Code itself has closed it, and
//             the point can be retired); from Claude Code 2.1.339, which
//             hands the selection on every switch to a session holding none,
//             only a session holding an older one keeps it
//   patched   a session picked from the list, and one the host opens in the
//             view, show the editor's selection as it stands, and a
//             selection dismissed in a session stays dismissed there through
//             switches, the others showing it, until the selection changes
//   both      a new session shows the selection as it stands, as Claude Code
//             seeds one, and a pick asks the host for the same in both
//
//   node scripts/cdp-driver.mjs scripts/repro/selection-follows.mjs 760 700
//
// The patched bundle served is the compiled patcher's own output for the live
// install (selectionFollowsWebview, out/, so compile first), so the scenario
// runs exactly what an apply writes and doubles as the drift canary. The live
// bundle is found under ~/.vscode/extensions (newest Claude Code install) or
// via $CCUP_BUNDLE (the webview directory).
import { readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The compiled patcher. It reads vscode only inside functions, so an empty
// stand-in is enough to load the module.
function loadPatcher() {
  const require = createRequire(import.meta.url);
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? {} : load(request, ...rest);
  try {
    const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
    return require(join(root, "out", "patcher.js"));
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

const S = {
  A: "11111111-1111-4111-8111-111111111111",
  B: "22222222-2222-4222-8222-222222222222",
  C: "33333333-3333-4333-8333-333333333333",
};
const TITLES = { A: "Alpha session", B: "Beta session", C: "Gamma session" };
const FRAG_RE =
  /\/\*ccup:selectionFollows\*\/[\s\S]*?\/\*ccup:selectionFollowsEnd\*\//g;

// The stub host: just enough of the init state for the chat to mount (see the
// real-webview-mock notes), the three sessions on disk with a prompt and a
// reply each, and window.__push for the host's own requests to the view. It
// logs every request as type(entryPoint)[id prefix], and every other message
// as send:<type>.
const page = (mode) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/index.css">
<style>
:root{--vscode-editor-font-family:monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-font-family:system-ui;--vscode-font-size:13px;
--vscode-foreground:#cccccc;--vscode-sideBar-background:#181818;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${S.A}"></div>
<script>
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
window.__reqs = [];
const S = ${JSON.stringify(S)}, TITLES = ${JSON.stringify(TITLES)};
const NOW = Date.now(), MIN = 60e3, AGE = { A: 10, B: 30, C: 60 };
const KEY = Object.fromEntries(Object.entries(S).map(([k, v]) => [v, k]));
const entry = (k) => ({ id: S[k], summary: TITLES[k], customTitle: TITLES[k],
  lastModified: NOW - AGE[k] * MIN, lastActivity: NOW - AGE[k] * MIN, archived: false,
  fileSize: 2048, gitBranch: "develop", isCurrentWorkspace: true });
const USAGE = { input_tokens: 1, output_tokens: 1 };
const msgs = (sid) => { const k = KEY[sid]; if (!k) return []; return [
  { type: "user", uuid: crypto.randomUUID(), session_id: sid, parent_tool_use_id: null,
    timestamp: new Date(NOW - AGE[k] * MIN - 60e3).toISOString(), origin: { kind: "human" },
    message: { role: "user", content: [{ type: "text", text: "A prompt in " + TITLES[k] }] } },
  { type: "assistant", uuid: crypto.randomUUID(), session_id: sid, parent_tool_use_id: null,
    timestamp: new Date(NOW - AGE[k] * MIN).toISOString(),
    message: { id: "msg_" + k, type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text: "A reply in " + TITLES[k] + "." }], stop_reason: "end_turn",
      usage: USAGE } } ]; };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
window.__push = (request) =>
  deliver({ type: "request", channelId: "", requestId: "p" + Math.random(), request });
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (!msg) return;
    if (msg.type !== "request") {
      window.__reqs.push("send:" + (msg.message?.type ?? msg.type));
      return;
    }
    const r = msg.request;
    window.__reqs.push(r.type + (r.entryPoint ? "(" + r.entryPoint + ")" : "") +
      (r.sessionId ? "[" + r.sessionId.slice(0, 4) + "]" : ""));
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false } };
        break;
      case "get_claude_state":
        resp = { type: "get_claude_state_response",
          config: { experimentGates: {}, models: [MODEL], unavailable_models: [] } };
        break;
      case "list_sessions_request":
        resp = { type: "list_sessions_response", sessions: ["A", "B", "C"].map(entry), folderKey: "k" };
        break;
      case "get_session_groups":
        resp = { type: "get_session_groups_response", groups: [] };
        break;
      case "engine_ui_state":
        resp = { available: false };
        setTimeout(() => deliver({ type: "request", channelId: msg.channelId,
          requestId: "s" + msg.requestId, request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response", messages: msgs(r.sessionId), sessionDiffs: [] };
        break;
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
</script>
<script type="module" src="/wv/index.js?mode=${mode}"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

export async function run(ctx) {
  const dir = liveBundleDir();
  const web = readFileSync(join(dir, "index.js"), "utf8");
  const bundles = {
    native: web.replace(FRAG_RE, ""),
    patched: loadPatcher().selectionFollowsWebview(web),
  };
  // Whether the build seeds a session holding no selection at every switch
  // (2.1.339 on), which closes half of the gap natively.
  const seeds = bundles.native.includes(
    "?.seedSelection(this.context.currentSelection.value)",
  );
  console.log(`live bundle: ${dir}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher locates the once", bundles.patched !== null))
    return false;

  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/wv/index.js") {
      res
        .writeHead(200, {
          "content-type": TYPES[".js"],
          "cache-control": "no-store",
        })
        .end(bundles[url.searchParams.get("mode")]);
    } else if (url.pathname.startsWith("/wv/")) {
      let data;
      try {
        data = readFileSync(join(dir, url.pathname.slice(4)));
      } catch {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(200, {
          "content-type":
            TYPES[extname(url.pathname)] ?? "application/octet-stream",
        })
        .end(data);
    } else {
      res
        .writeHead(200, { "content-type": "text/html" })
        .end(page(url.searchParams.get("mode")));
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const until = async (expr, ms = 6000) => {
    for (let t = 0; t < ms; t += 50) {
      const v = await ctx.evaluate(expr);
      if (v) return v;
      await ctx.sleep(50);
    }
    return null;
  };
  const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
  // The history dialog, renamed "Session history" in 2.1.334.
  const DLG =
    '[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])';
  const TITLE = `${q('[class*="titleText_"]')}?.getAttribute("title")`;
  const titleIs = (t) => until(`${TITLE} === ${JSON.stringify(t)}`);
  const CHIP = '[title^="Showing Claude your current file selection"]';
  const chip = () =>
    ctx.evaluate(
      `(function(){var e=${q(CHIP)};return e?e.textContent:null})()`,
    );
  const REMOVE = `(${q(CHIP)}&&${q(CHIP)}.parentElement.querySelector('[aria-label="Remove from message"]'))`;
  // The header's own New session button, not the session cards' one.
  const NEW = 'button[aria-label="New session"]:not(.ccup-cards-btn)';
  const push = (request) =>
    ctx.evaluate(`window.__push(${JSON.stringify(request)});true`);
  const select = (sel) =>
    push({ type: "selection_changed", ...(sel && { selection: sel }) });
  const FILE = "/work/src/app.ts";
  const lines = (a, b) => ({
    filePath: FILE,
    sourceUri: `file://${FILE}`,
    startLine: a,
    endLine: b,
    startColumn: 0,
    endColumn: 4,
    selectedText: Array.from(
      { length: b - a + 1 },
      (_, i) => `line ${a + i}`,
    ).join("\n"),
  });
  const reqs = () => ctx.evaluate("window.__reqs");
  const box = async (expr) =>
    JSON.parse(
      await ctx.evaluate(
        `JSON.stringify((function(){var e=${expr};if(!e)return null;var r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})())`,
      ),
    );
  const click = async (p) => {
    for (const type of ["mousePressed", "mouseReleased"]) {
      await ctx.cdp("Input.dispatchMouseEvent", {
        type,
        x: p.x,
        y: p.y,
        button: "left",
        buttons: type === "mousePressed" ? 1 : 0,
        clickCount: 1,
      });
    }
  };
  // A pick in the Session history list, landing once the header shows it.
  const pick = async (k) => {
    await ctx.evaluate(`${q('[aria-label="Session history"]')}.click()`);
    if (!(await until(`!!${q(DLG)}`))) return false;
    const picked = await ctx.evaluate(
      `(function(){var r=[].find.call(document.querySelectorAll(${JSON.stringify(`${DLG} button[id]`)}),function(b){` +
        `return b.textContent.indexOf(${JSON.stringify(TITLES[k])})>=0});if(r)r.click();return!!r})()`,
    );
    const landed = await titleIs(TITLES[k]);
    await ctx.sleep(300);
    return picked && !!landed;
  };

  // What each mode's pick of B asked of the host, for the last check.
  const asked = {};
  try {
    for (const mode of ["native", "patched"]) {
      await ctx.navigate(`${base}?mode=${mode}`);
      const mounted =
        !!(await until(`!!${q('[aria-label="Session history"]')}`)) &&
        !!(await titleIs(TITLES.A));
      const err0 = await ctx.evaluate(
        `document.getElementById("claude-error").textContent`,
      );
      if (!check(`${mode}: chat mounted on A`, mounted, err0 || undefined))
        return false;
      await ctx.sleep(400);

      // Lines selected on A, then a pick of B.
      await select(lines(10, 14));
      const onA = await until(`${q(CHIP)}&&${q(CHIP)}.textContent`, 3000);
      const r0 = (await reqs()).length;
      const pickedB = await pick("B");
      const pickB = await chip();
      asked[mode] = (await reqs()).slice(r0);
      // A new selection on B, then a pick of A, which last showed the first.
      await select(lines(20, 22));
      await ctx.sleep(200);
      const onB = await chip();
      const pickedA = await pick("A");
      const pickA = await chip();
      // The host opens C in the view, as it does for a session opened in the
      // sidebar from elsewhere.
      await push({ type: "activate_session", sessionId: S.C });
      const openedC = !!(await titleIs(TITLES.C));
      await ctx.sleep(300);
      const hostC = await chip();
      const seen = {
        onA,
        pickedB,
        pickB,
        onB,
        pickedA,
        pickA,
        openedC,
        hostC,
      };
      const moved = pickedB && pickedA && openedC;
      if (mode === "native")
        check(
          seeds
            ? "native: a session switched to shows the selection it last had, a session holding none the one as it stands (the gap the point fills)"
            : "native: a session switched to shows the selection it last had, or none (the gap the point fills)",
          moved &&
            onA === "5 lines selected" &&
            pickB === (seeds ? "5 lines selected" : null) &&
            onB === "3 lines selected" &&
            pickA === "5 lines selected" &&
            hostC === (seeds ? "3 lines selected" : null),
          JSON.stringify(seen),
        );
      else {
        check(
          "patched: a session picked from the Session history list shows the editor's selection as it stands",
          moved &&
            onA === "5 lines selected" &&
            pickB === "5 lines selected" &&
            onB === "3 lines selected" &&
            pickA === "3 lines selected",
          JSON.stringify(seen),
        );
        check(
          "patched: a session the host opens in the view shows the editor's selection as it stands",
          openedC && hostC === "3 lines selected",
          JSON.stringify(seen),
        );
        // Dismissed in C: B shows it, C again shows none, and a new
        // selection shows in C.
        const removable = !!(await ctx.evaluate(`!!${REMOVE}`));
        if (removable) await click(await box(REMOVE));
        await ctx.sleep(200);
        const dis = { removable, onC: await chip() };
        dis.pickedB = await pick("B");
        dis.pickB = await chip();
        dis.pickedC = await pick("C");
        dis.pickC = await chip();
        await select(lines(30, 31));
        await ctx.sleep(200);
        dis.next = await chip();
        check(
          "patched: a selection dismissed in a session stays dismissed there through switches, the others showing it, until the selection changes",
          removable &&
            dis.onC === null &&
            dis.pickedB &&
            dis.pickB === "3 lines selected" &&
            dis.pickedC &&
            dis.pickC === null &&
            dis.next === "2 lines selected",
          JSON.stringify(dis),
        );
      }

      // A new session, which Claude Code seeds with the selection itself.
      const want = mode === "patched" ? "2 lines selected" : "3 lines selected";
      await ctx.evaluate(`${q(NEW)}.click()`);
      const fresh = !!(await titleIs("Untitled"));
      await ctx.sleep(300);
      const onNew = await chip();
      check(
        `${mode}: a new session shows the editor's selection as it stands, as Claude Code seeds one`,
        fresh && onNew === want,
        JSON.stringify({ fresh, onNew }),
      );
      const err = await ctx.evaluate(
        `document.getElementById("claude-error").textContent`,
      );
      check(`${mode}: no error surfaced`, !err, err.slice(0, 200));
      if (mode === "patched") await ctx.shot("selection-follows");
    }
    const sorted = (a) => [...(a ?? [])].sort();
    check(
      "a pick asks the host for the same, patched or not",
      asked.native?.length > 0 &&
        JSON.stringify(sorted(asked.native)) ===
          JSON.stringify(sorted(asked.patched)),
      JSON.stringify(asked),
    );
  } finally {
    server.close();
  }
  return ok;
}
