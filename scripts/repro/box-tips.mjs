// Scenario for scripts/cdp-driver.mjs: the input box's own tips cover the
// buttons above the box (the scroll-to-bottom button, the jump pair and the
// prompt history button) as every other tip does, on the REAL webview bundle
// booted against a stub host, in each look the install ships. The tips are
// the prompt cache indicator's hover popup in the footer, for a session idle
// 19 hours, and the microphone's tooltip, with microphone access off; the
// footer holds both in the new look, and the old look keeps the microphone in
// a wrapper of its own. Each tip runs in a panel narrow enough for it to
// reach the buttons (see WIDTHS). The checks, for each tip:
//   tip      hovering its control opens it, over the buttons
//   covers   where the tip and a button overlap, the tip is on top (a hit
//            test with the tip taking the pointer) and no pixel of the
//            buttons shows through it
//   shown    the buttons stay shown under it (covered, not hidden), and the
//            box the tip stacks in stands above them
//   rest     outside the tip's reach (its shadow included) nothing changes
//            visibly against that box at its native z-index, which is also
//            the control: there the buttons paint over the tip
//   leave    once the pointer leaves, the tip closes
//   errors   nothing threw
// and for each look:
//   still    with no tip open, nothing changes visibly against both boxes at
//            their native z-index
//   sweep    hovering each control of the box in turn, whatever opens over
//            the buttons covers them, the two tips among them, so a tip a
//            release adds where the buttons would paint over it shows up
//
//   node scripts/cdp-driver.mjs scripts/repro/box-tips.mjs 420 760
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

// The tips: the control a pointer opens each with, and the tip itself.
const TIPS = [
  {
    name: "cache",
    control: "[data-cache-window]",
    tip: "[data-footer-overlay][class*=popup_]",
  },
  {
    name: "mic",
    control: "button[class*=micButton_]",
    tip: "[class*=micTooltip_]",
  },
];
// Each look's panel widths, tried in turn until a tip reaches the buttons:
// the old look keeps its cache indicator at the footer's left end (as the
// new look did on 2.1.333), where its popup reaches them only in a narrow
// panel.
const WIDTHS = { old: [300], new: [420, 300] };
const R = "46464646-4646-4646-8646-464646464646";
const REPLIES = [
  "First answer.",
  "Second answer.",
  "Third answer.",
  "Fourth answer.",
];
// How long the session has sat idle, past the cache's hour, and what its
// last reply read from and wrote to the cache (626k tokens to re-cache).
const IDLE_MS = (19 * 60 + 9) * 60e3;
const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 600000,
  cache_creation_input_tokens: 26000,
  cache_creation: { ephemeral_1h_input_tokens: 26000 },
};

// The stub host (see the real-webview-mock notes): one session of a few
// turns, the last answered 19 hours ago, no plugins, and dictation on with
// microphone access off. Responses go out synchronously, or the first render
// races ahead of get_claude_state. The menu background is set, since the
// tips are filled with it.
const page = (look) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css?look=${look}">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-widget-border:#313131;
--vscode-menu-background:#1f1f1f;--vscode-button-background:#0078d4;
--vscode-button-foreground:#ffffff;color-scheme:dark}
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
const at = (i) => new Date(NOW - ${IDLE_MS} - (REPLIES.length - i) * 60e3).toISOString();
const MESSAGES = REPLIES.flatMap((text, i) => [
  { type: "user", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i),
    message: { role: "user", content: [{ type: "text", text: "Prompt " + (i + 1) }] } },
  { type: "assistant", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i + 1),
    message: { id: "msg_" + i, type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text: text + " " + "More of the answer. ".repeat(40) }],
      stop_reason: "end_turn", usage: ${JSON.stringify(USAGE)} } },
]);
const SESSION = { id: R, summary: "Idle", customTitle: "Idle", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: true,
          speechToTextMicDenied: true, platform: "macos" } };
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

// Page helpers, each taking a tip's selector. __tipEl is the tip while it
// shows (the microphone's stays mounted, hidden), __tip its box and its
// reach, the box grown by its border's antialiasing and its shadow, which the
// tip paints over the buttons too. __box is the box the tip stacks in, the
// nearest ancestor whose z-index applies (positioned, or a flex or grid
// item): the footer, or the microphone's wrapper. __btns is each shown
// button's box with its state, and __over each button's overlap with the
// tip: its center, what a hit test there finds while the tip takes the
// pointer (natively it takes none), and the part of it inside the tip's
// corners, which the tip fills. __style adds or drops a sheet of the page's
// own in <head>, where the buttons' observers do not look. Boxes for a
// capture round to whole pixels, inward for what must be covered and outward
// for what is left out.
// For the sweep, __controls lists every control of the composer a pointer
// can rest on, one per spot, __mark notes what already shows over the
// buttons, and __opened what shows there now and did not before, each with
// what a hit test finds on top where it overlaps each button (it taking the
// pointer for the test).
const HELPERS = `(function(){
var rnd=function(v){return Math.round(v*10)/10};
var BTNS=".ccup-scroll-btn,.ccup-nav-prev,.ccup-nav-next,.ccup-hist-btn";
var shows=function(e){return e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getBoundingClientRect().width>0};
window.__control=function(sel){var s=[].slice.call(document.querySelectorAll(sel)).filter(shows)[0];if(!s)return null;var r=s.getBoundingClientRect();
return{x:r.left+r.width/2,y:r.top+r.height/2,state:s.getAttribute("data-cache-window")}};
window.__tipEl=function(sel){return [].slice.call(document.querySelectorAll(sel)).filter(function(e){return shows(e)&&getComputedStyle(e).opacity==="1"})[0]||null};
var shadowReach=function(cs){var s=cs.boxShadow,m=0;if(!s||s==="none")return 0;
s.split(/,(?![^(]*\\))/).forEach(function(one){var n=(one.match(/-?[\\d.]+px/g)||[]).map(parseFloat);
if(n.length>=3)m=Math.max(m,Math.max(Math.abs(n[0]),Math.abs(n[1]))+n[2]+Math.max(n[3]||0,0))});return m};
window.__tip=function(sel){var p=__tipEl(sel);if(!p)return null;var r=p.getBoundingClientRect(),cs=getComputedStyle(p),g=shadowReach(cs)+2;
return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,text:p.textContent,
reach:{left:Math.floor(r.left-g),top:Math.floor(r.top-g),right:Math.ceil(r.right+g),bottom:Math.ceil(r.bottom+g)}}};
window.__box=function(sel){var p=__tipEl(sel);for(var a=p&&p.parentElement;a;a=a.parentElement){var cs=getComputedStyle(a),
item=!!a.parentElement&&/flex|grid/.test(getComputedStyle(a.parentElement).display);
if(cs.zIndex!=="auto"&&(cs.position!=="static"||item))return{z:cs.zIndex,cls:[].filter.call(a.classList,function(c){return /^(inputFooter|micButtonWrapper)_/.test(c)})[0]||a.className}}return null};
window.__btns=function(){return [].slice.call(document.querySelectorAll(BTNS)).map(function(b){var r=b.getBoundingClientRect(),cs=getComputedStyle(b);
return{name:b.className.split(" ").pop(),show:b.hasAttribute("data-show"),opacity:cs.opacity,visibility:cs.visibility,
left:r.left,top:r.top,right:r.right,bottom:r.bottom}})};
window.__over=function(sel){var p=__tipEl(sel);if(!p)return[];var pr=p.getBoundingClientRect(),cs=getComputedStyle(p),out=[];
var k=Math.max.apply(null,["borderTopLeftRadius","borderTopRightRadius","borderBottomLeftRadius","borderBottomRightRadius"].map(function(q){return parseFloat(cs[q])||0}))+2;
var pe=p.style.getPropertyValue("pointer-events");p.style.setProperty("pointer-events","auto","important");
try{[].forEach.call(document.querySelectorAll(BTNS),function(b){if(!b.hasAttribute("data-show"))return;
var r=b.getBoundingClientRect(),l=Math.max(r.left,pr.left),t=Math.max(r.top,pr.top),rr=Math.min(r.right,pr.right),bb=Math.min(r.bottom,pr.bottom);
if(rr-l<2||bb-t<2)return;var x=(l+rr)/2,y=(t+bb)/2,h=document.elementFromPoint(x,y);
var inner={left:Math.ceil(Math.max(r.left,pr.left+k)),top:Math.ceil(Math.max(r.top,pr.top+k)),right:Math.floor(Math.min(r.right,pr.right-k)),bottom:Math.floor(Math.min(r.bottom,pr.bottom-k))};
out.push({name:b.className.split(" ").pop(),x:rnd(x),y:rnd(y),inner:inner.right-inner.left>=2&&inner.bottom-inner.top>=2?inner:null,
top_:h&&p.contains(h)?"tip":h&&(h===b||b.contains(h))?"button":h?h.tagName.toLowerCase()+"."+String(h.className).split(" ")[0]:"none"})})}
finally{if(pe)p.style.setProperty("pointer-events",pe);else p.style.removeProperty("pointer-events")}return out};
window.__style=function(id,css){var s=document.getElementById(id);if(css===null){if(s)s.remove();return}
if(!s){s=document.createElement("style");s.id=id;document.head.appendChild(s)}s.textContent=css};
window.__controls=function(){var st=document.querySelector("[class*=stack_]")||document.querySelector("fieldset");if(!st)return[];
var seen={},out=[];[].forEach.call(st.querySelectorAll("button,[role=button],[title],[aria-label],[data-cache-window],[tabindex],a,label,[class*=micButtonWrapper_]"),function(e){
if(e.closest(BTNS)||e.closest(".ccup-hist-pane"))return;var r=e.getBoundingClientRect();if(r.width<6||r.height<6||!shows(e))return;
var x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2),k=x+","+y;if(seen[k])return;seen[k]=1;
var h=document.elementFromPoint(x,y);if(!h||!st.contains(h))return;
out.push({x:x,y:y,name:e.getAttribute("aria-label")||e.title||String(e.className).split(" ")[0]})});return out};
var overBtns=function(){var u=null;[].forEach.call(document.querySelectorAll(BTNS),function(b){if(!b.hasAttribute("data-show"))return;var r=b.getBoundingClientRect();
u=u?{l:Math.min(u.l,r.left),t:Math.min(u.t,r.top),r:Math.max(u.r,r.right),b:Math.max(u.b,r.bottom)}:{l:r.left,t:r.top,r:r.right,b:r.bottom}});if(!u)return[];
return [].filter.call(document.querySelectorAll("body *"),function(e){if(e.closest(BTNS)||e.closest(".ccup-hover-tip"))return false;var r=e.getBoundingClientRect();
return r.width>0&&r.height>0&&r.right>u.l&&r.left<u.r&&r.bottom>u.t&&r.top<u.b&&shows(e)&&getComputedStyle(e).opacity!=="0"})};
var marked=[];window.__mark=function(){marked=overBtns()};
window.__opened=function(){var fresh=overBtns().filter(function(e){return marked.indexOf(e)<0}),
outer=fresh.filter(function(e){return !fresh.some(function(o){return o!==e&&o.contains(e)})});
return outer.map(function(e){var r=e.getBoundingClientRect(),on=[],pe=e.style.getPropertyValue("pointer-events");e.style.setProperty("pointer-events","auto","important");
[].forEach.call(document.querySelectorAll(BTNS),function(b){if(!b.hasAttribute("data-show"))return;
var q=b.getBoundingClientRect(),l=Math.max(q.left,r.left),t=Math.max(q.top,r.top),rr=Math.min(q.right,r.right),bb=Math.min(q.bottom,r.bottom);
if(rr-l<2||bb-t<2)return;var h=document.elementFromPoint((l+rr)/2,(t+bb)/2);on.push(h&&e.contains(h)?"tip":h&&(h===b||b.contains(h))?"button":"other")});
if(pe)e.style.setProperty("pointer-events",pe);else e.style.removeProperty("pointer-events");
return{cls:String(e.className).split(" ")[0]||e.tagName.toLowerCase(),text:(e.textContent||"").replace(/\\s+/g," ").trim().slice(0,32),on:on}})
.filter(function(o){return o.on.length})};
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
  // Each box's class and its native z-index, read off the bundle's class maps
  // and stylesheet as the patcher reads them, for the control.
  const sheet = readFileSync(join(dir, "index.css"), "utf8");
  const nativeZ = (cls) =>
    sheet
      .match(new RegExp(`\\.${cls}\\{[^}]*\\}`))?.[0]
      .match(/z-index:(\d+)/)?.[1];
  const footer = files.old.js.match(
    /inputFooter:"inputFooter_([-\w]+)",spacer:"spacer_\1"/,
  )?.[1];
  const input = files.old.js.match(/messageInput:"messageInput_([-\w]+)"/)?.[1];
  const BOXES = {
    [`inputFooter_${footer}`]: nativeZ(`inputFooter_${footer}`),
    [`micButtonWrapper_${input}`]: nativeZ(`micButtonWrapper_${input}`),
  };
  if (
    !check(
      "each box's class and native z-index are read off the bundle",
      !!footer && !!input && Object.values(BOXES).every(Boolean),
      JSON.stringify(BOXES),
    )
  )
    return false;
  const native = (cls) =>
    (cls ? [cls] : Object.keys(BOXES))
      .map((c) => `.${c}{z-index:${BOXES[c]}!important}`)
      .join("");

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
    } else res.writeHead(200, head("text/html")).end(page(look));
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
  const move = (x, y) =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x,
      y,
      button: "none",
      buttons: 0,
    });
  // A capture of one box of the page (whole pixels), as base64 PNG bytes,
  // which match only where every pixel does.
  const grab = async (b) => {
    const w = b.right - b.left;
    const h = b.bottom - b.top;
    if (w < 1 || h < 1) return "";
    const r = await ctx.cdp("Page.captureScreenshot", {
      format: "png",
      clip: { x: b.left, y: b.top, width: w, height: h, scale: 1 },
    });
    return r.data;
  };
  // The page outside the tip's reach, as the four bands around it.
  const bands = (p, vw, vh) => {
    const a = p.reach;
    return [
      { left: 0, top: 0, right: vw, bottom: a.top },
      { left: 0, top: a.bottom, right: vw, bottom: vh },
      { left: 0, top: a.top, right: a.left, bottom: a.bottom },
      { left: a.right, top: a.top, right: vw, bottom: a.bottom },
    ];
  };
  // Each overlap's part inside the tip's corners.
  const inner = (over) => over.map((o) => o.inner).filter(Boolean);
  const grabAll = async (boxes) => {
    const out = [];
    for (const b of boxes) out.push(await grab(b));
    return out;
  };
  // A difference no eye tells apart: a translucent control (a dimmed button,
  // the disabled send button) composited in another order next to a lifted
  // box blends a few levels off, on a handful of edge pixels at most.
  const FAINT = 4;
  const SPECKS = 16;
  const STARK = 32;
  // Two captures of one box against each other, decoded on a canvas in the
  // page: how many pixels differ, how many by more than FAINT, and by how
  // much at most in any channel.
  const pxDiff = async (a, b) => {
    if (a === b) return { n: 0, over: 0, max: 0 };
    const r = await ctx.cdp("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression:
        `Promise.all(${JSON.stringify([a, b])}.map(function(s){return new Promise(function(res,rej){` +
        `var im=new Image();im.onload=function(){var c=document.createElement("canvas");c.width=im.width;c.height=im.height;` +
        `var g=c.getContext("2d");g.drawImage(im,0,0);res(g.getImageData(0,0,c.width,c.height).data)};` +
        `im.onerror=rej;im.src="data:image/png;base64,"+s})})).then(function(d){var A=d[0],B=d[1],n=0,o=0,m=0;` +
        `if(A.length!==B.length)return{n:-1,over:-1,max:255};for(var i=0;i<A.length;i+=4){` +
        `var x=Math.max(Math.abs(A[i]-B[i]),Math.abs(A[i+1]-B[i+1]),Math.abs(A[i+2]-B[i+2]));if(x){n++;if(x>${FAINT})o++;if(x>m)m=x}}` +
        `return{n:n,over:o,max:m}})`,
    });
    return r.result.value;
  };
  const pxDiffs = async (as, bs) => {
    const out = [];
    for (let i = 0; i < as.length; i++) out.push(await pxDiff(as[i], bs[i]));
    return out;
  };
  // A change an eye can tell: more than a handful of pixels past FAINT, or
  // any pixel far off.
  const seen = (d) => d.n < 0 || d.over > SPECKS || d.max > STARK;
  const said = (ds) =>
    ds
      .map((d) =>
        d.n ? `${d.n} px, ${d.over} past ${FAINT}, by ${d.max}` : "same",
      )
      .join("; ");
  const HIDE_BTNS =
    ".ccup-scroll-btn,.ccup-nav-btn,.ccup-hist-btn{visibility:hidden!important}";
  const settle = () => ctx.sleep(300);
  const away = (vw) => move(Math.round(vw / 2), 40);

  // The look booted at a panel width, with the buttons up, the footer done
  // filling in (its mode control shows about 3 s in, with no CLI to name the
  // mode) and no focus in the box (no caret blinking through the captures).
  const boot = async (look, vw, vh) => {
    await ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width: vw,
      height: vh,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await ctx.navigate(`${base}?look=${look}`);
    const up = await until(
      `!!document.querySelector('[aria-label="Message input"]')`,
    );
    if (!up) return false;
    await ctx.evaluate(HELPERS);
    await until(
      `document.querySelectorAll(".ccup-hist-btn[data-show],.ccup-nav-prev[data-show]").length===2`,
    );
    await until(
      `[].every.call(document.querySelectorAll("fieldset button"),function(b){return getComputedStyle(b).visibility!=="hidden"})`,
    );
    await ctx.evaluate(`document.activeElement&&document.activeElement.blur()`);
    await settle();
    return true;
  };
  // A tip opened by hovering its control: what the checks start from, or
  // what went wrong.
  const open = async (look, vw, vh, t) => {
    if (!(await boot(look, vw, vh)))
      return {
        fail: "the chat boots",
        detail: await ctx.evaluate(
          `document.getElementById("claude-error").textContent`,
        ),
      };
    const c = await json(`__control(${JSON.stringify(t.control)})`);
    if (!c || (t.name === "cache" && c.state !== "cold"))
      return { fail: "its control shows", detail: JSON.stringify(c) };
    const before = await json(`__btns()`);
    await move(c.x, c.y);
    await until(`!!__tipEl(${JSON.stringify(t.tip)})`, 3000);
    // The tip's delay and fade-in.
    await ctx.sleep(600);
    const pop = await json(`__tip(${JSON.stringify(t.tip)})`);
    if (!pop) return { fail: "hovering its control opens it" };
    return {
      before,
      pop,
      over: await json(`__over(${JSON.stringify(t.tip)})`),
      box: await json(`__box(${JSON.stringify(t.tip)})`),
    };
  };

  try {
    for (const look of looks) {
      const vh = 760;
      // With no tip open, the boxes' lift changes nothing.
      {
        const vw = WIDTHS[look][0];
        if (!check(`${look}: the chat boots`, await boot(look, vw, vh)))
          continue;
        await away(vw);
        await settle();
        const all = [{ left: 0, top: 0, right: vw, bottom: vh }];
        const lifted = await grabAll(all);
        await ctx.evaluate(
          `__style("ccup-test-native",${JSON.stringify(native())})`,
        );
        await settle();
        const flat = await grabAll(all);
        await ctx.evaluate(`__style("ccup-test-native",null)`);
        const ds = await pxDiffs(lifted, flat);
        check(
          `${look} still: with no tip open nothing changes against both boxes at their native z-index`,
          !ds.some(seen),
          said(ds),
        );
      }
      for (const t of TIPS) {
        const tag = `${look} ${t.name}`;
        // The first width at which the tip reaches the buttons, since where
        // the footer keeps its controls varies by look and release.
        let vw, got;
        for (vw of WIDTHS[look]) {
          got = await open(look, vw, vh, t);
          if (got.fail || got.over.length) break;
        }
        if (got.fail) {
          check(`${tag} tip: ${got.fail}`, false, got.detail);
          continue;
        }
        const { before, pop, over, box } = got;
        check(`${tag} tip: hovering its control opens it`, true, pop.text);
        if (
          !check(
            `${tag} tip: it overlaps the buttons`,
            over.length > 0,
            `${over.map((o) => o.name).join(", ") || "none"} at ${vw}px`,
          )
        )
          continue;
        await ctx.shot(`box-tips-${look}-${t.name}`);
        check(
          `${tag} covers: where they overlap, the tip is on top`,
          over.every((o) => o.top_ === "tip"),
          over.map((o) => `${o.name} ${o.top_}`).join(", "),
        );
        // The overlaps with the buttons in and out: no pixel differs where the
        // tip covers them.
        const boxes = inner(over);
        const shown = await grabAll(boxes);
        await ctx.evaluate(
          `__style("ccup-test-hide",${JSON.stringify(HIDE_BTNS)})`,
        );
        await settle();
        const hidden = await grabAll(boxes);
        await ctx.evaluate(`__style("ccup-test-hide",null)`);
        await settle();
        check(
          `${tag} covers: no pixel of the buttons shows through`,
          boxes.length > 0 && shown.every((s, i) => s === hidden[i]),
          over
            .filter((o) => o.inner)
            .map(
              (o, i) =>
                `${o.name} ${shown[i] === hidden[i] ? "same" : "differs"}`,
            )
            .join(", ") || "no overlap inside the corners",
        );
        const during = await json(`__btns()`);
        check(
          `${tag} shown: the buttons stay shown under it`,
          during.length === before.length &&
            during.every(
              (b, i) =>
                b.show &&
                b.visibility === "visible" &&
                b.opacity === before[i].opacity,
            ),
          during
            .map((b) => `${b.name} ${b.show ? "shown" : "hidden"} ${b.opacity}`)
            .join(", "),
        );
        check(
          `${tag} shown: the box it stacks in stands above the buttons`,
          !!box && box.cls in BOXES && Number(box.z) > 22,
          box && `${box.cls} at ${box.z}`,
        );

        // The box at its native z-index: the page outside the tip's reach
        // looks the same, and the buttons paint over the tip (the control).
        const lifted = await grabAll(bands(pop, vw, vh));
        await ctx.evaluate(
          `__style("ccup-test-native",${JSON.stringify(native(box?.cls))})`,
        );
        await settle();
        const flat = await grabAll(bands(pop, vw, vh));
        const nativeOver = await json(`__over(${JSON.stringify(t.tip)})`);
        const nShown = await grabAll(inner(nativeOver));
        await ctx.evaluate(
          `__style("ccup-test-hide",${JSON.stringify(HIDE_BTNS)})`,
        );
        await settle();
        const nHidden = await grabAll(inner(nativeOver));
        await ctx.evaluate(`__style("ccup-test-hide",null)`);
        await ctx.evaluate(`__style("ccup-test-native",null)`);
        await settle();
        const rest = await pxDiffs(lifted, flat);
        check(
          `${tag} rest: nothing outside the tip changes`,
          !rest.some(seen),
          said(rest),
        );
        const ctl = await pxDiffs(nShown, nHidden);
        check(
          `${tag} rest: at the box's native z-index the buttons paint over the tip (control)`,
          nativeOver.length > 0 &&
            nativeOver.every((o) => o.top_ === "button") &&
            ctl.some(seen),
          nativeOver.map((o) => `${o.name} ${o.top_}`).join(", ") +
            `; pixels ${said(ctl)}`,
        );

        // Away from the control: the tip closes.
        await away(vw);
        await until(`!__tipEl(${JSON.stringify(t.tip)})`, 3000);
        check(
          `${tag} leave: the tip closes`,
          !(await json(`!!__tipEl(${JSON.stringify(t.tip)})`)),
        );
        const errors = await json(`window.__errors`);
        check(`${tag} errors: nothing threw`, errors.length === 0, errors[0]);
      }

      // Every control of the box hovered in turn, in the narrowest panel:
      // whatever opens over the buttons covers them, the two tips above
      // among them, so a tip a release adds where the buttons would paint
      // over it shows up here.
      {
        const vw = WIDTHS[look][WIDTHS[look].length - 1];
        if (!(await boot(look, vw, vh))) continue;
        const found = [];
        for (const c of await json(`__controls()`)) {
          await away(vw);
          await settle();
          await ctx.evaluate(`__mark()`);
          await move(c.x, c.y);
          await ctx.sleep(900);
          for (const o of await json(`__opened()`))
            found.push({ ...o, control: c.name });
        }
        await away(vw);
        const under = found.filter((o) => o.on.includes("button"));
        const known = TIPS.every((t) =>
          found.some((o) => o.cls.startsWith(t.tip.match(/(\w+_)\]$/)[1])),
        );
        check(
          `${look} sweep: whatever a control of the box opens over the buttons covers them`,
          known && under.length === 0,
          found
            .map((o) => `${o.control} > ${o.cls} "${o.text}" ${o.on.join("/")}`)
            .join("; ")
            .slice(0, 900),
        );
      }
    }
  } finally {
    server.close();
  }
  return ok;
}
