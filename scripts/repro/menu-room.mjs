// Scenario for scripts/cdp-driver.mjs: the menus the input box opens keep the
// room Claude Code gives them while the buttons above the box are on (the
// scroll-to-bottom button, the jump pair and the prompt history button), on
// the REAL webview bundle booted against a stub host, in each look the
// install ships. Claude Code sizes those menus by the room above the box,
// measured from the box's offsetParent and that one's own, so the buttons'
// host must not become the box's offsetParent. The checks:
//   room     patched, the add menu, the slash command menu, the mode menu
//            and the model menu open to the height and place they have
//            natively, and the box keeps its native offsetParent
//   buttons  the buttons and the history list stand where a positioned host
//            put them (the same bundle with the host made the containing
//            block), above the box, above a permission card, and on the new
//            look's start screen, where the mascot's perch heads the stack
//   errors   nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/menu-room.mjs 900 900
//
// The patched bundle served is the compiled patcher's own output for the live
// install (promptHistWebview with the dot and the jump pair, out/, so compile
// first), so the scenario runs exactly what an apply writes. The native
// bundle is the live one with those three lines stripped. The live bundle is
// found under ~/.vscode/extensions (newest Claude Code install) or via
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

const R = "46464646-4646-4646-8646-464646464646";
const REPLIES = ["First answer.", "Second answer.", "Third answer."];

// The stub host (see the real-webview-mock notes): one session of a few turns
// unless ?s=none boots the start screen, no plugins, the look's code colors
// left to the page, and the channel kept for a card. Responses go out
// synchronously, or the first render races ahead of get_claude_state.
const page = (
  look,
  mode,
  session,
) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css?look=${look}&mode=${mode}">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#262626;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-widget-border:#313131;
--vscode-button-background:#0078d4;--vscode-button-foreground:#ffffff;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${look === "new" ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}'${session ? ` data-initial-session="${R}"` : ""}></div>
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
const SESSION = { id: R, summary: "Menus", customTitle: "Menus", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
window.deliver = deliver;
// A model's name and description as the host lists them, which the new
// look's model menu reads (2.1.339 on).
const MODEL = { value: "default", label: "Default", displayName: "Default",
  description: "Use the default model", resolvedModel: "claude-fable-5",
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
        resp = { type: "list_sessions_response", sessions: ${session ? "[{ ...SESSION }]" : "[]"}, folderKey: "k" };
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
<script type="module" src="/wv/look.js?look=${look}&mode=${mode}"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// Page helpers: the box, its wrapper, an open menu's box, and the boxes of
// the buttons and the history list relative to the host they ride (the box's
// wrapper, or a card's).
const HELPERS = `(function(){
window.__fs=function(){return document.querySelector("fieldset")};
window.__wrap=function(){var f=__fs();return f&&f.closest('[class*="inputWrapper_"]')};
window.__menu=function(){var ms=[].slice.call(document.querySelectorAll('[class*="menuPopup_"]')).filter(function(e){return e.getBoundingClientRect().height>0});
if(!ms.length)return null;var m=ms[0],r=m.getBoundingClientRect();
return{h:Math.round(r.height*10)/10,top:Math.round(r.top*10)/10,scrolls:m.scrollHeight-m.clientHeight>1}};
window.__floats=function(host){var h=host||__wrap(),o={};if(!h)return o;var hr=h.getBoundingClientRect();
[].forEach.call(h.querySelectorAll(".ccup-scroll-btn,.ccup-nav-prev,.ccup-nav-next,.ccup-hist-btn,.ccup-hist-pane"),function(b){
var r=b.getBoundingClientRect();if(!r.width)return;var k=b.className.split(" ").filter(function(c){return/^ccup-/.test(c)}).pop();
o[k]=[Math.round((r.left-hr.left)*10)/10,Math.round((r.top-hr.top)*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10]});return o};
window.__cardHost=function(){var c=document.querySelector('[class*="permissionRequestContainer_"]');return c&&c.parentElement};
})()`;

export async function run(ctx) {
  const dir = liveBundleDir();
  console.log(`live bundle: ${dir}`);
  const P = loadPatcher();
  const hasNew = existsSync(join(dir, "newLook.css"));
  const looks = hasNew ? ["old", "new"] : ["old"];
  const files = {};
  for (const look of looks) {
    const jsFile =
      look === "new" && existsSync(join(dir, "ccup-new-look.js"))
        ? "ccup-new-look.js"
        : "index.js";
    const js = strip(readFileSync(join(dir, jsFile), "utf8"));
    const patched = P.promptHistWebview(js, true, true, look);
    // The same bundle with the host the containing block, as it was before
    // the buttons counted their insets from its anchor.
    const wrap = js.match(/inputWrapper:"(inputWrapper_[-\w]+)"/)?.[1];
    files[look] = {
      jsFile,
      css: readFileSync(
        join(dir, look === "new" ? "newLook.css" : "index.css"),
        "utf8",
      ),
      native: js,
      patched,
      positioned:
        patched && wrap
          ? `${patched}\n;document.head.appendChild(Object.assign(document.createElement("style"),{textContent:".${wrap}{position:relative!important}"}));`
          : null,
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
    if (
      !check(
        `${look}: the patcher builds the three lines`,
        !!files[look].positioned,
      )
    )
      return false;

  const server = createServer((req, res) => {
    const [rel, qs] = req.url.split("?");
    const q = new URLSearchParams(qs ?? "");
    const look = q.get("look") ?? "old";
    const mode = q.get("mode") ?? "native";
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (rel === "/wv/look.js")
      res.writeHead(200, head(TYPES[".js"])).end(files[look][mode]);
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
        .end(page(look, mode, q.get("s") !== "none"));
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
  const mouse = (type, p, extra = {}) =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type,
      x: p.x,
      y: p.y,
      button: "none",
      ...extra,
    });
  // A click on a control once it takes the pointer (the mode button stands
  // under its container until the session's mode is known).
  const click = async (sel) => {
    const at =
      `(function(){var b=document.querySelector(${JSON.stringify(sel)});if(!b)return null;` +
      `var r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;` +
      `return b.contains(document.elementFromPoint(x,y))?{x:x,y:y}:null})()`;
    if (!(await until(`!!${at}`, 8000))) return false;
    const p = await json(at);
    await mouse("mouseMoved", p);
    await mouse("mousePressed", p, { button: "left", clickCount: 1 });
    await mouse("mouseReleased", p, { button: "left", clickCount: 1 });
    return true;
  };
  const key = async (k, code, vk) => {
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key: k,
      code,
      windowsVirtualKeyCode: vk,
    });
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: k,
      code,
      windowsVirtualKeyCode: vk,
    });
  };
  const boot = async (look, mode, session = true) => {
    await ctx.navigate(
      `${base}?look=${look}&mode=${mode}${session ? "" : "&s=none"}`,
    );
    const up = await until(
      `!!document.querySelector('[aria-label="Message input"]')`,
    );
    if (!up) return false;
    await ctx.evaluate(HELPERS);
    await ctx.sleep(600);
    return true;
  };
  // Each menu the box opens, opened and closed in turn.
  const OPENERS = {
    mode: async () => click('button[title*="Click to change"]'),
    model: async () => click('button[aria-haspopup="listbox"]'),
    add: async () => click('button[title="Add"]'),
    slash: async () => {
      await ctx.evaluate(
        `document.querySelector('[aria-label="Message input"]').focus()`,
      );
      await ctx.sleep(150);
      await ctx.insertText("/");
      return true;
    },
  };
  const menus = async () => {
    const out = {};
    for (const [name, open] of Object.entries(OPENERS)) {
      await mouse("mouseMoved", { x: 2, y: 2 });
      if (!(await open())) {
        out[name] = null;
        continue;
      }
      await ctx.sleep(500);
      out[name] = await json(`__menu()`);
      if (name === "slash") await key("Backspace", "Backspace", 8);
      await key("Escape", "Escape", 27);
      await ctx.sleep(300);
    }
    return out;
  };

  try {
    for (const look of looks) {
      // Room: native against patched.
      const seen = {};
      for (const mode of ["native", "patched"]) {
        const up = await boot(look, mode);
        const err = await ctx.evaluate(
          `document.getElementById("claude-error").textContent`,
        );
        if (!check(`${look} ${mode}: the chat boots`, up, err || undefined))
          return false;
        seen[mode] = {
          menus: await menus(),
          parent: await ctx.evaluate(`(__fs().offsetParent||{}).className||""`),
          wrapPos: await ctx.evaluate(`getComputedStyle(__wrap()).position`),
          floats: await json(`__floats()`),
          errors: await json(`window.__errors`),
        };
      }
      const n = seen.native;
      const p = seen.patched;
      check(
        `${look} room: the box keeps its native offsetParent, the wrapper unpositioned`,
        p.parent === n.parent && p.wrapPos === n.wrapPos,
        `${p.parent.split(" ")[0]} ${p.wrapPos} against native ${n.parent.split(" ")[0]} ${n.wrapPos}`,
      );
      check(
        `${look} room: the buttons are up`,
        Object.keys(p.floats).length === 4,
        Object.keys(p.floats).join(" "),
      );
      for (const name of Object.keys(OPENERS)) {
        const a = n.menus[name];
        const b = p.menus[name];
        if (!a) {
          console.log(`  ${look}: no ${name} menu natively, skipped`);
          continue;
        }
        check(
          `${look} room: the ${name} menu opens as it does natively`,
          !!b &&
            Math.abs(a.h - b.h) <= 1 &&
            Math.abs(a.top - b.top) <= 1 &&
            a.scrolls === b.scrolls,
          b
            ? `${b.h}px at ${b.top}, scrolls ${b.scrolls}, against native ${a.h}px at ${a.top}, scrolls ${a.scrolls}`
            : "did not open",
        );
      }

      // Buttons: anchored against positioned, above the box, the list open,
      // above a card, and on the start screen.
      const places = {};
      for (const mode of ["patched", "positioned"]) {
        await boot(look, mode);
        const box = await json(`__floats()`);
        await click(".ccup-hist-btn");
        await ctx.sleep(400);
        const list = (await json(`__floats()`))["ccup-hist-pane"] ?? null;
        await key("Escape", "Escape", 27);
        await ctx.sleep(300);
        await until(`!!window.__chan`);
        await ctx.evaluate(
          `deliver({type:"request",channelId:window.__chan,requestId:"card1",` +
            `request:{type:"tool_permission_request",toolName:"Bash",` +
            `inputs:{command:"ls -la /tmp",description:"List the temp directory"},suggestions:[],toolUseId:"toolu_card1"}})`,
        );
        await until(
          `!!document.querySelector('[class*="permissionRequestContainer_"]')`,
        );
        await ctx.sleep(900);
        const card = await json(`__floats(__cardHost())`);
        let start = null;
        if (look === "new") {
          await boot(look, mode, false);
          start = await json(`__floats()`);
        }
        places[mode] = {
          box,
          list,
          card,
          start,
          errors: await json(`window.__errors`),
        };
      }
      const same = (a, b) =>
        !!a &&
        !!b &&
        Object.keys(a).length > 0 &&
        Object.keys(a).length === Object.keys(b).length &&
        Object.keys(a).every(
          (k) => b[k] && a[k].every((v, i) => Math.abs(v - b[k][i]) <= 0.5),
        );
      const A = places.patched;
      const B = places.positioned;
      check(
        `${look} buttons: above the box, where a positioned host put them`,
        same(A.box, B.box),
        JSON.stringify(A.box),
      );
      check(
        `${look} buttons: the history list, where a positioned host put it`,
        !!A.list &&
          !!B.list &&
          A.list.every((v, i) => Math.abs(v - B.list[i]) <= 0.5),
        `${JSON.stringify(A.list)} against ${JSON.stringify(B.list)}`,
      );
      check(
        `${look} buttons: above a card, where a positioned host put them`,
        same(A.card, B.card),
        JSON.stringify(A.card),
      );
      if (look === "new")
        check(
          `${look} buttons: on the start screen, where a positioned host put them`,
          same(A.start, B.start),
          `${JSON.stringify(A.start)} against ${JSON.stringify(B.start)}`,
        );
      const errors = [...n.errors, ...p.errors, ...A.errors, ...B.errors];
      check(`${look} errors: nothing threw`, errors.length === 0, errors[0]);
    }
    await ctx.shot("menu-room");
  } finally {
    server.close();
  }
  return ok;
}
