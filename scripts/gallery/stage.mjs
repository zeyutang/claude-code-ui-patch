// Scenario for scripts/cdp-driver.mjs: the README's gallery figures, run by
// render.mjs, which says what they are. Each figure (figures.mjs) boots Claude
// Code's own webview in its new look against a stub host that plays a scene,
// drives it with real input, and hands back panels: clips of the page, or a
// drawn VS Code window around one. The stage here then sets the panels one
// above the other (or side by side), each under its label, with what marks the
// figure's point: outlines, a pointer, key caps.
//
// A figure renders the same each time: the page's clock starts at the scene's,
// its Math.random is seeded, the caret holds still, and an animation that never
// ends is held at its start.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pages } from "../repro/plan-preview.mjs";
import { FIGURES } from "./figures.mjs";
import {
  CHAT_PX,
  CODE_COLORS,
  CODE_FONT,
  CODE_PX,
  REPLY_FONT,
  css,
} from "./theme.mjs";

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};
const J = JSON.stringify;

// --- The stub host ---

// What the page runs ahead of Claude Code's script: the scene's clock, the
// host's answers, and window.__host, through which a figure plays the host
// (push a request, a CLI message on a session's channel, a card that asks).
// Answers go out synchronously, or the first render races ahead of them.
const stub = (scene) => `
const S = ${J(scene)};
{
  const Real = Date, skew = S.now - Real.now();
  window.__later = 0;
  window.Date = class extends Real {
    constructor(...a) { if (a.length) super(...a); else super(window.Date.now()); }
    static now() { return Real.now() + skew + window.__later; }
  };
  let seed = 7;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
window.__errors = [];
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) || __errors.push(String(e.message || e.error)));
addEventListener("unhandledrejection", (e) => __errors.push(String((e.reason && e.reason.message) || e.reason)));
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
localStorage.clear();
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const MODEL = { value: "default", label: "Default", displayName: "Opus 5.5", description: "Most capable",
  resolvedModel: "claude-opus-5-5", supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
const STATE = { sweptStaleChannels: false, authStatus: { authMethod: "claude_ai" },
  claudeSettings: { effective: {}, errors: [], sources: [] }, experimentGates: {}, modelSetting: "default",
  models: [MODEL], useCtrlEnterToSend: true, speechToTextEnabled: false, platform: "macos",
  focusViewEnabled: true, bookmarksSupported: true };
const CONFIG = { experimentGates: {}, models: [MODEL], unavailable_models: [], modelSetting: "default" };
const chan = {}, sent = [];
const entry = (s) => ({ id: s.id, summary: s.title, customTitle: s.title, lastModified: S.now - s.age * 60e3,
  lastActivity: S.now - s.age * 60e3, archived: false, fileSize: 4096, gitBranch: "main", isCurrentWorkspace: true });
const list = S.sessions.map(entry);
window.__host = {
  chan, sent, list, entry,
  push: (request) => deliver({ type: "request", channelId: "", requestId: "p" + Math.random(), request }),
  io: (id, message) => deliver({ type: "io_message", channelId: chan[id], done: false,
    message: { session_id: id, uuid: crypto.randomUUID(), parent_tool_use_id: null, ...message } }),
  ask: (id, toolName, inputs) => deliver({ type: "request", channelId: chan[id], requestId: "q" + Math.random(),
    request: { type: "tool_permission_request", toolName, inputs, suggestions: [], toolUseId: "toolu_" + Math.random() } }),
};
// A session opened at rest reports its mode, and its last turn's end.
const settle = (id) => setTimeout(() => {
  __host.io(id, { type: "system", subtype: "init", permissionMode: "default", tools: [], mcp_servers: [],
    slash_commands: [], apiKeySource: "none", cwd: "/work", model: MODEL.resolvedModel });
  __host.io(id, { type: "result", subtype: "success", is_error: false, duration_ms: 1, duration_api_ms: 1,
    num_turns: 0, result: "" });
}, 60);
const answer = (r, msg) => {
  switch (r.type) {
    case "init": return { state: STATE };
    case "get_claude_state": return { config: CONFIG };
    case "list_sessions_request": return { type: "list_sessions_response", sessions: list.map((s) => ({ ...s })), folderKey: "k" };
    case "list_remote_sessions": return { sessions: [] };
    case "get_session_groups": return { groups: [] };
    case "get_session_request": return { type: "get_session_response", messages: S.transcripts[r.sessionId] || [], sessionDiffs: [] };
    case "get_code_colors": return { colors: ${J(CODE_COLORS)}, boldKeywords: false, thumbColors: {}, ownColors: {} };
    case "get_session_bookmarks": return { bookmarks: (S.bookmarks || {})[r.sessionId] || [] };
    case "get_bookmarked_responses": return { texts: Object.fromEntries(r.uuids.map((u) => [u,
      Object.values(S.transcripts).flat().find((m) => m.uuid === u)?.message.content.map((b) => b.text || "").join("") ?? null])) };
    case "engine_ui_state":
      setTimeout(() => deliver({ type: "request", channelId: msg.channelId, requestId: "s" + msg.requestId,
        request: { type: "engine_surface_state", available: false } }));
      return { available: false };
    default: return {};
  }
};
window.acquireVsCodeApi = () => ({
  getState() {}, setState() {},
  postMessage(msg) {
    sent.push(msg);
    if (msg.type === "launch_claude") {
      const id = msg.resume || S.fresh || crypto.randomUUID();
      chan[id] = msg.channelId;
      if (msg.resume) settle(id);
    }
    if (msg.type !== "request") return;
    deliver({ type: "response", requestId: msg.requestId,
      response: { type: msg.request.type + "_response", ...answer(msg.request, msg) } });
  },
});`;

const THEMED =
  'class="vscode-dark" data-vscode-theme-kind="vscode-dark" data-vscode-theme-name="Dark Modern" data-vscode-theme-id="Dark Modern"';
const STEADY = "*{caret-animation:manual}";

const chatPage = (scene) => `<!doctype html><html><head><meta charset="utf-8">
<style>${css()}</style><link rel="stylesheet" href="/${scene.form}/newLook.css">
<style>html,body{height:100%}body{background:var(--vscode-sideBar-background)}${STEADY}${scene.css ?? ""}</style></head>
<body ${THEMED} data-look="new"><pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${scene.initial}"></div>
<script>${stub(scene).replace(/<\/(script)/gi, "<\\/$1")}</script>
<script type="module" src="/${scene.form}/${scene.form === "patched" ? "ccup-new-look.js" : "index.js"}"></script>
</body></html>`;

// The plan preview as the patched host serves it in the new look, with a
// stand-in for VS Code's API.
const planPage = (host) =>
  pages(host)
    .new.replaceAll("{{NONCE}}", "ccup")
    .replace(/<body([ >])/, `<body ${THEMED}$1`)
    .replace(
      "</head>",
      () =>
        `<style>${css()}body{background:var(--vscode-editor-background)}${STEADY}</style>` +
        `<script nonce="ccup">window.acquireVsCodeApi=()=>({postMessage(){},getState(){},setState(){}})</script></head>`,
    );

// The configuration panel's page (render.mjs writes it), with VS Code's part
// in place of its policy: the theme, and a stand-in API whose saved state
// names the tab to show.
const panelPage = (html, tab) =>
  html
    .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "")
    .replace(/<body([ >])/, `<body ${THEMED}$1`)
    .replace(
      "</head>",
      () =>
        `<style>${css()}html{background:var(--vscode-editor-background)}${STEADY}</style>` +
        `<script>window.acquireVsCodeApi=()=>({getState:()=>({tab:${J(tab)}}),setState(){},postMessage(){}})</script></head>`,
    );

// Serves the two copies' webview files under /native/ and /patched/, the chat
// at /chat, the plan at /plan, the configuration panel at /panel?tab=<look>,
// and the stage's own files from `extra`.
async function serve(work) {
  let scene;
  const extra = new Map();
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const path = url.pathname;
    const send = (type, body) =>
      res
        .writeHead(200, { "content-type": type, "cache-control": "no-store" })
        .end(body);
    if (path === "/chat") return send("text/html", chatPage(scene));
    if (path === "/plan")
      return send(
        "text/html",
        planPage(readFileSync(join(work, "patched", "extension.js"), "utf8")),
      );
    if (path === "/panel")
      return send(
        "text/html",
        panelPage(
          readFileSync(join(work, "panel.html"), "utf8"),
          url.searchParams.get("tab"),
        ),
      );
    if (extra.has(path)) return send(...extra.get(path));
    const [, form, ...rest] = path.split("/");
    try {
      const file = join(work, form, "webview", ...rest);
      send(
        TYPES[extname(file)] ?? "application/octet-stream",
        readFileSync(file),
      );
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    play: (s) => (scene = s),
    extra,
    close: () => server.close(),
  };
}

// --- Driving a scene ---

export const META = 4; // CDP's modifier bit for Cmd
const KEYS = {
  Enter: ["Enter", 13, "\r"],
  ArrowUp: ["ArrowUp", 38],
  Home: ["Home", 36],
  f: ["KeyF", 70],
};

// What a figure works with. A target is a selector, or a page expression after
// "js:".
function driver(ctx, srv) {
  const find = (t) =>
    t.startsWith("js:") ? `(${t.slice(3)})` : `document.querySelector(${J(t)})`;
  const ev = async (expression) => {
    const r = await ctx.cdp("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails)
      throw new Error(
        `${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text} in ${expression.slice(0, 160)}`,
      );
    return r.result.value;
  };
  const until = async (expr, what, ms = 10000) => {
    for (let t = 0; t < ms; t += 50) {
      if (await ev(`!!(${expr})`)) return;
      await ctx.sleep(50);
    }
    throw new Error(`never came: ${what}`);
  };
  const box = async (t) => {
    const b = await ev(
      `(()=>{const r=${find(t)}?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}})()`,
    );
    if (!b) throw new Error(`no element: ${t}`);
    return b;
  };
  const mouse = (type, p, more = {}) =>
    ctx.cdp("Input.dispatchMouseEvent", {
      type,
      x: p.x,
      y: p.y,
      button: type === "mouseMoved" && !more.buttons ? "none" : "left",
      ...more,
    });
  const frames = () =>
    ev(
      "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))",
    );
  const size = (width, height) =>
    ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 2,
      mobile: false,
    });
  const open = async (path, ready) => {
    await ctx.cdp("Page.navigate", { url: srv.base + path });
    await until(
      `document.readyState==="complete"&&location.pathname===${J(path.split("?")[0])}&&${ready}`,
      path,
    );
  };
  const k = {
    ev,
    until,
    box,
    size,
    sleep: ctx.sleep,
    // The chat playing a scene, once the session has settled and every code
    // block has its colors.
    async boot(scene, width, height) {
      await size(width, height);
      await mouse("mouseMoved", { x: width - 1, y: 1 });
      srv.play(scene);
      await open(
        "/chat",
        `!!document.querySelector('[aria-label="Message input"]')`,
      );
      await until(
        `[...document.querySelectorAll("#root pre>code[class*=language-]")].every(c=>c.querySelector('[class^="code-"]'))`,
        "the code's colors",
      );
      await ctx.sleep(900);
      const error = await ev(
        `__errors.join("; ")||document.getElementById("claude-error").textContent`,
      );
      if (error) throw new Error(`the page threw: ${error.slice(0, 300)}`);
    },
    // The plan preview showing a plan's HTML, its comments on.
    async plan(html, width, height) {
      await size(width, height);
      await open("/plan", `!!document.getElementById("comment-input")`);
      for (const m of [
        { type: "updateContent", html },
        { type: "setCommentsEnabled", enabled: true },
        {
          type: "setSizes",
          chatFontSize: CHAT_PX,
          editorFontSize: CODE_PX,
          transcriptWidth: 1280,
        },
      ])
        await ev(`window.postMessage(${J(m)},"*")`);
      await ctx.sleep(400);
    },
    // The configuration panel showing a look's tab, `width` wide and as tall as
    // its content.
    async panel(tab, width) {
      await size(width, 400);
      await open(`/panel?tab=${tab}`, `!!document.querySelector(".look-pane")`);
      await ev("document.fonts.ready.then(()=>0)");
      const height = await ev(
        "Math.ceil(document.documentElement.scrollHeight)",
      );
      await size(width, height);
      await ctx.sleep(300);
      return k.clip({ x: 0, y: 0, w: width, h: height });
    },
    async move(p) {
      await mouse("mouseMoved", p);
      await frames();
    },
    // Each returns where the pointer went, for the panel to draw it there.
    async hover(t, fx = 0.5, fy = 0.5) {
      const b = await box(t);
      const p = { x: b.x + b.w * fx, y: b.y + b.h * fy };
      await k.move(p);
      return p;
    },
    async click(t, fx, fy) {
      const p = await k.hover(t, fx, fy);
      if (
        !(await ev(
          `${find(t)}.contains(document.elementFromPoint(${p.x},${p.y}))`,
        ))
      )
        throw new Error(`covered: ${t}`);
      await mouse("mousePressed", p, { clickCount: 1, buttons: 1 });
      await mouse("mouseReleased", p, { clickCount: 1 });
      await ctx.sleep(150);
      return p;
    },
    async drag(a, b) {
      await mouse("mouseMoved", a);
      await mouse("mousePressed", a, { clickCount: 1, buttons: 1 });
      for (let i = 1; i <= 8; i++)
        await mouse(
          "mouseMoved",
          { x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 },
          { buttons: 1 },
        );
      await mouse("mouseReleased", b, { clickCount: 1 });
      await ctx.sleep(300);
    },
    async key(key, modifiers = 0) {
      const [code, vk, text] = KEYS[key];
      const k = { key, code, windowsVirtualKeyCode: vk, modifiers };
      const typed = text && !modifiers;
      await ctx.cdp("Input.dispatchKeyEvent", {
        type: typed ? "keyDown" : "rawKeyDown",
        ...k,
        ...(typed && { text, unmodifiedText: text }),
      });
      await ctx.cdp("Input.dispatchKeyEvent", { type: "keyUp", ...k });
      await ctx.sleep(80);
    },
    // Text typed line by line, each break a real Enter.
    async type(text) {
      for (const [i, line] of text.split("\n").entries()) {
        if (i) await k.key("Enter");
        if (line) await ctx.insertText(line);
        await ctx.sleep(60);
      }
    },
    // A panel: a clip of the page {x, y, w, h}, with its label and marks.
    async clip(c, more = {}) {
      await ev(
        `document.getAnimations().forEach(a=>{if(a.effect?.getTiming().iterations===Infinity){a.pause();a.currentTime=0}});document.fonts.ready.then(()=>0)`,
      );
      await frames();
      const [x, y, w, h] = [c.x, c.y, c.w, c.h].map(Math.round);
      const { data } = await ctx.cdp("Page.captureScreenshot", {
        format: "png",
        clip: { x, y, width: w, height: h, scale: 1 },
      });
      return { data, x, y, w, h, ...more };
    },
  };
  return k;
}

// --- The stage ---

const STAGE = `*{box-sizing:border-box}html,body{margin:0;background:transparent}
#stage{display:inline-flex;flex-direction:column;gap:14px;padding:14px;background:#0f0f0f;border:1px solid #2e2e2e;border-radius:12px;
font:500 12.5px/18px -apple-system,BlinkMacSystemFont,sans-serif;color:#9d9d9d}
#stage.row{flex-direction:row;align-items:flex-start}
.label,.note{display:flex;align-items:center;gap:6px;height:18px;margin:0 0 8px 2px;white-space:pre}
.label b{font-weight:600;color:#e0e0e0}.label.on b{color:#d97757}.label span{margin-left:2px}
.note{gap:16px;margin:0 2px}.note span{display:flex;align-items:center;gap:6px}.note i{width:8px;height:8px;border-radius:50%}
kbd{font:600 11.5px/16px -apple-system,BlinkMacSystemFont,sans-serif;color:#ddd;background:#2a2a2a;border:1px solid #444;border-bottom-width:2px;border-radius:5px;padding:1px 6px}
.view{position:relative;border:1px solid #333;border-radius:8px;overflow:hidden}.view>img{display:block}
.mark{position:absolute;border:1.5px solid #d97757;border-radius:8px;box-shadow:0 0 0 3px rgba(217,119,87,.18)}
.tabbar{display:flex;height:35px;background:#181818;border-bottom:1px solid #2b2b2b;font:13px/35px -apple-system,BlinkMacSystemFont,sans-serif}
.tabbar .tab{display:flex;align-items:center;gap:6px;padding:0 8px 0 12px;background:#1f1f1f;color:#fff;border-right:1px solid #2b2b2b;margin-bottom:-1px}
.tabbar .tab img{width:16px;height:16px}.tabbar svg{display:block}
.tabbar .actions{margin-left:auto;display:flex;align-items:center;gap:6px;padding:0 10px}
.pointer{position:absolute;width:20px;height:20px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.55))}
.window{display:flex;width:100%;height:100%;background:#1f1f1f;font:11.5px/18px -apple-system,BlinkMacSystemFont,sans-serif;color:#9d9d9d}
.group{flex:1;min-width:0;border-right:1px solid #2b2b2b}
.tabs{display:flex;height:29px;background:#181818;border-bottom:1px solid #2b2b2b}
.tabs span{display:flex;align-items:center;gap:8px;padding:0 10px;border-right:1px solid #2b2b2b}.tabs span::after{content:"\\00d7";font-size:14px;color:#777}
.tabs .active{background:#1f1f1f;color:#fff;box-shadow:inset 0 1px 0 #0078d4;margin-bottom:-1px}
.tabs .marked{outline:1.5px solid #d97757;outline-offset:-1px;border-radius:4px;box-shadow:0 0 0 3px rgba(217,119,87,.18)}
.tabs .gone{color:#777;border:1.5px dashed #d97757;border-radius:5px;margin:2px 3px}
.group pre{margin:8px 0 0 12px;font:10.5px/17px "${CODE_FONT}",Menlo,monospace;color:#ccc;overflow:hidden}.group i{font-style:normal}
.side{flex:none;width:160px;background:#181818}.side img{display:block;width:160px}
.side.gone{width:150px;background:none;border:1.5px dashed #d97757;border-radius:6px;margin:5px}`;
// An editor's tab row, its one tab the extension's panel.
const ICON = (d) =>
  `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="#cccccc" stroke-width="1.1">${d}</svg>`;
export const TABBAR = (icon) =>
  `<div class="tabbar"><span class="tab"><img src="${icon}">Claude Code UI Patch${ICON('<path d="M4.5 4.5l7 7m0-7l-7 7"/>')}</span>` +
  `<span class="actions">${ICON('<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M8 2.5v11"/>')}` +
  `${ICON('<circle cx="3.5" cy="8" r=".6" fill="#ccc"/><circle cx="8" cy="8" r=".6" fill="#ccc"/><circle cx="12.5" cy="8" r=".6" fill="#ccc"/>')}</span></div>`;
export const TAB_ICON = "/stage/tab-icon.png";
const POINTER = `<svg viewBox="0 0 20 20" width="20" height="20"><path d="M4 2.2v13.1l3.3-3.1 2.1 5 2.3-1-2.1-4.9h4.5z" fill="#111" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/></svg>`;

// Sets a figure's panels on the stage and writes it as <name>.png. A panel is
// a clip, or draws itself (draw, handed a way to place a clip's image).
async function compose(ctx, srv, outDir, name, { panels, row, note }) {
  const image = (key, data) => {
    const path = `/stage/${name}/${key}.png`;
    srv.extra.set(path, ["image/png", Buffer.from(data, "base64")]);
    return path;
  };
  const at = (p, b) => `left:${b.x - p.x}px;top:${b.y - p.y}px`;
  const html = panels.map((p, i) => {
    const inside = p.draw
      ? p.draw((clip) => image(`${i}-in`, clip.data))
      : `<img src="${image(i, p.data)}" width="${p.w}" height="${p.h}">`;
    const marks = (p.marks ?? []).map(
      (m) =>
        `<i class="mark" style="${at(p, m)};width:${m.w}px;height:${m.h}px"></i>`,
    );
    const pointer = p.pointer
      ? `<i class="pointer" style="${at(p, { x: p.pointer.x - 4, y: p.pointer.y - 2 })}">${POINTER}</i>`
      : "";
    return (
      (p.label
        ? `<div><div class="label${p.on ? " on" : ""}">${p.label}</div>`
        : "<div>") +
      `<div class="view" style="width:${p.w + 2}px;height:${p.h + 2}px">${inside}${marks.join("")}${pointer}</div></div>`
    );
  });
  srv.extra.set(`/stage/${name}`, [
    "text/html",
    `<!doctype html><meta charset="utf-8"><style>${STAGE}</style><div id="stage"${row ? ' class="row"' : ""}>${html.join("")}${note ? `<div class="note">${note}</div>` : ""}</div>`,
  ]);
  const k = driver(ctx, srv);
  await k.size(1400, 2000);
  await ctx.cdp("Page.navigate", { url: `${srv.base}/stage/${name}` });
  await k.until(
    `location.pathname===${J(`/stage/${name}`)}&&document.readyState==="complete"&&[...document.images].every(i=>i.complete&&i.naturalWidth)`,
    `the stage for ${name}`,
  );
  const { w, h } = await k.box("#stage");
  // Nothing behind the stage's rounded corners.
  await ctx.cdp("Emulation.setDefaultBackgroundColorOverride", {
    color: { r: 0, g: 0, b: 0, a: 0 },
  });
  const { data } = await ctx.cdp("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: Math.ceil(w), height: Math.ceil(h), scale: 1 },
  });
  await ctx.cdp("Emulation.setDefaultBackgroundColorOverride", {});
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${name}.png`), Buffer.from(data, "base64"));
}

// A font the machine lacks falls back to another without a word, and then sets
// text as each generic family behind it does. One of the two here may itself be
// the font asked for (Times is the browser's standard one).
const hasFont = (font) =>
  `(()=>{const c=document.createElement("canvas").getContext("2d"),w=(f)=>{c.font="40px "+f;return c.measureText("Mgi0&fj=>").width};return ["monospace","serif"].some(g=>w(${J(`"${font}",`)}+g)!==w(g))})()`;

export async function run(ctx) {
  const srv = await serve(process.env.CCUP_GALLERY_WORK);
  const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
  srv.extra.set(TAB_ICON, [
    "image/png",
    readFileSync(join(root, "tab-icon.png")),
  ]);
  const k = driver(ctx, srv);
  let ok = true;
  try {
    for (const font of [REPLY_FONT, CODE_FONT])
      if (!(await k.ev(hasFont(font))))
        throw new Error(`the font ${font} is not installed`);
    for (const name of process.env.CCUP_GALLERY_FIGURES.split(",")) {
      try {
        const figure = await FIGURES[name](k);
        await compose(ctx, srv, process.env.CCUP_GALLERY_OUT, name, figure);
        console.log(`ok    ${name}`);
      } catch (e) {
        ok = false;
        console.log(`FAIL  ${name}: ${e.message}`);
        await ctx.shot(`fail-${name}`);
      }
    }
  } finally {
    srv.close();
  }
  return ok;
}
