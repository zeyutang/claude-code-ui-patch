// Scenario for scripts/cdp-driver.mjs: the new look's raw Markdown button, on
// the REAL webview bundle booted in that look (newLook.css, data-look="new")
// against a stub host, into a transcript of a long reply under a prompt that
// folds when pinned, a long reply that opens with a heading under a short
// prompt, a thinking block with text after it, a one-line reply, and replies
// that open with a code block and with a table. The native and patched
// bundles are measured with the same scrolls, a third with the response
// sized as the patched one at rest, and the checks assert:
//   native   no button, and the look marks the prompt pinned over a reply
//            scrolled under it and gives its turn a reach (the canary of what
//            the pin line reads)
//   gutter   patched, the button hangs in the gutter of a response only, not
//            of thinking, hidden at rest and shown on the reply's hover band,
//            on its dot's column, over the dot, clear of the text, with the
//            look's own tip naming it, and at rest in the reply's flow it
//            centers on the row's dot whatever block opens the reply, and on
//            the response's first line after a thinking fold
//   pinned   under a folded prompt and under a short one, it pins the look's
//            reach plus 6px below the top, as the look's copy button does, and
//            below the whole prompt while that prompt is open
//   raw      a click shows the source in place, the button stays at rest in
//            raw mode, and a second click renders the reply again
//   keys     keyboard focus shows it
//   sized    with the response at 1.25em of the chat (replyEm), it still
//            centers on each dot and on the first line after a thinking fold
//   errors   nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/raw-markdown-look.mjs 600 760
//
// The patched files served are the compiled patcher's own output for the live
// install (rawMdLookWebview, and replyTypeCss for the sized pass; out/, so
// compile first), so the scenario runs exactly what an apply writes and
// doubles as the drift canary. The native ones are the live ones with the
// point taken out. Every pass leaves out the live sheet's own response type
// lines, so only the sized pass sets one. The live bundle is found
// under ~/.vscode/extensions (newest Claude Code install) or via $CCUP_BUNDLE
// (the webview directory); the new look's script is CCUP's copy
// (ccup-new-look.js) where an apply has derived one, else index.js.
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

const R = "46464646-4646-4646-8646-464646464646";
const paras = (tag, n) =>
  Array.from(
    { length: n },
    (_, i) =>
      `${tag} paragraph ${i + 1}, with enough words in it to wrap onto a second line in a narrow chat panel.`,
  ).join("\n\n");
// A prompt tall enough that the look folds it to a line or two when pinned.
const LONG_PROMPT = Array.from(
  { length: 9 },
  (_, i) =>
    `Line ${i + 1} of a long prompt that wraps, and folds into its pinned line once it scrolls past the top.`,
).join("\n");
const ALPHA_SOURCE = "**alpha** reply opens with this paragraph.";
const REPLIES = [
  { prompt: LONG_PROMPT, content: `${ALPHA_SOURCE}\n\n${paras("Alpha", 24)}` },
  {
    prompt: "Short prompt two.",
    content: `# Beta heading\n\n${paras("Beta", 16)}`,
  },
  {
    prompt: "Short prompt three.",
    content: [
      {
        type: "thinking",
        thinking: `Gamma thinking, which grows no button.\n\n${paras("Think", 2)}`,
        signature: "x",
      },
      {
        type: "text",
        text: `Gamma reply after thinking.\n\n${paras("Gamma", 2)}`,
      },
    ],
  },
  { prompt: "Short prompt four.", content: "Delta one-line reply." },
  {
    prompt: "Short prompt five.",
    content:
      "```ts\nconst epsilon = 1;\nconst after = 2;\n```\n\nEpsilon after code.",
  },
  {
    prompt: "Short prompt six.",
    content: "| a | b |\n|---|---|\n| 1 | 2 |\n\nZeta after a table.",
  },
];
// What opens each reply, for the checks of where its button stands: the row's
// dot sits beside it, save after a thinking fold, which takes the dot itself.
const OPENS = ["paragraph", "heading", "thinking", "line", "code", "table"];
const LABEL = "Show raw Markdown";
const LABEL_ON = "Show rendered Markdown";
const GAP = 6; // RAWMD_GAP, the look's own --copy-top
// The response's size in the sized pass, in em of the chat's, and the lines
// that set a response's type, which the other passes go without.
const EM = 1.25;
const REPLY_LINE_RE = /\n?\/\*ccup:reply(?:Em|Family|Code)\*\/[^\n]*/g;

// The stub host: just enough of the init state for the chat to mount (see the
// real-webview-mock notes), one session with the transcript above, no
// plugins. Responses go out synchronously, or the first render races ahead of
// get_claude_state.
const page = (mode) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css?mode=${mode}">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#262626;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-widget-border:#313131;
--vscode-button-background:#0078d4;--vscode-button-foreground:#ffffff;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark" data-look="new">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script>
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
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
const MESSAGES = REPLIES.flatMap((r, i) => [
  { type: "user", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i),
    message: { role: "user", content: [{ type: "text", text: r.prompt }] } },
  { type: "assistant", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i),
    message: { id: "msg_" + i, type: "message", role: "assistant", model: "claude-fable-5",
      content: typeof r.content === "string" ? [{ type: "text", text: r.content }] : r.content,
      stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } },
]);
const SESSION = { id: R, summary: "Raw", customTitle: "Raw", lastModified: NOW,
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
<script type="module" src="/wv/look.js?mode=${mode}"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// Page helpers, installed once per boot: the chat scroller, a reply's row by
// its order, its turn's prompt, a scroll putting an element's top `at` px
// below the scroller's top, and a reply's geometry relative to the scroller:
// its own button (the one its response's host holds), the row's dot (the
// row's ::before), the text column (the host) and the middle of its first
// line, and the prompt the look marks pinned, with its turn's reach and its
// own height.
const HELPERS = (chat) => `(function(){
var SC=${JSON.stringify(`.${chat}`)},BTN=":scope>.ccup-rawmd-host>.ccup-rawmd-rail>.ccup-rawmd-btn";
window.__sc=function(){return document.querySelector(SC)};
window.__row=function(i){return document.querySelectorAll('[data-testid="assistant-message"]')[i]};
window.__hdr=function(i){return __row(i).parentElement.firstElementChild};
window.__btn=function(i){return __row(i).querySelector(BTN)};
window.__to=function(el,at){var t=__sc();t.scrollTop+=el.getBoundingClientRect().top-t.getBoundingClientRect().top-at};
window.__geom=function(i){var s=__sc().getBoundingClientRect(),row=__row(i),rr=row.getBoundingClientRect(),
b=__btn(i),br=b.getBoundingClientRect(),cs=getComputedStyle(b),d=getComputedStyle(row,"::before"),
host=row.querySelector(":scope>.ccup-rawmd-host"),hr=host.getBoundingClientRect(),
blk=host.querySelector(":scope>span>*"),bc=getComputedStyle(blk),
hit=document.elementFromPoint(br.left+br.width/2,br.top+br.height/2),
p=__sc().querySelector("[data-pinned]"),r=function(v){return Math.round(v*10)/10};
return{btn:{left:r(br.left-s.left),right:r(br.right-s.left),top:r(br.top-s.top),bottom:r(br.bottom-s.top),
cx:r(br.left+br.width/2),cy:r(br.top+br.height/2)},
dot:{cx:r(rr.left+parseFloat(d.left)+parseFloat(d.width)/2-s.left),cy:r(rr.top+parseFloat(d.top)+parseFloat(d.height)/2-s.top)},
text:r(hr.left-s.left),rowTop:r(rr.top-s.top),opacity:cs.opacity,events:cs.pointerEvents,
line:r(blk.getBoundingClientRect().top+parseFloat(bc.paddingTop)+parseFloat(bc.borderTopWidth)+parseFloat(bc.lineHeight)/2-s.top),
onTop:!!hit&&b.contains(hit),title:b.title||b.dataset.tip||"",label:b.getAttribute("aria-label"),raw:b.hasAttribute("data-ccup-raw"),
source:(host.querySelector("pre.ccup-rawmd")||{textContent:null}).textContent,
pinnedIs:p?(p===__hdr(i)?"own":"other"):"none",tall:!!p&&p.hasAttribute("data-tall"),open:!!p&&p.hasAttribute("data-open"),
reach:p?parseFloat(p.parentElement.style.getPropertyValue("--pinned-reach"))||0:null,
height:p?parseFloat(p.style.getPropertyValue("--header-height"))||0:null}};
})()`;

export async function run(ctx) {
  const dir = liveBundleDir();
  console.log(`live bundle: ${dir}`);
  if (!existsSync(join(dir, "newLook.css"))) {
    console.log("SKIP  this build ships no new look (newLook.css)");
    return true;
  }
  const P = loadPatcher();
  const jsFile = existsSync(join(dir, "ccup-new-look.js"))
    ? "ccup-new-look.js"
    : "index.js";
  // The response's own type (replyEm and its siblings) comes off, so the
  // native and patched passes run at the look's own size, and the sized pass
  // puts back the size line an apply writes.
  const live = {
    js: readFileSync(join(dir, jsFile), "utf8"),
    css: readFileSync(join(dir, "newLook.css"), "utf8").replace(
      REPLY_LINE_RE,
      "",
    ),
  };
  const native = P.rawMdLookWebview(live.js, live.css, false);
  const patched = P.rawMdLookWebview(live.js, live.css, true);
  const sized = patched && {
    js: patched.js,
    css: P.replyTypeCss(patched.css, EM, undefined),
  };
  const chat = native.js.match(
    /messagesContainer:"(messagesContainer_[-\w]+)"/,
  )?.[1];
  console.log(`new look: ${jsFile}, newLook.css`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds the point in the look", !!patched && !!chat))
    return false;
  if (
    !check(
      `the patcher sizes the response at ${EM}em with the point on`,
      !!sized?.css,
    )
  )
    return false;

  const server = createServer((req, res) => {
    const [rel, qs] = req.url.split("?");
    const mode = new URLSearchParams(qs ?? "").get("mode") ?? "native";
    const B = { patched, sized }[mode] ?? native;
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (rel === "/wv/look.js") res.writeHead(200, head(TYPES[".js"])).end(B.js);
    else if (rel === "/wv/look.css")
      res.writeHead(200, head(TYPES[".css"])).end(B.css);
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
    } else res.writeHead(200, head("text/html")).end(page(mode));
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
  const click = async (p) => {
    await mouse("mouseMoved", p);
    await ctx.sleep(150);
    await mouse("mousePressed", p, { button: "left", clickCount: 1 });
    await mouse("mouseReleased", p, { button: "left", clickCount: 1 });
    await ctx.sleep(400);
  };
  const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;
  // The pointer parked on the title bar, over no reply.
  const park = async () => {
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.sleep(350);
  };
  // A point on reply i's text, in the visible part of it.
  const onText = (i) =>
    json(`(function(){var s=__sc().getBoundingClientRect(),h=__row(${i}).querySelector(":scope>.ccup-rawmd-host").getBoundingClientRect();
      return {x:h.left+60,y:Math.max(h.top,s.top+120)+12}})()`);
  const hoverText = async (i) => {
    await mouse("mouseMoved", await onText(i));
    await ctx.sleep(350);
  };
  // Reply i's row (or its prompt) with its top `at` px below the scroller's top.
  const scrollTo = async (expr, at) => {
    await ctx.evaluate(`void __to(${expr},${at})`);
    await ctx.sleep(500);
  };
  const boot = async (mode) => {
    await ctx.navigate(`${base}?mode=${mode}`);
    const up = await until(
      `document.querySelectorAll('[data-testid="assistant-message"]').length>=${REPLIES.length}`,
    );
    if (!up) return false;
    await ctx.evaluate(HELPERS(chat));
    // the thinking block opens like a click on its summary would
    await ctx.evaluate(
      `document.querySelectorAll("details").forEach(function(d){d.open=true})`,
    );
    await ctx.sleep(600);
    return true;
  };
  const errors = async (mode) => {
    const thrown = JSON.parse(await ctx.evaluate(`JSON.stringify(__errors)`));
    const sink = await ctx.evaluate(
      `document.getElementById("claude-error").textContent`,
    );
    check(
      `${mode}: nothing threw`,
      !thrown.length && !sink,
      [...thrown, sink].filter(Boolean).join(" | ") || undefined,
    );
  };
  // Each reply scrolled into view, its button at rest in the reply's flow:
  // how far its middle stands from the row's dot, or after a thinking fold
  // from the middle of the response's first line.
  const centers = async (mode) => {
    const rows = [];
    for (let i = 0; i < REPLIES.length; i++) {
      await scrollTo(`__row(${i})`, 200);
      const g = await json(`__geom(${i})`);
      // cx and cy are the button's in the viewport, for the pointer, while
      // its edges, the dot and the line are the scroller's.
      const at = OPENS[i] === "thinking" ? g.line : g.dot.cy;
      rows.push({
        opens: OPENS[i],
        off: Math.round(((g.btn.top + g.btn.bottom) / 2 - at) * 100) / 100,
      });
    }
    const dots = rows.filter((r) => r.opens !== "thinking");
    check(
      `${mode}: at rest it centers on its row's dot, whatever opens the reply`,
      dots.every((r) => near(r.off, 0)),
      JSON.stringify(dots),
    );
    const fold = rows.filter((r) => r.opens === "thinking");
    check(
      `${mode}: after a thinking fold it centers on the response's first line`,
      fold.length > 0 && fold.every((r) => near(r.off, 0)),
      JSON.stringify(fold),
    );
  };

  try {
    // --- native ------------------------------------------------------------
    const up = await boot("native");
    if (
      !check(
        "native: the transcript renders in the new look",
        up && (await ctx.evaluate(`document.body.dataset.look`)) === "new",
      )
    )
      return false;
    check(
      "native: no raw Markdown button",
      (await ctx.evaluate(
        `document.querySelectorAll(".ccup-rawmd-btn").length`,
      )) === 0,
    );
    await park();
    await scrollTo("__row(0)", -300);
    const pin =
      await json(`(function(){var p=__sc().querySelector("[data-pinned]");
      return {own:p===__hdr(0),reach:p?parseFloat(p.parentElement.style.getPropertyValue("--pinned-reach"))||0:0}})()`);
    check(
      "native: the look marks the prompt pinned over its reply, with its turn's reach",
      pin.own && pin.reach > 0,
      JSON.stringify(pin),
    );
    await errors("native");

    // --- patched -----------------------------------------------------------
    if (
      !check(
        "patched: the transcript renders in the new look",
        await boot("patched"),
      )
    )
      return false;
    const rails =
      await json(`[...document.querySelectorAll('[data-testid="assistant-message"]')].map(function(row){
      return [...row.querySelectorAll(".ccup-rawmd-rail")].map(function(r){
        return {own:r.parentElement.parentElement===row,shown:getComputedStyle(r).display!=="none"}})})`);
    check(
      "gutter: each response's own text hangs a button, thinking none",
      rails.every((row) => row.some((r) => r.own && r.shown)) &&
        rails.flat().every((r) => r.own === r.shown) &&
        rails[2].some((r) => !r.own),
      JSON.stringify(rails),
    );
    await park();
    await scrollTo("__row(0)", 200);
    let g = await json(`__geom(0)`);
    check(
      "gutter: at rest the button is hidden and takes no clicks",
      g.opacity === "0" && g.events === "none",
      `${g.opacity} ${g.events}`,
    );
    await hoverText(0);
    g = await json(`__geom(0)`);
    check(
      "gutter: the reply's hover shows it on its dot's column, over the dot",
      g.opacity === "1" &&
        g.onTop &&
        near((g.btn.left + g.btn.right) / 2, g.dot.cx) &&
        g.dot.cy > g.btn.top &&
        g.dot.cy < g.btn.bottom,
      JSON.stringify({ btn: g.btn, dot: g.dot }),
    );
    check(
      "gutter: it keeps clear of the text",
      g.btn.right <= g.text - 2,
      `${g.btn.right} against ${g.text}`,
    );
    check(
      "gutter: it names what a click shows",
      g.title === LABEL && g.label === LABEL && !g.raw,
      `${g.title} / ${g.label}`,
    );
    await park();
    await mouse("mouseMoved", {
      x: (g.btn.right + g.text) / 2,
      y: g.btn.cy,
    });
    await ctx.sleep(350);
    check(
      "gutter: the reply's row holds it from the gutter",
      (await json(`__geom(0)`)).opacity === "1",
    );
    await mouse("mouseMoved", { x: g.btn.cx, y: g.btn.cy });
    await ctx.sleep(1000);
    const tip =
      await ctx.evaluate(`[...document.querySelectorAll('[class*="tip_"]')]
      .some(function(e){return e.textContent.trim()===${JSON.stringify(LABEL)}&&e.getBoundingClientRect().width>0})`);
    check("gutter: the look's own tip names it", tip);
    await park();
    await centers("gutter");

    await scrollTo("__row(0)", -300);
    await hoverText(0);
    g = await json(`__geom(0)`);
    check(
      "pinned: under a folded prompt it pins the look's reach plus 6px down",
      g.pinnedIs === "own" &&
        g.tall &&
        near(g.btn.top, g.reach + GAP) &&
        g.onTop &&
        g.opacity === "1",
      JSON.stringify({ top: g.btn.top, reach: g.reach, pinned: g.pinnedIs }),
    );
    await ctx.evaluate(`(function(){var h=__hdr(0),b=[...h.querySelectorAll("button")]
      .find(function(x){return /Show more/.test(x.textContent)})||h.querySelector("button");b.focus({focusVisible:true})})()`);
    await ctx.sleep(500);
    g = await json(`__geom(0)`);
    check(
      "pinned: with that prompt open it pins below the whole prompt",
      g.pinnedIs === "own" && g.open && near(g.btn.top, g.height + GAP),
      JSON.stringify({ top: g.btn.top, height: g.height, open: g.open }),
    );
    await ctx.evaluate(`document.activeElement&&document.activeElement.blur()`);
    await ctx.sleep(300);
    await scrollTo("__row(1)", -200);
    await hoverText(1);
    g = await json(`__geom(1)`);
    check(
      "pinned: under a short prompt it pins that prompt's reach plus 6px down",
      g.pinnedIs === "own" &&
        !g.tall &&
        near(g.btn.top, g.reach + GAP) &&
        g.onTop,
      JSON.stringify({ top: g.btn.top, reach: g.reach, pinned: g.pinnedIs }),
    );

    await scrollTo("__row(0)", -300);
    await hoverText(0);
    g = await json(`__geom(0)`);
    await click({ x: g.btn.cx, y: g.btn.cy });
    g = await json(`__geom(0)`);
    check(
      "raw: a click shows the reply's source in place",
      g.raw &&
        typeof g.source === "string" &&
        g.source.startsWith(ALPHA_SOURCE) &&
        g.title === LABEL_ON &&
        g.label === LABEL_ON,
      `${g.title} / ${(g.source ?? "").slice(0, 40)}`,
    );
    await park();
    g = await json(`__geom(0)`);
    check(
      "raw: at rest it stays, solid, pinned and clickable",
      g.opacity === "1" &&
        g.events === "auto" &&
        g.onTop &&
        near(g.btn.top, g.reach + GAP),
      `${g.opacity} ${g.events} ${g.btn.top}`,
    );
    await click({ x: g.btn.cx, y: g.btn.cy });
    await park();
    g = await json(`__geom(0)`);
    check(
      "raw: a second click renders the reply again",
      !g.raw && g.source === null && g.title === LABEL && g.opacity === "0",
      `${g.title} ${g.opacity}`,
    );

    // A click leaves the button focused without a visible focus, which a
    // second focus() would keep, so focus moves off it first.
    await scrollTo("__row(0)", 200);
    await ctx.evaluate(`document.activeElement&&document.activeElement.blur()`);
    await ctx.evaluate(`__btn(0).focus({focusVisible:true})`);
    await ctx.sleep(350);
    check(
      "keys: keyboard focus shows it",
      (await json(`__geom(0)`)).opacity === "1",
    );
    await ctx.evaluate(`__btn(0).blur()`);
    await errors("patched");

    // --- sized -------------------------------------------------------------
    if (
      !check(
        `sized: the transcript renders with the response at ${EM}em`,
        await boot("sized"),
      )
    )
      return false;
    const size = await ctx.evaluate(
      `getComputedStyle(__row(0).querySelector(":scope>.ccup-rawmd-host>span>p")).fontSize`,
    );
    check(
      `sized: the response's text is ${EM}em of the chat's 13px`,
      size === `${13 * EM}px`,
      size,
    );
    await park();
    await centers("sized");
    await errors("sized");
  } finally {
    server.close();
  }
  return ok;
}
