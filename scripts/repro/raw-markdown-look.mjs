// Scenario for scripts/cdp-driver.mjs: the new look's raw Markdown button, on
// the REAL webview bundle booted in that look (newLook.css, data-look="new")
// against a stub host, into a transcript of a long reply under a prompt that
// folds when pinned, a long reply that opens with a heading under a short
// prompt, a thinking block with text after it, a one-line reply, replies
// that open with a code block and with a table, and two long replies after
// thinking, one under a prompt that folds and one under a short prompt. From
// Claude Code 2.1.339 a reply of text alone is drawn without a dot (its row
// marked data-says), so there the replies after thinking take the gutter's
// checks and the others the action row's. The native and patched bundles are
// measured with the same scrolls, a third with the response sized as the
// patched one at rest, a fourth with the swap broken on purpose, and the
// checks assert:
//   native   no button, and the look marks the prompt pinned over a reply
//            scrolled under it and gives its turn a reach (the canary of what
//            the pin line reads)
//   gutter   patched, the button hangs in the gutter of a response only, not
//            of thinking, hidden at rest and shown on the reply's hover band,
//            on its dot's column, over the dot (on its first line after a
//            thinking fold), clear of the text, with the look's own tip
//            naming it, and at rest in the reply's flow it centers on the
//            row's dot whatever block opens the reply, and on the response's
//            first line after a thinking fold
//   act      (2.1.339 on) a reply drawn without a dot hangs no button in the
//            gutter and holds one in its action row instead, right after the
//            bookmark button, at that row's button size, its icon centered
//            in it and level with the row's other icons, hidden at rest with
//            the row's other buttons and shown with them (at rest on the
//            last reply, on hover elsewhere), with the look's tip naming it;
//            a click shows the source in place of the rendered reply and
//            keeps the row's buttons shown, a second renders the reply
//            again, and keys reach it
//   hold     (2.1.339 on) a click through the action row, by pointer or by
//            key, leaves that row where it stood in the chat's view, the
//            source opening upward from it, in each direction and at the
//            chat's end; for a second a change in the reply above the row
//            leaves it there too, and after that second, or once a wheel
//            has moved the chat, the change moves it
//   pinned   under a folded prompt and under a short one, it pins the look's
//            reach plus 6px below the top, as the look's copy button does, and
//            below the whole prompt while that prompt is open
//   raw      a click shows the source in place of the rendered reply, none of
//            which stays beside it, in a code block's code font and size,
//            the button stays at rest in raw mode, and a second click
//            renders the reply again
//   keys     keyboard focus shows it
//   sized    with the response at 1.25em of the chat (replyEm) and code at
//            0.95em (replyCode), it still centers on each dot and on the
//            first line after a thinking fold, and the source takes the code
//            size a code block takes
//   check    the button looks at its own work a second after a press that
//            shows a source, and not at rest or after the press back. A
//            source in its reply's place gets no other look. With the source
//            put beside the reply, as 2.1.347 left it, the look finds every
//            kind of reply, and a second one a second later reports a reply
//            still there ("beside"), once for the page, and none whose
//            source is gone by then
//   errors   nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/raw-markdown-look.mjs 600 760
//
// The patched files served are the compiled patcher's own output for the live
// install (rawMdLookWebview, with faultPageWebview for the reports, and
// replyTypeCss for the sized pass; out/, so compile first), so the scenario
// runs exactly what an apply writes and doubles as the drift canary. The
// native ones are the live ones with the point taken out. Every pass leaves
// out the live sheet's own response type lines, so only the sized pass sets
// them. The live bundle is found under ~/.vscode/extensions (newest Claude
// Code install) or via $CCUP_BUNDLE (the webview directory); the new look's
// script is CCUP's copy (ccup-new-look.js) where an apply has derived one,
// else index.js.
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
const ETA_SOURCE = "**eta** reply after thinking opens with this paragraph.";
const think = (tag) => ({
  type: "thinking",
  thinking: `${tag} thinking, which grows no button.\n\n${paras("Think", 2)}`,
  signature: "x",
});
const text = (t) => ({ type: "text", text: t });
// Each reply with what opens it, for the checks of where its button stands:
// the row's dot sits beside it, save after a thinking fold, which takes the
// dot itself. The first two keep a dot on a build that draws a reply of text
// alone without one, so the gutter's checks run on them there.
const REPLIES = [
  {
    key: "eta",
    opens: "thinking",
    prompt: LONG_PROMPT.replace(/Line/g, "Row"),
    content: [think("Eta"), text(`${ETA_SOURCE}\n\n${paras("Eta", 24)}`)],
  },
  {
    key: "theta",
    opens: "thinking",
    prompt: "Short prompt zero.",
    content: [
      think("Theta"),
      text(`Theta reply after thinking.\n\n${paras("Theta", 16)}`),
    ],
  },
  {
    key: "alpha",
    opens: "paragraph",
    prompt: LONG_PROMPT,
    content: `${ALPHA_SOURCE}\n\n${paras("Alpha", 24)}`,
  },
  {
    key: "beta",
    opens: "heading",
    prompt: "Short prompt two.",
    content: `# Beta heading\n\n${paras("Beta", 16)}`,
  },
  {
    key: "gamma",
    opens: "thinking",
    prompt: "Short prompt three.",
    content: [
      think("Gamma"),
      text(`Gamma reply after thinking.\n\n${paras("Gamma", 2)}`),
    ],
  },
  {
    key: "delta",
    opens: "line",
    prompt: "Short prompt four.",
    content: "Delta one-line reply.",
  },
  {
    key: "epsilon",
    opens: "code",
    prompt: "Short prompt five.",
    content:
      "```ts\nconst epsilon = 1;\nconst after = 2;\n```\n\nEpsilon after code.",
  },
  {
    key: "zeta",
    opens: "table",
    prompt: "Short prompt six.",
    content: "| a | b |\n|---|---|\n| 1 | 2 |\n\nZeta after a table.",
  },
];
const IX = Object.fromEntries(REPLIES.map((r, i) => [r.key, i]));
const OPENS = REPLIES.map((r) => r.opens);
const LABEL = "Show raw Markdown";
const LABEL_ON = "Show rendered Markdown";
const GAP = 6; // RAWMD_GAP, the look's own --copy-top
// The response's size and its code's in the sized pass, in em of the chat's,
// and the lines that set a response's type, which the other passes go
// without.
const EM = 1.25;
const CODE_EM = 0.95;
const REPLY_LINE_RE = /\n?\/\*ccup:reply(?:Em|Family|Code)\*\/[^\n]*/g;
// The swap's fragment, `<raw>?<source>:` ahead of the child it stands in for.
const PRE_RE = /(\/\*ccup:rawMdPre\*\/[^;]*?):(\/\*ccup:rawMdEnd\*\/)/;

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
// What the patches report, and how many looks at their own work they have
// set, each a timer that asks whether the work went wrong.
window.__faults = []; window.__looks = 0;
const timer = window.setTimeout;
window.setTimeout = (f, ...rest) => {
  if (String(f).includes("wrong()")) window.__looks++;
  return timer(f, ...rest);
};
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
    if (msg && msg.type === "ccup_fault") __faults.push(msg);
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
// own height, and how many of a reply's rendered blocks show text beside its
// source.
const HELPERS = (chat) => `(function(){
var SC=${JSON.stringify(`.${chat}`)},BTN=":scope>.ccup-rawmd-host>.ccup-rawmd-rail>.ccup-rawmd-btn";
window.__sc=function(){return document.querySelector(SC)};
window.__row=function(i){return document.querySelectorAll('[data-testid="assistant-message"]')[i]};
window.__hdr=function(i){return __row(i).parentElement.firstElementChild};
window.__btn=function(i){return __row(i).querySelector(BTN)};
window.__to=function(el,at){var t=__sc();t.scrollTop+=el.getBoundingClientRect().top-t.getBoundingClientRect().top-at};
window.__rendered=function(host){return[].filter.call(host.querySelector(":scope>span").children,function(e){return!e.matches("pre.ccup-rawmd")&&e.textContent.trim()!==""}).length};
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
says:row.hasAttribute("data-says"),
source:(host.querySelector("pre.ccup-rawmd")||{textContent:null}).textContent,
rendered:__rendered(host),
pinnedIs:p?(p===__hdr(i)?"own":"other"):"none",tall:!!p&&p.hasAttribute("data-tall"),open:!!p&&p.hasAttribute("data-open"),
reach:p?parseFloat(p.parentElement.style.getPropertyValue("--pinned-reach"))||0:null,
height:p?parseFloat(p.style.getPropertyValue("--header-height"))||0:null}};
window.__act=function(i){return __row(i).querySelector(":scope>[data-message-actions]>.ccup-rawmd-act")};
window.__icon=function(b){var s=b.querySelector("svg"),sr=s&&s.getBoundingClientRect(),r=function(v){return Math.round(v*10)/10};
return sr&&{cx:r(sr.left+sr.width/2),cy:r(sr.top+sr.height/2)}};
window.__actGeom=function(i){var row=__row(i),a=__act(i),r=function(v){return Math.round(v*10)/10};
if(!a)return null;var ar=a.getBoundingClientRect(),prev=a.previousElementSibling,pr=prev&&prev.getBoundingClientRect(),
first=a.parentElement.firstElementChild,fr=first.getBoundingClientRect(),cs=getComputedStyle(a),fs=getComputedStyle(first),
hit=document.elementFromPoint(ar.left+ar.width/2,ar.top+ar.height/2),host=row.querySelector(":scope>.ccup-rawmd-host");
return{act:{left:r(ar.left),right:r(ar.right),top:r(ar.top),bottom:r(ar.bottom),w:r(ar.width),h:r(ar.height),cx:r(ar.left+ar.width/2),cy:r(ar.top+ar.height/2)},
icon:__icon(a),
prev:pr&&{right:r(pr.right),top:r(pr.top),bottom:r(pr.bottom),label:prev.getAttribute("aria-label")||prev.title||"",native:!prev.classList.contains("ccup-rawmd-act")&&/copyResponseButton_/.test(prev.className)},
first:{w:r(fr.width),h:r(fr.height),opacity:fs.opacity,cls:first.className,icon:__icon(first),has:[...a.classList].filter(function(c){return c!=="ccup-rawmd-act"}).every(function(c){return first.classList.contains(c)})},
display:cs.display,opacity:cs.opacity,cls:a.className,onTop:!!hit&&a.contains(hit),
title:a.title||a.dataset.tip||"",label:a.getAttribute("aria-label"),raw:a.hasAttribute("data-ccup-raw"),
rails:[...row.querySelectorAll(":scope>.ccup-rawmd-host>.ccup-rawmd-rail")].map(function(x){return getComputedStyle(x).display}),
source:(host&&host.querySelector("pre.ccup-rawmd")||{textContent:null}).textContent,
rendered:host?__rendered(host):null,
src:(function(p){var pr=p&&p.getBoundingClientRect();return pr&&{top:r(pr.top),bottom:r(pr.bottom)}})(host&&host.querySelector("pre.ccup-rawmd")),
view:(function(s){return{top:r(s.getBoundingClientRect().top),end:r(s.scrollHeight-s.scrollTop-s.clientHeight)}})(__sc()),
height:r(row.getBoundingClientRect().height)}};
// The action row's button of reply i, pressed by script, and its top against
// the chat's after two frames, so after the frame that shows the change. With
// px, the source's end grows by px after wait ms and that frame is read too
// (an end below the anchor scroll anchoring keeps, so only the hold can keep
// the row in place), then shrinks back. Resolves with the tops before the
// press (y0), after it (y1), after the growth (y2) and after the shrink (y3),
// and how long after the press the growth came.
window.__holdProbe=function(i,px,wait){var a=__act(i),s=__sc(),
at=function(){return Math.round((a.getBoundingClientRect().top-s.getBoundingClientRect().top)*10)/10},
two=function(f){requestAnimationFrame(function(){requestAnimationFrame(f)})};
return new Promise(function(done){var y0=at(),t0=window.__pressAt=performance.now();a.click();two(function(){var y1=at();
if(!px)return done({y0:y0,y1:y1});setTimeout(function(){
var p=__row(i).querySelector(":scope>.ccup-rawmd-host pre.ccup-rawmd"),dt=Math.round(performance.now()-t0);
if(p)p.style.paddingBottom=px+"px";two(function(){var y2=at();if(p)p.style.paddingBottom="";
two(function(){done({y0:y0,y1:y1,y2:y2,y3:at(),dt:dt,pre:!!p})})})},wait)})})};
// Reply i's source grown at its end by px (0 takes it back): the top of its
// action row's button against the chat's before (y0) and two frames after
// (y), and how long after the last press by __holdProbe the growth came.
window.__grow=function(i,px){var a=__act(i),s=__sc(),p=__row(i).querySelector(":scope>.ccup-rawmd-host pre.ccup-rawmd"),
at=function(){return Math.round((a.getBoundingClientRect().top-s.getBoundingClientRect().top)*10)/10},y0=at(),
dt=Math.round(performance.now()-(window.__pressAt||0));
if(p)p.style.paddingBottom=px?px+"px":"";return new Promise(function(done){requestAnimationFrame(function(){requestAnimationFrame(function(){
done({pre:!!p,y0:y0,y:at(),dt:dt})})})})};
window.__code=function(i,j){var f=function(el){var cs=el&&getComputedStyle(el);return cs&&{size:cs.fontSize,family:cs.fontFamily}};
return{raw:f(__row(i).querySelector(":scope>.ccup-rawmd-host pre.ccup-rawmd>code")),
block:f(__row(j).querySelector(":scope>.ccup-rawmd-host pre:not(.ccup-rawmd)>code"))}};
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
  if (patched) patched.js = P.faultPageWebview(patched.js, "new");
  const sized = patched && {
    js: patched.js,
    css: P.replyTypeCss(patched.css, EM, undefined, CODE_EM),
  };
  // The swap broken: the source beside the child that renders the reply.
  const beside = patched?.js && {
    js: patched.js.replace(PRE_RE, (_, pre, end) => `${pre}:null,${end}`),
    css: patched.css,
  };
  const chat = native.js.match(
    /messagesContainer:"(messagesContainer_[-\w]+)"/,
  )?.[1];
  console.log(`new look: ${jsFile}, newLook.css`);
  // A build drawing a reply of text alone without a dot (2.1.339 on) keeps
  // the gutter's button for the replies after thinking, so the gutter's
  // checks take those, and its action row's checks the others.
  const says = native.js.includes('"data-says"');
  const FOLD = says ? IX.eta : IX.alpha; // a long reply under a prompt that folds
  const SHORT = says ? IX.theta : IX.beta; // a long reply under a short prompt
  const FOLD_SOURCE = says ? ETA_SOURCE : ALPHA_SOURCE;
  const OPEN = OPENS[FOLD];
  if (says)
    console.log(
      "this build draws a reply of text alone without a dot: the gutter's checks run on the replies after thinking",
    );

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
      "the patcher builds the reports, and the swap breaks for the check's pass",
      !!patched.js && beside.js !== patched.js,
    )
  )
    return false;
  if (
    !check(
      `the patcher sizes the response at ${EM}em and its code at ${CODE_EM}em with the point on`,
      !!sized?.css,
    )
  )
    return false;

  const server = createServer((req, res) => {
    const [rel, qs] = req.url.split("?");
    const mode = new URLSearchParams(qs ?? "").get("mode") ?? "native";
    const B = { patched, sized, beside }[mode] ?? native;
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
  // A page promise, awaited, read back as JSON.
  const settled = async (expr) => {
    const r = await ctx.cdp("Runtime.evaluate", {
      expression: `Promise.resolve(${expr}).then(JSON.stringify)`,
      awaitPromise: true,
      returnByValue: true,
    });
    return JSON.parse(r.result.value);
  };
  // Enter, pressed and released on whatever holds focus.
  const enter = async () => {
    const ev = {
      key: "Enter",
      code: "Enter",
      windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13,
    };
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: "keyDown",
      ...ev,
      text: "\r",
    });
    await ctx.cdp("Input.dispatchKeyEvent", { type: "keyUp", ...ev });
    await ctx.sleep(400);
  };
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
  // What a sound page's own checks made of the pass's presses, past the last
  // look one of them could still have coming.
  const quiet = async (mode) => {
    await ctx.sleep(2200);
    const [looks, faults] = await json(`[__looks, __faults]`);
    check(
      `${mode}: the button finds its own work right, and reports nothing`,
      looks > 0 && !faults.length,
      `${looks} looks, ${JSON.stringify(faults)}`,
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
      if (g.says) continue; // no dot, and its button in the action row
      // cx and cy are the button's in the viewport, for the pointer, while
      // its edges, the dot and the line are the scroller's.
      const at = OPENS[i] === "thinking" ? g.line : g.dot.cy;
      rows.push({
        opens: OPENS[i],
        off: Math.round(((g.btn.top + g.btn.bottom) / 2 - at) * 100) / 100,
      });
    }
    const dots = rows.filter((r) => r.opens !== "thinking");
    if (!says || dots.length)
      check(
        `${mode}: at rest it centers on its row's dot, whatever opens the reply`,
        dots.length > 0 && dots.every((r) => near(r.off, 0)),
        JSON.stringify(dots),
      );
    const fold = rows.filter((r) => r.opens === "thinking");
    check(
      `${mode}: after a thinking fold it centers on the response's first line`,
      fold.length > 0 && fold.every((r) => near(r.off, 0)),
      JSON.stringify(fold),
    );
  };
  // Reply i's source, shown, against the code block the epsilon reply opens
  // with: the same family and size, and that size `px`.
  const codeLike = async (mode, i, px) => {
    const c = await json(`__code(${i},${IX.epsilon})`);
    check(
      `${mode}: the source takes a code block's code font and size (${Math.round(px * 1000) / 1000}px)`,
      !!c.raw &&
        !!c.block &&
        c.raw.size === c.block.size &&
        c.raw.family === c.block.family &&
        near(parseFloat(c.raw.size), px, 0.01),
      JSON.stringify(c),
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
    await scrollTo(`__row(${FOLD})`, -300);
    const pin =
      await json(`(function(){var p=__sc().querySelector("[data-pinned]");
      return {own:p===__hdr(${FOLD}),reach:p?parseFloat(p.parentElement.style.getPropertyValue("--pinned-reach"))||0:0}})()`);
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
        return {own:r.parentElement.parentElement===row,says:row.hasAttribute("data-says"),shown:getComputedStyle(r).display!=="none"}})})`);
    check(
      says
        ? "gutter: each response's own text hangs a button but one drawn without a dot, thinking none"
        : "gutter: each response's own text hangs a button, thinking none",
      rails.every((row) => row.some((r) => r.own && (r.says || r.shown))) &&
        rails.flat().every((r) => r.shown === (r.own && !r.says)) &&
        rails[IX.gamma].some((r) => !r.own) &&
        rails.some((row) => row.some((r) => r.shown)),
      JSON.stringify(rails),
    );
    await park();
    await scrollTo(`__row(${FOLD})`, 200);
    let g = await json(`__geom(${FOLD})`);
    check(
      "gutter: at rest the button is hidden and takes no clicks",
      g.opacity === "0" && g.events === "none",
      `${g.opacity} ${g.events}`,
    );
    await hoverText(FOLD);
    g = await json(`__geom(${FOLD})`);
    // After a thinking fold the dot stays at the fold, and the button takes
    // the response's first line.
    const mid = OPEN === "thinking" ? g.line : g.dot.cy;
    check(
      OPEN === "thinking"
        ? "gutter: the reply's hover shows it on its dot's column, over the first line"
        : "gutter: the reply's hover shows it on its dot's column, over the dot",
      g.opacity === "1" &&
        g.onTop &&
        near((g.btn.left + g.btn.right) / 2, g.dot.cx) &&
        mid > g.btn.top &&
        mid < g.btn.bottom,
      JSON.stringify({ btn: g.btn, dot: g.dot, line: g.line }),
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
      (await json(`__geom(${FOLD})`)).opacity === "1",
    );
    await mouse("mouseMoved", { x: g.btn.cx, y: g.btn.cy });
    await ctx.sleep(1000);
    const tip =
      await ctx.evaluate(`[...document.querySelectorAll('[class*="tip_"]')]
      .some(function(e){return e.textContent.trim()===${JSON.stringify(LABEL)}&&e.getBoundingClientRect().width>0})`);
    check("gutter: the look's own tip names it", tip);
    await park();
    await centers("gutter");

    await scrollTo(`__row(${FOLD})`, -300);
    await hoverText(FOLD);
    g = await json(`__geom(${FOLD})`);
    check(
      "pinned: under a folded prompt it pins the look's reach plus 6px down",
      g.pinnedIs === "own" &&
        g.tall &&
        near(g.btn.top, g.reach + GAP) &&
        g.onTop &&
        g.opacity === "1",
      JSON.stringify({ top: g.btn.top, reach: g.reach, pinned: g.pinnedIs }),
    );
    await ctx.evaluate(`(function(){var h=__hdr(${FOLD}),b=[...h.querySelectorAll("button")]
      .find(function(x){return /Show more/.test(x.textContent)})||h.querySelector("button");b.focus({focusVisible:true})})()`);
    await ctx.sleep(500);
    g = await json(`__geom(${FOLD})`);
    check(
      "pinned: with that prompt open it pins below the whole prompt",
      g.pinnedIs === "own" && g.open && near(g.btn.top, g.height + GAP),
      JSON.stringify({ top: g.btn.top, height: g.height, open: g.open }),
    );
    await ctx.evaluate(`document.activeElement&&document.activeElement.blur()`);
    await ctx.sleep(300);
    await scrollTo(`__row(${SHORT})`, -200);
    await hoverText(SHORT);
    g = await json(`__geom(${SHORT})`);
    check(
      "pinned: under a short prompt it pins that prompt's reach plus 6px down",
      g.pinnedIs === "own" &&
        !g.tall &&
        near(g.btn.top, g.reach + GAP) &&
        g.onTop,
      JSON.stringify({ top: g.btn.top, reach: g.reach, pinned: g.pinnedIs }),
    );

    await scrollTo(`__row(${FOLD})`, -300);
    await hoverText(FOLD);
    g = await json(`__geom(${FOLD})`);
    await click({ x: g.btn.cx, y: g.btn.cy });
    g = await json(`__geom(${FOLD})`);
    check(
      "raw: a click shows the reply's source in place of the rendered reply",
      g.raw &&
        typeof g.source === "string" &&
        g.source.startsWith(FOLD_SOURCE) &&
        g.rendered === 0 &&
        g.title === LABEL_ON &&
        g.label === LABEL_ON,
      `${g.title} / ${(g.source ?? "").slice(0, 40)} / ${g.rendered} rendered`,
    );
    // The look's own code size, .9em of the chat's 13px.
    await codeLike("raw", FOLD, 13 * 0.9);
    await park();
    g = await json(`__geom(${FOLD})`);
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
    g = await json(`__geom(${FOLD})`);
    check(
      "raw: a second click renders the reply again",
      !g.raw &&
        g.source === null &&
        g.rendered > 0 &&
        g.title === LABEL &&
        g.opacity === "0",
      `${g.title} ${g.opacity} ${g.rendered}`,
    );

    // A click leaves the button focused without a visible focus, which a
    // second focus() would keep, so focus moves off it first.
    await scrollTo(`__row(${FOLD})`, 200);
    await ctx.evaluate(`document.activeElement&&document.activeElement.blur()`);
    await ctx.evaluate(`__btn(${FOLD}).focus({focusVisible:true})`);
    await ctx.sleep(350);
    check(
      "keys: keyboard focus shows it",
      (await json(`__geom(${FOLD})`)).opacity === "1",
    );
    await ctx.evaluate(`__btn(${FOLD}).blur()`);

    // --- the action row's button (a reply drawn without a dot) -------------
    if (says) {
      const SAYS = REPLIES.map((r, i) => i).filter(
        (i) => OPENS[i] !== "thinking",
      );
      const LAST = REPLIES.length - 1; // the session's last reply, at rest
      const rows = [];
      for (const i of SAYS) {
        await scrollTo(`__row(${i})`, 200);
        rows.push(await json(`__actGeom(${i})`));
      }
      // After the row's last own button: the bookmark button where the host
      // keeps bookmarks, which this stub does not, else the copy button.
      check(
        "act: every reply drawn without a dot holds the button after its row's own buttons, none in its gutter",
        rows.every(
          (a) =>
            a &&
            a.display !== "none" &&
            a.rails.every((d) => d === "none") &&
            a.prev?.native &&
            near(a.act.left, a.prev.right) &&
            near(a.act.top, a.prev.top) &&
            near(a.act.bottom, a.prev.bottom),
        ),
        JSON.stringify(
          rows.map((a) => a && { act: a.act, prev: a.prev, d: a.display }),
        ).slice(0, 600),
      );
      check(
        "act: it takes the copy button's classes and size",
        rows.every(
          (a) =>
            a &&
            a.first.has &&
            near(a.act.w, a.first.w) &&
            near(a.act.h, a.first.h),
        ),
        JSON.stringify(
          rows.map((a) => a && [a.cls, a.first.cls, a.act.w, a.first.w]),
        ).slice(0, 600),
      );
      check(
        "act: its icon centers in it, level with the row's other icons",
        rows.every(
          (a) =>
            a?.icon &&
            a.first.icon &&
            near(a.icon.cx, a.act.cx) &&
            near(a.icon.cy, a.act.cy) &&
            near(a.icon.cy, a.first.icon.cy),
        ),
        JSON.stringify(
          rows.map(
            (a) => a && { act: a.act.cy, icon: a.icon, first: a.first.icon },
          ),
        ).slice(0, 600),
      );
      const kept =
        await json(`[...document.querySelectorAll('[data-testid="assistant-message"]')].filter(function(r){return !r.hasAttribute("data-says")})
        .map(function(r){var a=r.querySelector(":scope>[data-message-actions]>.ccup-rawmd-act");return a?getComputedStyle(a).display:"none"})`);
      check(
        "act: a reply with a dot holds none in its action row",
        kept.length > 0 && kept.every((d) => d === "none"),
        JSON.stringify(kept),
      );
      // At rest: shown on the last reply, as its other buttons are, and
      // hidden on another, as its other buttons are.
      await park();
      await scrollTo(`__act(${LAST})`, 300);
      let a = await json(`__actGeom(${LAST})`);
      await ctx.shot("raw-markdown-act");
      check(
        "act: at rest on the last reply it shows with the row's other buttons",
        a.opacity === "1" && a.first.opacity === "1" && a.onTop,
        `${a.opacity} ${a.first.opacity}`,
      );
      await scrollTo(`__act(${IX.alpha})`, 300);
      a = await json(`__actGeom(${IX.alpha})`);
      check(
        "act: at rest on an earlier reply it hides with the row's other buttons",
        a.opacity === "0" && a.first.opacity === "0",
        `${a.opacity} ${a.first.opacity}`,
      );
      await mouse("mouseMoved", { x: a.act.cx + 60, y: a.act.cy });
      await ctx.sleep(350);
      a = await json(`__actGeom(${IX.alpha})`);
      check(
        "act: the reply's hover shows it with the row's other buttons",
        a.opacity === "1" && a.first.opacity === "1" && a.onTop,
        `${a.opacity} ${a.first.opacity}`,
      );
      check(
        "act: it names what a click shows",
        a.title === LABEL && a.label === LABEL && !a.raw,
        `${a.title} / ${a.label}`,
      );
      await mouse("mouseMoved", { x: a.act.cx, y: a.act.cy });
      await ctx.sleep(1000);
      check(
        "act: the look's own tip names it",
        await ctx.evaluate(`[...document.querySelectorAll('[class*="tip_"]')]
          .some(function(e){return e.textContent.trim()===${JSON.stringify(LABEL)}&&e.getBoundingClientRect().width>0})`),
      );
      const before = a;
      await click({ x: a.act.cx, y: a.act.cy });
      a = await json(`__actGeom(${IX.alpha})`);
      check(
        "act: a click shows the reply's source in place of the rendered reply",
        a.raw &&
          typeof a.source === "string" &&
          a.source.startsWith(ALPHA_SOURCE) &&
          a.rendered === 0 &&
          a.title === LABEL_ON &&
          a.label === LABEL_ON,
        `${a.title} / ${(a.source ?? "").slice(0, 40)} / ${a.rendered} rendered`,
      );
      // The source is taller than the rendered reply, and its end stands
      // just above the row, its start out of view above.
      check(
        "hold: the click leaves the row where it stood, the source opening upward from it",
        near(a.act.top, before.act.top, 1) &&
          !!a.src &&
          a.src.bottom <= a.act.top &&
          a.act.top - a.src.bottom < 40 &&
          a.src.top < a.view.top,
        JSON.stringify({
          before: before.act.top,
          after: a.act.top,
          src: a.src,
          view: a.view.top,
        }),
      );
      await park();
      await scrollTo(`__act(${IX.alpha})`, 300);
      a = await json(`__actGeom(${IX.alpha})`);
      check(
        "act: while the source shows, the row's buttons stay shown at rest",
        a.opacity === "1" && a.first.opacity === "1" && a.onTop,
        `${a.opacity} ${a.first.opacity}`,
      );
      // A click leaves the button focused, which keeps the row's buttons
      // shown as it keeps the copy button's, so focus moves off it first.
      const shown = a;
      await click({ x: a.act.cx, y: a.act.cy });
      a = await json(`__actGeom(${IX.alpha})`);
      check(
        "hold: a second click leaves the row where it stood too",
        !a.raw && near(a.act.top, shown.act.top, 1),
        JSON.stringify({ before: shown.act.top, after: a.act.top }),
      );
      await ctx.evaluate(
        `document.activeElement&&document.activeElement.blur()`,
      );
      await park();
      await scrollTo(`__act(${IX.alpha})`, 300);
      a = await json(`__actGeom(${IX.alpha})`);
      check(
        "act: a second click renders the reply again",
        !a.raw &&
          a.source === null &&
          a.rendered > 0 &&
          a.title === LABEL &&
          a.opacity === "0" &&
          a.first.opacity === "0",
        `${a.title} ${a.opacity} ${a.rendered}`,
      );
      await ctx.evaluate(
        `document.activeElement&&document.activeElement.blur()`,
      );
      await ctx.evaluate(`__act(${IX.alpha}).focus({focusVisible:true})`);
      await ctx.sleep(350);
      a = await json(`__actGeom(${IX.alpha})`);
      check(
        "act: keys reach it, and its focus shows the row's buttons",
        (await ctx.evaluate(
          `document.activeElement===__act(${IX.alpha})&&__act(${IX.alpha}).tabIndex>=0`,
        )) &&
          a.opacity === "1" &&
          a.first.opacity === "1",
        `${a.opacity} ${a.first.opacity}`,
      );
      // Enter presses it as a click does, there and back.
      const keyed = a;
      await enter();
      const k1 = await json(`__actGeom(${IX.alpha})`);
      await enter();
      const k2 = await json(`__actGeom(${IX.alpha})`);
      check(
        "hold: Enter on it shows the source and renders the reply again, the row where it stood",
        k1.raw &&
          !k2.raw &&
          near(k1.act.top, keyed.act.top, 1) &&
          near(k2.act.top, keyed.act.top, 1),
        JSON.stringify([keyed.act.top, k1.act.top, k2.act.top]),
      );
      await ctx.evaluate(`__act(${IX.alpha}).blur()`);

      // How long the hold lasts. The source's end grows by 120px, which
      // scroll anchoring leaves to the hold, as it keeps a box above its
      // anchor and not the end of the box it anchors in.
      await park();
      await scrollTo(`__act(${IX.alpha})`, 300);
      await ctx.sleep(1100); // any earlier hold has ended
      let h = await settled(`__holdProbe(${IX.alpha},120,100)`);
      check(
        "hold: within a second, a change in the reply above the row leaves the row where it stood",
        h.pre &&
          h.dt < 800 &&
          near(h.y1, h.y0, 1) &&
          near(h.y2, h.y0, 1) &&
          near(h.y3, h.y0, 1),
        JSON.stringify(h),
      );
      await settled(`__holdProbe(${IX.alpha},0,0)`); // rendered again
      await ctx.sleep(1100);
      h = await settled(`__holdProbe(${IX.alpha},120,1300)`);
      check(
        "hold: after that second the change moves the row",
        h.pre &&
          near(h.y1, h.y0, 1) &&
          near(h.y2, h.y0 + 120, 1) &&
          near(h.y3, h.y0, 1),
        JSON.stringify(h),
      );
      await settled(`__holdProbe(${IX.alpha},0,0)`);
      await ctx.sleep(1100);
      // A wheel over the reply right after a press moves the chat and ends
      // the hold.
      const w0 = await settled(`__holdProbe(${IX.alpha},0,0)`);
      await mouse("mouseWheel", await onText(IX.alpha), {
        deltaX: 0,
        deltaY: -100,
      });
      await ctx.sleep(300);
      const w1 = await settled(`__grow(${IX.alpha},120)`);
      await settled(`__grow(${IX.alpha},0)`);
      check(
        "hold: a wheel ends it, so the change then moves the row",
        w1.pre &&
          w1.dt < 800 &&
          w1.y0 > w0.y1 + 50 &&
          near(w1.y, w1.y0 + 120, 1),
        JSON.stringify({ press: w0, wheel: w1 }),
      );
      await settled(`__holdProbe(${IX.alpha},0,0)`);
      await ctx.sleep(1100);

      // At the chat's end the last reply's row holds as well, with the chat
      // kept at its end, where the look's own stick to the end agrees.
      await park();
      await ctx.evaluate(`void (__sc().scrollTop=__sc().scrollHeight)`);
      await ctx.sleep(500);
      const e0 = await json(`__actGeom(${LAST})`);
      await click({ x: e0.act.cx, y: e0.act.cy });
      const e1 = await json(`__actGeom(${LAST})`);
      await click({ x: e1.act.cx, y: e1.act.cy });
      const e2 = await json(`__actGeom(${LAST})`);
      check(
        "hold: at the chat's end the last reply's row stays where it stood, there and back, the chat at its end",
        e1.raw &&
          !e2.raw &&
          Math.abs(e1.height - e0.height) > 5 &&
          near(e1.act.top, e0.act.top, 1) &&
          near(e2.act.top, e0.act.top, 1) &&
          e0.view.end < 1 &&
          e1.view.end < 1 &&
          e2.view.end < 1,
        JSON.stringify(
          [e0, e1, e2].map((x) => [x.act.top, x.view.end, x.height]),
        ),
      );
      await ctx.evaluate(
        `document.activeElement&&document.activeElement.blur()`,
      );
    }
    await errors("patched");
    await quiet("patched");

    // --- sized -------------------------------------------------------------
    if (
      !check(
        `sized: the transcript renders with the response at ${EM}em`,
        await boot("sized"),
      )
    )
      return false;
    const size = await ctx.evaluate(
      `getComputedStyle(__row(${FOLD}).querySelector(":scope>.ccup-rawmd-host>span>p")).fontSize`,
    );
    check(
      `sized: the response's text is ${EM}em of the chat's 13px`,
      size === `${13 * EM}px`,
      size,
    );
    await park();
    await centers("sized");
    await scrollTo(`__row(${FOLD})`, 200);
    await hoverText(FOLD);
    g = await json(`__geom(${FOLD})`);
    await click({ x: g.btn.cx, y: g.btn.cy });
    await codeLike("sized", FOLD, 13 * CODE_EM);
    await errors("sized");
    await quiet("sized");

    // --- the check ---------------------------------------------------------
    // Every reply's source shown at once, then every reply rendered again as
    // soon as the looks are through. Gives whether each reply showed its
    // source and itself, the looks set at rest, by the first press, by what
    // the looks found and by the press back, and what was reported.
    const n = REPLIES.length;
    const rounds = async () => {
      const looks = () => ctx.evaluate(`__looks`);
      const press = () =>
        ctx.evaluate(`void __sc().querySelectorAll('[data-testid="assistant-message"]')
          .forEach(function(_,i){__btn(i).click()})`);
      await ctx.sleep(1200);
      const rest = await looks();
      await press();
      const set = (await looks()) - rest;
      const swap = await json(`[...Array(${n}).keys()].map(function(i){
        var g=__geom(i);return [g.source!==null,g.rendered>0]})`);
      await until(`__looks>=${rest + 2 * n}`, 1500);
      const found = (await looks()) - rest - set;
      await press();
      await ctx.sleep(1500);
      const back = (await looks()) - rest - set - found;
      return { rest, set, found, back, swap, faults: await json(`__faults`) };
    };
    if (!check("check: the transcript renders anew", await boot("patched")))
      return false;
    const sound = await rounds();
    check(
      "check: a source in its reply's place gets one look, and nothing at rest or the press back gets any",
      sound.swap.every(([source, rendered]) => source && !rendered) &&
        sound.rest === 0 &&
        sound.set === n &&
        sound.found === 0 &&
        sound.back === 0 &&
        !sound.faults.length,
      JSON.stringify(sound),
    );
    if (
      !check(
        "check: the transcript renders with the swap broken on purpose",
        await boot("beside"),
      )
    )
      return false;
    const broken = await rounds();
    check(
      "check: every kind of reply left beside its source is found, and not reported once the source is gone by the second look",
      broken.swap.every(([source, rendered]) => source && rendered) &&
        broken.rest === 0 &&
        broken.set === n &&
        broken.found === n &&
        broken.back === 0 &&
        !broken.faults.length,
      JSON.stringify(broken),
    );
    // As a reader presses it, and then on another reply.
    await scrollTo(`__row(${FOLD})`, 200);
    await hoverText(FOLD);
    g = await json(`__geom(${FOLD})`);
    await click({ x: g.btn.cx, y: g.btn.cy });
    await until(`__faults.length`);
    const first = await json(`__faults`);
    await ctx.evaluate(`__btn(${SHORT}).click()`);
    await ctx.sleep(2500);
    const faults = await json(`__faults`);
    check(
      "check: a reply found beside its source twice is reported, once for the page",
      JSON.stringify(first) ===
        JSON.stringify([
          { type: "ccup_fault", point: "rawMd", code: "beside", look: "new" },
        ]) &&
        faults.length === 1 &&
        !!P.FAULTS.beside,
      `${JSON.stringify(faults)}, "${P.FAULTS.beside}"`,
    );
    await errors("beside");
  } finally {
    server.close();
  }
  return ok;
}
