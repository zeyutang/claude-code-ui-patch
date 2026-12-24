// Scenario for scripts/cdp-driver.mjs: a session's name being edited, which
// only Enter saves (the always-on nameBlur and nameLeave points), on the REAL
// webview bundle booted as the sidebar against a stub host that lists four
// sessions, in each look the install ships. Session A boots on screen. Real
// clicks and typing start each edit, in the header's name box or in a row of
// the Session history list, and the checks assert:
//   enter      Enter saves the name, once, in either box, and a later edit
//              of the same name still ends unsaved with a click elsewhere
//   click      a click elsewhere, in the chat or in the list, discards the
//              edit and closes its box, the old name back in its place
//   left       so does leaving the session with the cursor still in the
//              header's box: by a new session the host asks for (the New
//              Session command, and in the new look VS Code's title bar
//              button, which takes no focus from the view), a session it
//              opens here, a session card, whose press keeps the focus too,
//              and `/clear`, which swaps the conversation. The header is on
//              the next session then, the cursor in its input box, while the
//              card on screen leaves the edit open
//   list       so do the list closing on an open row, by a click outside it
//              or its own button, and a switch that leaves the list open
//   named      the session on screen getting its id, a first one or the CLI's
//              own over one Claude Code only guessed, is no leaving: a row's
//              edit goes on
//   away       an edit the new look keeps open while the window is away is
//              still there on the way back, and a switch in the meantime
//              discards it (the old look discards it as the window goes)
//   escape     Escape still cancels an edit
//   native     without the two points a click elsewhere saves the name in
//              either box, and the header's box stays open over the next
//              session (once a build passes here by itself, the points can
//              be retired)
//   errors     nothing threw, and no patch reported a fault
//
//   node scripts/cdp-driver.mjs scripts/repro/name-edits.mjs 420 700
//
// The bundle served is the compiled patcher's own output for the live install
// (nameEditsWebview and the session cards', out/, so compile first), so the
// scenario runs exactly what an apply writes and doubles as the drift canary.
// The live bundle is found under ~/.vscode/extensions (newest Claude Code
// install) or via $CCUP_BUNDLE (the webview directory).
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

const id = (d) =>
  `${d.repeat(8)}-${d.repeat(4)}-4${d.repeat(3)}-8${d.repeat(3)}-${d.repeat(12)}`;
// A boots the view, or with ?new a new session does, and G is one the list
// first shows while that new session waits for its id (see named). N is the
// id the CLI gives it, and the conversation `/clear` begins.
const S = {
  A: id("1"),
  B: id("2"),
  C: id("3"),
  D: id("4"),
  G: id("7"),
  N: id("9"),
};
const TITLES = {
  A: "Name edits",
  B: "Lexer tests",
  C: "Parser cleanup",
  D: "Release notes",
  G: "Begun elsewhere",
};
const NEW = "A name typed here";

const page = (look, first) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/${look === "new" ? "newLook.css" : "index.css"}">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;
--vscode-list-activeSelectionBackground:#04395e;--vscode-list-hoverBackground:#2a2d2e;
--vscode-widget-border:#313131;--vscode-menu-background:#1f1f1f;
--vscode-toolbar-hoverBackground:#5a5d5e50;--vscode-icon-foreground:#cccccc;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${look === "new" ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}'${first ? ` data-initial-session="${first}"` : ""}></div>
<script>
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const S = ${JSON.stringify(S)}, TITLES = ${JSON.stringify(TITLES)}, NOW = Date.now();
const KEY = Object.fromEntries(Object.entries(S).map(([k, v]) => [v, k]));
window.__errors = []; window.__faults = [];
window.__ccupFault = (point, code) => window.__faults.push(point + " " + code);
// Chromium's notice for a ResizeObserver whose callback resizes what it
// observes, which the new look's boot raises natively, is no error.
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) ||
  window.__errors.push(String(e.message)));
addEventListener("unhandledrejection", (e) =>
  window.__errors.push(String((e.reason && e.reason.message) || e.reason)));
window.__listed = ["A", "B", "C", "D"];
const entry = (k, i) => ({ id: S[k], summary: TITLES[k], customTitle: TITLES[k],
  lastModified: NOW - (k === "G" ? 0 : (i + 1) * 60e3), lastActivity: NOW - (k === "G" ? 0 : (i + 1) * 60e3),
  archived: false, fileSize: 4096, gitBranch: "develop", isCurrentWorkspace: true });
const USAGE = { input_tokens: 1, output_tokens: 1 };
const msgs = (sid) => { const k = KEY[sid]; return !TITLES[k] ? [] : [
  { type: "user", uuid: "a" + sid.slice(1), session_id: sid, parent_tool_use_id: null,
    timestamp: new Date(NOW - 9e6).toISOString(), origin: { kind: "human" },
    message: { role: "user", content: [{ type: "text", text: "A prompt in " + TITLES[k] }] } },
  { type: "assistant", uuid: "b" + sid.slice(1), session_id: sid, parent_tool_use_id: null,
    timestamp: new Date(NOW - 8e6).toISOString(),
    message: { id: "msg_" + k, type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text: "A reply in " + TITLES[k] + "." }], stop_reason: "end_turn", usage: USAGE } } ]; };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
window.__push = (request) =>
  deliver({ type: "request", channelId: "", requestId: "p" + Math.random(), request });
// The frame a session's CLI opens with, naming it.
window.__name = (channelId, sid) => deliver({ type: "io_message", channelId, done: false,
  message: { type: "system", subtype: "init", session_id: sid, model: "claude-fable-5", permissionMode: "default",
    tools: [], mcp_servers: [], slash_commands: [], uuid: crypto.randomUUID() } });
// Each session's channel as launched (a new session's under ""), how many
// prompts were sent, and the names saved.
window.__chan = {}; window.__prompts = 0; window.__names = [];
const MODEL = { value: "default", label: "Default", displayName: "Fable 5", description: "Most capable",
  resolvedModel: "claude-fable-5", supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "launch_claude") window.__chan[KEY[msg.resume] ?? ""] = msg.channelId;
    if (msg && msg.type === "io_message" && msg.message.type === "user") window.__prompts++;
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
        resp = { type: "get_claude_state_response",
          config: { experimentGates: {}, models: [MODEL], unavailable_models: [], modelSetting: "default" } };
        break;
      case "list_sessions_request":
        resp = { type: "list_sessions_response", sessions: window.__listed.map(entry), folderKey: "k" };
        break;
      case "list_remote_sessions":
        resp = { type: "list_remote_sessions_response", sessions: [] };
        break;
      case "get_session_groups":
        resp = { type: "get_session_groups_response", groups: [] };
        break;
      case "rename_session":
        window.__names.push((KEY[r.sessionId] ?? r.sessionId) + ": " + r.title);
        resp = { type: "rename_session_response", skipped: false };
        break;
      case "engine_ui_state":
        resp = { available: false };
        setTimeout(() => deliver({ type: "request", channelId: msg.channelId,
          requestId: "s" + msg.requestId, request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response", messages: msgs(r.sessionId), sessionDiffs: [] };
        break;
      case "get_code_colors":
        resp = { type: "get_code_colors_response", colors: {}, boldKeywords: false, thumbColors: {}, ownColors: {} };
        break;
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
</script>
<script type="module" src="/wv/index.js"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

const INPUT = '[aria-label="Message input"]';
const LIST =
  '[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])';
// The header's own buttons, which the new look leaves to VS Code's title bar
// in the side bar (2.1.339 on).
const HEAD_HISTORY = 'button[aria-label="Session history"]';
const HEAD_NEW = 'button[aria-label="New session"]';

export async function run(ctx) {
  const dir = liveBundleDir();
  console.log(`bundle: ${dir}`);
  const P = loadPatcher();
  const web = readFileSync(join(dir, "index.js"), "utf8").replace(
    /\/\*ccup:name(Blur|Leave)(?::\w+)?\*\/[\s\S]*?\/\*ccup:name\1End\*\//g,
    "",
  );
  const looks = existsSync(join(dir, "newLook.css")) ? ["old", "new"] : ["old"];
  const cards = {
    old: P.sessionCardsWebview,
    new: P.sessionCardsLookWebview,
  };
  const cls = (key) => web.match(new RegExp(`${key}:"(${key}_[-\\w]+)"`))?.[1];
  const NAME = `.${cls("titleInput")}`;
  const TITLE = `.${cls("titleTextInner")}`;
  const ROW_NAME = `.${cls("sessionNameEditing")}`;

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  const edited = P.nameEditsWebview(web);
  if (!check("the patcher builds both points into this bundle", !!edited))
    return false;
  // Each look's bundle, native but for the session cards, and with the points.
  const serve = {};
  for (const look of looks) {
    serve[`${look} native`] = cards[look](web, "line");
    serve[`${look} patched`] = cards[look](edited, "line");
  }

  let look = "old";
  let mode = "patched";
  const server = createServer((req, res) => {
    const rel = req.url.split("?")[0];
    const head = (type) => ({
      "content-type": type,
      "cache-control": "no-store",
    });
    if (rel === "/wv/index.js")
      res.writeHead(200, head(TYPES[".js"])).end(serve[`${look} ${mode}`]);
    else if (rel.startsWith("/wv/")) {
      let body;
      try {
        body = readFileSync(join(dir, rel.slice(4)));
      } catch {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(200, head(TYPES[extname(rel)] ?? "application/octet-stream"))
        .end(body);
    } else
      res
        .writeHead(200, head("text/html"))
        .end(page(look, /\?new/.test(req.url) ? "" : S.A));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
  const until = async (expr, ms = 4000) => {
    for (let t = 0; t < ms; t += 40) {
      const v = await ctx.evaluate(
        `(function(){try{return !!(${expr})}catch(e){return false}})()`,
      );
      if (v) return true;
      await ctx.sleep(40);
    }
    return false;
  };
  const json = async (expr) =>
    JSON.parse(await ctx.evaluate(`JSON.stringify(${expr})`));
  const mouse = (type, at, button = "left") =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type,
      ...at,
      button: type === "mouseMoved" ? "none" : button,
      buttons: type === "mousePressed" ? (button === "right" ? 2 : 1) : 0,
      clickCount: type === "mouseMoved" ? 0 : 1,
    });
  const click = async (at, button) => {
    if (!at) return false;
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"])
      await mouse(type, at, button);
    return true;
  };
  const middle = (expr) =>
    json(
      `(function(){var e=${expr};if(!e)return null;var r=e.getBoundingClientRect();` +
        `return r.width?{x:r.x+r.width/2,y:r.y+r.height/2}:null})()`,
    );
  const key = async (k, vk, text) => {
    for (const type of [text ? "keyDown" : "rawKeyDown", "keyUp"])
      await ctx.cdp("Input.dispatchKeyEvent", {
        type,
        key: k,
        code: k,
        windowsVirtualKeyCode: vk,
        ...(text && type === "keyDown" && { text }),
      });
    await ctx.sleep(150);
  };
  const enter = () => key("Enter", 13, "\r");
  const escape = () => key("Escape", 27);
  const push = (request) =>
    ctx.evaluate(`window.__push(${JSON.stringify(request)});true`);
  const card = (k) => q(`.ccup-card[data-id="${S[k]}"]`);
  const clickCard = async (k) => {
    await ctx.evaluate(
      `(function(){var e=${card(k)};if(e)e.parentNode.scrollLeft=e.offsetLeft})()`,
    );
    await ctx.sleep(60);
    return click(await middle(card(k)));
  };

  const boot = async (first = "A") => {
    await ctx.navigate(first ? base : `${base}?new`);
    const up = await until(
      `${q(INPUT)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES[first] ?? "Untitled")}&&${card("B")}`,
      8000,
    );
    await ctx.sleep(150);
    return up;
  };
  // The header's box opened by a click on the name, and a list row's by the
  // row's own button, each with its name selected, typed over by `text`.
  const typeOver = async (box, text) => {
    const open = await until(`document.activeElement===${q(box)}`, 2000);
    if (open && text) await ctx.insertText(text);
    return open;
  };
  const editHeader = async (text) => {
    await click(await middle(q(TITLE)));
    return typeOver(NAME, text);
  };
  const openList = async () => {
    if (!(await click(await middle(q(HEAD_HISTORY)))))
      await push({ type: "side_bar_button", button: "history" });
    const up = await until(`${q(LIST)}&&${rowOf(TITLES.D)}`);
    await ctx.sleep(100);
    return up;
  };
  const rowOf = (name) =>
    `[].find.call(document.querySelectorAll(${JSON.stringify(`${LIST} button[id]`)}),function(b){` +
    `return b.textContent.indexOf(${JSON.stringify(name)})>=0})`;
  const editRow = async (k, text, name = TITLES[k]) => {
    if (!(await ctx.evaluate(`!!${q(LIST)}`)) && !(await openList()))
      return false;
    const at = rowOf(name);
    const pen = `[].find.call(${at}.querySelectorAll("[role=button]"),function(b){return(b.title||b.dataset.tip)==="Rename session"})`;
    // Off the row and on it again, which draws the row's buttons.
    for (const to of [null, await middle(at)])
      await mouse("mouseMoved", to ?? { x: 1, y: 1 });
    await until(pen, 1500);
    await click(await middle(pen));
    return typeOver(ROW_NAME, text);
  };
  // A click in the chat, clear of the list, and one in the list, clear of its
  // rows.
  const clickChat = async () => {
    const at = await json(
      `(function(){var d=${q(LIST)};for(var y=innerHeight-60;y>40;y-=20)for(var x=30;x<innerWidth;x+=60){` +
        `var e=document.elementFromPoint(x,y);if(e&&!(d&&d.contains(e))&&!e.closest("button,a,input,[contenteditable],.ccup-cards"))return{x:x,y:y}}return null})()`,
    );
    return click(at);
  };
  const clickInList = async () => click(await middle(q(`${LIST} input`)));

  // The boxes open, what the header shows, where the cursor is, whether the
  // list is open and D's row has its old name, and what was saved.
  const now = async () => ({
    ...(await json(
      `(function(){var n=${q(NAME)},r=${q(ROW_NAME)},t=${q(TITLE)},a=document.activeElement;return{` +
        `box:n?n.value:r?r.textContent:null,name:t&&t.textContent,list:!!${q(LIST)},` +
        `on:a===${q(INPUT)}?"input":a&&(a===n||a===r)?"box":a&&a.tagName,` +
        `d:!!${rowOf(TITLES.D)},saved:window.__names,bad:window.__errors.concat(window.__faults)}})()`,
    )),
  });
  const bad = [];
  // One edit left one way, on a page of its own.
  const pass = async (begin, leave, first) => {
    const up = await boot(first);
    const typed = up && (await begin());
    await leave();
    await ctx.sleep(250);
    const r = { up, typed, ...(await now()) };
    bad.push(...r.bad);
    delete r.bad;
    return r;
  };

  // How the host asks for a new session: by VS Code's title bar button where
  // the look leaves its own header without one, else by the command.
  const command = () => push({ type: "create_new_conversation" });
  const askNew = async () =>
    (await ctx.evaluate(`!!${q(HEAD_NEW)}`))
      ? command()
      : push({ type: "side_bar_button", button: "newSession" });
  const closeList = async () => {
    if (!(await click(await middle(q(HEAD_HISTORY)))))
      await push({ type: "side_bar_button", button: "hideHistory" });
  };
  const opened = () => push({ type: "activate_session", sessionId: S.B });
  const cleared = () =>
    ctx.evaluate(`window.__name(window.__chan.A,${JSON.stringify(S.N)});true`);
  const header = () => editHeader(NEW);
  const row = () => editRow("D", NEW);

  // An edit over, its box closed with nothing saved, and the header on a
  // session.
  const over = (r, name) =>
    r.typed && r.box === null && !r.saved.length && r.name === name;
  const said = (...r) => JSON.stringify(r);

  const ways = async () => {
    const at = `${look} look`;

    mode = "patched";
    // Enter saves, and the next edit of the same name opens unsaved again.
    let first;
    const again = (edit, off) => async () => {
      await enter();
      first = { ...(await now()), again: await edit("Another name") };
      await off();
    };
    const twice = await pass(header, again(editHeader, clickChat));
    const once = first;
    const rowTwice = await pass(
      row,
      again((text) => editRow("D", text, NEW), clickInList),
    );
    const rowOnce = first;
    check(
      `${at}, enter: Enter saves the name in either box, once, and a later edit there still ends unsaved`,
      [once, twice, rowOnce, rowTwice].every((r) => r.box === null) &&
        [once, rowOnce].every((r) => r.again) &&
        [once, twice].every((r) => r.name === NEW) &&
        [once, twice].every((r) => r.saved.join() === `A: ${NEW}`) &&
        [rowOnce, rowTwice].every((r) => r.saved.join() === `D: ${NEW}`),
      said(once, twice, rowOnce, rowTwice),
    );

    const off = await pass(header, clickChat);
    const offRow = await pass(row, clickInList);
    check(
      `${at}, click: a click elsewhere discards the edit and closes its box, the old name back`,
      over(off, TITLES.A) && over(offRow, TITLES.A) && offRow.list && offRow.d,
      said(off, offRow),
    );

    const asked = await pass(header, askNew);
    const byCommand = look === "new" ? await pass(header, command) : asked;
    const open = await pass(header, opened);
    let kept;
    const byCard = await pass(header, async () => {
      await clickCard("A");
      await ctx.sleep(200);
      kept = await now();
      await clickCard("B");
    });
    check(
      `${at}, left: a new session, one the host opens here, and a session card close the box with nothing saved, the cursor in the next input box`,
      over(asked, "Untitled") &&
        over(byCommand, "Untitled") &&
        over(open, TITLES.B) &&
        over(byCard, TITLES.B) &&
        [asked, byCommand, open, byCard].every((r) => r.on === "input"),
      said(asked, byCommand, open, byCard),
    );
    check(
      `${at}, left: the card on screen leaves the edit open`,
      kept.box === NEW && kept.on === "box" && !kept.saved.length,
      said(kept),
    );
    const byClear = await pass(header, cleared);
    check(
      `${at}, left: so does /clear, which swaps the conversation`,
      over(byClear, "Untitled"),
      said(byClear),
    );

    const outside = await pass(row, clickChat);
    const button = await pass(row, closeList);
    const stays = await pass(row, command);
    check(
      `${at}, list: the list closing, and a switch that leaves it open, discard a row's edit`,
      over(outside, TITLES.A) &&
        !outside.list &&
        over(button, TITLES.A) &&
        !button.list &&
        over(stays, "Untitled") &&
        stays.list &&
        stays.d,
      said(outside, button, stays),
    );

    // A new session with a prompt under way has no id until the CLI names it,
    // and meanwhile takes that of a session the list shows for the first
    // time, as you open it.
    const named = async (guess) => {
      let had;
      const r = await pass(
        async () => {
          await ctx.evaluate(`${q(INPUT)}.focus();true`);
          await ctx.insertText("Begin.");
          await enter();
          await until(`window.__chan[""]&&window.__prompts`);
          if (guess) await ctx.evaluate(`window.__listed.unshift("G");true`);
          const typed = await row();
          had = await ctx.evaluate(`location.search.includes("${S.G}")`);
          return typed;
        },
        () =>
          ctx.evaluate(
            `window.__name(window.__chan[""],${JSON.stringify(S.N)});true`,
          ),
        "",
      );
      const has = await ctx.evaluate(`location.search.includes("${S.N}")`);
      return { had, has, ...r };
    };
    const ids = [await named(false), await named(true)];
    check(
      `${at}, named: the session on screen getting its id, a guessed one's place included, leaves a row's edit open`,
      ids.every(
        (r, i) =>
          r.typed &&
          r.had === (i === 1) &&
          r.has &&
          r.box === NEW &&
          r.on === "box" &&
          !r.saved.length,
      ),
      said(...ids),
    );

    const { windowId } = await ctx.cdp("Browser.getWindowForTarget");
    const win = async (windowState) => {
      await ctx.cdp("Browser.setWindowBounds", {
        windowId,
        bounds: { windowState },
      });
      await ctx.sleep(200);
    };
    let left;
    const away = (meanwhile) => async () => {
      await win("minimized");
      left = {
        has: await ctx.evaluate("document.hasFocus()"),
        ...(await now()),
      };
      await meanwhile?.();
      await win("normal");
    };
    const back = await pass(header, away());
    const gone = left;
    const switched = await pass(header, away(opened));
    check(
      `${at}, away: an edit ${look === "new" ? "stays open while the window is away, and a switch in the meantime" : "ends unsaved as the window goes, and a switch in the meantime"} saves nothing`,
      gone.has === false &&
        !gone.saved.length &&
        (look === "new"
          ? gone.box === NEW && back.box === NEW && back.on === "box"
          : gone.box === null && over(back, TITLES.A)) &&
        over(switched, TITLES.B),
      said(gone, back, switched),
    );

    const cancelled = await pass(header, escape);
    const cancelledRow = await pass(row, escape);
    check(
      `${at}, escape: Escape cancels an edit in either box`,
      over(cancelled, TITLES.A) &&
        over(cancelledRow, TITLES.A) &&
        cancelledRow.list &&
        cancelledRow.d,
      said(cancelled, cancelledRow),
    );

    // The control: the same bundle without the two points.
    mode = "native";
    const kept0 = await pass(header, clickChat);
    const kept1 = await pass(row, clickInList);
    const open0 = [
      await pass(header, askNew),
      await pass(header, opened),
      await pass(header, () => clickCard("B")),
      await pass(header, cleared),
    ];
    check(
      `${at}, native: without the points a click elsewhere saves the name in either box, and the header's box stays open over the next session`,
      kept0.saved.join() === `A: ${NEW}` &&
        kept1.saved.join() === `D: ${NEW}` &&
        open0.every((r) => r.typed && r.box === NEW),
      said(kept0, kept1, ...open0),
    );
  };

  try {
    for (look of looks) {
      await ways();
      await ctx.shot(`name-edits-${look}`);
    }
    check(
      "nothing threw, and no patch reported a fault",
      !bad.length,
      bad.join("; "),
    );
  } finally {
    server.close();
  }
  return ok;
}
