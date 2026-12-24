// Scenario for scripts/cdp-driver.mjs: a session's name being edited as you
// move on (the always-on nameLeave and nameList points), on the REAL webview
// bundle booted as the sidebar against a stub host that lists four sessions,
// in each look the install ships. Session A boots on screen. Real clicks and
// typing start each edit, in the header's name box or in the Session history
// list, and the checks assert:
//   asked      with the cursor in the header's box, a new session the host
//              asks for (the New Session command, and in the new look VS
//              Code's title bar button, which takes no focus from the view)
//              finds the name saved to the session it was typed for, once,
//              the box closed, the header on the new session, and the cursor
//              in its input box
//   opened     the same for a session the host opens here
//   card       the same for a session card, whose press keeps the focus too,
//              while the card on screen leaves the edit open
//   cleared    the same as `/clear` swaps the conversation under the session,
//              the name going to the one left behind
//   guessed    but not for an id Claude Code only guessed, as the CLI's own
//              corrects it: no other session gets the name (in the old look)
//   away       an edit the new look keeps open while the window is away is
//              saved too, and its box closed, by a switch in the meantime
//              (the old look saves it as the window goes)
//   list       a name being edited in the list is saved, once, as the list
//              closes: by a click outside it, by a card, and by its button
//              (in the new look VS Code's, with no click in the view); and as
//              a switch leaves the list open, where the box alone closes
//   dropped    an edit cancelled with Escape, or left as it was, is saved
//              nowhere, whichever way it is left
//   native     without the two points each of those edits is lost, and the
//              header's box stays open over the next session (once a build
//              passes here by itself, the points can be retired)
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
// first shows while that new session waits for its id (see guessed). N is the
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
    /\/\*ccup:name(?:Leave|List)(?::\w+)?\*\/[\s\S]*?\/\*ccup:name(?:Leave|List)End\*\//g,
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
  const key = async (k, vk) => {
    for (const type of ["rawKeyDown", "keyUp"])
      await ctx.cdp("Input.dispatchKeyEvent", {
        type,
        key: k,
        code: k,
        windowsVirtualKeyCode: vk,
      });
  };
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
    await ctx.sleep(250);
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
    const up = await until(`${q(LIST)}&&${rowOf("D")}`);
    await ctx.sleep(100);
    return up;
  };
  const rowOf = (k) =>
    `[].find.call(document.querySelectorAll(${JSON.stringify(`${LIST} button[id]`)}),function(b){` +
    `return b.textContent.indexOf(${JSON.stringify(TITLES[k])})>=0})`;
  const editRow = async (k, text) => {
    if (!(await openList())) return false;
    await mouse("mouseMoved", (await middle(rowOf(k))) ?? { x: 0, y: 0 });
    const pen = `[].find.call(${rowOf(k)}.querySelectorAll("[role=button]"),function(b){return(b.title||b.dataset.tip)==="Rename session"})`;
    await until(pen, 1500);
    await click(await middle(pen));
    return typeOver(ROW_NAME, text);
  };
  // A click in the chat, clear of the list.
  const clickChat = async () => {
    const at = await json(
      `(function(){var d=${q(LIST)};for(var y=innerHeight-60;y>40;y-=20)for(var x=30;x<innerWidth;x+=60){` +
        `var e=document.elementFromPoint(x,y);if(e&&!d.contains(e)&&!e.closest("button,a,input,[contenteditable],.ccup-cards"))return{x:x,y:y}}return null})()`,
    );
    return click(at);
  };

  // The boxes open, what the header shows, where the cursor is, whether the
  // list is, and what was saved.
  const now = async () => ({
    ...(await json(
      `(function(){var n=${q(NAME)},r=${q(ROW_NAME)},t=${q(TITLE)},a=document.activeElement;return{` +
        `box:n?n.value:r?r.textContent:null,name:t&&t.textContent,list:!!${q(LIST)},` +
        `on:a===${q(INPUT)}?"input":a&&(a===n||a===r)?"box":a&&a.tagName,` +
        `saved:window.__names,bad:window.__errors.concat(window.__faults)}})()`,
    )),
  });
  const bad = [];
  // One edit left one way, on a page of its own.
  const pass = async (begin, leave, first) => {
    const up = await boot(first);
    const typed = up && (await begin());
    await leave();
    await ctx.sleep(350);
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

  const gone = (r, name, on = "input") =>
    r.typed && r.box === null && r.name === name && r.on === on;
  const once = (r, want) => r.saved.length === 1 && r.saved[0] === want;
  const said = (r) => JSON.stringify(r);

  const ways = async () => {
    const at = `${look} look`;

    mode = "patched";
    const asked = await pass(header, askNew);
    check(
      `${at}, asked: a new session the host asks for finds the name saved and the box closed, the cursor in its input box`,
      gone(asked, "Untitled") && once(asked, `A: ${NEW}`),
      said(asked),
    );
    const byCommand = await pass(header, command);
    const open = await pass(header, opened);
    check(
      `${at}, opened: so does one the New Session command starts, or the host opens here`,
      gone(byCommand, "Untitled") &&
        once(byCommand, `A: ${NEW}`) &&
        gone(open, TITLES.B) &&
        once(open, `A: ${NEW}`),
      JSON.stringify([byCommand, open]),
    );
    let kept;
    const byCard = await pass(header, async () => {
      await clickCard("A");
      await ctx.sleep(200);
      kept = await now();
      await clickCard("B");
    });
    check(
      `${at}, card: so does a session card's, while the card on screen leaves the edit open`,
      kept.box === NEW &&
        kept.on === "box" &&
        !kept.saved.length &&
        gone(byCard, TITLES.B) &&
        once(byCard, `A: ${NEW}`),
      JSON.stringify([kept, byCard]),
    );
    const byClear = await pass(header, cleared);
    check(
      `${at}, cleared: /clear, which swaps the conversation, leaves the name on the one left behind`,
      byClear.typed &&
        byClear.box === null &&
        byClear.name === "Untitled" &&
        once(byClear, `A: ${NEW}`),
      said(byClear),
    );

    // A new session with a prompt under way and no id yet takes that of a
    // session the list shows for the first time, as you open it, until the
    // CLI names the new one. The new look has no name to click in the side
    // bar until the session has one, and the code is the same in both.
    if (look === "old") {
      let guess;
      const guessed = await pass(
        async () => {
          await ctx.evaluate(`${q(INPUT)}.focus();true`);
          await ctx.insertText("Begin.");
          await ctx.cdp("Input.dispatchKeyEvent", {
            type: "keyDown",
            key: "Enter",
            code: "Enter",
            windowsVirtualKeyCode: 13,
            text: "\r",
          });
          await until(`window.__chan[""]&&window.__prompts`);
          await ctx.evaluate(`window.__listed.unshift("G");true`);
          await openList();
          await clickChat();
          guess = await until(
            `!${q(LIST)}&&!${q(TITLE)}.closest("button").disabled`,
            2000,
          );
          return guess && (await editHeader(NEW));
        },
        () =>
          ctx.evaluate(
            `window.__name(window.__chan[""],${JSON.stringify(S.N)});true`,
          ),
        "",
      );
      check(
        `${at}, guessed: an id Claude Code only guessed, corrected by the CLI, saves the name to no other session`,
        guess && guessed.typed && !guessed.saved.length,
        said(guessed),
      );
    }

    const { windowId } = await ctx.cdp("Browser.getWindowForTarget");
    const win = async (windowState) => {
      await ctx.cdp("Browser.setWindowBounds", {
        windowId,
        bounds: { windowState },
      });
      await ctx.sleep(200);
    };
    let left;
    const away = await pass(header, async () => {
      await win("minimized");
      left = {
        has: await ctx.evaluate("document.hasFocus()"),
        ...(await now()),
      };
      await opened();
      await ctx.sleep(200);
      await win("normal");
    });
    check(
      `${at}, away: an edit open as the window goes away is saved, and its box closed, by a switch in the meantime`,
      left.has === false &&
        (look === "new" ? left.box === NEW : left.box === null) &&
        away.box === null &&
        away.name === TITLES.B &&
        once(away, `A: ${NEW}`),
      JSON.stringify([left, away]),
    );

    const outside = await pass(row, clickChat);
    const listCard = await pass(row, () => clickCard("B"));
    const button = await pass(row, closeList);
    check(
      `${at}, list: a click outside the list, a card, and the list's own button each save the name in a row as the list closes`,
      [outside, listCard, button].every(
        (r) => r.typed && !r.list && r.box === null && once(r, `D: ${NEW}`),
      ),
      JSON.stringify([outside, listCard, button]),
    );
    const stays = await pass(row, command);
    check(
      `${at}, list: a switch that leaves the list open closes the row's box, its name saved`,
      stays.typed &&
        stays.list &&
        stays.box === null &&
        stays.name === "Untitled" &&
        once(stays, `D: ${NEW}`),
      said(stays),
    );

    // Escape leaves the cursor in no box, so what follows is no switch from
    // one, and an untouched name's box is closed like any other.
    const dropped = [
      await pass(
        async () => (await header()) && (await key("Escape", 27), true),
        opened,
      ),
      await pass(() => editHeader(), opened),
      await pass(
        async () => (await row()) && (await key("Escape", 27), true),
        clickChat,
      ),
      await pass(() => editRow("D"), clickChat),
    ];
    check(
      `${at}, dropped: an edit cancelled with Escape, or left as it was, is saved nowhere`,
      dropped.every((r) => r.typed && r.box === null && !r.saved.length) &&
        dropped.slice(0, 2).every((r) => r.name === TITLES.B) &&
        dropped.slice(2).every((r) => !r.list),
      JSON.stringify(dropped),
    );

    // The control: the same bundle without the two points.
    mode = "native";
    const lost = [
      await pass(header, askNew),
      await pass(header, opened),
      await pass(header, () => clickCard("B")),
      await pass(header, cleared),
    ];
    const lostRows = [await pass(row, clickChat), await pass(row, closeList)];
    check(
      `${at}, native: without the points the header's box stays open over the next session, and every one of those names is lost`,
      lost.every((r) => r.typed && r.box === NEW && !r.saved.length) &&
        lostRows.every((r) => r.typed && !r.list && !r.saved.length),
      JSON.stringify([lost, lostRows]),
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
