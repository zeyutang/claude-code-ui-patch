// Scenario for scripts/cdp-driver.mjs: a hover popup of the input box's
// footer (here the prompt cache indicator's, for a session idle 19 hours)
// covers the buttons above the box (the scroll-to-bottom button, the jump
// pair and the prompt history button) as every other tip does, on the REAL
// webview bundle booted against a stub host, in each look the install ships.
// Each pass runs in a panel narrow enough for the popup to reach the buttons
// (see WIDTHS). The checks:
//   popup    hovering the cold indicator opens its popup, over the buttons
//   covers   where the popup and a button overlap, the popup is on top (a hit
//            test with the popup taking the pointer) and no pixel of the
//            buttons shows through it
//   shown    the buttons stay shown under it (covered, not hidden)
//   rest     outside the popup's reach (its shadow included) nothing changes
//            visibly against the footer at its native z-index, which is also
//            the control: there the buttons paint over the popup
//   leave    once the pointer leaves, the popup closes and the footer is back
//            at its native z-index
//   errors   nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/footer-popup.mjs 420 760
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

// Each look's panel widths, tried in turn until the popup reaches the
// buttons: the old look keeps its indicator at the footer's left end (as the
// new look did on 2.1.333), where the popup reaches them only in a narrow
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
// turns, the last answered 19 hours ago, and no plugins. Responses go out
// synchronously, or the first render races ahead of get_claude_state. The
// menu background is set, since the popup is filled with it.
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
          thumbColors: {} };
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

// Page helpers. __pop is the open popup's box, and its reach, the box grown
// by its border's antialiasing and its shadow, which the popup paints over
// the buttons too. __btns is each shown button's box with its state, and
// __over each button's overlap with the popup: its center, what a hit test
// there finds while the popup takes the pointer (natively it takes none), and
// the part of it inside the popup's corners, which the popup fills. __style
// adds or drops a sheet of the page's own in <head>, where the buttons'
// observers do not look. Boxes for a capture round to whole pixels, inward
// for what must be covered and outward for what is left out.
const HELPERS = `(function(){
var rnd=function(v){return Math.round(v*10)/10};
var BTNS=".ccup-scroll-btn,.ccup-nav-prev,.ccup-nav-next,.ccup-hist-btn";
window.__ind=function(){var s=document.querySelector("[data-cache-window]");if(!s)return null;var r=s.getBoundingClientRect();
return{state:s.getAttribute("data-cache-window"),x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}};
window.__popEl=function(){return document.querySelector("[data-footer-overlay][class*=popup_]")};
var shadowReach=function(cs){var s=cs.boxShadow,m=0;if(!s||s==="none")return 0;
s.split(/,(?![^(]*\\))/).forEach(function(one){var n=(one.match(/-?[\\d.]+px/g)||[]).map(parseFloat);
if(n.length>=3)m=Math.max(m,Math.max(Math.abs(n[0]),Math.abs(n[1]))+n[2]+Math.max(n[3]||0,0))});return m};
window.__pop=function(){var p=__popEl();if(!p)return null;var r=p.getBoundingClientRect(),cs=getComputedStyle(p),g=shadowReach(cs)+2;
return{left:r.left,top:r.top,right:r.right,bottom:r.bottom,text:p.textContent,
reach:{left:Math.floor(r.left-g),top:Math.floor(r.top-g),right:Math.ceil(r.right+g),bottom:Math.ceil(r.bottom+g)}}};
window.__btns=function(){return [].slice.call(document.querySelectorAll(BTNS)).map(function(b){var r=b.getBoundingClientRect(),cs=getComputedStyle(b);
return{name:b.className.split(" ").pop(),show:b.hasAttribute("data-show"),opacity:cs.opacity,visibility:cs.visibility,
left:r.left,top:r.top,right:r.right,bottom:r.bottom}})};
window.__over=function(){var p=__popEl();if(!p)return[];var pr=p.getBoundingClientRect(),cs=getComputedStyle(p),out=[];
var k=Math.max.apply(null,["borderTopLeftRadius","borderTopRightRadius","borderBottomLeftRadius","borderBottomRightRadius"].map(function(q){return parseFloat(cs[q])||0}))+2;
p.style.pointerEvents="auto";
try{[].forEach.call(document.querySelectorAll(BTNS),function(b){if(!b.hasAttribute("data-show"))return;
var r=b.getBoundingClientRect(),l=Math.max(r.left,pr.left),t=Math.max(r.top,pr.top),rr=Math.min(r.right,pr.right),bb=Math.min(r.bottom,pr.bottom);
if(rr-l<2||bb-t<2)return;var x=(l+rr)/2,y=(t+bb)/2,h=document.elementFromPoint(x,y);
var inner={left:Math.ceil(Math.max(r.left,pr.left+k)),top:Math.ceil(Math.max(r.top,pr.top+k)),right:Math.floor(Math.min(r.right,pr.right-k)),bottom:Math.floor(Math.min(r.bottom,pr.bottom-k))};
out.push({name:b.className.split(" ").pop(),x:rnd(x),y:rnd(y),inner:inner.right-inner.left>=2&&inner.bottom-inner.top>=2?inner:null,
top_:h&&p.contains(h)?"popup":h&&(h===b||b.contains(h))?"button":h?h.tagName.toLowerCase()+"."+String(h.className).split(" ")[0]:"none"})})}
finally{p.style.pointerEvents=""}return out};
window.__footZ=function(){var p=__popEl(),f=p?p.closest("[class*=inputFooter_]"):document.querySelector("fieldset [class*=inputFooter_]");
return f?getComputedStyle(f).zIndex:null};
window.__style=function(id,css){var s=document.getElementById(id);if(css===null){if(s)s.remove();return}
if(!s){s=document.createElement("style");s.id=id;document.head.appendChild(s)}s.textContent=css};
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
  // The footer's class, the one whose rule sets its native z-index, for the
  // control. Read off the bundle's class map, as the patcher reads it.
  const footer = files.old.js.match(
    /inputFooter:"inputFooter_([-\w]+)",spacer:"spacer_\1"/,
  )?.[1];
  const nativeZ = footer
    ? readFileSync(join(dir, "index.css"), "utf8")
        .match(new RegExp(`\\.inputFooter_${footer}\\{[^}]*\\}`))?.[0]
        .match(/z-index:(\d+)/)?.[1]
    : undefined;
  if (
    !check(
      "the footer's class and native z-index are read off the bundle",
      !!footer && !!nativeZ,
      `${footer} at ${nativeZ}`,
    )
  )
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
  // The page outside the popup's reach, as the four bands around it.
  const bands = (p, vw, vh) => {
    const a = p.reach;
    return [
      { left: 0, top: 0, right: vw, bottom: a.top },
      { left: 0, top: a.bottom, right: vw, bottom: vh },
      { left: 0, top: a.top, right: a.left, bottom: a.bottom },
      { left: a.right, top: a.top, right: vw, bottom: a.bottom },
    ];
  };
  // Each overlap's part inside the popup's corners.
  const inner = (over) => over.map((o) => o.inner).filter(Boolean);
  const grabAll = async (boxes) => {
    const out = [];
    for (const b of boxes) out.push(await grab(b));
    return out;
  };
  // Two captures of one box against each other, decoded on a canvas in the
  // page: how many pixels differ, and by how much at most in any channel.
  const pxDiff = async (a, b) => {
    if (a === b) return { n: 0, max: 0 };
    const r = await ctx.cdp("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression:
        `Promise.all(${JSON.stringify([a, b])}.map(function(s){return new Promise(function(res,rej){` +
        `var im=new Image();im.onload=function(){var c=document.createElement("canvas");c.width=im.width;c.height=im.height;` +
        `var g=c.getContext("2d");g.drawImage(im,0,0);res(g.getImageData(0,0,c.width,c.height).data)};` +
        `im.onerror=rej;im.src="data:image/png;base64,"+s})})).then(function(d){var A=d[0],B=d[1],n=0,m=0;` +
        `if(A.length!==B.length)return{n:-1,max:255};for(var i=0;i<A.length;i+=4){` +
        `var x=Math.max(Math.abs(A[i]-B[i]),Math.abs(A[i+1]-B[i+1]),Math.abs(A[i+2]-B[i+2]));if(x){n++;if(x>m)m=x}}` +
        `return{n:n,max:m}})`,
    });
    return r.result.value;
  };
  // A difference no eye tells apart: a dimmed button composited in another
  // order next to the lifted footer blends a level or three off.
  const FAINT = 4;
  const HIDE_BTNS =
    ".ccup-scroll-btn,.ccup-nav-btn,.ccup-hist-btn{visibility:hidden!important}";
  const NATIVE_Z = `.inputFooter_${footer}{z-index:${nativeZ}!important}`;
  const settle = () => ctx.sleep(300);

  // The look booted at a panel width, the cold indicator hovered and its
  // popup open: what the checks start from, or what went wrong.
  const open = async (look, vw, vh) => {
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
    if (!up)
      return {
        fail: "the chat boots",
        detail: await ctx.evaluate(
          `document.getElementById("claude-error").textContent`,
        ),
      };
    await ctx.evaluate(HELPERS);
    await until(
      `document.querySelectorAll(".ccup-hist-btn[data-show],.ccup-nav-prev[data-show]").length===2`,
    );
    // No caret blinking through the captures.
    await ctx.evaluate(`document.activeElement&&document.activeElement.blur()`);
    await settle();
    const ind = await json(`__ind()`);
    if (ind?.state !== "cold")
      return { fail: "the indicator reads cold", detail: JSON.stringify(ind) };
    const before = await json(`__btns()`);
    await move(ind.x, ind.y);
    await until(`!!__popEl()`, 3000);
    // The popup's fade-in.
    await ctx.sleep(400);
    const pop = await json(`__pop()`);
    if (!pop) return { fail: "hovering it opens its popup" };
    return { before, pop, over: await json(`__over()`) };
  };

  try {
    for (const look of looks) {
      const tag = look;
      const vh = 760;
      // The first width at which the popup reaches the buttons, since where
      // the footer keeps the indicator varies by look and release.
      let vw, got;
      for (vw of WIDTHS[look]) {
        got = await open(look, vw, vh);
        if (got.fail || got.over.length) break;
      }
      if (got.fail) {
        check(`${tag} popup: ${got.fail}`, false, got.detail);
        continue;
      }
      const { before, pop, over } = got;
      check(
        `${tag} popup: hovering the cold indicator opens its popup`,
        true,
        pop.text,
      );
      if (
        !check(
          `${tag} popup: the popup overlaps the buttons`,
          over.length > 0,
          `${over.map((o) => o.name).join(", ") || "none"} at ${vw}px`,
        )
      )
        continue;
      await ctx.shot(`footer-popup-${look}`);
      check(
        `${tag} covers: where they overlap, the popup is on top`,
        over.every((o) => o.top_ === "popup"),
        over.map((o) => `${o.name} ${o.top_}`).join(", "),
      );
      // The overlaps with the buttons in and out: no pixel differs where the
      // popup covers them.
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
        `${tag} shown: the footer stands above the buttons while it holds the popup`,
        Number(await json(`__footZ()`)) > 22,
        await json(`__footZ()`),
      );

      // The footer at its native z-index: the page outside the popup's reach
      // looks the same, and the buttons paint over the popup (the control).
      const lifted = await grabAll(bands(pop, vw, vh));
      await ctx.evaluate(
        `__style("ccup-test-native",${JSON.stringify(NATIVE_Z)})`,
      );
      await settle();
      const native = await grabAll(bands(pop, vw, vh));
      const nativeOver = await json(`__over()`);
      const nShown = await grabAll(inner(nativeOver));
      await ctx.evaluate(
        `__style("ccup-test-hide",${JSON.stringify(HIDE_BTNS)})`,
      );
      await settle();
      const nHidden = await grabAll(inner(nativeOver));
      await ctx.evaluate(`__style("ccup-test-hide",null)`);
      await ctx.evaluate(`__style("ccup-test-native",null)`);
      await settle();
      const rest = [];
      for (let i = 0; i < lifted.length; i++)
        rest.push(await pxDiff(lifted[i], native[i]));
      check(
        `${tag} rest: nothing outside the popup changes`,
        rest.every((d) => d.n >= 0 && d.max <= FAINT),
        rest.map((d) => (d.n ? `${d.n} px by ${d.max}` : "same")).join(", "),
      );
      const ctl = [];
      for (let i = 0; i < nShown.length; i++)
        ctl.push(await pxDiff(nShown[i], nHidden[i]));
      check(
        `${tag} rest: at the native z-index the buttons paint over the popup (control)`,
        nativeOver.length > 0 &&
          nativeOver.every((o) => o.top_ === "button") &&
          ctl.some((d) => d.max > FAINT),
        nativeOver.map((o) => `${o.name} ${o.top_}`).join(", ") +
          `; pixels ${ctl.map((d) => (d.n ? `${d.n} by ${d.max}` : "same")).join(", ")}`,
      );

      // Away from the indicator: the popup closes and the footer drops back.
      await move(Math.round(vw / 2), 40);
      await until(`!__popEl()`, 3000);
      await settle();
      check(
        `${tag} leave: the popup closes and the footer is back at ${nativeZ}`,
        !(await json(`!!__popEl()`)) && (await json(`__footZ()`)) === nativeZ,
        await json(`__footZ()`),
      );
      const errors = await json(`window.__errors`);
      check(`${tag} errors: nothing threw`, errors.length === 0, errors[0]);
    }
  } finally {
    server.close();
  }
  return ok;
}
