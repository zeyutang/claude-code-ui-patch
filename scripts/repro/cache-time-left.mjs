// Scenario for scripts/cdp-driver.mjs: the prompt cache's time left in the
// new look's input box (newLook.chatPromptCacheTimeLeft), on the REAL
// webview bundle booted against a stub host. The new look shows the minutes
// left on a warm prompt cache only in the model pill's tip; with the point on
// its footer shows Claude Code's own cache indicator (the clock and the
// minutes) whenever that tip carries them. Each pass boots one session, whose
// last reply's usage sets the cache's reading, in the native and the patched
// bundle:
//   cold     a 1h cache 2 hours old: the indicator as natively, the clock
//            alone, in the slot the look gives it
//   warm     a 1h cache 7 minutes old: natively no indicator shown and the
//            tip's minutes, patched the indicator with the tip's minutes, in
//            the cold clock's slot, on the row of the control after it and
//            clear of it, whole, in the look's quiet ink, its clock the cold
//            one's, its minutes past the clock at the look's gap, the footer
//            fitting as natively, and its own tip on hover
//   ttl5m    a 5m cache a minute old: patched, the tip's 4 minutes
//   doubt    a warm cache Claude Code cannot vouch for (no model served yet):
//            no minutes in the tip, and no indicator shown patched either
//   nocache  replies that report no cache use: no minutes, no indicator
//   narrow   the warm pass in a 300px chat: every control of the footer
//            inside the box and clear of the others
//   errors   nothing threw
//
//   node scripts/cdp-driver.mjs scripts/repro/cache-time-left.mjs 560 520
//
// The patched bundle is the compiled patcher's own output for the install
// (cacheTimeWebview, out/, so compile first), so the scenario runs exactly
// what an apply writes. The bundle is the newest Claude Code install under
// ~/.vscode/extensions or $CCUP_BUNDLE (the webview directory); the new
// look's script is CCUP's copy (ccup-new-look.js) where an apply has derived
// one, else index.js. A build that shows the minutes in the new look itself
// (2.1.333 and 2.1.334) runs the native warm checks alone.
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

// The point's fragment and line in an installed copy, for the native pass.
const FRAG_RE = /\/\*ccup:cacheTime\*\/[\s\S]*?\/\*ccup:cacheTimeEnd\*\//g;
const CSS_LINE_RE = /\n?\/\*ccup:cacheTimeCss\*\/[^\n]*/;

const R = "53535353-5353-4353-8353-535353535353";
const MODEL = "claude-opus-5-5";
// Each session's last reply: how long ago it came, the cache window its
// usage reports writing to (none: no cache use), and whether the replies
// name the model that served them.
const SESSIONS = {
  warm: { idleMin: 7, ttl: "1h", model: true },
  ttl5m: { idleMin: 1, ttl: "5m", model: true },
  doubt: { idleMin: 7, ttl: "1h", model: false },
  nocache: { idleMin: 7, ttl: null, model: true },
  cold: { idleMin: 120, ttl: "1h", model: true },
};
const usageOf = (ttl) =>
  ttl
    ? {
        input_tokens: 1,
        output_tokens: 1,
        cache_read_input_tokens: 600000,
        cache_creation_input_tokens: 26000,
        cache_creation: {
          [ttl === "5m"
            ? "ephemeral_5m_input_tokens"
            : "ephemeral_1h_input_tokens"]: 26000,
        },
      }
    : { input_tokens: 626000, output_tokens: 1 };

// The stub host (see the real-webview-mock notes): one session of two turns,
// a model the init state names, and a mode a pushed init frame reports, its
// turn ended by a result frame so the box rests. Responses go out
// synchronously, or the first render races ahead of get_claude_state.
const page = (s) => {
  const S = SESSIONS[s];
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css${location_qs()}">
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
</style></head><body class="vscode-dark" data-look="new">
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
const R = "${R}", NOW = Date.now(), IDLE = ${S.idleMin * 60e3};
const REPLIES = ["First answer.", "Second answer."];
const at = (i) => new Date(NOW - IDLE - (REPLIES.length - i) * 1000).toISOString();
const MESSAGES = REPLIES.flatMap((text, i) => [
  { type: "user", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i),
    message: { role: "user", content: [{ type: "text", text: "Prompt " + (i + 1) }] } },
  { type: "assistant", uuid: crypto.randomUUID(), session_id: R, parent_tool_use_id: null, timestamp: at(i + 1),
    message: { id: "msg_" + i, type: "message", role: "assistant",${S.model ? ` model: "${MODEL}",` : ""}
      content: [{ type: "text", text }], stop_reason: "end_turn", usage: ${JSON.stringify(usageOf(S.ttl))} } },
]);
const SESSION = { id: R, summary: "Cache", customTitle: "Cache", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const MODEL = { value: "default", label: "Default", displayName: "Opus 5.5",
  description: "Most capable", resolvedModel: "${MODEL}", supportsAutoMode: true,
  supportsFastMode: false, supportedEffortLevels: [] };
let launched = false;
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type !== "request" && msg.channelId && !launched) {
      launched = true;
      const push = (message, ms) => setTimeout(() => deliver({ type: "io_message",
        channelId: msg.channelId, message: { session_id: R, uuid: crypto.randomUUID(), ...message } }), ms);
      push({ type: "system", subtype: "init", permissionMode: "default", tools: [],
        mcp_servers: [], slash_commands: [], apiKeySource: "none", cwd: "/w" }, 300);
      push({ type: "result", subtype: "success", is_error: false, duration_ms: 1,
        duration_api_ms: 1, num_turns: 0, result: "" }, 600);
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
<script type="module" src="/wv/look.js${location_qs()}"></script>
</body></html>`;
};
// The bundle mode rides each file's query, so one server serves both.
let MODE = "native";
const location_qs = () => `?mode=${MODE}`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// Page helpers. __footer is the footer (it carries data-fit-stage), and
// __state reads it: its fit stage, its box, its visible children in order,
// the spacer's and the indicator host's places among them, the indicator
// (its state, role, text, box, ink, clock and minutes boxes, and whether it
// clips its content), the box right after its host, the model pill's tip,
// the look's quiet ink and icon size as the footer resolves them, and what
// threw.
const HELPERS = `(function(){
var rnd=function(v){return Math.round(v*100)/100};
var box=function(e){var r=e.getBoundingClientRect();return{left:rnd(r.left),top:rnd(r.top),right:rnd(r.right),bottom:rnd(r.bottom),width:rnd(r.width),height:rnd(r.height)}};
window.__footer=function(){return document.querySelector("[data-fit-stage]")};
var resolve=function(f,prop,val){var p=document.createElement("span");p.style.position="absolute";p.style.setProperty(prop,val);document.body.appendChild(p);
var v=getComputedStyle(p)[prop];p.remove();return v};
window.__state=function(){var f=__footer();if(!f)return null;
var kids=[].slice.call(f.children),shown=kids.filter(function(k){var r=k.getBoundingClientRect();return r.width>0&&r.height>0});
var ind=f.querySelector("[data-cache-window]"),host=ind&&ind.parentElement,out={fit:f.dataset.fitStage,footer:box(f),
kids:shown.map(function(k){return{cls:String(k.className).split(" ")[0]||k.tagName.toLowerCase(),box:box(k)}}),
spacerAt:kids.findIndex(function(k){return /(^| )spacer_/.test(String(k.className))}),hostAt:host?kids.indexOf(host):-1,
pillTip:(function(){var p=document.querySelector("button[role=combobox]");return p?(p.title||p.dataset.tip||""):null})(),
quiet:resolve(f,"color","var(--app-quiet-foreground)"),icon:parseFloat(resolve(f,"width","var(--app-icon,16px)")),errors:window.__errors};
if(ind){var svg=ind.querySelector("svg"),span=ind.querySelector(":scope>span"),cs=getComputedStyle(ind);
out.ind={state:ind.dataset.cacheWindow,role:ind.getAttribute("role"),text:ind.textContent,box:box(ind),color:cs.color,
shows:ind.checkVisibility({opacityProperty:true,visibilityProperty:true})&&host.checkVisibility({opacityProperty:true,visibilityProperty:true}),
clips:ind.scrollWidth>ind.clientWidth+0.5,svg:svg?box(svg):null,span:span?box(span):null,minutes:null};
if(span&&span.firstChild){var rg=document.createRange();rg.selectNodeContents(span);out.ind.minutes=box(rg)}
var next=kids.slice(kids.indexOf(host)+1).filter(function(k){return k.getBoundingClientRect().width>0})[0];out.next=next?box(next):null}
return out};
window.__tip=function(){return [].slice.call(document.querySelectorAll("[data-footer-overlay]")).map(function(e){return e.textContent}).join("|")};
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
  const nativeCss = readFileSync(join(dir, "newLook.css"), "utf8").replace(
    CSS_LINE_RE,
    "",
  );
  const lookNative = P.cacheTimeNative(nativeJs);
  const patched = lookNative ? null : P.cacheTimeWebview(nativeJs, nativeCss);
  const files = {
    native: { js: nativeJs, css: nativeCss },
    patched: patched ?? { js: nativeJs, css: nativeCss },
  };

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (lookNative) console.log("the build shows the minutes natively");
  else if (!check("the patcher builds the time left", !!patched)) return false;

  let session = "warm";
  const server = createServer((req, res) => {
    const [rel, qs] = req.url.split("?");
    const mode = new URLSearchParams(qs ?? "").get("mode") ?? "native";
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (rel === "/wv/look.js")
      res.writeHead(200, head(TYPES[".js"])).end(files[mode].js);
    else if (rel === "/wv/look.css")
      res.writeHead(200, head(TYPES[".css"])).end(files[mode].css);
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
    } else res.writeHead(200, head("text/html")).end(page(session));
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
  const move = (x, y) =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x,
      y,
      button: "none",
      buttons: 0,
    });
  const size = (width) =>
    ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width,
      height: ctx.viewport.height,
      deviceScaleFactor: 2,
      mobile: false,
    });
  // Boots a session in a bundle and reads the footer once the mode control
  // shows (it waits for the stub's init frame) and the pill's tip has had
  // its first reading.
  const boot = async (s, mode, width = ctx.viewport.width) => {
    session = s;
    MODE = mode;
    await size(width);
    await ctx.navigate(`${base}?s=${s}&mode=${mode}`);
    await ctx.evaluate(HELPERS);
    const ready = await until(
      `(function(){var f=window.__footer&&__footer();return !!f&&[].slice.call(document.querySelectorAll("fieldset button")).every(function(b){return getComputedStyle(b).visibility!=="hidden"})&&/Manual/.test(f.textContent)})()`,
    );
    await ctx.sleep(600);
    const st = await json("__state()");
    if (!check(`${s} ${mode}: the box boots, its mode shown`, !!ready && !!st))
      return null;
    return st;
  };
  const tipMinutes = (st) =>
    st?.pillTip?.match(/Prompt cache expires in about (\d+) min\./)?.[1];
  const near = (a, b, tol = 0.6) => Math.abs(a - b) <= tol;
  const overlaps = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;

  try {
    // cold: the indicator as natively, and the slot the look gives it.
    let cold = null;
    const errors = [];
    if (!lookNative) {
      const nCold = await boot("cold", "native");
      const pCold = await boot("cold", "patched");
      if (!nCold || !pCold) return false;
      check(
        "cold: the clock alone, as natively",
        nCold.ind?.state === "cold" &&
          pCold.ind?.state === "cold" &&
          pCold.ind.shows &&
          pCold.ind.text === "" &&
          pCold.hostAt === nCold.hostAt &&
          JSON.stringify(pCold.ind.box) === JSON.stringify(nCold.ind.box) &&
          pCold.ind.color === nCold.ind.color,
        `${JSON.stringify(pCold.ind)} vs ${JSON.stringify(nCold.ind)}`,
      );
      cold = pCold;
      errors.push(...nCold.errors, ...pCold.errors);
    }

    // warm, native: the minutes are in the pill's tip and nowhere else.
    const nWarm = await boot("warm", "native");
    if (!nWarm) return false;
    const tipNative = tipMinutes(nWarm);
    if (lookNative) {
      check(
        "warm native: the look shows the indicator with the minutes itself",
        nWarm.ind?.state === "warm" &&
          /^\d+m$/.test(nWarm.ind.text) &&
          nWarm.ind.shows,
        JSON.stringify(nWarm.ind),
      );
      check(
        "errors: nothing threw",
        nWarm.errors.length === 0,
        nWarm.errors.join(" | "),
      );
      return ok;
    }
    check(
      "warm native: the pill's tip carries the minutes, the footer shows none",
      !!tipNative && !nWarm.ind?.shows,
      `${JSON.stringify(nWarm.pillTip)} ${JSON.stringify(nWarm.ind)}`,
    );

    // warm, patched: Claude Code's own indicator in the footer.
    const pWarm = await boot("warm", "patched");
    if (!pWarm) return false;
    const ind = pWarm.ind;
    check(
      "warm: the footer shows the indicator with the tip's minutes",
      ind?.state === "warm" &&
        ind.role === "status" &&
        ind.shows &&
        ind.text === `${tipMinutes(pWarm)}m` &&
        tipMinutes(pWarm) === tipNative,
      `${JSON.stringify(ind?.text)} tip ${tipMinutes(pWarm)} native ${tipNative}`,
    );
    if (!ind) return false;
    await ctx.shot("warm");
    check(
      "warm: it sits in the slot the look gives the cold clock",
      cold !== null && pWarm.hostAt === cold.hostAt,
      `host ${pWarm.hostAt} cold ${cold?.hostAt} spacer ${pWarm.spacerAt}`,
    );
    check(
      "warm: it sits on the row of the control after it, clear of it",
      !!pWarm.next &&
        near(
          (ind.box.top + ind.box.bottom) / 2,
          (pWarm.next.top + pWarm.next.bottom) / 2,
          1,
        ) &&
        ind.box.right <= pWarm.next.left + 0.5,
      `${JSON.stringify(ind.box)} next ${JSON.stringify(pWarm.next)}`,
    );
    check(
      "warm: the indicator is whole, its minutes past the clock and inside its box",
      !ind.clips &&
        !!ind.minutes &&
        ind.minutes.left >= ind.svg.right - 0.5 &&
        ind.minutes.right <= ind.box.right + 0.5 &&
        near(ind.minutes.width, ind.span.width, 0.5),
      `${JSON.stringify(ind.box)} minutes ${JSON.stringify(ind.minutes)} clips ${ind.clips}`,
    );
    check(
      "warm: in the look's quiet ink, its clock the cold one's",
      ind.color === pWarm.quiet &&
        ind.color === cold.ind.color &&
        near(ind.svg.width, cold.ind.svg.width) &&
        near(ind.svg.height, cold.ind.svg.height),
      `${ind.color} vs ${pWarm.quiet}, clock ${JSON.stringify(ind.svg)} vs ${JSON.stringify(cold.ind.svg)}`,
    );
    const gap = ind.span.left - ind.svg.right;
    check(
      "warm: the minutes start half an icon less 4px past the clock",
      near(gap, pWarm.icon / 2 - 4),
      `gap ${gap.toFixed(2)} icon ${pWarm.icon}`,
    );
    check(
      "warm: the footer fits as it does natively",
      pWarm.fit === nWarm.fit,
      `${pWarm.fit} vs ${nWarm.fit}`,
    );
    await move(
      (ind.box.left + ind.box.right) / 2,
      (ind.box.top + ind.box.bottom) / 2,
    );
    const tip = await until(`__tip()`, 3000);
    check(
      "warm: hovering it shows its own tip",
      tip === `Prompt cache warm, about ${tipMinutes(pWarm)} min left.`,
      JSON.stringify(tip),
    );
    await move(2, 2);
    errors.push(...nWarm.errors, ...pWarm.errors);

    // ttl5m: a 5-minute cache a minute old.
    const p5 = await boot("ttl5m", "patched");
    if (p5) {
      check(
        "ttl5m: the footer shows the tip's minutes of a 5-minute cache",
        p5.ind?.state === "warm" &&
          tipMinutes(p5) === "4" &&
          p5.ind.text === "4m",
        `${JSON.stringify(p5.ind?.text)} tip ${tipMinutes(p5)}`,
      );
      errors.push(...p5.errors);
    }

    // doubt and nocache: no minutes in the tip, none in the footer.
    for (const s of ["doubt", "nocache"]) {
      const st = await boot(s, "patched");
      if (!st) continue;
      check(
        `${s}: no minutes in the tip, and no indicator shown`,
        !tipMinutes(st) && !st.ind?.shows,
        `${JSON.stringify(st.pillTip)} ${JSON.stringify(st.ind)}`,
      );
      errors.push(...st.errors);
    }

    // narrow: every control inside the box and clear of the others.
    const pNarrow = await boot("warm", "patched", 300);
    if (pNarrow) {
      const kids = pNarrow.kids;
      const outside = kids.filter(
        (k) =>
          k.box.left < pNarrow.footer.left - 0.5 ||
          k.box.right > pNarrow.footer.right + 0.5,
      );
      const clash = [];
      for (let i = 0; i < kids.length; i++)
        for (let j = i + 1; j < kids.length; j++)
          if (overlaps(kids[i].box, kids[j].box))
            clash.push(`${kids[i].cls}/${kids[j].cls}`);
      await ctx.shot("narrow");
      const w = pNarrow.ind;
      check(
        "narrow: the indicator shows whole, every control inside the box, none overlapping",
        w?.state === "warm" &&
          !w.clips &&
          !!w.minutes &&
          w.minutes.right <= w.box.right + 0.5 &&
          outside.length === 0 &&
          clash.length === 0,
        `fit ${pNarrow.fit} outside ${outside.map((k) => k.cls)} clash ${clash}`,
      );
      errors.push(...pNarrow.errors);
    }
    check("errors: nothing threw", errors.length === 0, errors.join(" | "));
  } finally {
    server.close();
  }
  return ok;
}
