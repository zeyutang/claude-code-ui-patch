// Scenario for scripts/cdp-driver.mjs: the new look's sticky copy button, on
// the REAL webview bundle booted in that look (newLook.css, data-look="new")
// against a stub host, into a transcript whose code blocks are taller than
// the view: in a plain reply under a prompt that wraps, in a reply with math
// that fits, in one whose math is wider than the chat, in a list item, and
// in an open thinking block. Both bundles, native and patched, are measured
// with the same scrolls, first with the pointer away from every block (at
// rest), then with it on the block, and the checks assert:
//   native   the look pins a plain reply's button under the pinned prompt,
//            and a math reply's button scrolls away with its block (the
//            canary: once it pins, Claude Code has taken math replies on),
//            and at rest the plain reply's button scrolls away too (the
//            canary of the rest pin)
//   pinned   patched, the buttons of the plain, list and math blocks sit
//            under the pinned prompt where the look's own pin puts them,
//            on top for a click, over real wheel steps too, and the math
//            block's button stops at its block's end
//   rest     patched, with the pointer away the same buttons sit under the
//            pinned prompt by the turn's reach, a stuck one with the look's
//            fill under it and one at its place without, a hovered one with
//            the look's own fill alone, and after a typed key hides the
//            cursor wheel steps over a block keep its button pinned
//   wide     a reply whose math is wider than the chat keeps its sideways
//            scroll and its button's native place, at rest too, a formula
//            coming in too wide unmarks a pinned root, and its leaving marks
//            it again
//   think    a thinking block's code keeps the look's own place, at rest too
//   errors   nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/copy-pin-look.mjs 600 700
//
// The patched files served are the compiled patcher's own output for the
// live install (copyFitWebview and copyRestWebview, out/, so compile first),
// so the scenario runs exactly what an apply writes and doubles as the drift
// canary. The native ones are the live ones with these points' lines
// stripped. The live bundle is
// found under ~/.vscode/extensions (newest Claude Code install) or via
// $CCUP_BUNDLE (the webview directory); the new look's script is CCUP's copy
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

// This point's lines in an installed file.
const strip = (s, marker) =>
  s
    .split("\n")
    .filter((l) => !l.startsWith(marker))
    .join("\n");

const R = "45454545-4545-4545-8545-454545454545";
const lines = (n, f) =>
  Array.from({ length: n }, (_, i) => f(i + 1)).join("\n");
// A block whose every line starts with its tag, which is how a block is found.
const code = (tag, n, lang = "txt") =>
  "```" +
  lang +
  "\n" +
  lines(n, (i) => `${tag} line ${i} of the block`) +
  "\n```";
const filler = (n) =>
  lines(n, (i) => `Filler paragraph ${i}.`).replace(/\n/g, "\n\n");
// An inline formula no line of a 600px chat can hold (KaTeX breaks only at
// operators), in a form native math takes (it refuses a span past 60
// characters, and sizing and spacing commands).
const WIDE = "$\\mathbf{" + "W".repeat(45) + "}$";
const LONG_PROMPT =
  "Show me the whole script, and keep this prompt long enough that its " +
  "pinned header wraps onto more lines than the other prompts do.";
const REPLIES = [
  {
    prompt: LONG_PROMPT,
    content:
      "Intro.\n\n" + code("plain", 60, "js") + "\n\nOutro.\n\n" + filler(6),
  },
  {
    content:
      "Inline math $x^2 + y^2$ here.\n\n" +
      code("math", 60, "py") +
      "\n\nEnd.\n\n" +
      filler(6),
  },
  {
    content:
      "Wide math " +
      WIDE +
      " here.\n\n" +
      code("wide", 60, "sh") +
      "\n\nEnd.\n\n" +
      filler(6),
  },
  {
    content:
      "- a list item\n\n  " +
      code("list", 50).replace(/\n/g, "\n  ") +
      "\n- next\n\n" +
      filler(6),
  },
  {
    content: [
      {
        type: "thinking",
        thinking: "Thinking with code:\n\n" + code("think", 50),
        signature: "x",
      },
      { type: "text", text: "After thinking.\n\n" + filler(3) },
    ],
  },
  { content: filler(30) },
];
const TAGS = ["plain", "math", "wide", "list", "think"];

// The stub host: just enough of the init state for the chat to mount (see the
// real-webview-mock notes), one session with the transcript above, no
// plugins, and the new look's code colors left to the page. Responses go out
// synchronously, or the first render races ahead of get_claude_state.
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
    message: { role: "user", content: [{ type: "text", text: r.prompt || "Prompt " + (i + 1) }] } },
  { type: "assistant", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i),
    message: { id: "msg_" + i, type: "message", role: "assistant", model: "claude-fable-5",
      content: typeof r.content === "string" ? [{ type: "text", text: r.content }] : r.content,
      stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } },
]);
const SESSION = { id: R, summary: "Code", customTitle: "Code", lastModified: NOW,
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

// Page helpers, installed once per boot: the chat scroller, a block by its
// tag, a scroll putting a block's top `at` px below the scroller's top, and
// one block's geometry relative to that top. The pin's own offset is the
// button's --below-pinned (the pinned prompt's reach, which the look sets)
// plus the root's --copy-top, and at rest, before any hover has set that, the
// reach the look keeps on the turn (a property that does not inherit, so it
// is read off the turn itself). The fill is what the button's ::before
// paints, and the button's own background beside it.
const HELPERS = (cls) => `(function(){
var SC=${JSON.stringify(`.${cls.chat}`)},W=${JSON.stringify(`.${cls.wrap}`)},RT=${JSON.stringify(`.${cls.root}`)};
window.__sc=function(){return document.querySelector(SC)};
window.__block=function(tag){var ws=document.querySelectorAll(W);
for(var i=0;i<ws.length;i++){var p=ws[i].querySelector("pre");if(p&&p.textContent.split(" ")[0]===tag)return ws[i]}return null};
window.__root=function(tag){var w=__block(tag);return w&&w.closest(RT)};
window.__to=function(w,at){var t=__sc();t.scrollTop+=w.getBoundingClientRect().top-t.getBoundingClientRect().top-at};
window.__geom=function(tag){var w=__block(tag),s=__sc().getBoundingClientRect(),wr=w.getBoundingClientRect(),
b=w.querySelector(":scope > button")||w.querySelector("button"),br=b.getBoundingClientRect(),
o=__root(tag),r=function(v){return Math.round(v*10)/10},
hit=document.elementFromPoint(br.left+br.width/2,br.top+br.height/2),
turn=w.closest('[style*="--pinned-reach"]'),below=b.style.getPropertyValue("--below-pinned"),
copyTop=o?parseFloat(getComputedStyle(o).getPropertyValue("--copy-top"))||0:0,
reach=turn?parseFloat(getComputedStyle(turn).getPropertyValue("--pinned-reach"))||0:0,
pin=(below?parseFloat(below)||0:reach)+copyTop,pb=getComputedStyle(b,"::before");
return{top:r(wr.top-s.top),bottom:r(wr.bottom-s.top),btnTop:r(br.top-s.top),btnBottom:r(br.bottom-s.top),
pin:r(pin),below:below,pos:getComputedStyle(b).position,onTop:!!hit&&b.contains(hit),
fill:pb.content==="none"?null:pb.backgroundColor,bg:getComputedStyle(b).backgroundColor,
fit:!!o&&o.hasAttribute("data-ccup-copy-fit"),ovx:o?getComputedStyle(o).overflowX:null,
wide:!!o&&o.scrollWidth-o.clientWidth>1,math:!!o&&!!o.querySelector(".katex")}};
window.__over=function(tag){var w=__block(tag),r=w.getBoundingClientRect(),s=__sc().getBoundingClientRect();
var top=Math.max(r.top,s.top),bot=Math.min(r.bottom,s.bottom);return{x:r.left+r.width/2,y:(top+bot)/2}};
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
  const native = {
    js: strip(readFileSync(join(dir, jsFile), "utf8"), "/*ccup:copyFit*/"),
    css: strip(
      strip(
        readFileSync(join(dir, "newLook.css"), "utf8"),
        "/*ccup:copyFitCss*/",
      ),
      "/*ccup:copyRestCss*/",
    ),
  };
  const fit = P.copyFitWebview(native.js, native.css);
  const rest = fit && P.copyRestWebview(fit.css);
  const patched = rest && { js: fit.js, css: rest };
  const hash = (key) =>
    native.js.match(new RegExp(`[,{]${key}:"(${key}_[-\\w]+)"`))?.[1];
  const cls = {
    chat: hash("messagesContainer"),
    wrap: hash("codeBlockWrapper"),
    // the markdown root, which shares the wrapper class map's hash
    root: `root_${hash("codeBlockWrapper")?.slice("codeBlockWrapper_".length)}`,
  };
  console.log(`new look: ${jsFile}, newLook.css`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds all three lines", !!patched)) return false;

  const server = createServer((req, res) => {
    const [rel, qs] = req.url.split("?");
    const mode = new URLSearchParams(qs ?? "").get("mode") ?? "native";
    const B = mode === "patched" ? patched : native;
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
  const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;
  // A block's geometry with its top `at` px below the scroller's top
  // (negative: scrolled under it) and the pointer on its visible middle, as
  // the look pins a button only while its block is hovered.
  // The same with the pointer parked away from every block.
  const rested = async (tag, at) => {
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.evaluate(`void __to(__block(${JSON.stringify(tag)}),${at})`);
    await ctx.sleep(300);
    return json(`__geom(${JSON.stringify(tag)})`);
  };
  const hovered = async (tag, at) => {
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.evaluate(`void __to(__block(${JSON.stringify(tag)}),${at})`);
    await ctx.sleep(250);
    await mouse("mouseMoved", await json(`__over(${JSON.stringify(tag)})`));
    await ctx.sleep(300);
    return json(`__geom(${JSON.stringify(tag)})`);
  };
  const boot = async (mode) => {
    await ctx.navigate(`${base}?mode=${mode}`);
    const up = await until(
      `document.querySelectorAll(".${cls.wrap}").length>=${TAGS.length}`,
    );
    if (!up) return false;
    await ctx.evaluate(HELPERS(cls));
    // the thinking block opens like a click on its summary would
    await ctx.evaluate(
      `document.querySelectorAll("details").forEach(function(d){d.open=true})`,
    );
    await ctx.sleep(400);
    // Math typesets lazily, near the view: bring each math reply in first,
    // so the roots read as they will.
    for (const tag of ["math", "wide"]) {
      await ctx.evaluate(`void __to(__block(${JSON.stringify(tag)}),400)`);
      await until(
        `!!__root(${JSON.stringify(tag)}).querySelector(".katex")`,
        3000,
      );
    }
    await ctx.sleep(300);
    return true;
  };

  try {
    const seen = {};
    for (const mode of ["native", "patched"]) {
      const up = await boot(mode);
      const err = await ctx.evaluate(
        `document.getElementById("claude-error").textContent`,
      );
      if (
        !check(
          `${mode}: the transcript renders its code blocks in the new look`,
          up && (await ctx.evaluate(`document.body.dataset.look`)) === "new",
          err || undefined,
        )
      )
        return false;
      // At rest first, while no hover has given a button the look's copy of
      // the reach, then at its place, then hovered.
      seen[mode] = { rest: {} };
      for (const tag of TAGS) seen[mode].rest[tag] = await rested(tag, -300);
      seen[mode].home = await rested("plain", 200);
      for (const tag of TAGS) seen[mode][tag] = await hovered(tag, -300);
    }
    const n = seen.native;
    const p = seen.patched;

    // Native: the look's own pin, and the canary.
    check(
      "native: the look pins a plain reply's button under the pinned prompt",
      n.plain.pos === "sticky" && near(n.plain.btnTop, n.plain.pin),
      `button top ${n.plain.btnTop}, pin ${n.plain.pin}`,
    );
    check(
      "native: a math reply's button scrolls away with its block",
      n.math.math && n.math.btnBottom < 0,
      `math ${n.math.math}, button bottom ${n.math.btnBottom}`,
    );

    check(
      "native: at rest a plain reply's button scrolls away with its block",
      n.rest.plain.btnBottom < 0,
      `button bottom ${n.rest.plain.btnBottom}`,
    );

    // Rest: plain, list and math alike, by the turn's reach, the fill under
    // a stuck button only.
    for (const tag of ["plain", "list", "math"]) {
      const g = p.rest[tag];
      check(
        `rest: the ${tag} block's button stays under the pinned prompt with the pointer away`,
        g.pos === "sticky" &&
          !g.below &&
          g.pin > 0 &&
          near(g.btnTop, g.pin) &&
          g.onTop,
        `button top ${g.btnTop}, pin ${g.pin}, below "${g.below}", ${g.pos}, on top ${g.onTop}`,
      );
    }
    const clear = "rgba(0, 0, 0, 0)";
    check(
      "rest: a stuck button takes the look's own fill, drawn under it",
      !!p.rest.plain.fill &&
        p.rest.plain.fill === p.plain.bg &&
        p.rest.plain.bg === clear,
      `fill ${p.rest.plain.fill}, hovered ${p.plain.bg}, own ${p.rest.plain.bg}`,
    );
    check(
      "rest: at its place the button keeps the look's resting look",
      !p.home.fill &&
        p.home.bg === n.home.bg &&
        near(p.home.btnTop, n.home.btnTop),
      `fill ${p.home.fill}, ${p.home.btnTop} against native ${n.home.btnTop}`,
    );
    check(
      "rest: a hovered block's button shows the look's own fill alone",
      !p.plain.fill && p.plain.bg !== clear && p.plain.bg === n.plain.bg,
      `fill ${p.plain.fill}, own ${p.plain.bg} against native ${n.plain.bg}`,
    );

    // Pinned: plain, list and math alike.
    for (const tag of ["plain", "list", "math"]) {
      const g = p[tag];
      check(
        `pinned: the ${tag} block's button sits where the look's pin puts it`,
        g.pos === "sticky" && g.pin > 0 && near(g.btnTop, g.pin) && g.onTop,
        `button top ${g.btnTop}, pin ${g.pin}, ${g.pos}, on top ${g.onTop}`,
      );
    }
    check(
      "pinned: the math root is marked and clipped, nothing to scroll sideways",
      p.math.math && p.math.fit && p.math.ovx === "clip" && !p.math.wide,
      JSON.stringify({
        math: p.math.math,
        fit: p.math.fit,
        ovx: p.math.ovx,
        wide: p.math.wide,
      }),
    );

    // Wide: native place and sideways scroll kept.
    check(
      "wide: a reply whose math is wider than the chat keeps its sideways scroll",
      p.wide.math &&
        !p.wide.fit &&
        p.wide.wide &&
        p.wide.ovx === n.wide.ovx &&
        p.wide.ovx !== "clip",
      JSON.stringify({ fit: p.wide.fit, wide: p.wide.wide, ovx: p.wide.ovx }),
    );
    check(
      "wide: and its block's button keeps its native place",
      near(p.wide.btnTop, n.wide.btnTop) && p.wide.btnBottom < 0,
      `${p.wide.btnTop} against native ${n.wide.btnTop}`,
    );
    check(
      "wide: at rest too",
      near(p.rest.wide.btnTop, n.rest.wide.btnTop) && !p.rest.wide.fill,
      `${p.rest.wide.btnTop} against native ${n.rest.wide.btnTop}`,
    );
    check(
      "think: at rest a thinking block's code keeps the look's own place",
      near(p.rest.think.btnTop, n.rest.think.btnTop) &&
        p.rest.think.pos === n.rest.think.pos &&
        !p.rest.think.fill,
      `${p.rest.think.btnTop} ${p.rest.think.pos} against native ${n.rest.think.btnTop} ${n.rest.think.pos}`,
    );
    check(
      "think: a thinking block's code keeps the look's own place",
      near(p.think.btnTop, n.think.btnTop) && p.think.pos === n.think.pos,
      `${p.think.btnTop} ${p.think.pos} against native ${n.think.btnTop} ${n.think.pos}`,
    );

    // The rest runs on the patched bundle, as booted last.
    // Real wheel steps over the math block, the pointer kept on it.
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.evaluate(`void __to(__block("math"),120)`);
    await ctx.sleep(300);
    const at = await json(
      `(function(){var r=__block("math").getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+60}})()`,
    );
    await mouse("mouseMoved", at);
    await ctx.sleep(300);
    const steps = [];
    for (let i = 0; i < 6; i++) {
      await mouse("mouseWheel", at, { deltaX: 0, deltaY: 120 });
      await ctx.sleep(300);
      steps.push(await json(`__geom("math")`));
    }
    const under = steps.filter((g) => g.top < 0);
    check(
      "pinned: over real wheel steps the math block's button stays put",
      under.length >= 3 &&
        under.every((g) => near(g.btnTop, g.pin) && g.pos === "sticky"),
      under.map((g) => `${g.top}:${g.btnTop}`).join(" "),
    );

    // The block's end: once it comes within the button's reach of the pin,
    // the button leaves with it. The pointer goes just under the pin, on the
    // block's last lines, clear of the pinned prompt.
    const g0 = await hovered("math", -300);
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.evaluate(
      `void __to(__block("math"),${g0.pin + 20 - (g0.bottom - g0.top)})`,
    );
    await ctx.sleep(250);
    await mouse(
      "mouseMoved",
      await json(
        `(function(){var r=__block("math").getBoundingClientRect(),s=__sc().getBoundingClientRect();` +
          `return{x:r.left+r.width/2,y:s.top+${g0.pin}+10}})()`,
      ),
    );
    await ctx.sleep(300);
    const end = await json(`__geom("math")`);
    check(
      "pinned: the math block's button stops at its block's end",
      end.pos === "sticky" &&
        end.btnBottom <= end.bottom + 0.6 &&
        end.btnTop < end.pin,
      `button ${end.btnTop}-${end.btnBottom}, block bottom ${end.bottom}, pin ${end.pin}, ${end.pos}`,
    );

    // A formula coming in too wide unmarks the root, and its leaving marks it
    // again. The span is not React's, so React never touches it.
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.evaluate(`void (function(){var s=document.createElement("span");s.id="ccup-too-wide";
      s.style.cssText="display:inline-block;width:3000px;height:1px";
      __root("math").querySelector("p").appendChild(s)})()`);
    await ctx.sleep(300);
    const wide = await json(`__geom("math")`);
    check(
      "wide: a formula coming in too wide unmarks the root, which scrolls again",
      !wide.fit && wide.wide && wide.ovx !== "clip",
      JSON.stringify({ fit: wide.fit, wide: wide.wide, ovx: wide.ovx }),
    );
    await ctx.evaluate(`document.getElementById("ccup-too-wide").remove()`);
    await ctx.sleep(300);
    const back = await json(`__geom("math")`);
    check(
      "wide: and its leaving marks the root again",
      back.fit && back.ovx === "clip" && !back.wide,
      JSON.stringify({ fit: back.fit, wide: back.wide, ovx: back.ovx }),
    );

    // A typed key hides the cursor, which the hidden cursor pair makes hover
    // nothing (where the build carries it): wheel steps over a block keep its
    // button pinned all the same, with its fill.
    await mouse("mouseMoved", { x: 2, y: 2 });
    await ctx.evaluate(`void __to(__block("plain"),40)`);
    await ctx.sleep(300);
    const over = await json(
      `(function(){var r=__block("plain").getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+120}})()`,
    );
    await mouse("mouseMoved", over);
    await ctx.sleep(300);
    await ctx.evaluate(
      `document.querySelector('[aria-label="Message input"]').focus()`,
    );
    for (const type of ["keyDown", "keyUp"])
      await ctx.cdp("Input.dispatchKeyEvent", {
        type,
        key: "a",
        code: "KeyA",
        windowsVirtualKeyCode: 65,
        ...(type === "keyDown" ? { text: "a" } : {}),
      });
    await ctx.sleep(300);
    for (let i = 0; i < 4; i++) {
      await mouse("mouseWheel", over, { deltaX: 0, deltaY: 120 });
      await ctx.sleep(300);
    }
    const hid = await json(`__geom("plain")`);
    const gated = await ctx.evaluate(
      `document.querySelectorAll("[data-ccup-nohover]").length`,
    );
    check(
      "rest: after a typed key hides the cursor, wheel steps keep the button pinned",
      hid.top < 0 &&
        hid.pos === "sticky" &&
        near(hid.btnTop, hid.pin) &&
        (gated === 0 || !!hid.fill),
      `block top ${hid.top}, button top ${hid.btnTop}, pin ${hid.pin}, fill ${hid.fill}, ${gated} gated`,
    );

    const errors = await json(`window.__errors`);
    check("errors: nothing threw", errors.length === 0, errors[0]);
    await ctx.shot("copy-pin-look");
  } finally {
    server.close();
  }
  return ok;
}
