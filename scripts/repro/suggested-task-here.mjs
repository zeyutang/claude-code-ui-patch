// Scenario for scripts/cdp-driver.mjs: a suggested task started in the side
// bar (newLook.chatSuggestedTaskStartsInSideBar), on the REAL webview bundle
// booted against a stub host in the new look. The session holds a reply
// that suggests a task (Claude Code's suggestSession tool), drawn as a
// Suggested task card with a Start session button, and runs in a mode of
// its own (Accept edits, from its init frame). The checks:
//   native    in the side bar, the native bundle's Start session asks the
//             host for a new editor tab carrying the task (the prompt, and
//             from 2.1.340 the session's mode), and the chat stays on the
//             session
//   here      in the side bar, the patched bundle's Start session asks the
//             host for no tab: the chat opens a new session, whose CLI
//             launches anew (no resume) and gets the prompt as its first
//             message, in the suggesting session's mode, and the chat shows
//             that session's prompt in place of the suggesting session,
//             with the keyboard in its input box, as after New session
//   kept      the suggesting session's channel is neither closed nor
//             interrupted, and Session history lists both sessions
//   started   the card records the start as natively, so it reads Session
//             started once the chat is back on the suggesting session
//   editor    in an editor tab, the patched bundle's Start session asks the
//             host for a new tab, as natively
//   errors    nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/suggested-task-here.mjs 560 760
//
// The patched bundle is the compiled patcher's own output for the install
// (taskHereWebview, out/, so compile first), so the scenario runs exactly
// what an apply writes. The bundle is the newest Claude Code install under
// ~/.vscode/extensions or $CCUP_BUNDLE (the webview directory); the new
// look's script is CCUP's copy (ccup-new-look.js) where an apply has derived
// one, else index.js. A build without suggested tasks (before 2.1.339) has
// nothing to check.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The compiled patcher. The point reads no setting while it builds, so an
// empty stand-in for vscode is enough.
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

// The point's fragment in an installed copy, for the native pass.
const FRAG_RE = /\/\*ccup:taskHere\*\/[\s\S]*?\/\*ccup:taskHereEnd\*\//g;

const R = "57575757-5757-4757-8757-575757575757";
const TOOL = "toolu_suggest_57";
const PROMPT =
  "Fix the off-by-one in src/lexer.ts, where a token at the end of a line " +
  "loses its last character. Done when the lexer tests pass. zqtask";
const MODE = "acceptEdits";

const now = Date.now();
let n = 0;
const base = (type) => ({
  type,
  uuid: `57575757-0000-4000-8000-${(n++).toString(16).padStart(12, "0")}`,
  session_id: R,
  parent_tool_use_id: null,
  timestamp: new Date(now - (60 - n) * 1000).toISOString(),
});
const asst = (content) => ({
  ...base("assistant"),
  message: {
    id: `msg_${n}`,
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content,
    stop_reason: "end_turn",
    usage: { input_tokens: 1, output_tokens: 1 },
  },
});
const MESSAGES = [
  {
    ...base("user"),
    message: {
      role: "user",
      content: [{ type: "text", text: "Look over the parser zqfirst." }],
    },
  },
  asst([
    { type: "text", text: "The parser reads well. The lexer has a bug." },
    {
      type: "tool_use",
      id: TOOL,
      name: "mcp__claude-vscode__suggestSession",
      input: { title: "Fix the lexer", prompt: PROMPT },
    },
  ]),
  {
    ...base("user"),
    message: {
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: TOOL,
          content: [
            {
              type: "text",
              text: "The user sees the suggestion. You are not told whether they start it.",
            },
          ],
        },
      ],
    },
  },
  asst([{ type: "text", text: "Suggested it zqdone." }]),
];

const VARS = `:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-widget-border:#313131;
--vscode-menu-background:#1f1f1f;--vscode-button-background:#0078d4;
--vscode-button-foreground:#ffffff;--vscode-textLink-foreground:#4daafc;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}`;

// The stub host (see the real-webview-mock notes): the session's transcript,
// a model the init state names, and an init frame on the session's channel
// that reports its mode, its turn ended by a result frame so the box rests.
// Every message the page posts is kept in __posts. A new tab request gets
// its response at once, as the host's does once the tab is open. Responses
// go out synchronously, or the first render races ahead of
// get_claude_state.
const page = (sidebar) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css${qs()}">
<style>${VARS}</style></head><body class="vscode-dark" data-look="new">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script>
window.IS_SIDEBAR = ${sidebar}; window.IS_FULL_EDITOR = ${!sidebar}; window.IS_SESSION_LIST_ONLY = false;
// Each pass starts with no start recorded, since a card reads the record as
// it mounts and the page's storage outlives a navigation.
try { localStorage.removeItem("claude-started-suggestions"); } catch {}
window.__errors = [];
// Chromium's notice for a ResizeObserver whose callback resizes what it
// watches is no exception, and the new look's boot raises it natively.
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) ||
  __errors.push(String(e.message || e.error)));
addEventListener("unhandledrejection", (e) =>
  __errors.push(String((e.reason && (e.reason.message || e.reason)) || e.reason)));
const R = "${R}", NOW = Date.now(), MODE = "${MODE}";
const MESSAGES = ${JSON.stringify(MESSAGES)};
const SESSION = { id: R, summary: "Parser", customTitle: "Parser", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const MODEL = { value: "default", label: "Default", displayName: "Opus 5.5",
  description: "Most capable", resolvedModel: "claude-opus-5-5", supportsAutoMode: true,
  supportsFastMode: false, supportedEffortLevels: [] };
window.__posts = [];
const inited = new Set();
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    try { __posts.push(JSON.parse(JSON.stringify(msg))); } catch { __posts.push({ type: "?" }); }
    // The suggesting session's channel reports its mode, and its turn ends.
    if (msg && msg.type === "launch_claude" && msg.resume === R && !inited.has(msg.channelId)) {
      inited.add(msg.channelId);
      const push = (message, ms) => setTimeout(() => deliver({ type: "io_message",
        channelId: msg.channelId, done: false,
        message: { session_id: R, uuid: crypto.randomUUID(), ...message } }), ms);
      push({ type: "system", subtype: "init", permissionMode: MODE, tools: [],
        mcp_servers: [], slash_commands: [], apiKeySource: "none", cwd: "/w" }, 200);
      push({ type: "result", subtype: "success", is_error: false, duration_ms: 1,
        duration_api_ms: 1, num_turns: 0, result: "" }, 400);
    }
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, modelSetting: "default", models: [MODEL],
          useCtrlEnterToSend: false, speechToTextEnabled: false, platform: "macos" } };
        break;
      case "get_claude_state":
        resp = { type: "get_claude_state_response", config: { experimentGates: {},
          models: [MODEL], unavailable_models: [], modelSetting: "default" } };
        break;
      case "list_sessions_request":
        resp = { type: "list_sessions_response", sessions: [{ ...SESSION }], folderKey: "k" };
        break;
      case "get_session_groups":
        resp = { type: "get_session_groups_response", groups: [] };
        break;
      case "list_remote_sessions":
        resp = { type: "list_remote_sessions_response", sessions: [] };
        break;
      case "engine_ui_state":
        resp = { available: false };
        setTimeout(() => deliver({ type: "request", channelId: msg.channelId,
          requestId: "s" + msg.requestId,
          request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response",
          messages: r.sessionId === R ? MESSAGES : [], sessionDiffs: [] };
        break;
      case "get_code_colors":
        resp = { type: "get_code_colors_response", colors: {}, boldKeywords: false,
          thumbColors: {}, ownColors: {} };
        break;
      case "new_conversation_tab":
        resp = { type: "new_conversation_tab_response" };
        break;
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
</script>
<script type="module" src="/wv/look.js${qs()}"></script>
</body></html>`;
// The bundle mode rides each file's query, so one server serves both.
let MODE_FILES = "native";
const qs = () => `?mode=${MODE_FILES}`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// Page helpers. __start is the card's Start session link, __startedText
// whether a card reads Session started, __rows and __row Session history's
// rows and the one whose text starts with a title, __said the text the
// messages container shows, __input whether the input box holds the
// keyboard, and __task the posts that matter here: the new tab requests,
// the launches, the user messages sent, the mode changes asked for, and
// the channels closed or interrupted.
const HELPERS = `(function(){
window.__start=function(){return [].slice.call(document.querySelectorAll("a")).find(function(a){return a.textContent==="Start session"})||null};
window.__rows=function(){return [].slice.call(document.querySelectorAll("button[class*=sessionItem_]")).map(function(b){return b.textContent})};
window.__row=function(t){return [].slice.call(document.querySelectorAll("button[class*=sessionItem_]")).find(function(b){return b.textContent.indexOf(t)===0})||null};
window.__startedText=function(){return [].slice.call(document.querySelectorAll("div")).some(function(d){return d.textContent==="Session started"&&!d.children.length})};
window.__input=function(){var e=document.activeElement;return document.hasFocus()&&!!e&&e.getAttribute("role")==="textbox"&&/messageInput_/.test(String(e.className))};
window.__said=function(){var m=document.querySelector("[class*=messagesContainer_]")||document.querySelector("main")||document.body;return m.textContent};
window.__task=function(){var P=window.__posts;return{
tabs:P.filter(function(m){return m.type==="request"&&m.request&&m.request.type==="new_conversation_tab"}).map(function(m){return m.request}),
launches:P.filter(function(m){return m.type==="launch_claude"}).map(function(m){return{channelId:m.channelId,resume:m.resume??null,permissionMode:m.permissionMode??null}}),
users:P.filter(function(m){return m.type==="io_message"&&m.message&&m.message.type==="user"}).map(function(m){var c=m.message.message&&m.message.message.content;return{channelId:m.channelId,text:Array.isArray(c)?c.map(function(b){return b.text||""}).join(""):String(c)}}),
modes:P.filter(function(m){return m.type==="request"&&m.request&&/permission_mode/.test(m.request.type)}).map(function(m){return{type:m.request.type,mode:m.request.mode??m.request.permissionMode??null,channelId:m.channelId??null}}),
closes:P.filter(function(m){return m.type==="close_channel"||m.type==="interrupt_claude"}).map(function(m){return{type:m.type,channelId:m.channelId??null}})}};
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
  console.log(`new look script: ${jsFile}`);
  const nativeJs = readFileSync(join(dir, jsFile), "utf8").replace(FRAG_RE, "");
  const css = readFileSync(join(dir, "newLook.css"), "utf8");
  if (!nativeJs.includes('"Start session"')) {
    console.log("no suggested tasks on this build: nothing to check");
    return true;
  }
  const patched = P.taskHereWebview(nativeJs);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds the side bar start", !!patched)) return false;
  const files = { native: nativeJs, patched };

  let sidebar = true;
  const server = createServer((req, res) => {
    const [rel, q] = req.url.split("?");
    const mode = new URLSearchParams(q ?? "").get("mode") ?? "native";
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (rel === "/wv/look.js")
      res.writeHead(200, head(TYPES[".js"])).end(files[mode]);
    else if (rel === "/wv/look.css")
      res.writeHead(200, head(TYPES[".css"])).end(css);
    else if (rel.startsWith("/wv/")) {
      let body;
      try {
        body = readFileSync(join(dir, rel.slice(4)));
      } catch {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(200, {
          "content-type": TYPES[extname(rel)] ?? "application/octet-stream",
        })
        .end(body);
    } else res.writeHead(200, head("text/html")).end(page(sidebar));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const until = async (expr, ms = 15000) => {
    for (let t = 0; t < ms; t += 100) {
      const v = await ctx.evaluate(expr);
      if (v) return v;
      await ctx.sleep(100);
    }
    return null;
  };
  const json = async (expr) =>
    JSON.parse(await ctx.evaluate(`JSON.stringify(${expr})`));
  // A real click at the center of an element the page keeps in a global.
  const click = async (expr) => {
    const c = await json(
      `(function(){var e=${expr};if(!e)return null;e.scrollIntoView({block:"center"});var b=e.getBoundingClientRect();var x=b.left+b.width/2,y=b.top+b.height/2;var hit=document.elementFromPoint(x,y);return{x:x,y:y,inside:!!hit&&(hit===e||e.contains(hit))}})()`,
    );
    if (!c || !c.inside) return false;
    for (const type of ["mousePressed", "mouseReleased"])
      await ctx.cdp("Input.dispatchMouseEvent", {
        type,
        x: c.x,
        y: c.y,
        button: "left",
        buttons: type === "mousePressed" ? 1 : 0,
        clickCount: 1,
      });
    return true;
  };
  // Boots the session in a bundle, in the side bar or an editor tab, and
  // waits for the card and for the session's mode to arrive.
  const boot = async (mode, inSidebar) => {
    MODE_FILES = mode;
    sidebar = inSidebar;
    await ctx.navigate(`${base}?mode=${mode}&sidebar=${inSidebar}`);
    await ctx.evaluate(HELPERS);
    const ready = await until(
      `!!window.__start&&!!__start()&&/zqdone/.test(__said())&&__posts.some(function(m){return m.type==="launch_claude"})`,
    );
    await ctx.sleep(800);
    return check(
      `${mode} ${inSidebar ? "side bar" : "editor tab"}: the session boots with its Start session card`,
      !!ready,
    );
  };

  const errors = [];
  try {
    // native, side bar: a new tab carrying the task.
    if (!(await boot("native", true))) return false;
    const before = await json("__task()");
    if (
      !check("native: the card's link takes a click", await click("__start()"))
    )
      return false;
    await until(`__task().tabs.length>0`, 4000);
    await ctx.sleep(600);
    const nat = await json("__task()");
    const tab = nat.tabs[0];
    const natTask =
      typeof tab?.task === "string" ? { prompt: tab.task } : (tab?.task ?? {});
    check(
      "native: Start session asks the host for a new tab carrying the task",
      nat.tabs.length === 1 && natTask.prompt === PROMPT,
      JSON.stringify(tab),
    );
    const modeCarried = natTask.permissionMode !== undefined;
    if (modeCarried)
      check(
        "native: the task carries the session's mode",
        natTask.permissionMode === MODE,
        natTask.permissionMode,
      );
    check(
      "native: the chat stays on the session, with no new launch",
      /zqdone/.test(await ctx.evaluate("__said()")) &&
        nat.launches.length === before.launches.length,
      `${nat.launches.length} launches, ${before.launches.length} before`,
    );
    errors.push(...(await json("__errors")));

    // here, side bar: the task starts in the chat.
    if (!(await boot("patched", true))) return false;
    const pre = await json("__task()");
    const oldChannel = pre.launches.find((l) => l.resume === R)?.channelId;
    if (!check("here: the card's link takes a click", await click("__start()")))
      return false;
    await until(
      `__task().users.some(function(u){return /zqtask/.test(u.text)})`,
      6000,
    );
    await ctx.sleep(800);
    const here = await json("__task()");
    check(
      "here: Start session asks the host for no tab",
      here.tabs.length === 0,
      JSON.stringify(here.tabs),
    );
    const fresh = here.launches.slice(pre.launches.length);
    const sent = here.users.filter((u) => /zqtask/.test(u.text));
    check(
      "here: a new session launches anew, with no resume",
      fresh.length === 1 && fresh[0].resume === null,
      JSON.stringify(fresh),
    );
    check(
      "here: it gets the prompt as its first message, on its own channel",
      sent.length === 1 &&
        sent[0].text === PROMPT &&
        sent[0].channelId === fresh[0]?.channelId,
      JSON.stringify(sent),
    );
    if (modeCarried) {
      const asked = here.modes
        .slice(pre.modes.length)
        .filter((m) => m.mode === MODE);
      check(
        "here: in the suggesting session's mode",
        fresh[0]?.permissionMode === MODE || asked.length > 0,
        `launch ${fresh[0]?.permissionMode}, asked ${JSON.stringify(asked)}`,
      );
    }
    const said = await ctx.evaluate("__said()");
    check(
      "here: the chat shows the new session's prompt in place of the suggesting session",
      /zqtask/.test(said) && !/zqdone/.test(said),
      said.slice(0, 160),
    );
    check(
      "here: the new session's input box holds the keyboard",
      await ctx.evaluate("__input()"),
    );
    await ctx.shot("here");
    const closes = here.closes.filter((c) => c.channelId === oldChannel);
    check(
      "kept: the suggesting session's channel is neither closed nor interrupted",
      !!oldChannel && closes.length === 0,
      `${oldChannel} ${JSON.stringify(closes)}`,
    );
    const stored = await ctx.evaluate(
      `localStorage.getItem("claude-started-suggestions")||""`,
    );
    check(
      "started: the card records the start",
      stored.split(" ").includes(TOOL),
      JSON.stringify(stored),
    );
    // Session history, opened as the side bar's title button opens it (the
    // look moves that button into VS Code's view title).
    await ctx.evaluate(
      `window.dispatchEvent(new MessageEvent("message",{data:{type:"from-extension",message:{type:"request",channelId:"",requestId:"h1",request:{type:"side_bar_button",button:"history"}}},origin:location.origin}))`,
    );
    const rows = await until(
      `(function(){var r=__rows();return r.length>1?r:null})()`,
      4000,
    );
    await ctx.shot("history");
    check(
      "kept: Session history lists the new session and the suggesting one",
      !!rows &&
        rows.length === 2 &&
        rows.filter((t) => /^Parser/.test(t)).length === 1,
      JSON.stringify(rows),
    );
    // Back on the suggesting session, its card reads as started.
    if (
      check(
        "started: the suggesting session's row takes a click",
        await click("__row('Parser')"),
      )
    ) {
      const back = await until(
        `/zqdone/.test(__said())&&__startedText()&&!__start()`,
        6000,
      );
      check(
        "started: back on the suggesting session, its card reads Session started",
        !!back,
        (await ctx.evaluate("__said()")).slice(-160),
      );
    }
    errors.push(...(await json("__errors")));

    // editor tab, patched: a new tab, as natively.
    if (!(await boot("patched", false))) return false;
    const epre = await json("__task()");
    if (
      !check("editor: the card's link takes a click", await click("__start()"))
    )
      return false;
    await until(`__task().tabs.length>0`, 4000);
    await ctx.sleep(600);
    const ed = await json("__task()");
    const etab = ed.tabs[0];
    check(
      "editor: Start session asks the host for a new tab, as natively",
      ed.tabs.length === 1 &&
        JSON.stringify(etab) === JSON.stringify(tab) &&
        ed.launches.length === epre.launches.length,
      JSON.stringify(etab),
    );
    errors.push(...(await json("__errors")));

    check("errors: nothing threw", errors.length === 0, errors.join(" | "));
  } finally {
    server.close();
  }
  return ok;
}
