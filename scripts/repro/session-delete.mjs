// Scenario for scripts/cdp-driver.mjs: the always-on session delete button,
// on the REAL webview bundle booted against a stub host, in each look the
// install ships. It checks that every persisted session row (live or
// archived) gets the button and the fresh active row none, and that on hover
// it sits on its siblings' line at their size: in the old look right of the
// archive or unarchive button, with the row's buttons ending 20px in from the
// list's edge (clear of VS Code's overlay scrollbar) and the time label where
// it was, and in the new look leading the group, left of rename, drawing the
// bundle's own trash (the one the look's queued messages show), with the group
// where the look puts it. It checks that a real click only arms it (the row's
// other buttons hide, a bold red "sure?" sits flush with the button group's
// edge on the button's side, and nothing is sent) and leaving the button
// disarms it, that a second click sends one confirmed delete_session with the
// row's id and title without opening the session and dims the row while the
// host works, that the row leaves the list once the host announces
// session_store_changed (what the host half sends after a delete), that the
// keyboard arms and confirms the same way (a held Enter never confirms, blur
// disarms), and that a refusal or a host without the handler leaves the row
// in place, the latter with the reload notice. In the new look it also sweeps
// the pointer across the group: the row keeps its highlight throughout, each
// button shows its own fill under the pointer and keeps its size, while with
// the patch's sheet off the look takes the highlight away over a button; and
// the trash takes the look's error label color under the pointer or the
// keyboard's focus, as the trash of the look's queued messages does. Where
// Claude Code's new look draws a delete of its own, last in the group (2.1.347
// on), a native pass shows it in a row, the control for the patched rows each
// keeping one delete button, the patch's.
//
// Last it checks that the button looks at its own work: at the rows drawn,
// once, a second later, and not at a list that stands. On pages broken on
// purpose so that a row draws another button that deletes, a second look a
// second later reports a row still showing one ("twins"), once for the page,
// and none whose row is gone by then. The breaks put back Claude Code's own
// button beside the patch's, as 2.1.347 drew it (own), put it back under
// another name, so only its icon tells (icon), and name the archive button a
// delete, so only its name does (name).
//
//   node scripts/cdp-driver.mjs scripts/repro/session-delete.mjs 760 620
//
// The bundle served is the compiled patcher's own output for the live install
// (sessionDeleteWebview, with faultPageWebview for the reports, out/, so
// compile first), so the scenario runs exactly what an apply writes and
// doubles as the drift canary for both halves. The live bundle is found under
// ~/.vscode/extensions (newest Claude Code install) or via $CCUP_BUNDLE (the
// webview directory, with extension.js beside it). The new look's pass takes
// the copy of the script an apply derives for that look where there is one.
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

const IDS = {
  live1: "11111111-1111-4111-8111-111111111111",
  live2: "22222222-2222-4222-8222-222222222222",
  live3: "33333333-3333-4333-8333-333333333333",
  arch1: "44444444-4444-4444-8444-444444444444",
  arch2: "55555555-5555-4555-8555-555555555555",
};
const NOTICE = "Reload the window to start using session delete.";
// The stub theme's error foreground, which the chip's text takes.
const RED = "rgb(244, 135, 113)";

// The stub host: just enough of the init state for the chat to mount (see the
// real-webview-mock notes), the session list below, and a delete_session
// handler that drops the row and announces the store change after
// __deleteDelay ms, refuses, or answers like a host without the handler.
// Other responses go out synchronously, or the first render races ahead of
// get_claude_state. The new look's page links the look's stylesheet, marks
// the body, and runs as an editor tab, whose header keeps the history button
// (in the sidebar the look moves it to VS Code's view title).
const page = (look, mode) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/${look === "new" ? "newLook.css" : "index.css"}">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-editor-font-weight:normal;--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#262626;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-errorForeground:#f48771;
--vscode-list-activeSelectionBackground:#04395e;--vscode-list-hoverBackground:#2a2d2e;
--vscode-widget-border:#313131;--vscode-menu-background:#1f1f1f;
--vscode-toolbar-hoverBackground:#5a5d5e50;--vscode-icon-foreground:#cccccc;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${look === "new" ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}'></div>
<script>
window.IS_SIDEBAR = ${look !== "new"}; window.IS_FULL_EDITOR = ${look === "new"}; window.IS_SESSION_LIST_ONLY = false;
window.__reqs = []; window.__notes = []; window.__deleteMode = "ok"; window.__deleteDelay = 0;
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
// observes, which the new look's boot raises natively, is no error.
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) ||
  window.__errors.push(String(e.message)));
const NOW = Date.now(), MIN = 60e3, DAY = 86400e3;
window.__sessions = [
  ["${IDS.live1}", "Katex 0.19.0 upgrade", 40 * MIN, false],
  ["${IDS.live2}", "Current branch merge into develop", 2 * DAY, false],
  ["${IDS.live3}", "Claude-code extension settings", 11 * DAY, false],
  ["${IDS.arch1}", "Prompt navigator git issue", 26 * DAY, true],
  ["${IDS.arch2}", "Markdown button placement conflict", 28 * DAY, true],
].map(([id, t, age, archived]) => ({ id, summary: t, customTitle: t,
  lastModified: NOW - age, lastActivity: NOW - age, archived, fileSize: 2048,
  gitBranch: "develop", isCurrentWorkspace: true }));
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const respond = (requestId, response) =>
  deliver({ type: "response", requestId, response });
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "ccup_fault") window.__faults.push(msg);
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    window.__reqs.push(r.type === "delete_session" ? r : r.type);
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
        resp = { type: "list_sessions_response",
          sessions: window.__sessions.map((s) => ({ ...s })), folderKey: "k" };
        break;
      case "get_session_groups":
        resp = { type: "get_session_groups_response", groups: [] };
        break;
      // The new look's theme follower.
      case "get_code_colors":
        resp = { type: "get_code_colors_response", colors: {}, boldKeywords: false,
          thumbColors: {}, ownColors: {} };
        break;
      case "show_notification":
        window.__notes.push([r.message, r.severity]);
        resp = { type: "show_notification_response" };
        break;
      case "delete_session":
        return setTimeout(() => {
          if (window.__deleteMode === "unknown")
            return respond(msg.requestId, { type: "error", error: "Unknown request type." });
          if (window.__deleteMode === "refuse")
            return respond(msg.requestId, { type: "delete_session_response", deleted: false });
          window.__sessions = window.__sessions.filter((s) => s.id !== r.sessionId);
          deliver({ type: "request", channelId: "", requestId: "store-" + Date.now(),
            request: { type: "session_store_changed" } });
          respond(msg.requestId, { type: "delete_session_response", deleted: true });
        }, window.__deleteDelay);
    }
    respond(msg.requestId, resp);
  },
});
</script>
<script type="module" src="/wv/index.js?look=${look}&mode=${mode}"></script>
</body></html>`;

// The patch's fragments (SDEL_FRAG_RE in the patcher), which the native pass
// takes off.
const FRAG_RE = /\/\*ccup:sdel:[-\w]+\*\/[\s\S]*?\/\*ccup:sdelEnd\*\//g;

// The breaks of the last part, each taking a patched script and giving one
// whose rows draw another button that deletes, or the same script where the
// build has nothing to break so. The patch keeps Claude Code's own button out
// with a false ahead of it, in two fragments around it.
const OWN_RE =
  /\/\*ccup:sdel:row\*\/!1&&\(\/\*ccup:sdelEnd\*\/([\s\S]*?)\/\*ccup:sdel:row\*\/\)\/\*ccup:sdelEnd\*\//;
const BREAKS = {
  own: (s) => s.replace(OWN_RE, "$1"),
  icon: (s) =>
    s.replace(OWN_RE, (_, own) =>
      own.replace('title:"Delete session"', 'title:"Clear session"'),
    ),
  name: (s) =>
    s.replace('title:"Archive session"', 'title:"Delete conversation"'),
};

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// A button of a row, by its title, which the new look's tip moves into
// data-tip while it shows.
const BTN = (title) =>
  `:is([title=${JSON.stringify(title)}],[data-tip=${JSON.stringify(title)}])`;
const DEL = BTN("Delete session");

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const host = readFileSync(join(dir, "..", "extension.js"), "utf8");
  const looks = existsSync(join(dir, "newLook.css")) ? ["old", "new"] : ["old"];
  const js = {};
  let nativeNew = null;
  for (const look of looks) {
    const base =
      look === "new" && existsSync(join(dir, "ccup-new-look.js"))
        ? "ccup-new-look.js"
        : "index.js";
    const text = readFileSync(join(dir, base), "utf8");
    const built = P.sessionDeleteWebview(text, host, look);
    js[look] = built && P.faultPageWebview(built, look);
    if (look === "new") nativeNew = text.replace(FRAG_RE, "");
  }
  console.log(`live bundle: ${dir}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  for (const look of looks) {
    const tag = look === "new" ? "new look: " : "";
    if (!check(`${tag}the patcher locates both halves' sites`, !!js[look]))
      return false;
  }

  const server = createServer((req, res) => {
    const [rel, query = ""] = req.url.split("?");
    const params = new URLSearchParams(query);
    const look = params.get("look") === "new" ? "new" : "old";
    const mode = params.get("mode") ?? "patched";
    if (rel === "/wv/index.js") {
      res
        .writeHead(200, { "content-type": TYPES[".js"] })
        .end(
          mode === "native"
            ? nativeNew
            : (BREAKS[mode]?.(js[look]) ?? js[look]),
        );
    } else if (rel.startsWith("/wv/")) {
      try {
        const file = join(dir, rel.slice(4));
        res
          .writeHead(200, {
            "content-type": TYPES[extname(file)] ?? "application/octet-stream",
          })
          .end(readFileSync(file));
      } catch {
        res.writeHead(404).end();
      }
    } else
      res.writeHead(200, { "content-type": "text/html" }).end(page(look, mode));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));

  const until = async (expr, ms = 8000) => {
    for (let t = 0; t < ms; t += 100) {
      const v = await ctx.evaluate(expr);
      if (v) return v;
      await ctx.sleep(100);
    }
    return null;
  };
  const mouse = (type, x, y) =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: "left",
      clickCount: type === "mouseMoved" ? 0 : 1,
    });
  const clickAt = async (x, y) => {
    await mouse("mouseMoved", x, y);
    await mouse("mousePressed", x, y);
    await mouse("mouseReleased", x, y);
  };
  const key = async (k, autoRepeat = false) => {
    const base = {
      key: k,
      code: k === " " ? "Space" : k,
      windowsVirtualKeyCode: k === " " ? 32 : 13,
    };
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: "keyDown",
      autoRepeat,
      ...base,
    });
    await ctx.cdp("Input.dispatchKeyEvent", { type: "keyUp", ...base });
  };
  // The open dropdown's row by its title, in page code.
  const ROW = (title) => `(() => {
    const dlg = document.querySelector('[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])');
    return dlg && [...dlg.querySelectorAll("button[id]")]
      .find((b) => b.textContent.includes(${JSON.stringify(title)}));
  })()`;
  // The patch's own sheet, which the helper adds on the first row it draws.
  const SHEET = `[...document.querySelectorAll("style")].find((s) => s.textContent.includes("data-ccup-sdel-bar"))`;
  // A row with its delete button, the archive or unarchive button beside it,
  // the rename button, its button group and time label, as client boxes in
  // CSS px, the right edge of the list's scroller, where an overlay scrollbar
  // draws, and the group's right edge and the time label's with the patch's
  // sheet off.
  const rowInfo = (title) =>
    ctx.evaluate(`(() => {
      const row = ${ROW(title)};
      if (!row) return null;
      const box = (el) => {
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { x: b.x, y: b.y, w: b.width, h: b.height };
      };
      const del = row.querySelector(${JSON.stringify(DEL)});
      const sib = row.querySelector(${JSON.stringify(`${BTN("Archive session")},${BTN("Unarchive session")}`)});
      const ren = row.querySelector(${JSON.stringify(BTN("Rename session"))});
      const bar = del && del.parentElement;
      const time = row.querySelector('[class*="sessionTime"]');
      let sc = row.parentElement;
      while (sc && !/auto|scroll/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
      const sheet = ${SHEET};
      let native = null;
      if (sheet && bar) {
        const was = sheet.disabled;
        sheet.disabled = true;
        native = { bar: box(bar), time: box(time) };
        sheet.disabled = was;
      }
      const svg = (el) => el && el.querySelector("svg");
      return { row: box(row), del: box(del), sib: box(sib), ren: box(ren),
        delSvg: box(svg(del)), sibSvg: box(svg(sib)),
        first: !!del && bar.firstElementChild === del,
        bar: box(bar), time: box(time), native,
        edge: sc ? sc.getBoundingClientRect().right : null,
        icon: svg(del) && { view: svg(del).getAttribute("viewBox"),
          set: svg(del).getAttribute("data-icon"),
          d: [...svg(del).querySelectorAll("path")].map((p) => p.getAttribute("d")) },
        sibIcon: svg(sib) && { view: svg(sib).getAttribute("viewBox"),
          set: svg(sib).getAttribute("data-icon") } };
    })()`);
  // The delete button's state, its button group (the row's actions span) and
  // the group's other buttons, and the box of the "sure?" chip, which is the
  // button's ::after: hit testing lands on the button wherever the chip
  // covers, so its edges are where that stops, walked in half pixels.
  const delState = (title) =>
    ctx.evaluate(`(() => {
      const row = ${ROW(title)};
      const del = row && row.querySelector(${JSON.stringify(DEL)});
      if (!del) return null;
      const b = del.getBoundingClientRect(), a = getComputedStyle(del, "::after");
      const bar = del.parentElement, g = bar.getBoundingClientRect();
      const others = [...bar.children].filter((x) => x !== del)
        .map((x) => [x.getAttribute("title") || x.dataset.tip, getComputedStyle(x).visibility]);
      const on = (x, y) => document.elementFromPoint(x, y) === del;
      const cy = b.y + b.height / 2;
      let l = b.right - 0.5, r = b.right - 0.5;
      while (l > g.x - 120 && on(l - 0.5, cy)) l -= 0.5;
      while (r < b.right + 120 && on(r + 0.5, cy)) r += 0.5;
      let t = cy, d = cy;
      while (t > b.y - 20 && on(l + 1, t - 0.5)) t -= 0.5;
      while (d < b.bottom + 20 && on(l + 1, d + 0.5)) d += 0.5;
      return { armed: del.hasAttribute("data-ccup-sdel-arm"),
        label: del.getAttribute("aria-label"), content: a.content,
        weight: a.fontWeight, color: a.color,
        svg: getComputedStyle(del.querySelector("svg")).visibility,
        del: { x: b.x, y: b.y, r: b.right, b: b.bottom },
        bar: { x: g.x, y: g.y, r: g.right, b: g.bottom, w: g.width }, others,
        name: row.querySelector('[class*="sessionName"]').getBoundingClientRect().width,
        chip: { l, r: r + 0.5, t, b: d + 0.5 },
        going: row.hasAttribute("data-ccup-sdel-going"),
        opacity: getComputedStyle(row).opacity };
    })()`);
  // Hover the row, then the delete button's center, which a press there hits.
  const toDelete = async (title) => {
    let g = await rowInfo(title);
    await mouse("mouseMoved", g.row.x + g.row.w / 2, g.row.y + g.row.h / 2);
    await ctx.sleep(150);
    g = await rowInfo(title);
    return { x: g.del.x + g.del.w / 2, y: g.del.y + g.del.h / 2, g };
  };
  // Every row of the dropdown, hovered once: the new look draws a row's
  // buttons only once it has been hovered or focused (2.1.341).
  const hoverRows = async () => {
    const at =
      await ctx.evaluate(`[...document.querySelectorAll("[role=dialog] button[id]")]
      .map((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })`);
    for (const [x, y] of at) {
      await mouse("mouseMoved", x, y);
      await ctx.sleep(60);
    }
  };
  // The row's background and, at each pointer step across its button group
  // in 1px steps, the row's background, the button under the pointer with
  // its background, and the delete icon's width.
  const sweep = async (title) => {
    const g = await rowInfo(title);
    const y = g.del.y + g.del.h / 2;
    await mouse("mouseMoved", g.row.x + 30, y);
    await ctx.sleep(100);
    const lit = await ctx.evaluate(
      `getComputedStyle(${ROW(title)}).backgroundColor`,
    );
    const steps = [];
    for (let x = Math.floor(g.bar.x) - 3; x <= g.bar.x + g.bar.w + 3; x++) {
      await mouse("mouseMoved", x, y);
      steps.push(
        await ctx.evaluate(`(() => {
          const row = ${ROW(title)};
          const btn = document.elementFromPoint(${x}, ${y})?.closest('[role="button"]');
          const mine = btn && row.contains(btn) ? btn : null;
          return { x: ${x}, row: getComputedStyle(row).backgroundColor,
            btn: mine && (mine.getAttribute("title") || mine.dataset.tip),
            fill: mine && getComputedStyle(mine).backgroundColor,
            icon: row.querySelector(${JSON.stringify(DEL)} + " svg").getBoundingClientRect().width };
        })()`),
      );
    }
    return { lit, steps };
  };
  // The colors of a row's delete and rename buttons, whether the delete
  // button shows the keyboard's focus, and the color the look's error label
  // resolves to in the button group, through a probe that takes no room
  // there, in page code.
  const colorsOf = (title) => `(() => {
    const row = ${ROW(title)};
    const del = row.querySelector(${JSON.stringify(DEL)});
    const ren = row.querySelector(${JSON.stringify(BTN("Rename session"))});
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;color:var(--app-error-label)";
    del.parentElement.appendChild(probe);
    const label = getComputedStyle(probe).color;
    probe.remove();
    return { del: getComputedStyle(del).color, ren: getComputedStyle(ren).color,
      focus: del.matches(":focus-visible"), label };
  })()`;
  const listed = (title) =>
    ctx.evaluate(
      `!!document.querySelector('[role=dialog]')?.textContent.includes(${JSON.stringify(title)})`,
    );
  const sentDeletes = () =>
    ctx.evaluate(`window.__reqs.filter((r) => typeof r === "object")`);
  const near = (a, b) => Math.abs(a - b) <= 0.5;
  const CLEAR = "rgba(0, 0, 0, 0)";

  // Boot a look's chat on the patched script, the native one or a broken one.
  const mount = async (look, tag, mode) => {
    await ctx.navigate(
      `http://127.0.0.1:${server.address().port}/?look=${look}&mode=${mode}`,
    );
    const mounted = await until(
      `!!document.querySelector('[aria-label="Session history"]')`,
    );
    const err = await ctx.evaluate(
      `document.getElementById("claude-error").textContent || window.__errors.join("; ")`,
    );
    if (!check(`${tag}chat mounted`, !!mounted, err || undefined)) return false;
    if (look === "new")
      check(
        `${tag}the page runs the new look`,
        (await ctx.evaluate("document.body.dataset.look")) === "new",
      );
    return true;
  };
  // The history dropdown opened by its button, and closed again.
  const openList = async () => {
    await ctx.evaluate(
      `document.querySelector('button[aria-label="Session history"]').click()`,
    );
    return until(`(() => {
      const d = document.querySelector('[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])');
      return d && d.textContent.includes("Archived sessions");
    })()`);
  };
  const closeList = async () => {
    for (const type of ["keyDown", "keyUp"])
      await ctx.cdp("Input.dispatchKeyEvent", {
        type,
        key: "Escape",
        code: "Escape",
        windowsVirtualKeyCode: 27,
      });
    return until(`!document.querySelector("[role=dialog]")`);
  };
  // Open a look's history dropdown with its archived sessions shown, each row
  // hovered once.
  const openHistory = async (look, tag, mode = "patched") => {
    if (!(await mount(look, tag, mode))) return false;
    if (!check(`${tag}history dropdown open`, !!(await openList())))
      return false;
    await ctx.evaluate(`[...document.querySelectorAll("[role=dialog] button")]
      .find((b) => b.textContent.includes("Archived sessions")).click()`);
    await until(
      `document.querySelector("[role=dialog]").textContent.includes("Markdown button placement conflict")`,
    );
    await hoverRows();
    return true;
  };
  // Whether each delete button of a row is the patch's, in order.
  const deletesOf = (title) =>
    ctx.evaluate(
      `[...((${ROW(title)})?.querySelectorAll(${JSON.stringify(DEL)}) ?? [])].map((b) => b.hasAttribute("data-ccup-sdel"))`,
    );

  try {
    if (looks.includes("new")) {
      const own = nativeNew.includes('title:"Delete session"');
      const tag = "new look, native: ";
      if (!(await openHistory("new", tag, "native"))) return false;
      const dels = await deletesOf("Katex 0.19.0 upgrade");
      check(
        `${tag}a row draws ${own ? "Claude Code's own delete" : "no delete on this build"}`,
        dels.length === (own ? 1 : 0) && !dels.some(Boolean),
        `${dels.length} delete buttons`,
      );
    }
    for (const look of looks) {
      const NEW = look === "new";
      const tag = NEW ? "new look: " : "";
      if (!(await openHistory(look, tag))) return false;

      const rows =
        await ctx.evaluate(`[...document.querySelectorAll("[role=dialog] button[id]")]
        .map((r) => [r.textContent, !!r.querySelector(${JSON.stringify(DEL)})])`);
      check(
        `${tag}every persisted row has a delete button`,
        rows.filter(([, d]) => d).length === 5,
        `${rows.filter(([, d]) => d).length} of ${rows.length} rows`,
      );
      check(
        `${tag}the fresh active row has none`,
        rows.some(([t, d]) => t.startsWith("Untitled") && !d),
      );

      // The trash the new look draws: the bundle's own, which its queued
      // messages draw too, read off the bundle served.
      const trash = NEW
        ? js[look].match(/name:"Trash",master16:\[\{d:"([^"]+)"\}\]/)?.[1]
        : null;
      for (const [title, sib] of [
        ["Katex 0.19.0 upgrade", "archive"],
        ["Prompt navigator git issue", "unarchive"],
      ]) {
        const { g } = await toDelete(title);
        await ctx.shot(`${NEW ? "new-" : ""}hover-${sib}`);
        const sized =
          g.del.w > 0 &&
          near(g.del.y, g.sib.y) &&
          near(g.del.h, g.sib.h) &&
          near(g.del.w, g.sib.w) &&
          near(g.delSvg.w, g.sibSvg.w) &&
          near(g.delSvg.h, g.sibSvg.h) &&
          g.del.x + g.del.w <= g.row.x + g.row.w + 0.5;
        if (!NEW) {
          check(
            `${title}: on hover, beside ${sib} at its size`,
            sized && g.del.x > g.sib.x,
            `delete ${JSON.stringify(g.del)}, ${sib} ${JSON.stringify(g.sib)}`,
          );
          // VS Code's overlay scrollbar covers the list's last 16px once
          // hovered (1.143 on macOS); headless runs draw none, so this reads
          // the inset.
          const inset = g.edge - (g.bar.x + g.bar.w);
          const timeIn = g.row.x + g.row.w - (g.time.x + g.time.w);
          check(
            `${title}: the buttons end 20px in from the list's edge, clear of the scrollbar, and the time label keeps its place`,
            g.edge !== null && inset >= 19.5 && near(timeIn, 8),
            `buttons ${inset}px in, time ${timeIn}px in from the row's edge`,
          );
          continue;
        }
        check(
          `new look: ${title}: on hover, it leads the group, left of rename, at ${sib}'s size`,
          sized && g.first && !!g.ren && g.del.x + g.del.w <= g.ren.x + 0.5,
          `delete ${JSON.stringify(g.del)}, rename ${JSON.stringify(g.ren)}`,
        );
        const dels = await deletesOf(title);
        check(
          `new look: ${title}: the row keeps one delete button, the patch's`,
          dels.length === 1 && dels[0],
          `${dels.length} delete buttons, ${dels.filter(Boolean).length} of them the patch's`,
        );
        check(
          `new look: ${title}: it draws the bundle's own trash, as the look's queued messages do`,
          !!trash &&
            g.icon.d.length === 1 &&
            g.icon.d[0] === trash &&
            g.icon.set !== null &&
            g.icon.set === g.sibIcon.set &&
            g.icon.view === g.sibIcon.view,
          JSON.stringify({ icon: g.icon, sib: g.sibIcon }),
        );
        // The look's list keeps a gutter of its own for its bar, so the
        // group keeps the place the look gives it.
        check(
          `new look: ${title}: the group and the time label stay where the look puts them`,
          !!g.native &&
            near(g.bar.x + g.bar.w, g.native.bar.x + g.native.bar.w) &&
            near(g.time.x, g.native.time.x),
          JSON.stringify({ bar: g.bar, time: g.time, native: g.native }),
        );
      }

      if (NEW) {
        // The row keeps its highlight across the group, the hovered button
        // shows its own fill on it, and the trash keeps its size under the
        // pointer, which the look's tip once took away (it moves the title
        // into data-tip while it shows).
        const T = "Current branch merge into develop";
        const { lit, steps } = await sweep(T);
        const on = steps.filter((s) => s.btn);
        check(
          "new look: across the group the row stays lit, and each hovered button shows its fill on it",
          lit !== CLEAR &&
            steps.every((s) => s.row === lit) &&
            new Set(on.map((s) => s.btn)).size === 3 &&
            on.every((s) => s.fill !== CLEAR),
          JSON.stringify({
            lit,
            off: steps.filter((s) => s.row !== lit).map((s) => s.x),
            unfilled: on.filter((s) => s.fill === CLEAR).map((s) => s.x),
          }),
        );
        check(
          "new look: the trash keeps its size under the pointer",
          new Set(steps.map((s) => s.icon)).size === 1,
          JSON.stringify([...new Set(steps.map((s) => s.icon))]),
        );
        // The control: the look's own rule takes the highlight away over a
        // button once the patch's sheet is off.
        await ctx.evaluate(`${SHEET}.disabled = true`);
        const off = await sweep(T);
        await ctx.evaluate(`${SHEET}.disabled = false`);
        check(
          "new look: with the patch's sheet off, the look takes the row's highlight away over a button",
          off.steps.some((s) => s.btn && s.row !== off.lit),
          JSON.stringify(off.steps.map((s) => [s.x, s.btn, s.row])),
        );

        // The trash under the pointer takes the look's error label color, as
        // the trash of its queued messages does, while at rest it keeps the
        // color of the row's other buttons, rename under the pointer keeps
        // the look's own hover color, and with the patch's sheet off the
        // hovered trash takes that color too.
        const g = await rowInfo(T);
        const y = g.del.y + g.del.h / 2;
        const tints = async (x) => {
          await mouse("mouseMoved", x, y);
          await ctx.sleep(100);
          return ctx.evaluate(colorsOf(T));
        };
        const rest = await tints(g.row.x + 30);
        const onDel = await tints(g.del.x + g.del.w / 2);
        await ctx.shot("new-hover-delete");
        const onRen = await tints(g.ren.x + g.ren.w / 2);
        await ctx.evaluate(`${SHEET}.disabled = true`);
        const offDel = await tints(g.del.x + g.del.w / 2);
        await ctx.evaluate(`${SHEET}.disabled = false`);
        check(
          "new look: the trash takes the look's error label color under the pointer, as the queued messages' trash does",
          onDel.del === onDel.label &&
            rest.del === rest.ren &&
            rest.del !== rest.label &&
            onRen.ren !== onRen.label &&
            offDel.del === onRen.ren,
          JSON.stringify({ rest, onDel, onRen, offDel }),
        );
      }

      // A first click arms the button and sends nothing.
      const T1 = "Markdown button placement conflict";
      let at = await toDelete(T1);
      const calm = await delState(T1);
      await clickAt(at.x, at.y);
      await ctx.sleep(100);
      let s = await delState(T1);
      await ctx.shot(`${NEW ? "new-" : ""}armed`);
      check(
        `${tag}a first click only arms the button`,
        s.armed &&
          s.label === "Confirm: delete session" &&
          (await sentDeletes()).length === 0 &&
          (await listed(T1)),
        JSON.stringify({ armed: s.armed, label: s.label }),
      );
      check(
        `${tag}the armed button shows a bold red "sure?" in place of its icon`,
        s.content === '"sure?"' &&
          Number(s.weight) >= 700 &&
          s.color === RED &&
          s.svg === "hidden",
        JSON.stringify({
          content: s.content,
          weight: s.weight,
          color: s.color,
        }),
      );
      check(
        `${tag}the group's other buttons hide while it is armed`,
        calm.others.length >= 2 &&
          calm.others.every(([, v]) => v === "visible") &&
          s.others.length === calm.others.length &&
          s.others.every(([, v]) => v === "hidden"),
        JSON.stringify({ before: calm.others, armed: s.others }),
      );
      check(
        `${tag}the group keeps its room, so the row does not reflow`,
        near(s.bar.w, calm.bar.w) &&
          near(s.bar.r, calm.bar.r) &&
          near(s.name, calm.name),
        JSON.stringify({ before: calm.bar, armed: s.bar }),
      );
      // The chip opens where the button sits: flush with the group's edge on
      // the button's side, so it covers the button under the pointer.
      check(
        NEW
          ? 'new look: "sure?" is flush with the group\'s left edge, over the button, and as tall as the group'
          : '"sure?" is flush with the group\'s right edge and as tall as the group',
        near(s.chip.t, s.bar.y) &&
          near(s.chip.b, s.bar.b) &&
          (NEW
            ? near(s.chip.l, s.bar.x) &&
              near(s.chip.l, s.del.x) &&
              s.chip.r > s.del.r &&
              s.chip.r <= s.bar.r
            : near(s.chip.r, s.bar.r) &&
              s.chip.l < s.del.x &&
              s.chip.l >= s.bar.x),
        `chip ${JSON.stringify(s.chip)}, group ${JSON.stringify(s.bar)}`,
      );
      check(
        `${tag}the dropdown stays open (the row's own click never fired)`,
        await ctx.evaluate(
          `!!document.querySelector('[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])')`,
        ),
      );

      // Leaving the button disarms it.
      await mouse("mouseMoved", at.g.row.x + 30, at.y);
      await ctx.sleep(100);
      s = await delState(T1);
      check(
        `${tag}leaving the button disarms it, and the other buttons come back`,
        !s.armed &&
          s.content === "none" &&
          s.label === null &&
          s.svg === "visible" &&
          s.others.every(([, v]) => v === "visible"),
        JSON.stringify({
          armed: s.armed,
          content: s.content,
          others: s.others,
        }),
      );

      // Two clicks delete: the request goes out confirmed, the row dims while
      // the host works, and it leaves the list on session_store_changed.
      await ctx.evaluate(`window.__deleteDelay = 600`);
      at = await toDelete(T1);
      await clickAt(at.x, at.y);
      await ctx.sleep(50);
      await clickAt(at.x, at.y);
      await ctx.sleep(150);
      s = await delState(T1);
      let sent = await sentDeletes();
      check(
        `${tag}a second click sends one confirmed delete_session with the row's id and title`,
        sent.length === 1 &&
          sent[0].sessionId === IDS.arch2 &&
          sent[0].title === T1 &&
          sent[0].confirmed === true,
        JSON.stringify(sent),
      );
      check(
        `${tag}the row dims while the host works`,
        s && s.going && Number(s.opacity) === 0.5 && !s.armed,
        s && JSON.stringify({ going: s.going, opacity: s.opacity }),
      );
      await ctx.shot(`${NEW ? "new-" : ""}going`);
      check(
        `${tag}the row leaves the list on session_store_changed`,
        !!(await until(
          `!document.querySelector("[role=dialog]")?.textContent.includes(${JSON.stringify(T1)})`,
        )),
      );
      check(
        `${tag}the dropdown stays open`,
        await ctx.evaluate(
          `!!document.querySelector('[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])')`,
        ),
      );
      await ctx.shot(`${NEW ? "new-" : ""}after-delete`);
      await ctx.evaluate(`window.__deleteDelay = 0`);

      // The keyboard: Enter arms, a held Enter's repeats do not confirm, blur
      // disarms, and a second press confirms.
      const T2 = "Current branch merge into develop";
      at = await toDelete(T2);
      await mouse("mouseMoved", at.g.row.x + 30, at.y);
      const focusDel = `(() => { const d = ${ROW(T2)}.querySelector(${JSON.stringify(DEL)}); d.focus(); return document.activeElement === d; })()`;
      check(
        `${tag}the delete button takes focus`,
        await ctx.evaluate(focusDel),
      );
      await key("Enter");
      await key("Enter", true);
      await key("Enter", true);
      await ctx.sleep(100);
      s = await delState(T2);
      check(
        `${tag}Enter arms, and a held Enter's repeats send nothing`,
        s.armed && (await sentDeletes()).length === 1,
        JSON.stringify({ armed: s.armed, sent: (await sentDeletes()).length }),
      );
      await ctx.evaluate(`document.activeElement.blur()`);
      await ctx.sleep(50);
      s = await delState(T2);
      check(`${tag}blur disarms`, !s.armed, JSON.stringify({ armed: s.armed }));
      await ctx.evaluate(focusDel);
      if (NEW) {
        // Under the keyboard's focus, the pointer elsewhere on the row, the
        // trash takes the error label color too.
        const c = await ctx.evaluate(colorsOf(T2));
        check(
          "new look: the trash takes the error label color under the keyboard's focus",
          c.focus && c.del === c.label && c.ren !== c.label,
          JSON.stringify(c),
        );
      }
      await key("Enter");
      await key(" ");
      sent = await sentDeletes();
      check(
        `${tag}Enter, then Space, deletes`,
        sent.length === 2 &&
          sent[1].sessionId === IDS.live2 &&
          sent[1].confirmed === true &&
          !!(await until(
            `!document.querySelector("[role=dialog]")?.textContent.includes(${JSON.stringify(T2)})`,
          )),
        JSON.stringify(sent[1]),
      );

      // A refusal and a host without the handler leave the row, live again.
      const T3 = "Claude-code extension settings";
      for (const mode of ["refuse", "unknown"]) {
        await ctx.evaluate(`window.__deleteMode = ${JSON.stringify(mode)}`);
        at = await toDelete(T3);
        await clickAt(at.x, at.y);
        await ctx.sleep(50);
        await clickAt(at.x, at.y);
        await ctx.sleep(300);
        s = await delState(T3);
        const notes = await ctx.evaluate(`window.__notes`);
        check(
          tag +
            (mode === "refuse"
              ? "a refusal: the row stays, undimmed and disarmed"
              : "a host without the handler: the reload notice, and the row stays"),
          (await listed(T3)) &&
            !s.going &&
            !s.armed &&
            Number(s.opacity) === 1 &&
            (mode === "refuse"
              ? notes.length === 0
              : notes.length === 1 &&
                notes[0][0] === NOTICE &&
                notes[0][1] === "warning"),
          JSON.stringify({ going: s.going, opacity: s.opacity, notes }),
        );
      }
      check(
        `${tag}the page raised no error`,
        (await ctx.evaluate("window.__errors.length")) === 0,
        await ctx.evaluate(`window.__errors.join("; ")`),
      );

      // The button's looks at its own work: past the last one this pass could
      // have coming, the list stands and no other is set.
      const told = () => ctx.evaluate(`[window.__looks, window.__faults]`);
      await ctx.sleep(2200);
      const [looked, sound] = await told();
      await ctx.sleep(1200);
      const [after] = await told();
      check(
        `${tag}the rows drawn are looked at and found right, a list that stands is not, and nothing is reported`,
        looked > 0 && after === looked && !sound.length,
        JSON.stringify({ looked, after, sound }),
      );
      for (const brk of Object.keys(BREAKS)) {
        if (BREAKS[brk](js[look]) === js[look]) continue;
        const lead = `${tag}broken, ${brk}: `;
        if (!(await mount(look, lead, brk))) return false;
        // A row drawn, and the list closed once the first look found it wrong.
        const T = "Katex 0.19.0 upgrade";
        const drawn = !!(await openList());
        const { row } = await rowInfo(T);
        await mouse("mouseMoved", row.x + row.w / 2, row.y + row.h / 2);
        const found = !!(await until(`window.__looks >= 2`, 3000));
        const buttons = await ctx.evaluate(
          `[...${ROW(T)}.querySelectorAll('[role="button"]')].map((b) => b.title || b.dataset.tip)`,
        );
        const closed = !!(await closeList());
        await ctx.sleep(1500);
        const [, early] = await told();
        check(
          `${lead}a row that went before the second look is not reported`,
          drawn && found && closed && !early.length,
          JSON.stringify({ buttons, found, closed, early }),
        );
        // The list opened again, and left to stand.
        await openList();
        await hoverRows();
        await until(`window.__faults.length`, 4000);
        await ctx.sleep(1200);
        const [, faults] = await told();
        check(
          `${lead}a row found with another delete button twice is reported, once for the page`,
          JSON.stringify(faults) ===
            JSON.stringify([
              {
                type: "ccup_fault",
                point: "sessionDelete",
                code: "twins",
                look,
              },
            ]) && !!P.FAULTS.twins,
          `${JSON.stringify(faults)}, "${P.FAULTS.twins}"`,
        );
      }
    }
  } finally {
    server.close();
  }
  return ok;
}
