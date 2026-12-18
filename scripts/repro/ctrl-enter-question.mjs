// Scenario for scripts/cdp-driver.mjs: useCtrlEnterToSendEverywhere on the
// REAL webview bundle, booted against a stub host that raises question and
// permission cards in place of the input box. Real keys drive both bundles,
// native and patched, and every answer is read off what the webview posts to
// the host. The checks:
//   other    in a question's "Other" box, Cmd+Enter sends the answers once
//            every question has one, and moves on to the next question until
//            then, while plain Enter inserts a line break
//   card     elsewhere in a question card (a picked option, the Submit
//            answers button) Cmd+Enter or Ctrl+Enter sends the answers, as
//            "1" does; with a question unanswered it sends nothing and picks
//            or toggles nothing, and Shift+Cmd+Enter is no send
//   guard    in the new look, on a card that came up while a fold in the
//            transcript had focus, Cmd+Enter still sends, from an option and
//            from the "Other" box, while plain Enter is refused (the look
//            refuses every key but a digit there, and the chord is "1"),
//            the refusal only where the build has it (2.1.333 through
//            2.1.336; 2.1.337 dropped it)
//   errors   no send throws: since Claude Code 2.1.331 the accept call reads
//            the key event, and a send without one threw there
//   setting  with Claude Code's useCtrlEnterToSend off, the chord does
//            nothing in a card and plain Enter keeps its native role
//   feedback in a permission card's feedback box, plain Enter inserts a line
//            break and Cmd+Enter sends the feedback, while Cmd+Enter on the
//            card itself stays native (no answer)
//   native   the canaries: natively the chord sends nothing from the "Other"
//            box or a picked option (once they send, Claude Code has taken
//            the chord on itself)
// Every check runs in each look the install ships: the old look, and the new
// look (newLook.css, Claude Code 2.1.333 and later), whose page carries
// data-look="new" and runs CCUP's copy of the script when an apply has
// derived one (ccup-new-look.js).
//
//   node scripts/cdp-driver.mjs scripts/repro/ctrl-enter-question.mjs 520 760
//
// The patched bundle served is the compiled patcher's own output for the live
// install (uceWebview, out/, so compile first), so the scenario runs exactly
// what an apply writes and doubles as the drift canary. The native bundle is
// the live one with this point's fragments stripped. The live bundle is found
// under ~/.vscode/extensions (newest Claude Code install) or via $CCUP_BUNDLE
// (the webview directory).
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

const R = "66666666-6666-4666-8666-666666666666";
const ONE = [
  {
    question: "Which store holds the key?",
    header: "Store",
    multiSelect: false,
    options: [
      { label: "Keychain", description: "The macOS keychain" },
      { label: "File", description: "A dotfile" },
    ],
  },
];
const MULTI = [
  {
    question: "Which checks should run?",
    header: "Checks",
    multiSelect: true,
    options: [
      { label: "Lint", description: "Style rules" },
      { label: "Types", description: "The type checker" },
      { label: "Tests", description: "The unit tests" },
    ],
  },
];
const TWO = [
  {
    question: "First question?",
    header: "First",
    multiSelect: false,
    options: [
      { label: "Red", description: "Warm" },
      { label: "Blue", description: "Cool" },
    ],
  },
  {
    question: "Second question?",
    header: "Second",
    multiSelect: false,
    options: [
      { label: "Yes", description: "Go on" },
      { label: "No", description: "Stop here" },
    ],
  },
];

// A Bash call whose 40 lines of output the chat folds behind a "more lines"
// button, for the checks on a card that comes up while that button has focus.
const FOLD_MESSAGES = `
  { type: "assistant", uuid: "8b2d1f63-0000-4000-8000-000000000002", session_id: R,
    parent_tool_use_id: null, timestamp: new Date(NOW - 50e3).toISOString(),
    message: { id: "msg_fold", type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "tool_use", id: "toolu_fold", name: "Bash",
        input: { command: "ls /tmp", description: "List the temp directory" } }],
      stop_reason: "tool_use", usage: { input_tokens: 1, output_tokens: 1 } } },
  { type: "user", uuid: "8b2d1f63-0000-4000-8000-000000000003", session_id: R,
    parent_tool_use_id: null, timestamp: new Date(NOW - 45e3).toISOString(),
    message: { role: "user", content: [{ type: "tool_result", tool_use_id: "toolu_fold",
      content: Array.from({ length: 40 }, (_, i) => "line " + i).join(String.fromCharCode(10)) }] } },`;

// The stub host, as in card-text.mjs, with the native useCtrlEnterToSend set
// by the page's ctrl parameter and every posted message kept in __posted,
// and page errors (an unhandled rejection included) in __errors. The server
// serves the look's own sheet as index.css.
const page = (
  mode,
  ctrl,
  look,
  fold,
) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/index.css">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-sideBar-background:#181818;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${look === "new" ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script>
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
window.__posted = []; window.__errors = [];
// Chromium's notice for a ResizeObserver whose callback resizes what it
// watches is no exception, and the new look's boot raises it natively.
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) ||
  __errors.push(String(e.message || e.error)));
addEventListener("unhandledrejection", (e) =>
  __errors.push(String((e.reason && (e.reason.message || e.reason)) || e.reason)));
const R = "${R}", NOW = Date.now();
const MESSAGES = [
  { type: "user", uuid: "8b2d1f63-0000-4000-8000-000000000001", session_id: R,
    parent_tool_use_id: null, timestamp: new Date(NOW - 60e3).toISOString(),
    message: { role: "user", content: [{ type: "text", text: "Set up the key." }] } },${fold ? FOLD_MESSAGES : ""}
];
const SESSION = { id: R, summary: "Key setup", customTitle: "Key setup",
  lastModified: NOW, lastActivity: NOW, archived: false, fileSize: 4096,
  gitBranch: "develop", isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
window.deliver = deliver;
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    try { __posted.push(JSON.parse(JSON.stringify(msg))); } catch {}
    if (msg && msg.type === "launch_claude") window.__chan = msg.channelId;
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, useCtrlEnterToSend: ${ctrl}, speechToTextEnabled: false } };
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
        // The new look follows the theme's code colors; none keeps the
        // page's own (an empty answer threw there).
        resp = { type: "get_code_colors_response", colors: {}, boldKeywords: false,
          thumbColors: {}, ownColors: {} };
        break;
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
</script>
<script type="module" src="/wv/index.js?mode=${mode}"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// CDP modifier bits.
const ALT = 1;
const CTRL = 2;
const META = 4;
const SHIFT = 8;

// Each look the install ships, with the script and the sheet it loads: the
// new look runs CCUP's derived copy where an apply has written one.
function looksOf(dir) {
  const looks = { old: { js: "index.js", css: "index.css" } };
  if (existsSync(join(dir, "newLook.css")))
    looks.new = {
      js: existsSync(join(dir, "ccup-new-look.js"))
        ? "ccup-new-look.js"
        : "index.js",
      css: "newLook.css",
    };
  return looks;
}

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  console.log(`live bundle: ${dir}`);
  let ok = true;
  for (const [look, files] of Object.entries(looksOf(dir)))
    if (!(await suite(ctx, P, dir, look, files))) ok = false;
  return ok;
}

// Every check, in one look.
async function suite(ctx, P, dir, look, files) {
  const live = readFileSync(join(dir, files.js), "utf8");
  const native = P.uceWebview(live, false);
  const patched = P.uceWebview(live, true);
  const css = readFileSync(join(dir, files.css), "utf8");
  const cls = (key) =>
    native.match(new RegExp(`[,{]${key}:"(${key}_[-\\w]+)"`))?.[1];
  // The card's own refusal of a key meant for a transcript fold, whose
  // notice is the template "Key ignored. Click Submit, or press 1." (2.1.333
  // through 2.1.336).
  const foldGuard = native.includes("Key ignored. Click${");
  console.log(`${look} look: ${files.js}, ${files.css}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${look} look: ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds the point", !!patched)) return false;
  check(
    "the build places every fragment",
    [
      "render",
      "sig",
      "qgate",
      "qsub",
      "qclose",
      "perm",
      "submit",
      "card",
    ].every((t) => patched.includes(`/*ccup:uce:${t}*/`)),
  );

  const server = createServer((req, res) => {
    const [rel, qs] = req.url.split("?");
    const q = new URLSearchParams(qs ?? "");
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (rel === "/wv/index.js")
      res
        .writeHead(200, head(TYPES[".js"]))
        .end(q.get("mode") === "patched" ? patched : native);
    else if (rel === "/wv/index.css")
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
    } else
      res
        .writeHead(200, head("text/html"))
        .end(
          page(
            q.get("mode") ?? "native",
            q.get("ctrl") !== "0",
            look,
            q.get("fold") === "1",
          ),
        );
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const until = async (expr, ms = 8000) => {
    for (let t = 0; t < ms; t += 100) {
      const v = await ctx.evaluate(expr);
      if (v) return v;
      await ctx.sleep(100);
    }
    return null;
  };
  const json = async (expr) =>
    JSON.parse(await ctx.evaluate(`JSON.stringify(${expr})`));
  const mouse = (type, p) =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type,
      x: p.x,
      y: p.y,
      button: type === "mouseMoved" ? "none" : "left",
      buttons: type === "mousePressed" ? 1 : 0,
      clickCount: 1,
    });
  const click = async (p) => {
    await mouse("mouseMoved", p);
    await mouse("mousePressed", p);
    await mouse("mouseReleased", p);
    await ctx.sleep(150);
  };
  const center = (sel, i = 0) =>
    json(
      `(function(){var e=document.querySelectorAll(${JSON.stringify(sel)})[${i}];if(!e)return null;` +
        `var r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+Math.min(r.height/2,12)}})()`,
    );
  // Enter with the given modifiers. A plain Enter carries its text, as a
  // real one does, so an editable inserts its line break; a chord is the
  // keydown alone.
  const enter = async (modifiers = 0) => {
    const k = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 };
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: modifiers ? "rawKeyDown" : "keyDown",
      ...k,
      modifiers,
      ...(modifiers ? {} : { text: "\r", unmodifiedText: "\r" }),
    });
    await ctx.cdp("Input.dispatchKeyEvent", { type: "keyUp", ...k, modifiers });
    await ctx.sleep(400);
  };
  const type = async (text) => {
    await ctx.cdp("Input.insertText", { text });
    await ctx.sleep(150);
  };

  const OPTION = '[role="radio"],[role="checkbox"]';
  const OTHER = `.${cls("otherInput")}`;
  const QT = `.${cls("questionTextLarge")}`;
  const FEEDBACK = `.${cls("rejectMessageInput")}`;
  const HEADER = `.${cls("permissionRequestHeader")}`;
  // The card's primary button, by its label in question mode (the new look
  // says "Submit answer" for a single question since 2.1.334).
  const PRIMARY =
    `[...document.querySelectorAll(${JSON.stringify(`.${cls("permissionRequestContainer")} button`)})]` +
    `.find(function(b){return /Submit answers?/.test(b.textContent)})`;

  let rid = 0;
  const boot = async (mode, ctrl = true, fold = false) => {
    await ctx.navigate(
      `${base}?mode=${mode}&ctrl=${ctrl ? 1 : 0}${fold ? "&fold=1" : ""}`,
    );
    if (
      !(await until(`!!document.querySelector('[aria-label="Message input"]')`))
    )
      return false;
    return !!(await until(`!!window.__chan`));
  };
  const raise = async (toolName, inputs, sel) => {
    rid++;
    await ctx.evaluate(
      `deliver({type:"request",channelId:window.__chan,requestId:"card${rid}",` +
        `request:{type:"tool_permission_request",toolName:${JSON.stringify(toolName)},` +
        `inputs:${JSON.stringify(inputs)},suggestions:[],toolUseId:"toolu_${rid}"}})`,
    );
    const up = await until(`!!document.querySelector(${JSON.stringify(sel)})`);
    await ctx.sleep(900); // past the card's 500ms arming
    return !!up;
  };
  const ask = async (mode, questions, ctrl = true) =>
    (await boot(mode, ctrl)) &&
    (await raise("AskUserQuestion", { questions }, OPTION));
  const bash = async (mode) =>
    (await boot(mode)) &&
    (await raise(
      "Bash",
      { command: "ls -la /tmp", description: "List the temp directory" },
      HEADER,
    ));
  // The question card, raised while the transcript's "more lines" button
  // (the folded Bash output) has focus. Since 2.1.353 that output starts out
  // of sight, hidden until found, where the button takes no focus.
  const UNFOLD = "[data-unfold]";
  const askFolded = async (questions) =>
    (await boot("patched", true, true)) &&
    !!(await until(`!!document.querySelector(${JSON.stringify(UNFOLD)})`)) &&
    (await ctx.evaluate(
      `(function(){var e=document.querySelector(${JSON.stringify(UNFOLD)});` +
        `var h=e.closest("[hidden]");if(h)h.removeAttribute("hidden");` +
        `e.focus();return document.activeElement===e})()`,
    )) &&
    (await raise("AskUserQuestion", { questions }, OPTION));
  const cardText = () =>
    ctx.evaluate(
      `(document.querySelector(${JSON.stringify(`.${cls("permissionRequestContainer")}`)})||{}).textContent||""`,
    );
  // What the card answered: its result, or null while it has not.
  const answer = () =>
    json(
      `(function(){var m=__posted.filter(function(x){return x.type==="response"&&x.requestId==="card${rid}"})[0];` +
        `return m?m.response.result:null})()`,
    );
  const state = () =>
    json(
      `(function(){var a=document.activeElement,q=document.querySelector(${JSON.stringify(QT)}),` +
        `o=document.querySelector(${JSON.stringify(`${OTHER} [contenteditable]`)});` +
        `return{up:!!document.querySelector(${JSON.stringify(OPTION)}),` +
        `focus:!a?"none":a.closest(${JSON.stringify(OTHER)})?"other":(a.getAttribute("role")||a.tagName.toLowerCase())+":"+a.textContent.trim().slice(0,24),` +
        `picked:Array.prototype.map.call(document.querySelectorAll(${JSON.stringify(OPTION)}),function(e){return e.getAttribute("aria-checked")==="true"?1:0}).join(""),` +
        `q:q?q.textContent.slice(0,16):null,other:o?o.innerText:null,errors:__errors.slice()}})()`,
    );
  const option = (i) => center(OPTION, i);
  const errorsNone = async (name) => {
    const st = await state();
    check(`${name}: and nothing threw`, st.errors.length === 0, st.errors[0]);
  };

  try {
    // Native canaries: the chord sends nothing.
    if (!check("native: the question card comes up", await ask("native", ONE)))
      return false;
    await click(await option(2));
    await type("in the keychain");
    await enter(META);
    check(
      'native: Cmd+Enter in the "Other" box sends nothing',
      (await answer()) === null,
    );
    await ask("native", ONE);
    await click(await option(0));
    await enter(META);
    check(
      "native: Cmd+Enter on a picked option sends nothing",
      (await answer()) === null,
    );

    // The "Other" box.
    if (
      !check("patched: the question card comes up", await ask("patched", ONE))
    )
      return false;
    await click(await option(2));
    let st = await state();
    check(
      'other: a click on "Other" puts focus in its box',
      st.focus === "other",
      st.focus,
    );
    await type("in the");
    await enter();
    await type("keychain");
    st = await state();
    check(
      "other: plain Enter inserts a line break and sends nothing",
      /in the\n+keychain/.test(st.other ?? "") && (await answer()) === null,
      JSON.stringify(st.other),
    );
    await enter(META);
    let a = await answer();
    check(
      "other: Cmd+Enter sends the typed answer",
      a?.behavior === "allow" &&
        /in the\n+keychain/.test(
          a.updatedInput?.answers?.[ONE[0].question] ?? "",
        ),
      JSON.stringify(a),
    );
    await errorsNone("other");

    await ask("patched", TWO);
    await click(await option(2));
    await type("magenta");
    await enter(META);
    st = await state();
    check(
      "other: with a question still unanswered, Cmd+Enter moves on and sends nothing",
      st.q === "Second question?" && (await answer()) === null,
      JSON.stringify(st),
    );
    await click(await option(0));
    await enter(META);
    a = await answer();
    check(
      "other: then Cmd+Enter on the last pick sends both answers",
      a?.behavior === "allow" &&
        a.updatedInput?.answers?.["First question?"] === "magenta" &&
        a.updatedInput?.answers?.["Second question?"] === "Yes",
      JSON.stringify(a?.updatedInput?.answers),
    );

    // The rest of the card.
    await ask("patched", ONE);
    await click(await option(1));
    st = await state();
    check(
      "card: a click picks the option and keeps focus on it",
      st.picked === "010" && st.focus.startsWith("radio"),
      JSON.stringify(st),
    );
    await enter(META);
    a = await answer();
    check(
      "card: Cmd+Enter on the picked option sends the answer",
      a?.behavior === "allow" &&
        a.updatedInput?.answers?.[ONE[0].question] === "File",
      JSON.stringify(a),
    );
    await errorsNone("card");

    await ask("patched", ONE);
    await click(await option(0));
    await enter(CTRL);
    a = await answer();
    check(
      "card: so does Ctrl+Enter",
      a?.updatedInput?.answers?.[ONE[0].question] === "Keychain",
      JSON.stringify(a),
    );

    await ask("patched", ONE);
    await click(await option(0));
    await enter(META | SHIFT);
    check("card: Shift+Cmd+Enter sends nothing", (await answer()) === null);

    await ask("patched", ONE);
    st = await state();
    await enter(META);
    const after = await state();
    check(
      "card: with nothing picked, Cmd+Enter sends nothing and picks nothing",
      (await answer()) === null && after.picked === "000" && after.up,
      `${st.focus} -> ${JSON.stringify(after)}`,
    );

    await ask("patched", MULTI);
    await click(await option(0));
    await click(await option(2));
    st = await state();
    await enter(META);
    a = await answer();
    check(
      "card: on a multiple choice, Cmd+Enter sends the ticked options without toggling the focused one",
      st.picked === "1010" &&
        a?.updatedInput?.answers?.[MULTI[0].question] === "Lint, Tests",
      `${st.picked} ${JSON.stringify(a?.updatedInput?.answers)}`,
    );

    await ask("patched", TWO);
    await click(await option(0));
    await ctx.sleep(500); // the pick moves on to the second question
    st = await state();
    await enter(META);
    check(
      "card: on the second question, nothing picked there, Cmd+Enter sends nothing",
      st.q === "Second question?" && (await answer()) === null,
      JSON.stringify(st),
    );
    await click(await option(1));
    await ctx.evaluate(`void ${PRIMARY}.focus()`);
    st = await state();
    await enter(META);
    a = await answer();
    check(
      "card: Cmd+Enter on the Submit answers button sends both answers",
      st.focus.includes("Submit") &&
        a?.updatedInput?.answers?.["First question?"] === "Red" &&
        a?.updatedInput?.answers?.["Second question?"] === "No",
      `${st.focus} ${JSON.stringify(a?.updatedInput?.answers)}`,
    );

    // A card that comes up while a fold in the transcript has focus: the new
    // look (2.1.333 through 2.1.336) refuses every key but a digit there
    // until focus moves, as an Enter was meant for the fold, and the chord
    // answers as "1" does. The old look has neither the fold button nor the
    // guard.
    if (
      look === "new" &&
      check(
        'guard: the card comes up while the "more lines" button has focus',
        await askFolded(ONE),
      )
    ) {
      await click(await option(0));
      await ctx.evaluate(`void ${PRIMARY}.focus()`);
      if (foldGuard) {
        await enter();
        const said = await cardText();
        check(
          "guard: plain Enter on the Submit button is refused, as natively",
          (await answer()) === null && /Key ignored/.test(said),
          said.slice(0, 160),
        );
      } else
        console.log(
          `      ${look} look: guard: this build refuses no key meant for the fold`,
        );
      await enter(META);
      a = await answer();
      check(
        "guard: Cmd+Enter there sends the picked option, as 1 does",
        a?.updatedInput?.answers?.[ONE[0].question] === "Keychain",
        JSON.stringify(a?.updatedInput?.answers ?? a),
      );
      if (
        check(
          "guard: a second card comes up over the focused button",
          await askFolded(ONE),
        )
      ) {
        await click(await option(2));
        await type("in a file");
        await enter(META);
        a = await answer();
        check(
          'guard: Cmd+Enter in the "Other" box sends the typed answer',
          a?.updatedInput?.answers?.[ONE[0].question] === "in a file",
          JSON.stringify(a?.updatedInput?.answers ?? a),
        );
        await errorsNone("guard");
      }
    }

    // The native setting off: the chord stays native.
    await ask("patched", ONE, false);
    await click(await option(0));
    await enter(META);
    check(
      "setting: with useCtrlEnterToSend off, Cmd+Enter on a picked option sends nothing",
      (await answer()) === null,
    );
    await enter();
    a = await answer();
    check(
      "setting: and plain Enter there sends the answer, as natively",
      a?.updatedInput?.answers?.[ONE[0].question] === "Keychain",
      JSON.stringify(a),
    );

    // The permission card's feedback box.
    if (!check("feedback: the Bash card comes up", await bash("patched")))
      return false;
    await enter(META);
    check(
      "feedback: Cmd+Enter on the card itself answers nothing, as natively",
      (await answer()) === null &&
        !!(await ctx.evaluate(
          `!!document.querySelector(${JSON.stringify(HEADER)})`,
        )),
    );
    await click(await center(FEEDBACK));
    await type("use the");
    await enter();
    await type("other dir");
    check(
      "feedback: plain Enter in the feedback box inserts a line break and sends nothing",
      (await answer()) === null &&
        /use the\n+other dir/.test(
          await ctx.evaluate(
            `document.querySelector(${JSON.stringify(FEEDBACK)}).innerText`,
          ),
        ),
    );
    await enter(META);
    a = await answer();
    check(
      "feedback: Cmd+Enter sends the feedback",
      a?.behavior === "deny" && /use the\n+other dir/.test(a.message ?? ""),
      JSON.stringify(a),
    );
    await errorsNone("feedback");
    await ctx.shot(`ctrl-enter-question-${look}`);

    const err = await ctx.evaluate(
      `document.getElementById("claude-error").textContent`,
    );
    check("the app reported no error", !err, err.slice(0, 200));
  } finally {
    server.close();
  }
  return ok;
}
