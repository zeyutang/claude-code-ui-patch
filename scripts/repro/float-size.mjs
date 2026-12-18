// Scenario for scripts/cdp-driver.mjs: the buttons above the input box (the
// scroll-to-bottom button, the jump pair and the prompt history button) are
// the size of the box's send button, on the REAL webview bundle booted
// against a stub host, in each look the install ships, at the default chat
// font size and two larger ones (the new look draws its icons larger with
// chat.fontSize). The checks:
//   box     each button is the send button's square
//   icon    each button's icon is the send button's icon, at each size
//   card    over a permission card, which stands in for the box, the icons
//           keep that size
//   errors  nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/float-size.mjs 900 900
//
// The patched bundle served is the compiled patcher's own output for the live
// install (promptHistWebview with the dot and the jump pair, out/, so compile
// first), so the scenario runs exactly what an apply writes. The live bundle
// is found under ~/.vscode/extensions (newest Claude Code install) or via
// $CCUP_BUNDLE (the webview directory); the new look's script is CCUP's copy
// (ccup-new-look.js) where an apply has derived one, else index.js.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The compiled patcher. These lines read no setting while they build, so an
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

// The buttons' lines in an installed script.
const MARKERS = [
  "/*ccup:scrollDot*/",
  "/*ccup:jumpMsg*/",
  "/*ccup:promptHist*/",
];
const strip = (s) =>
  s
    .split("\n")
    .filter((l) => !MARKERS.some((m) => l.startsWith(m)))
    .join("\n");

// The chat font sizes: the default (16px icons in the new look), one a step
// up (18px), and one where the new look's icons stop growing (20px).
const SIZES = [13, 15.25, 20];
const R = "46464646-4646-4646-8646-464646464646";
const REPLIES = ["First answer.", "Second answer.", "Third answer."];

// The stub host (see the real-webview-mock notes): one session of a few
// turns, no plugins, and the channel kept for a card. Responses go out
// synchronously, or the first render races ahead of get_claude_state.
const page = (look, size) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css?look=${look}">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:${size}px;--vscode-chat-font-family:system-ui;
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
window.IS_SIDEBAR = false; window.IS_FULL_EDITOR = true; window.IS_SESSION_LIST_ONLY = false;
window.__errors = [];
// Chromium's notice for a ResizeObserver whose callback resizes what it
// watches is no exception, and the new look's boot raises it natively.
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) ||
  __errors.push(String(e.message || e.error)));
addEventListener("unhandledrejection", (e) =>
  __errors.push(String((e.reason && (e.reason.message || e.reason)) || e.reason)));
const R = "${R}", NOW = Date.now();
const REPLIES = ${JSON.stringify(REPLIES)};
const at = (i) => new Date(NOW - (REPLIES.length - i) * 60e3).toISOString();
const MESSAGES = REPLIES.flatMap((text, i) => [
  { type: "user", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i),
    message: { role: "user", content: [{ type: "text", text: "Prompt " + (i + 1) }] } },
  { type: "assistant", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i),
    message: { id: "msg_" + i, type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } },
]);
const SESSION = { id: R, summary: "Sizes", customTitle: "Sizes", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
window.deliver = deliver;
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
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
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false } };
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
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
</script>
<script type="module" src="/wv/look.js?look=${look}"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// Page helpers: the send button's square and icon, and each button's above
// the box or a card (the host it rides), as [width, height] pairs.
const HELPERS = `(function(){
var wh=function(e){var r=e.getBoundingClientRect();return[Math.round(r.width*10)/10,Math.round(r.height*10)/10]};
window.__send=function(){var b=[].slice.call(document.querySelectorAll('fieldset button[class*="sendButton_"]')).filter(function(e){return e.getBoundingClientRect().width>0})[0];
var s=b&&b.querySelector("svg");return b&&s?{box:wh(b),icon:wh(s)}:null};
window.__floats=function(host){var o={};if(!host)return o;
[].forEach.call(host.querySelectorAll(".ccup-scroll-btn,.ccup-nav-prev,.ccup-nav-next,.ccup-hist-btn"),function(b){
var s=b.querySelector("svg");if(!s||!b.getBoundingClientRect().width)return;
var k=b.className.split(" ").filter(function(c){return/^ccup-/.test(c)}).pop();o[k]={box:wh(b),icon:wh(s)}});return o};
window.__wrap=function(){var f=document.querySelector("fieldset");return f&&f.closest('[class*="inputWrapper_"]')};
window.__cardHost=function(){var c=document.querySelector('[class*="permissionRequestContainer_"]');return c&&c.parentElement};
})()`;

export async function run(ctx) {
  const dir = liveBundleDir();
  console.log(`live bundle: ${dir}`);
  const P = loadPatcher();
  const looks = existsSync(join(dir, "newLook.css")) ? ["old", "new"] : ["old"];
  const files = {};
  for (const look of looks) {
    const jsFile =
      look === "new" && existsSync(join(dir, "ccup-new-look.js"))
        ? "ccup-new-look.js"
        : "index.js";
    files[look] = {
      js: P.promptHistWebview(
        strip(readFileSync(join(dir, jsFile), "utf8")),
        true,
        true,
        look,
      ),
      css: readFileSync(
        join(dir, look === "new" ? "newLook.css" : "index.css"),
        "utf8",
      ),
    };
    console.log(`${look} look: ${jsFile}`);
  }

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  for (const look of looks)
    if (!check(`${look}: the patcher builds the three lines`, !!files[look].js))
      return false;

  const server = createServer((req, res) => {
    const [rel, qs] = req.url.split("?");
    const q = new URLSearchParams(qs ?? "");
    const look = q.get("look") ?? "old";
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (rel === "/wv/look.js")
      res.writeHead(200, head(TYPES[".js"])).end(files[look].js);
    else if (rel === "/wv/look.css")
      res.writeHead(200, head(TYPES[".css"])).end(files[look].css);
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
    } else
      res
        .writeHead(200, head("text/html"))
        .end(page(look, Number(q.get("size") ?? 13)));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const until = async (expr, ms = 10000) => {
    for (let t = 0; t < ms; t += 100) {
      const v = await ctx.evaluate(expr);
      if (v) return v;
      await ctx.sleep(100);
    }
    return null;
  };
  const json = async (expr) =>
    JSON.parse(await ctx.evaluate(`JSON.stringify(${expr})`));
  const near = (a, b) =>
    !!a && !!b && a.every((v, i) => Math.abs(v - b[i]) <= 0.5);
  const NAMES = [
    "ccup-scroll-btn",
    "ccup-nav-prev",
    "ccup-nav-next",
    "ccup-hist-btn",
  ];
  // Each button's part against the send button's, as one detail line.
  const against = (floats, send, part) => {
    const all = NAMES.every((k) => near(floats[k]?.[part], send[part]));
    const seen = NAMES.map(
      (k) => `${k.slice(5)} ${floats[k]?.[part]?.join("x") ?? "none"}`,
    ).join(", ");
    return [all, `${seen} against ${send[part].join("x")}`];
  };

  try {
    for (const look of looks)
      for (const size of SIZES) {
        const tag = `${look} at ${size}px`;
        await ctx.navigate(`${base}?look=${look}&size=${size}`);
        const up = await until(
          `!!document.querySelector('[aria-label="Message input"]')`,
        );
        const err = await ctx.evaluate(
          `document.getElementById("claude-error").textContent`,
        );
        if (!check(`${tag}: the chat boots`, !!up, err || undefined))
          return false;
        await ctx.evaluate(HELPERS);
        await until(`Object.keys(__floats(__wrap())).length===4`);
        const send = await json(`__send()`);
        if (!check(`${tag}: the send button is up`, !!send)) continue;
        const box = await json(`__floats(__wrap())`);
        check(
          `${tag} box: each button is the send button's square`,
          ...against(box, send, "box"),
        );
        check(
          `${tag} icon: each button's icon is the send button's`,
          ...against(box, send, "icon"),
        );

        await until(`!!window.__chan`);
        await ctx.evaluate(
          `deliver({type:"request",channelId:window.__chan,requestId:"card1",` +
            `request:{type:"tool_permission_request",toolName:"Bash",` +
            `inputs:{command:"ls -la /tmp",description:"List the temp directory"},suggestions:[],toolUseId:"toolu_card1"}})`,
        );
        await until(`Object.keys(__floats(__cardHost())).length===4`);
        const card = await json(`__floats(__cardHost())`);
        check(
          `${tag} card: over a card the icons keep that size`,
          ...against(card, send, "icon"),
        );
        const errors = await json(`window.__errors`);
        check(`${tag} errors: nothing threw`, errors.length === 0, errors[0]);
      }
    await ctx.shot("float-size");
  } finally {
    server.close();
  }
  return ok;
}
