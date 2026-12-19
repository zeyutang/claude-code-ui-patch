// Scenario for scripts/cdp-driver.mjs: the new look's raw Markdown button, on
// the REAL webview bundle booted in that look (newLook.css, data-look="new")
// against a stub host, into a transcript with each kind of reply: text after
// thinking, a line ahead of a tool call, text and a call in one message, and
// text alone that opens with a paragraph, a heading, one line, a code block and
// a table. From Claude Code 2.1.339 a reply of text alone is drawn without a
// dot (its row marked data-says) and the others with one, and the button has
// the same place in all of them. The native and patched bundles run the same
// transcript, a third pass sizes the response and its code, a fourth ends on a
// failed reply, and a fifth breaks the swap on purpose. The checks assert:
//   native   no button, and the look draws an action row under every reply
//            (the canary of the button's place)
//   act      a reply holds one button, in its action row right after the copy
//            and bookmark buttons, and none anywhere else, such as in the
//            gutter; it takes that row's button size, its icon centered in it
//            and level with the row's other icons
//   shows    on a reply of each kind, it hides at rest with the row's other
//            buttons and shows with them (at rest on the last reply, on hover
//            elsewhere), naming what a click shows, with the look's own tip; a
//            click shows the source in place of the rendered reply, none of
//            which stays beside it, and keeps the row's buttons shown, a
//            second renders the reply again, and keys reach it
//   hold     a click, by pointer or by key, leaves that row where it stood in
//            the chat's view, the source opening upward from it, in each
//            direction and at the chat's end; for a second a change in the
//            reply above the row leaves it there too, and after that second,
//            or once a wheel has moved the chat, the change moves it
//   raw      the source takes a code block's code font and size
//   sized    with the response at 1.25em of the chat (replyEm) and code at
//            0.95em (replyCode), the source takes the code size a code block
//            takes
//   failed   (2.1.334 on) a failed reply's Try again comes after the button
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
const think = (tag) => ({
  type: "thinking",
  thinking: `${tag} thinking, which grows no button.\n\n${paras("Think", 2)}`,
  signature: "x",
});
const text = (t) => ({ type: "text", text: t });
const call = (id) => ({
  type: "tool_use",
  id: `toolu_${id}`,
  name: "Bash",
  input: { command: `echo ${id}`, description: `Step ${id}` },
});
// Each reply with the source its text shows. `then` is a call that the same
// reply goes on to make, in a message of its own.
const REPLIES = [
  {
    key: "eta",
    prompt: "Text after thinking.",
    source: `**eta** reply after thinking opens with this paragraph.\n\n${paras("Eta", 24)}`,
    content: (source) => [think("Eta"), text(source)],
  },
  {
    key: "remark",
    prompt: "A line ahead of a call.",
    source: "The **remark** a call follows.",
    then: call("remark"),
  },
  {
    key: "joined",
    prompt: "Text and a call in one message.",
    source: "Joined text, with *its* call.",
    content: (source) => [text(source), call("joined")],
  },
  {
    key: "alpha",
    prompt: "Text alone, opening with a paragraph.",
    source: `**alpha** reply opens with this paragraph.\n\n${paras("Alpha", 24)}`,
  },
  {
    key: "beta",
    prompt: "A heading first.",
    source: `# Beta heading\n\n${paras("Beta", 2)}`,
  },
  { key: "delta", prompt: "One line.", source: "Delta one-line reply." },
  {
    key: "epsilon",
    prompt: "A code block first.",
    source:
      "```ts\nconst epsilon = 1;\nconst after = 2;\n```\n\nEpsilon after code.",
  },
  {
    key: "zeta",
    prompt: "A table first.",
    source: "| a | b |\n|---|---|\n| 1 | 2 |\n\nZeta after a table.",
  },
];
const IX = Object.fromEntries(REPLIES.map((r, i) => [r.key, i]));
const uuid = (i, k) =>
  `46464646-${String(i).padStart(4, "0")}-4646-8646-${String(k).padStart(12, "0")}`;
const FAILED = REPLIES.length; // the failed reply's place, after them all
// The transcript as the host hands it over, oldest first.
const transcript = (failed) => {
  const now = Date.now();
  const out = [];
  const put = (i, k, role, content, more = {}, extra = {}) =>
    out.push({
      type: role,
      uuid: uuid(i, k),
      session_id: R,
      parent_tool_use_id: null,
      timestamp: new Date(now - (REPLIES.length + 1 - i) * 60e3).toISOString(),
      message:
        role === "user"
          ? { role, content }
          : {
              id: `msg_${i}`,
              type: "message",
              role,
              model: "claude-fable-5",
              content,
              stop_reason: "end_turn",
              usage: { input_tokens: 1, output_tokens: 1 },
              ...more,
            },
      ...extra,
    });
  const result = (i, c) =>
    put(i, 3, "user", [
      { type: "tool_result", tool_use_id: c.id, content: "ok" },
    ]);
  REPLIES.forEach((r, i) => {
    const content = r.content?.(r.source) ?? [text(r.source)];
    put(i, 0, "user", [text(r.prompt)]);
    put(i, 1, "assistant", content);
    if (r.then) put(i, 2, "assistant", [r.then]);
    const made = r.then ?? content.find((c) => c.type === "tool_use");
    if (made) result(i, made);
  });
  if (failed) {
    put(FAILED, 0, "user", [text("One that fails.")]);
    put(
      FAILED,
      1,
      "assistant",
      [text("API Error: 529 **overloaded**")],
      { model: "<synthetic>" },
      { error: "overloaded" },
    );
  }
  return out;
};
const LABEL = "Show raw Markdown";
const LABEL_ON = "Show rendered Markdown";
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
const MESSAGES = ${JSON.stringify(transcript(mode === "failed"))};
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
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false,
          bookmarksSupported: true } };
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
      case "get_session_bookmarks":
        resp = { type: "get_session_bookmarks_response", bookmarks: [] };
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
// its place in REPLIES, the button in its action row (__act) and the one in
// its response's host that it presses (__btn), a scroll putting an element's
// top `at` px below the scroller's top, and how many of a reply's rendered
// blocks show text beside its source.
const HELPERS = (chat) => `(function(){
var SC=${JSON.stringify(`.${chat}`)},IDS=${JSON.stringify([...REPLIES.map((_, i) => uuid(i, 1)), uuid(FAILED, 1)])};
window.__sc=function(){return document.querySelector(SC)};
window.__row=function(i){return document.querySelector('[data-bookmark-uuid="'+IDS[i]+'"]')};
window.__host=function(i){return __row(i).querySelector(":scope>.ccup-rawmd-host")};
window.__btn=function(i){return __row(i).querySelector(":scope>.ccup-rawmd-host>.ccup-rawmd-btn")};
window.__act=function(i){return __row(i).querySelector(":scope>[data-message-actions]>.ccup-rawmd-act")};
window.__to=function(el,at){var t=__sc();t.scrollTop+=el.getBoundingClientRect().top-t.getBoundingClientRect().top-at};
window.__rendered=function(host){return[].filter.call(host.querySelector(":scope>span").children,function(e){return!e.matches("pre.ccup-rawmd")&&e.textContent.trim()!==""}).length};
window.__icon=function(b){var s=b.querySelector("svg"),sr=s&&s.getBoundingClientRect(),r=function(v){return Math.round(v*10)/10};
return sr&&{cx:r(sr.left+sr.width/2),cy:r(sr.top+sr.height/2)}};
// Every button drawn in the chat that a press of shows a source, hidden by its
// opacity or not: the reply it is in, and whether it is in that reply's action
// row. What else of the point's a reply draws beside its text is counted too.
window.__all=function(){return[].filter.call(__sc().querySelectorAll("button"),function(b){
return(b.getAttribute("aria-label")||b.title)===${JSON.stringify(LABEL)}&&b.checkVisibility()}).map(function(b){
var row=b.closest('[data-testid="assistant-message"]');
return{row:row?IDS.indexOf(row.getAttribute("data-bookmark-uuid")):-1,act:!!row&&b.parentElement.matches("[data-message-actions]")&&b.parentElement.parentElement===row}})};
window.__else=function(){return[].filter.call(__sc().querySelectorAll('[class*="ccup-rawmd-"]'),function(e){
return!e.matches(".ccup-rawmd-host,.ccup-rawmd-act")&&e.checkVisibility()}).length};
window.__geom=function(i){var row=__row(i),a=__act(i),r=function(v){return Math.round(v*10)/10};
if(!a)return null;var ar=a.getBoundingClientRect(),prev=a.previousElementSibling,pr=prev&&prev.getBoundingClientRect(),
first=a.parentElement.firstElementChild,fr=first.getBoundingClientRect(),cs=getComputedStyle(a),fs=getComputedStyle(first),
hit=document.elementFromPoint(ar.left+ar.width/2,ar.top+ar.height/2),host=__host(i);
return{act:{left:r(ar.left),right:r(ar.right),top:r(ar.top),bottom:r(ar.bottom),w:r(ar.width),h:r(ar.height),cx:r(ar.left+ar.width/2),cy:r(ar.top+ar.height/2)},
icon:__icon(a),says:row.hasAttribute("data-says"),dot:getComputedStyle(row,"::before").content!=="none",
prev:pr&&{right:r(pr.right),top:r(pr.top),bottom:r(pr.bottom),label:prev.getAttribute("aria-label")||prev.title||"",native:!prev.classList.contains("ccup-rawmd-act")&&/copyResponseButton_/.test(prev.className)},
after:[].slice.call(a.parentElement.children,[].indexOf.call(a.parentElement.children,a)+1).map(function(e){return e.textContent.trim()||e.getAttribute("aria-label")||e.tagName}),
first:{w:r(fr.width),h:r(fr.height),opacity:fs.opacity,cls:first.className,icon:__icon(first),has:[...a.classList].filter(function(c){return c!=="ccup-rawmd-act"}).every(function(c){return first.classList.contains(c)})},
display:cs.display,opacity:cs.opacity,cls:a.className,onTop:!!hit&&a.contains(hit),
title:a.title||a.dataset.tip||"",label:a.getAttribute("aria-label"),raw:a.hasAttribute("data-ccup-raw"),
source:(host&&host.querySelector("pre.ccup-rawmd")||{textContent:null}).textContent,
rendered:host?__rendered(host):null,
src:(function(p){var pr=p&&p.getBoundingClientRect();return pr&&{top:r(pr.top),bottom:r(pr.bottom)}})(host&&host.querySelector("pre.ccup-rawmd")),
end:host&&r(host.getBoundingClientRect().bottom),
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
var p=__host(i).querySelector("pre.ccup-rawmd"),dt=Math.round(performance.now()-t0);
if(p)p.style.paddingBottom=px+"px";two(function(){var y2=at();if(p)p.style.paddingBottom="";
two(function(){done({y0:y0,y1:y1,y2:y2,y3:at(),dt:dt,pre:!!p})})})},wait)})})};
// Reply i's source grown at its end by px (0 takes it back): the top of its
// action row's button against the chat's before (y0) and two frames after
// (y), and how long after the last press by __holdProbe the growth came.
window.__grow=function(i,px){var a=__act(i),s=__sc(),p=__host(i).querySelector("pre.ccup-rawmd"),
at=function(){return Math.round((a.getBoundingClientRect().top-s.getBoundingClientRect().top)*10)/10},y0=at(),
dt=Math.round(performance.now()-(window.__pressAt||0));
if(p)p.style.paddingBottom=px?px+"px":"";return new Promise(function(done){requestAnimationFrame(function(){requestAnimationFrame(function(){
done({pre:!!p,y0:y0,y:at(),dt:dt})})})})};
window.__code=function(i,j){var f=function(el){var cs=el&&getComputedStyle(el);return cs&&{size:cs.fontSize,family:cs.fontFamily}};
return{raw:f(__host(i).querySelector("pre.ccup-rawmd>code")),
block:f(__host(j).querySelector("pre:not(.ccup-rawmd)>code"))}};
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
  // Whether the build draws a reply of text alone without a dot (2.1.339 on),
  // and whether a failed reply offers Try again (2.1.334 on).
  const says = native.js.includes('"data-says"');
  const tries = native.js.includes(".TryAgain,");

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
    const B = { patched, sized, beside, failed: patched }[mode] ?? native;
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
  const geom = (i) => json(`__geom(${i})`);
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
    await ctx.sleep(300);
  };
  const press = (g) => click({ x: g.act.cx, y: g.act.cy });
  const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;
  // The pointer parked on the title bar, over no reply, and focus on nothing:
  // a click leaves the button focused, which keeps the row's buttons shown as
  // it keeps the copy button's.
  const park = async () => {
    await ctx.evaluate(`document.activeElement&&document.activeElement.blur()`);
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.sleep(200);
  };
  // Reply i's action row 300px below the scroller's top, with nothing hovered.
  const atRest = async (i) => {
    await park();
    await ctx.evaluate(`void __to(__act(${i}),300)`);
    await ctx.sleep(300);
    return geom(i);
  };
  const TIP_SHOWS = `[...document.querySelectorAll('[class*="tip_"]')]
    .some(function(e){return e.textContent.trim()===${JSON.stringify(LABEL)}&&e.getBoundingClientRect().width>0})`;
  const boot = async (mode) => {
    await ctx.navigate(`${base}?mode=${mode}`);
    const want = REPLIES.filter((r) => r.then).length + REPLIES.length;
    const up = await until(
      `document.querySelectorAll('[data-testid="assistant-message"]').length>=${want + (mode === "failed" ? 1 : 0)}`,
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
      (await json(`__all()`)).length === 0,
    );
    const strips = await json(
      `[...Array(${REPLIES.length}).keys()].map(function(i){
        return __row(i).querySelectorAll(":scope>[data-message-actions]").length})`,
    );
    check(
      "native: the look draws one action row under every reply",
      strips.every((n) => n === 1),
      JSON.stringify(strips),
    );
    await errors("native");

    // --- patched: the button's place ---------------------------------------
    if (
      !check(
        "patched: the transcript renders in the new look",
        await boot("patched"),
      )
    )
      return false;
    const all = await json(`__all()`);
    const extra = await json(`__else()`);
    check(
      "act: every reply holds one button, in its action row, and nothing shows elsewhere",
      all.length === REPLIES.length &&
        REPLIES.every((_, i) => all.some((b) => b.row === i && b.act)) &&
        extra === 0,
      `${JSON.stringify(all.map((b) => [REPLIES[b.row]?.key, b.act]))}, ${extra} else`,
    );
    const rows = [];
    for (let i = 0; i < REPLIES.length; i++) {
      await ctx.evaluate(`void __to(__act(${i}),300)`);
      await ctx.sleep(200);
      rows.push(await geom(i));
    }
    if (says)
      check(
        "act: the replies hold it whether the look draws them with a dot or without",
        rows.some((a) => a.says && !a.dot) &&
          rows.some((a) => !a.says && a.dot),
        JSON.stringify(rows.map((a, i) => [REPLIES[i].key, a.dot])),
      );
    check(
      "act: it stands right after the row's copy and bookmark buttons",
      rows.every(
        (a) =>
          a?.prev?.native &&
          /bookmark/i.test(a.prev.label) &&
          near(a.act.left, a.prev.right) &&
          near(a.act.top, a.prev.top) &&
          near(a.act.bottom, a.prev.bottom),
      ),
      JSON.stringify(rows.map((a) => a && { act: a.act, prev: a.prev })).slice(
        0,
        600,
      ),
    );
    check(
      "act: it takes the copy button's classes and size",
      rows.every(
        (a) =>
          a?.first.has && near(a.act.w, a.first.w) && near(a.act.h, a.first.h),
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

    // --- a press, on a reply of each kind ------------------------------------
    const LAST = REPLIES.length - 1; // the session's last reply
    let a = await atRest(LAST);
    await ctx.shot("raw-markdown-act");
    check(
      "shows: at rest on the last reply it shows with the row's other buttons",
      a.opacity === "1" && a.first.opacity === "1" && a.onTop,
      `${a.opacity} ${a.first.opacity}`,
    );
    for (const key of ["alpha", "eta", "remark"]) {
      const i = IX[key];
      const { source } = REPLIES[i];
      const long = source.length > 1000;
      a = await atRest(i);
      check(
        `shows (${key}): at rest it hides with the row's other buttons`,
        a.opacity === "0" && a.first.opacity === "0",
        `${a.opacity} ${a.first.opacity}`,
      );
      await mouse("mouseMoved", { x: a.act.cx + 60, y: a.act.cy });
      await ctx.sleep(350);
      a = await geom(i);
      check(
        `shows (${key}): the reply's hover shows it with the row's other buttons, naming what a click shows`,
        a.opacity === "1" &&
          a.first.opacity === "1" &&
          a.onTop &&
          a.title === LABEL &&
          a.label === LABEL &&
          !a.raw,
        `${a.opacity} ${a.first.opacity} ${a.title} / ${a.label}`,
      );
      await mouse("mouseMoved", { x: a.act.cx, y: a.act.cy });
      check(
        `shows (${key}): the look's own tip names it`,
        !!(await until(TIP_SHOWS, 3000)),
      );
      const before = a;
      await press(a);
      a = await geom(i);
      if (key === "remark") await ctx.shot("raw-markdown-remark");
      check(
        `shows (${key}): a click shows the reply's source in place of the rendered reply`,
        a.raw &&
          a.source === source &&
          a.rendered === 0 &&
          a.title === LABEL_ON &&
          a.label === LABEL_ON,
        `${a.title} / ${(a.source ?? "").slice(0, 40)} / ${a.rendered} rendered`,
      );
      // The source ends where the rendered reply did against the row (the look
      // tucks the row of a reply inside a turn a little under its text), and a
      // long one starts out of view above.
      check(
        `hold (${key}): the click leaves the row where it stood, the source opening upward from it`,
        near(a.act.top, before.act.top, 1) &&
          !!a.src &&
          near(a.act.top - a.src.bottom, before.act.top - before.end, 1) &&
          a.src.top < a.view.top === long,
        JSON.stringify({
          before: [before.act.top, before.end],
          after: [a.act.top, a.src],
          view: a.view.top,
        }),
      );
      // The look's own code size, .9em of the chat's 13px.
      await codeLike(`raw (${key})`, i, 13 * 0.9);
      const shown = await atRest(i);
      check(
        `shows (${key}): while the source shows, the row's buttons stay shown at rest`,
        shown.opacity === "1" && shown.first.opacity === "1" && shown.onTop,
        `${shown.opacity} ${shown.first.opacity}`,
      );
      await press(shown);
      a = await geom(i);
      check(
        `hold (${key}): a second click leaves the row where it stood too`,
        !a.raw && near(a.act.top, shown.act.top, 1),
        JSON.stringify({ before: shown.act.top, after: a.act.top }),
      );
      a = await atRest(i);
      check(
        `shows (${key}): a second click renders the reply again`,
        !a.raw &&
          a.source === null &&
          a.rendered > 0 &&
          a.title === LABEL &&
          a.opacity === "0" &&
          a.first.opacity === "0",
        `${a.title} ${a.opacity} ${a.rendered}`,
      );
    }

    // --- by key --------------------------------------------------------------
    await ctx.evaluate(`__act(${IX.alpha}).focus({focusVisible:true})`);
    await ctx.sleep(350);
    a = await geom(IX.alpha);
    check(
      "shows: keys reach it, and its focus shows the row's buttons",
      (await ctx.evaluate(
        `document.activeElement===__act(${IX.alpha})&&__act(${IX.alpha}).tabIndex>=0`,
      )) &&
        a.opacity === "1" &&
        a.first.opacity === "1",
      `${a.opacity} ${a.first.opacity}`,
    );
    // Enter presses it as a click does, there and back.
    const keyed = await atRest(IX.alpha);
    await ctx.evaluate(`__act(${IX.alpha}).focus({focusVisible:true})`);
    await enter();
    const k1 = await geom(IX.alpha);
    await enter();
    const k2 = await geom(IX.alpha);
    check(
      "hold: Enter on it shows the source and renders the reply again, the row where it stood",
      k1.raw &&
        !k2.raw &&
        near(k1.act.top, keyed.act.top, 1) &&
        near(k2.act.top, keyed.act.top, 1),
      JSON.stringify([keyed.act.top, k1.act.top, k2.act.top]),
    );

    // --- how long the hold lasts ---------------------------------------------
    // The source's end grows by 120px, which scroll anchoring leaves to the
    // hold, as it keeps a box above its anchor and not the end of the box it
    // anchors in.
    await atRest(IX.alpha);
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
    // A wheel over the reply right after a press moves the chat and ends the
    // hold.
    const w0 = await settled(`__holdProbe(${IX.alpha},0,0)`);
    await mouse(
      "mouseWheel",
      await json(`(function(){var s=__sc().getBoundingClientRect(),h=__host(${IX.alpha}).getBoundingClientRect();
        return {x:h.left+60,y:Math.max(h.top,s.top+120)+12}})()`),
      { deltaX: 0, deltaY: -100 },
    );
    await ctx.sleep(300);
    const w1 = await settled(`__grow(${IX.alpha},120)`);
    await settled(`__grow(${IX.alpha},0)`);
    check(
      "hold: a wheel ends it, so the change then moves the row",
      w1.pre && w1.dt < 800 && w1.y0 > w0.y1 + 50 && near(w1.y, w1.y0 + 120, 1),
      JSON.stringify({ press: w0, wheel: w1 }),
    );
    await settled(`__holdProbe(${IX.alpha},0,0)`);
    await ctx.sleep(1100);

    // At the chat's end the last reply's row holds as well, with the chat kept
    // at its end, where the look's own stick to the end agrees.
    await park();
    await ctx.evaluate(`void (__sc().scrollTop=__sc().scrollHeight)`);
    await ctx.sleep(500);
    const e0 = await geom(LAST);
    await press(e0);
    const e1 = await geom(LAST);
    await press(e1);
    const e2 = await geom(LAST);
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
    await errors("patched");
    await quiet("patched");

    // --- sized ---------------------------------------------------------------
    if (
      !check(
        `sized: the transcript renders with the response at ${EM}em`,
        await boot("sized"),
      )
    )
      return false;
    const size = await ctx.evaluate(
      `getComputedStyle(__host(${IX.alpha}).querySelector(":scope>span>p")).fontSize`,
    );
    check(
      `sized: the response's text is ${EM}em of the chat's 13px`,
      size === `${13 * EM}px`,
      size,
    );
    await press(await atRest(IX.alpha));
    await codeLike("sized", IX.alpha, 13 * CODE_EM);
    await errors("sized");
    await quiet("sized");

    // --- a failed reply ------------------------------------------------------
    if (tries) {
      if (
        !check(
          "failed: the transcript renders with a failed reply last",
          await boot("failed"),
        )
      )
        return false;
      a = await atRest(FAILED);
      check(
        "failed: its Try again comes after the button, which follows the copy button",
        a?.prev?.native &&
          near(a.act.left, a.prev.right) &&
          a.after.length === 1 &&
          a.after[0] === "Try again",
        JSON.stringify(a && [a.prev, a.after]),
      );
      await press(a);
      a = await geom(FAILED);
      check(
        "failed: a click shows its source",
        a.raw && /\*\*overloaded\*\*$/.test(a.source) && a.rendered === 0,
        `${a.source}, ${a.rendered} rendered`,
      );
      await errors("failed");
    }

    // --- the check -----------------------------------------------------------
    // Every reply's source shown at once, then every reply rendered again as
    // soon as the looks are through. Gives whether each reply showed its
    // source and itself, the looks set at rest, by the first press, by what
    // the looks found and by the press back, and what was reported. The
    // presses go to the replies' own buttons, since the action rows' would
    // each hold their own row in place.
    const n = REPLIES.length;
    const rounds = async () => {
      const looks = () => ctx.evaluate(`__looks`);
      const all = () =>
        ctx.evaluate(
          `void [...Array(${n}).keys()].forEach(function(i){__btn(i).click()})`,
        );
      await ctx.sleep(1200);
      const rest = await looks();
      await all();
      const set = (await looks()) - rest;
      const swap = await json(`[...Array(${n}).keys()].map(function(i){
        var g=__geom(i);return [g.source!==null,g.rendered>0]})`);
      await until(`__looks>=${rest + 2 * n}`, 1500);
      const found = (await looks()) - rest - set;
      await all();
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
    await press(await atRest(IX.eta));
    await until(`__faults.length`);
    const first = await json(`__faults`);
    await press(await atRest(IX.delta));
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
