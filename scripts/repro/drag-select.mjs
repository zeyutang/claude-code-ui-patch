// Scenario for scripts/cdp-driver.mjs: a drag that begins while the focus is
// outside the chat (the always-on dragSelect point), on the REAL webview
// bundle booted against a stub host into a short transcript, in each look the
// install ships, and framed the way VS Code frames a webview, as an iframe
// under a page that holds the focus first. Real mouse presses, moves and keys
// drive it, and the checks assert:
//   native     without the point such a drag selects nothing and leaves the
//              focus in the input box, while a drag in a chat that has the
//              focus selects (once the first selects too, Claude Code has
//              fixed this itself, and the point can be retired)
//   drag       with it, the drag selects what the one in a focused chat does,
//              a reply's text or a prompt's, in the side bar and in an editor
//              tab, and leaves the focus out of the input box, for good
//   outside    so does a drag released outside the chat
//   click      a plain click still puts the cursor in the input box, once it
//              is released, and typing goes there: on text, on selected text,
//              and on a part of the chat with nothing to select, both of
//              which let go of the selection
//   double     a double click still selects a word
//   opened     a click that opens something leaves the focus there (a box the
//              page puts up for the check)
//   card       with a permission card up, a drag selects too, and a plain
//              click leaves the focus where it does natively
//   ends       a press that ends in no release the page hears of, as one that
//              drags something off does, puts it there as it ends, and keeps
//              no later focus from doing so
//   others     the right button, a press with Ctrl held, and a focus that no
//              press brings put it there at once, as natively
//   undo       stripping the fragments gives back the native bytes, and a
//              second build changes nothing
//   errors     nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/drag-select.mjs 520 760
//
// The bundle served is the compiled patcher's own output for the live install
// (dragSelectWebview, out/, so compile first), so the scenario runs exactly
// what an apply writes and doubles as the drift canary. The live bundle is
// found under ~/.vscode/extensions (newest Claude Code install) or via
// $CCUP_BUNDLE (the webview directory).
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

const FRAG_RE =
  /\/\*ccup:dragSelect:(?:watch|hold)\*\/[\s\S]*?\/\*ccup:dragSelectEnd\*\//g;
const R = "44444444-4444-4444-8444-444444444444";
const TITLE = "Drag to select";
const REPLY = "a line of plain words";
const PROMPT = "several words to select";

// The page above the chat, whose box holds the focus until the chat takes it.
const frame = (
  query,
  w,
  h,
) => `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#000}
#f{position:absolute;left:0;top:0;width:${w}px;height:${h - 60}px;border:0}
#pi{position:absolute;left:10px;top:${h - 45}px;width:160px}
</style></head><body><iframe id="f" src="/app?${query}"></iframe><input id="pi" aria-label="page input"></body></html>`;

const app = (look, tab) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/${look === "new" ? "newLook.css" : "index.css"}">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-widget-border:#313131;
--vscode-button-background:#0078d4;--vscode-button-foreground:#ffffff;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${look === "new" ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script>
window.IS_SIDEBAR = ${!tab}; window.IS_FULL_EDITOR = ${tab}; window.IS_SESSION_LIST_ONLY = false;
const R = "${R}", NOW = Date.now();
window.__errors = [];
// Chromium's notice for a ResizeObserver whose callback resizes what it
// observes, which the new look's boot raises natively, is no error.
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) ||
  window.__errors.push(String(e.message)));
addEventListener("unhandledrejection", (e) =>
  window.__errors.push(String((e.reason && e.reason.message) || e.reason)));
const MESSAGES = [
  { type: "user", uuid: "7a1c0e52-0000-4000-8000-000000000001", session_id: R,
    parent_tool_use_id: null, timestamp: new Date(NOW - 60e3).toISOString(), origin: { kind: "human" },
    message: { role: "user", content: [{ type: "text", text: "A prompt with ${PROMPT} in it." }] } },
  { type: "assistant", uuid: "7a1c0e52-0000-4000-8000-000000000002", session_id: R,
    parent_tool_use_id: null, timestamp: new Date(NOW - 50e3).toISOString(),
    message: { id: "msg_1", type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text: "The reply holds ${REPLY} here.\\n\\nAnd a second paragraph below it." }],
      stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } },
];
const SESSION = { id: R, summary: "${TITLE}", customTitle: "${TITLE}",
  lastModified: NOW, lastActivity: NOW, archived: false, fileSize: 4096,
  gitBranch: "develop", isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
window.deliver = deliver;
const MODEL = { value: "default", label: "Default", displayName: "Fable 5", description: "Most capable",
  resolvedModel: "claude-fable-5", supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "launch_claude") window.__chan = msg.channelId;
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, modelSetting: "default", models: [MODEL],
          useCtrlEnterToSend: false, speechToTextEnabled: false } };
        break;
      case "get_claude_state":
        resp = { type: "get_claude_state_response",
          config: { experimentGates: {}, models: [MODEL], unavailable_models: [], modelSetting: "default" } };
        break;
      case "list_sessions_request":
        resp = { type: "list_sessions_response", sessions: [{ ...SESSION }], folderKey: "k" };
        break;
      case "list_remote_sessions":
        resp = { type: "list_remote_sessions_response", sessions: [] };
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
        resp = { type: "get_session_response",
          messages: r.sessionId === R ? MESSAGES : [], sessionDiffs: [] };
        break;
      case "get_code_colors":
        resp = { type: "get_code_colors_response", colors: {}, boldKeywords: false, thumbColors: {}, ownColors: {} };
        break;
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
</script>
<script type="module" src="/wv/index.js"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};
const INPUT = '[aria-label="Message input"]';

export async function run(ctx) {
  // The headless page counts as focused, so the frame's document.hasFocus()
  // follows where the focus really sits.
  await ctx.cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  const dir = liveBundleDir();
  console.log(`bundle: ${dir}`);
  const P = loadPatcher();
  const native = readFileSync(join(dir, "index.js"), "utf8").replace(
    FRAG_RE,
    "",
  );
  const patched = P.dragSelectWebview(native);
  const looks = existsSync(join(dir, "newLook.css")) ? ["old", "new"] : ["old"];
  const cls = (key) =>
    native.match(new RegExp(`[,{]${key}:"(${key}_[-\\w]+)"`))?.[1];

  // The transcript's scroller, which a press on its text focuses.
  const CHAT = JSON.stringify(`.${cls("messagesContainer")}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds the point into this bundle", !!patched))
    return false;
  check(
    "undo: stripping the fragments gives back the native bytes",
    patched.replace(FRAG_RE, "") === native,
  );
  check(
    "undo: a second build changes nothing",
    P.dragSelectWebview(patched) === patched,
  );

  const { width: W, height: H } = ctx.viewport;
  let look = "old";
  let mode = "patched";
  const server = createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (u.pathname === "/wv/index.js")
      res
        .writeHead(200, head(TYPES[".js"]))
        .end(mode === "patched" ? patched : native);
    else if (u.pathname.startsWith("/wv/")) {
      let body;
      try {
        body = readFileSync(join(dir, u.pathname.slice(4)));
      } catch {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(
          200,
          head(TYPES[extname(u.pathname)] ?? "application/octet-stream"),
        )
        .end(body);
    } else if (u.pathname === "/app")
      res
        .writeHead(200, head("text/html"))
        .end(app(look, u.searchParams.has("tab")));
    else
      res
        .writeHead(200, head("text/html"))
        .end(frame(u.searchParams.toString(), W, H));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  // Evaluated inside the chat's frame: w and d are its window and document.
  const inner = (body) =>
    ctx.evaluate(
      `(function(){var w=document.getElementById("f").contentWindow,d=w.document,box=d.querySelector(${JSON.stringify(INPUT)});${body}})()`,
    );
  const until = async (body, ms = 8000) => {
    for (let t = 0; t < ms; t += 50) {
      const v = await inner(`try{${body}}catch(e){return null}`);
      if (v) return v;
      await ctx.sleep(50);
    }
    return null;
  };
  const mouse = (type, at, extra = {}) =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type,
      x: at.x,
      y: at.y,
      button: type === "mouseMoved" && !extra.buttons ? "none" : "left",
      buttons: type === "mousePressed" ? 1 : 0,
      clickCount: type === "mouseMoved" ? 0 : 1,
      ...extra,
    });
  const press = async (at, extra) => {
    await mouse("mouseMoved", at);
    await mouse("mousePressed", at, extra);
    await ctx.sleep(50); // past the step's timer
  };
  const release = async (at, extra) => {
    await mouse("mouseReleased", at, extra);
    await ctx.sleep(120);
  };
  const click = async (at, extra) => {
    await press(at, extra);
    await release(at, extra);
  };
  const drag = async (from, to) => {
    await press(from);
    for (let i = 1; i <= 6; i++)
      await mouse(
        "mouseMoved",
        {
          x: from.x + ((to.x - from.x) * i) / 6,
          y: from.y + ((to.y - from.y) * i) / 6,
        },
        { button: "left", buttons: 1 },
      );
    await release(to);
  };
  const away = async () => {
    await click({ x: 60, y: H - 35 });
    return !(await inner(`return d.hasFocus()`));
  };
  // Points just inside the ends of `text` where the chat draws it (it keeps a
  // hidden copy of each prompt for screen readers).
  const span = (text) =>
    until(
      `var it=d.createTreeWalker(d.body,4),n;while((n=it.nextNode())){var i=n.data.indexOf(${JSON.stringify(text)});if(i<0)continue;` +
        `var r=d.createRange();r.setStart(n,i);r.setEnd(n,i+${text.length});var b=r.getBoundingClientRect(),y=b.top+b.height/2;` +
        `if(b.width&&d.elementFromPoint(b.left+2,y)===n.parentElement)return{a:{x:b.left+1,y:y},b:{x:b.right-1,y:y}}}return null`,
    );
  const mid = (s) => ({ x: (s.a.x + s.b.x) / 2, y: s.a.y });
  // The selected text, where the focus is, and the draft.
  const now = () =>
    inner(
      `var a=d.activeElement;return{sel:w.getSelection().toString(),on:!d.hasFocus()?"away":a===box?"input":a===d.body?"body":` +
        `a.closest('[class*="permissionRequestContainer_"]')?"card":a.matches('[class*="messagesContainer_"]')?"chat":a.tagName,draft:box?box.textContent:""}`,
    );
  const boot = async (as, query = "") => {
    mode = as;
    await ctx.navigate(`${base}?${query}`);
    const up = await until(
      `return !!box&&d.body.innerText.indexOf(${JSON.stringify(REPLY)})>=0&&!!w.__chan`,
    );
    await ctx.sleep(300);
    return !!up && (await away());
  };
  const bad = [];
  const errors = async () =>
    bad.push(
      ...(await inner(
        `return w.__errors.concat(d.getElementById("claude-error").textContent||[])`,
      )),
    );

  const pass = async () => {
    const T = (name) => `${look} look, ${name}`;

    // Native: the canary, and what a drag in a focused chat selects.
    if (!check(T("native: the chat comes up"), await boot("native"))) return;
    const s = await span(REPLY);
    const p = await span(PROMPT);
    await drag(s.a, s.b);
    let r = await now();
    check(
      T("native: a drag from outside selects nothing, the cursor in the box"),
      r.sel === "" && r.on === "input",
      JSON.stringify(r),
    );
    await drag(s.a, s.b);
    r = await now();
    check(
      T("native: one more, in the chat that now has the focus, selects"),
      r.sel === REPLY && r.on === "chat",
      JSON.stringify(r),
    );
    await errors();

    // Patched: the same first drag.
    for (const query of ["", "tab"]) {
      const at = query ? "in an editor tab" : "in the side bar";
      await boot("patched", query);
      const t = await span(REPLY);
      await press(t.a);
      await mouse("mouseMoved", mid(t), { button: "left", buttons: 1 });
      r = await now();
      check(
        T(`drag: ${at} the text is selected as the pointer goes`),
        r.sel !== "" && REPLY.startsWith(r.sel.trim()) && r.on === "chat",
        JSON.stringify(r),
      );
      await mouse("mouseMoved", t.b, { button: "left", buttons: 1 });
      await release(t.b);
      await ctx.sleep(400);
      r = await now();
      check(
        T(`drag: ${at} it stays selected, the focus out of the input box`),
        r.sel === REPLY && r.on === "chat",
        JSON.stringify(r),
      );
      await errors();
    }
    await boot("patched");
    await drag(p.a, p.b);
    r = await now();
    check(
      T("drag: a prompt's text is selected too"),
      r.sel === PROMPT && r.on === "chat",
      JSON.stringify(r),
    );

    // A release over the page around the chat, which leaves nothing waiting.
    await away();
    await drag(s.a, { x: s.b.x, y: H - 20 });
    r = await now();
    check(
      T("outside: a drag released outside the chat selects"),
      r.sel.startsWith(REPLY) && r.on === "chat",
      JSON.stringify(r),
    );
    await away();
    await inner(`w.focus()`);
    await ctx.sleep(120);
    r = await now();
    check(
      T("others: a focus no press brings puts the cursor in the box"),
      r.on === "input" && r.sel === "",
      JSON.stringify(r),
    );

    // Plain clicks.
    await away();
    await press(mid(s));
    const held = await now();
    await release(mid(s));
    await ctx.insertText("typed");
    r = await now();
    check(
      T("click: the cursor goes to the input box on release"),
      held.on === "chat" && r.on === "input" && r.draft === "typed",
      `${JSON.stringify(held)} ${JSON.stringify(r)}`,
    );
    await away();
    await drag(s.a, s.b);
    await away();
    await click(mid(s));
    r = await now();
    check(
      T("click: so it does from selected text, which it lets go of"),
      r.on === "input" && r.sel === "",
      JSON.stringify(r),
    );
    await away();
    await drag(s.a, s.b);
    const kept = (await now()).sel;
    await away();
    const blank = await inner(
      `var c=d.querySelector(${CHAT}),b=c.getBoundingClientRect(),top=box.getBoundingClientRect().top-60;` +
        `for(var y=Math.min(b.bottom,top);y>b.top+10;y-=6)for(var x=b.left+4;x<b.right-4;x+=8)if(d.elementFromPoint(x,y)===c)return{x:x,y:y};return null`,
    );
    if (blank) await click(blank);
    r = await now();
    check(
      T("click: and from a part of the chat with nothing to select"),
      !!blank && kept === REPLY && r.on === "input" && r.sel === "",
      JSON.stringify(r),
    );
    await away();
    const word = mid(await span("plain"));
    for (const clickCount of [1, 2]) {
      await press(word, { clickCount });
      await mouse("mouseReleased", word, { clickCount });
      await ctx.sleep(30);
    }
    await ctx.sleep(120);
    r = await now();
    check(
      T("double: a double click selects a word"),
      r.sel === "plain" && r.on === "chat",
      JSON.stringify(r),
    );
    await away();
    await inner(
      `d.elementFromPoint(${s.a.x + 2},${s.a.y}).addEventListener("click",function(){var i=d.createElement("input");i.id="opened";d.body.append(i);i.focus()},{once:true})`,
    );
    await click(s.a);
    r = await inner(`return{on:d.activeElement.id||d.activeElement.tagName}`);
    check(
      T("opened: what a click opens keeps the focus"),
      r.on === "opened",
      JSON.stringify(r),
    );
    await errors();

    // The other ways a press ends, and the presses left as they are.
    await boot("patched");
    await press(mid(s));
    let was = (await now()).on;
    await inner(
      `d.querySelector(${CHAT}).dispatchEvent(new w.DragEvent("dragend",{bubbles:true}))`,
    );
    await ctx.sleep(120);
    r = await now();
    check(
      T("ends: with something dragged off, the cursor goes to the box"),
      was === "chat" && r.on === "input",
      `${was} ${JSON.stringify(r)}`,
    );
    await release(mid(s));
    await away();
    await press(mid(s));
    was = (await now()).on;
    await mouse("mouseMoved", { x: s.a.x, y: s.a.y + 2 });
    await ctx.sleep(120);
    r = await now();
    check(
      T("ends: and with a release the page never heard of"),
      was === "chat" && r.on === "input",
      `${was} ${JSON.stringify(r)}`,
    );
    await release(mid(s));
    await away();
    await inner(
      `d.querySelector(${CHAT}).dispatchEvent(new w.MouseEvent("mousedown",{bubbles:true,buttons:1}))`,
    );
    await ctx.sleep(1100);
    await inner(`w.focus()`);
    await ctx.sleep(120);
    r = await now();
    check(
      T("ends: such a press keeps no later focus waiting"),
      r.on === "input",
      JSON.stringify(r),
    );
    for (const [name, extra] of [
      ["the right button", { button: "right", buttons: 2 }],
      ["a press with Ctrl held", { modifiers: 2 }],
    ]) {
      await away();
      await press(mid(s), extra);
      r = await now();
      check(
        T(`others: ${name} puts it there at once, as natively`),
        r.on === "input",
        JSON.stringify(r),
      );
      await release(mid(s), { ...extra, buttons: 0 });
    }
    await errors();

    // A permission card in the input box's place.
    const card = async (as) => {
      const up = await boot(as);
      await inner(
        `w.deliver({type:"request",channelId:w.__chan,requestId:"card",request:{type:"tool_permission_request",toolName:"Bash",` +
          `inputs:{command:"ls -la /tmp",description:"List the temp directory"},suggestions:[],toolUseId:"toolu_1"}})`,
      );
      const shown = await until(
        `return !!d.querySelector('[class*="permissionRequestContainer_"]')`,
      );
      await ctx.sleep(900); // past the card's arming
      return up && !!shown && (await away());
    };
    await card("native");
    await click(mid(await span(REPLY)));
    const natively = await now();
    const up = await card("patched");
    const c = await span(REPLY);
    await click(mid(c));
    r = await now();
    check(
      T("card: a plain click leaves the focus where it does natively"),
      up && r.on === natively.on && r.sel === "",
      `${natively.on} ${JSON.stringify(r)}`,
    );
    await away();
    await drag(c.a, c.b);
    r = await now();
    check(
      T("card: a drag selects"),
      r.sel === REPLY && r.on === "chat",
      JSON.stringify(r),
    );
    await errors();
  };

  try {
    for (look of looks) await pass();
    check("errors: nothing threw", bad.length === 0, bad.join("; "));
  } finally {
    server.close();
  }
  return ok;
}
