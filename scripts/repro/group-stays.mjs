// Scenario for scripts/cdp-driver.mjs: an open group of tool calls staying
// open, and in place, while a response streams in
// (newLook.chatToolGroupStatusChips), on the REAL webview bundle booted
// against a stub host in the new look with Focus view on. The scenario plays
// the CLI on the session's channel: a running turn whose first group the
// reader opens, then calls joining the group, text, an agent's report, a
// message the user sends meanwhile and what Claude does after it, and the
// turn's end. The checks:
//   native  the native bundle folds the group as Claude goes on below the
//           message sent meanwhile, and follows the chat's end off a group
//           being read there (the controls)
//   stays   the patched one leaves a group opened by its row open, every call
//           showing, through each of those and the turn's end, and one opened
//           by a chip open and filtered to its failed call
//   holds   with the reader scrolled to the chat's end over an open group,
//           calls and text streaming in below leave the view where it is
//   goes    the chat follows its end again once the group is folded or
//           scrolled out of the view, from a press of the look's Jump to
//           bottom and of this patch's button, the group still in view, until
//           the reader scrolls up, and from a message the reader sends
//   errors  nothing threw, and the page reported no fault
//
//   node scripts/cdp-driver.mjs scripts/repro/group-stays.mjs 760 1000
//
// The patched bundle is the compiled patcher's own output for the install
// (foldChipsWebview and faultPageWebview, out/, so compile first), so the
// scenario runs exactly what an apply writes. The bundle is the newest Claude
// Code install under ~/.vscode/extensions or $CCUP_BUNDLE (the webview
// directory); the new look's script is CCUP's copy (ccup-new-look.js) where
// an apply has derived one, else index.js.
import { existsSync, readFileSync, readdirSync } from "node:fs";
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

// The pieces of both points in an installed copy, for the native pass.
const STRIP = [
  /\n?\/\*ccup:foldChipsStart\*\/[\s\S]*?\/\*ccup:foldChipsEnd\*\//g,
  /\/\*ccup:foldChips(?:Of|Stay|Hold|Let)\*\/[\s\S]*?\/\*ccup:foldChipsOfEnd\*\//g,
  /\/\*ccup:fault:page\*\/[\s\S]*?\/\*ccup:faultEnd\*\//g,
];

const R = "72727272-7272-4272-8272-727272727272";
const LONG = `Here is what I found. ${"It takes a paragraph to say. ".repeat(18)}`;

// Plain turns, which give the chat something to scroll.
function transcript() {
  const msgs = [];
  let n = 0;
  const now = Date.now();
  const base = (type) => ({
    type,
    uuid: `72727272-0000-4000-8000-${(n++).toString(16).padStart(12, "0")}`,
    session_id: R,
    parent_tool_use_id: null,
    timestamp: new Date(now - (600 - n) * 1000).toISOString(),
  });
  for (let i = 0; i < 8; i++) {
    msgs.push({
      ...base("user"),
      message: {
        role: "user",
        content: [{ type: "text", text: `Question ${i} zqasked${i}` }],
      },
    });
    msgs.push({
      ...base("assistant"),
      message: {
        id: `msg_h${i}`,
        type: "message",
        role: "assistant",
        model: "claude-fable-5",
        content: [{ type: "text", text: `Answer ${i}. ${LONG}` }],
        stop_reason: "end_turn",
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    });
  }
  return msgs;
}

const VARS = `:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-errorForeground:#f85149;
--vscode-charts-red:#f14c4c;--vscode-charts-yellow:#cca700;--vscode-charts-green:#89d185;
--vscode-list-hoverBackground:#2a2d2e;--vscode-widget-border:#313131;--vscode-icon-foreground:#cccccc;
--vscode-toolbar-hoverBackground:#5a5d5e50;--vscode-textLink-foreground:#4daafc;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}`;

const page = () => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css">
<style>${VARS}</style></head><body class="vscode-dark" data-look="new">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script src="/messages.js"></script>
<script>
window.__errors = []; window.__faults = [];
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) || __errors.push(String(e.message)));
addEventListener("unhandledrejection", (e) => __errors.push(String(e.reason)));
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const R = "${R}", NOW = Date.now();
const SESSION = { id: R, summary: "Stays", customTitle: "Stays", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
// One CLI message on the session's channel, which the chat names at launch,
// and the prompts the input box sent on it.
window.__chan = null; window.__sent = [];
window.__io = (message) => deliver({ type: "io_message", channelId: window.__chan, message, done: false });
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  displayName: "Default", description: "", supportsAutoMode: true, supportsFastMode: false,
  supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "ccup_fault") window.__faults.push(msg);
    if (msg && msg.type === "launch_claude" && msg.resume === R) window.__chan = msg.channelId;
    if (msg && msg.type === "io_message" && msg.message && msg.message.type === "user") window.__sent.push(msg.message);
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false,
          focusViewEnabled: true } };
        break;
      case "get_claude_state":
        resp = { type: "get_claude_state_response",
          config: { experimentGates: {}, models: [MODEL], unavailable_models: [] } };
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
          requestId: "s" + msg.requestId,
          request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response",
          messages: r.sessionId === R ? window.MESSAGES : [], sessionDiffs: [] };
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

// Page-side probes over the last group and the chat's scroller, the first
// ancestor of a message that scrolls.
const PROBES = `(() => {
  const ROW = '[data-testid="focus-fold-row"]', END = '[data-testid="focus-fold-end-row"]';
  const row = (i) => [...document.querySelectorAll(ROW)].at(i);
  const view = () => {
    let p = document.querySelector("[data-transcript-message]")?.parentElement;
    while (p && !(p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    return p;
  };
  const chip = (i, kind) => row(i)?.querySelector(':scope>.ccup-fold-chips>button[data-kind="' + kind + '"]');
  window.__gs = {
    rows: () => document.querySelectorAll(ROW).length,
    press: (i, kind) => { const e = kind ? chip(i, kind) : row(i); e?.click(); return !!e; },
    // A group: open or folded, its pressed chips, and the calls showing in it.
    group: (i) => {
      const r = row(i);
      if (!r) return null;
      const calls = [];
      for (let s = r.nextElementSibling; s && !s.matches(END) && !s.matches(ROW); s = s.nextElementSibling)
        if (!s.hasAttribute("hidden") && s.getBoundingClientRect().height > 0) calls.push(s.getAttribute("data-row-id"));
      return { open: r.getAttribute("aria-expanded") === "true", calls,
        pressed: [...r.querySelectorAll(':scope>.ccup-fold-chips>button[aria-pressed="true"]')].map((b) => b.dataset.kind) };
    },
    // Where the view stands: its scroll offset, how far its end is below, and
    // whether a group shows in it.
    at: (i) => {
      const v = view(), b = v.getBoundingClientRect(), r = row(i);
      let end = r; while (end && !end.matches(END)) end = end.nextElementSibling;
      return { top: Math.round(v.scrollTop), gap: Math.round(v.scrollHeight - v.scrollTop - v.clientHeight),
        shows: !!r && r.getBoundingClientRect().top < b.bottom && (end || r).getBoundingClientRect().bottom > b.top };
    },
    center: () => { const b = view().getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; },
    toEnd: () => { const v = view(); v.scrollTop = v.scrollHeight; },
  };
})()`;

export async function run(ctx) {
  const dir = liveBundleDir();
  console.log(`bundle: ${dir}`);
  if (!existsSync(join(dir, "newLook.css"))) {
    console.log("no new look on this build: nothing to check");
    return true;
  }
  const P = loadPatcher();
  const jsFile = existsSync(join(dir, "ccup-new-look.js"))
    ? "ccup-new-look.js"
    : "index.js";
  const nativeJs = STRIP.reduce(
    (s, re) => s.replace(re, ""),
    readFileSync(join(dir, jsFile), "utf8"),
  );
  const css = readFileSync(join(dir, "newLook.css"), "utf8");
  const chips = P.foldChipsWebview(nativeJs);
  const patched = chips ? P.faultPageWebview(chips, "new") : null;

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds the chips and the fault reports", !!patched))
    return false;

  let mode = "native";
  const msgs = transcript();
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const send = (type, body) =>
      res
        .writeHead(200, { "content-type": type, "cache-control": "no-store" })
        .end(body);
    if (url.pathname === "/wv/look.js")
      return send(TYPES[".js"], mode === "native" ? nativeJs : patched);
    if (url.pathname === "/wv/look.css") return send(TYPES[".css"], css);
    if (url.pathname === "/messages.js")
      return send(TYPES[".js"], `window.MESSAGES = ${JSON.stringify(msgs)};`);
    if (!url.pathname.startsWith("/wv/")) return send("text/html", page());
    try {
      const body = readFileSync(join(dir, url.pathname.slice(4)));
      return send(
        TYPES[extname(url.pathname)] ?? "application/octet-stream",
        body,
      );
    } catch {
      return res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const ev = (s) => ctx.evaluate(s);
  const J = (o) => JSON.stringify(o);
  const until = async (expr, ms = 10000) => {
    for (let t = 0; t < ms; t += 50) {
      if (await ev(expr)) return true;
      await ctx.sleep(50);
    }
    return !!(await ev(expr));
  };

  // The CLI's side of the session.
  let seq = 0;
  const usage = { input_tokens: 1, output_tokens: 1 };
  const stamp = () => ({
    uuid: `72727272-1111-4000-8000-${(++seq).toString(16).padStart(12, "0")}`,
    session_id: R,
    parent_tool_use_id: null,
    timestamp: new Date().toISOString(),
  });
  const io = (m) => ev(`window.__io(${J(m)})`);
  const said = (content, id = `msg_l${seq}`) =>
    io({
      type: "assistant",
      ...stamp(),
      message: {
        id,
        type: "message",
        role: "assistant",
        model: "claude-fable-5",
        content,
        stop_reason: null,
        usage,
      },
    });
  let ids = 0;
  const call = async (failed = false) => {
    const id = `toolu_S${ids++}`;
    const input = { command: `echo ${id}`, description: `Step ${id}` };
    await said([{ type: "tool_use", id, name: "Bash", input }]);
    await io({
      type: "user",
      ...stamp(),
      message: {
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: id,
            content: failed ? "Exit code 1" : "ok",
            is_error: failed,
          },
        ],
      },
    });
    return id;
  };
  // Text as partial-message events, then the whole message.
  const stream = async (text) => {
    const id = `msg_s${++seq}`;
    const part = (event) =>
      io({
        type: "stream_event",
        event,
        session_id: R,
        parent_tool_use_id: null,
        uuid: stamp().uuid,
      });
    await part({
      type: "message_start",
      message: {
        id,
        type: "message",
        role: "assistant",
        model: "claude-fable-5",
        content: [],
        stop_reason: null,
        usage,
      },
    });
    await part({
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "" },
    });
    const n = Math.ceil(text.length / 5);
    for (let i = 0; i < text.length; i += n) {
      await part({
        type: "content_block_delta",
        index: 0,
        delta: { type: "text_delta", text: text.slice(i, i + n) },
      });
      await ctx.sleep(40);
    }
    await said([{ type: "text", text }], id);
    await part({ type: "content_block_stop", index: 0 });
    await part({ type: "message_stop" });
    await ctx.sleep(250);
  };
  const prompt = (text, extra = {}) =>
    io({
      type: "user",
      ...stamp(),
      message: { role: "user", content: [{ type: "text", text }] },
      ...extra,
    });
  const report = () =>
    io({
      type: "user",
      ...stamp(),
      is_meta: true,
      origin: { kind: "peer", from: "a1", senderTaskId: "a1" },
      message: {
        role: "user",
        content:
          'Another Claude session sent a message:\n<agent-message from="a1">\nThe report zqreport.\n</agent-message>',
      },
    });
  const result = () =>
    io({
      type: "result",
      subtype: "success",
      is_error: false,
      duration_ms: 10,
      duration_api_ms: 10,
      num_turns: 1,
      result: "",
      total_cost_usd: 0,
      usage,
      ...stamp(),
    });
  const group = (i) => ev(`__gs.group(${i})`);
  const at = (i) => ev(`__gs.at(${i})`);
  const wheel = async (dy, times = 1) => {
    const p = await ev(`__gs.center()`);
    for (let k = 0; k < times; k++) {
      await ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseWheel",
        ...p,
        deltaX: 0,
        deltaY: dy,
      });
      await ctx.sleep(50);
    }
    await ctx.sleep(250);
  };
  // A page with a running turn whose group holds six calls, one failed.
  // Returns the group's place among the page's groups.
  const boot = async (to) => {
    mode = to;
    ids = 0;
    await ctx.navigate(`${base}?mode=${to}&n=${++seq}`);
    if (!(await until(`document.body.innerText.includes("zqasked7")`)))
      return -1;
    await ctx.sleep(600);
    await ev(PROBES);
    await until(`!!window.__chan`);
    await io({
      type: "system",
      subtype: "init",
      ...stamp(),
      model: "claude-fable-5",
      permissionMode: "default",
      tools: [],
      mcp_servers: [],
      slash_commands: [],
    });
    await prompt("Go on zqlive.");
    for (let k = 0; k < 6; k++) await call(k === 2);
    await until(`__gs.rows() === 1`, 4000);
    await ctx.sleep(200);
    return 0;
  };
  const same = (a, b) => J(a) === J(b);
  const CALLS = [0, 1, 2, 3, 4, 5, 6].map((k) => `toolu_S${k}`);

  try {
    // Native: the group folds under its reader, and the view leaves it.
    if (!check("native: the session boots", (await boot("native")) === 0))
      return false;
    await ev(`__gs.press(0)`);
    await ctx.sleep(1200);
    await wheel(400, 4);
    const before = await at(0);
    await stream(LONG);
    const after = await at(0);
    check(
      "native: the chat follows its end off a group read there",
      before.gap === 0 && after.gap === 0 && after.top > before.top,
      `${J(before)} then ${J(after)}`,
    );
    await prompt("Also this zqalso.");
    await call();
    await ctx.sleep(300);
    check(
      "native: the group folds as Claude goes on below a message sent meanwhile",
      (await group(0)).open === false,
      J(await group(0)),
    );

    // Stays: opened by its row, and by a chip.
    for (const by of [null, "failed"]) {
      const tag = by ? "filtered" : "open";
      if (
        !check(
          `stays: the session boots (${tag})`,
          (await boot("patched")) === 0,
        )
      )
        return false;
      await ev(`__gs.press(0, ${J(by)})`);
      await ctx.sleep(300);
      const want = async () => ({
        open: true,
        calls: by ? ["toolu_S2"] : CALLS.slice(0, ids > 6 ? 7 : 6),
        pressed: by ? [by] : [],
      });
      check(
        `stays: the group opens ${by ? "to its failed call" : "whole"}`,
        same(await group(0), await want()),
        J(await group(0)),
      );
      const steps = [
        ["a call joins it", () => call()],
        ["text streams in below", () => stream(LONG)],
        ["an agent's report comes", report],
        [
          "Claude goes on below a message sent meanwhile",
          async () => {
            await prompt("Also this zqalso.");
            await call();
            await stream(LONG);
          },
        ],
        ["the turn ends", result],
      ];
      const held = await want();
      for (const [what, step] of steps) {
        await step();
        await ctx.sleep(350);
        if (!by && ids > 6) held.calls = CALLS;
        check(
          `stays: it is still ${by ? "open on that call" : "open whole"} as ${what}`,
          same(await group(0), held),
          J(await group(0)),
        );
      }
    }
    await ctx.shot("stays");

    // Holds: the reader at the chat's end, over the group.
    if (!check("holds: the session boots", (await boot("patched")) === 0))
      return false;
    await ev(`__gs.press(0)`);
    await ctx.sleep(1200);
    await wheel(400, 4);
    const read = await at(0);
    await call();
    await ctx.sleep(200);
    await stream(LONG);
    let now = await at(0);
    check(
      "holds: a call and text streaming in below leave the view where it is",
      read.gap === 0 && now.top === read.top && now.gap > 100 && now.shows,
      `${J(read)} then ${J(now)}`,
    );
    await ctx.shot("holds");

    // Goes: the look's own way to the end, the group still in view.
    await ev(`document.querySelector("[data-jump-to-bottom]")?.click()`);
    await ctx.sleep(400);
    const jumped = await at(0);
    await wheel(120);
    await stream("A short line zqshort.");
    now = await at(0);
    check(
      "goes: a press of Jump to bottom has the chat follow its end, the group in view, a turn of the wheel down aside",
      jumped.gap <= 1 && jumped.shows && now.gap <= 1 && now.top > jumped.top,
      `${J(jumped)} then ${J(now)}`,
    );
    await wheel(-60);
    await wheel(400, 2);
    const again = await at(0);
    await stream("Another short line zqother.");
    now = await at(0);
    check(
      "goes: once the reader scrolls up, the view holds again, at its end too",
      again.gap <= 1 && again.shows && now.top === again.top && now.gap > 1,
      `${J(again)} then ${J(now)}`,
    );
    // This patch's own button, stood in for by its class and what it does.
    await ev(`(() => {
      const b = document.createElement("button");
      b.className = "ccup-scroll-btn";
      b.addEventListener("click", () => __gs.toEnd());
      document.body.appendChild(b);
      b.click();
      b.remove();
    })()`);
    await ctx.sleep(300);
    const own = await at(0);
    await stream("One more line zqmore.");
    now = await at(0);
    check(
      "goes: a press of this patch's button has it follow too",
      own.gap <= 1 && now.gap <= 1 && now.top > own.top,
      `${J(own)} then ${J(now)}`,
    );
    // Folded.
    await wheel(-60);
    await wheel(400, 2);
    await ev(`__gs.press(0)`);
    await ctx.sleep(500);
    await ev(`__gs.toEnd()`);
    await ctx.sleep(200);
    const shut = await at(0);
    await stream("Below a folded group zqbelow.");
    now = await at(0);
    check(
      "goes: with the group folded the chat follows its end",
      (await group(0)).open === false &&
        shut.gap <= 1 &&
        now.gap <= 1 &&
        now.top > shut.top,
      `${J(shut)} then ${J(now)}`,
    );
    // Out of the view.
    await ev(`__gs.press(0)`);
    await ctx.sleep(400);
    for (let k = 0; k < 4; k++) await stream(LONG);
    await wheel(900, 6);
    const past = await at(0);
    await stream(LONG);
    now = await at(0);
    check(
      "goes: with the open group scrolled out of the view it follows as well",
      (await group(0)).open &&
        !past.shows &&
        past.gap <= 1 &&
        now.gap <= 1 &&
        now.top > past.top,
      `${J(past)} then ${J(now)}`,
    );
    // A message sent from the input box, the view held over the group.
    await ev(
      `__gs.group(0) && [...document.querySelectorAll('[data-testid="focus-fold-row"]')][0].scrollIntoView({ block: "center" })`,
    );
    await wheel(-40);
    const held = await at(0);
    await ev(`document.querySelector('[aria-label="Message input"]').focus()`);
    await ctx.insertText("And this zqsent.");
    for (const type of ["keyDown", "keyUp"])
      await ctx.cdp("Input.dispatchKeyEvent", {
        type,
        key: "Enter",
        code: "Enter",
        windowsVirtualKeyCode: 13,
        ...(type === "keyDown" && { text: "\r" }),
      });
    await until(`window.__sent.length > 0`, 3000);
    const sent = await ev(`window.__sent.at(-1) ?? null`);
    if (sent) await io({ ...sent, session_id: R, isReplay: true });
    await ctx.sleep(900);
    const gone = await at(0);
    await stream(LONG);
    now = await at(0);
    check(
      "goes: a message the reader sends goes to the end, and the chat follows",
      !!sent && held.shows && held.gap > 100 && gone.gap <= 1 && now.gap <= 1,
      `${J(held)}, ${J(gone)}, ${J(now)}`,
    );

    const errors = await ev(`window.__errors`);
    const faults = await ev(`window.__faults`);
    check(
      "errors: nothing threw, and the page reported no fault",
      errors.length === 0 && faults.length === 0,
      J([errors, faults]),
    );
  } finally {
    server.close();
  }
  return ok;
}
