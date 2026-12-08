// Scenario for scripts/cdp-driver.mjs: the new look's response type and sent
// messages in Markdown (newLook.chatHistoryFontSizeEm,
// newLook.chatHistoryFontFamily, newLook.chatCodeFontSizeEm,
// newLook.chatInputHistoryMarkdown), on the REAL webview bundle booted in the
// new look against a stub host. One transcript opens its replies with each
// kind of block the look lines a row's dot up with, under timestamps, plus a
// thinking fold, a narration, and inline code in a paragraph and a heading.
// The checks assert:
//   build     the builders write their lines and fragments, a second build
//             changes nothing, and stripping them gives back the native bytes
//   size      a response at 1.25em of a 13px chat is laid out as the native
//             look lays out a 16.25px chat: its text, headings, code, table
//             header and measure, and the row's dot against its first line;
//             a thinking fold that comes first keeps the chat's size and its
//             dot, and the reply's chrome (its actions, a code block's label)
//             keeps the chat's size
//   family    the response's prose takes the family, its code keeps the
//             monospace, and a code block's label keeps the chat's family
//   code      code at 0.95em of the chat in a response at 1.25em: a block's
//             code and the row's dot beside it as the native look has them
//             with chat.editor.fontSize at that size, inline code at that size
//             in a paragraph and at the same ratio to a heading's text
//   markdown  (1) a sent message shows inline code, bold, italic, a fenced
//             block, its mention chip, and a bullet list with a nested one
//             and a numbered list typed all 1., numbered by the browser,
//             indented and with no blank line around them, and a quote with
//             a nested one in the look's quote bar, (2) its text
//             content is still the text as typed, (3) asterisks inside words,
//             underscores and dunders stay as typed, (4) the pinned preview
//             reads the fence as inline code and draws no list, and (5)
//             natively the message is the text as typed. Where the look draws
//             a prompt's code itself (Claude Code 2.1.334 on), the code is the
//             look's and the point adds the rest around it, and the pinned
//             preview keeps the look's own; where it marks a bullet's marker
//             itself (2.1.339 on), the bullet list still renders as a list
//
//   node scripts/cdp-driver.mjs scripts/repro/reply-type.mjs 900 1000
//
// The bundle served is the compiled patcher's own output for the live install
// (replyTypeCss, userMdWebview; out/, so compile first), so the scenario runs
// exactly what an apply writes and doubles as the drift canary. The live
// bundle is found under ~/.vscode/extensions (newest Claude Code install) or
// via $CCUP_BUNDLE (the webview directory), and has to ship the new look
// (newLook.css, Claude Code 2.1.333 and later). Point $CCUP_BUNDLE at a
// pristine webview directory for a run free of the live install's settings.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The compiled patcher. The builders served here read no setting, so an empty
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

// The point's own fragments and lines, for the native form of a live file.
const USERMD_FRAG_RE = /\/\*ccup:userMd\*\/[\s\S]*?\/\*ccup:userMdEnd\*\//g;
const USERMD_CSS_LINE_RE = /\n?\/\*ccup:userMdCss\*\/[^\n]*/g;
const REPLY_LINE_RE = /\n?\/\*ccup:reply(?:Em|Family|Code)\*\/[^\n]*/g;

const EM = 1.25;
const FAMILY = "Georgia";
const CODE = 0.95;
const SID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
// A thinking block the look shows as narration: its signature says so.
const NARRATION_SIG = (() => {
  const n = Buffer.from("narration");
  const a = Buffer.concat([Buffer.from([0x42, n.length]), n]);
  const b = Buffer.concat([Buffer.from([0x0a, a.length]), a]);
  return Buffer.concat([Buffer.from([0x12, b.length]), b]).toString("base64");
})();
const MD_TEXT = [
  "Look at `src/patcher.ts` and **fix** the *bug*; see @src/panel.ts too.",
  "",
  "```ts",
  "const x = a * b;",
  "```",
  "",
  "Then 2*3*4, x**2, __init__ and snake_case stay as typed.",
  "* a bullet with **bold**",
  "  * nested",
  "1. one",
  "1. two",
  "> a quoted line",
  "> > a nested quote",
].join("\n");
const LONG =
  "A paragraph long enough to wrap onto a second line in this chat column at the size under test.";
// Each reply opens with a different block, the row's dot lining up with it.
const REPLIES = [
  ["p", [{ type: "text", text: `${LONG}\n\nSecond paragraph.` }]],
  ["h1", [{ type: "text", text: "# Heading one\n\nThen text." }]],
  ["h2", [{ type: "text", text: "## Heading two\n\nThen text." }]],
  [
    "code",
    [
      {
        type: "text",
        text: "```ts\nconst x = 1;\nconst y = 2;\n```\n\nAfter.",
      },
    ],
  ],
  [
    "table",
    [{ type: "text", text: "| a | b |\n|---|---|\n| 1 | 2 |\n\nAfter." }],
  ],
  ["list", [{ type: "text", text: "- list first\n- second\n\nAfter." }]],
  [
    "thinking",
    [
      { type: "thinking", thinking: "Thinking it over.", signature: "sig" },
      { type: "text", text: LONG },
    ],
  ],
  [
    "narration",
    [
      { type: "thinking", thinking: LONG, signature: NARRATION_SIG },
      { type: "text", text: "The reply after the narration." },
    ],
  ],
  [
    "inline",
    [
      {
        type: "text",
        text: "Text with `inline` code.\n\n# Heading with `code`",
      },
    ],
  ],
];

const page = (
  mode,
  chat,
  chosen,
) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/newLook.css?mode=${mode}">
<style>
:root{--vscode-editor-font-family:Menlo,monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:${chat}px;--vscode-chat-font-family:-apple-system,system-ui,sans-serif;
--vscode-font-family:-apple-system,system-ui,sans-serif;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-sideBar-background:#181818;--vscode-editor-background:#1f1f1f;
--vscode-input-background:#313131;--vscode-focusBorder:#0078d4;--vscode-descriptionForeground:#9d9d9d;
--vscode-editorGroupHeader-connectedTabsBackground:#2b2b2b;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
${chosen ? `body{--chosen-code-size:${chosen}px!important}` : ""}
</style></head><body class="vscode-dark" data-look="new">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${SID}"></div>
<script>
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const SID = ${JSON.stringify(SID)}, NOW = Date.now();
const MD_TEXT = ${JSON.stringify(MD_TEXT)}, REPLIES = ${JSON.stringify(REPLIES)};
const at = (m) => new Date(NOW - m * 60e3).toISOString();
const msgs = () => REPLIES.flatMap(([, content], i) => [
  { type: "user", uuid: "u" + i, session_id: SID, parent_tool_use_id: null, timestamp: at(60 - i * 2),
    origin: { kind: "human" }, message: { role: "user", content: [{ type: "text", text: i ? "Prompt " + i : MD_TEXT }] } },
  { type: "assistant", uuid: "a" + i, session_id: SID, parent_tool_use_id: null, timestamp: at(59 - i * 2),
    message: { id: "msg_" + i, type: "message", role: "assistant", model: "claude-fable-5", content,
      stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } },
]);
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
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false,
          showMessageTimestamps: true } };
        break;
      case "get_claude_state":
        resp = { type: "get_claude_state_response",
          config: { experimentGates: {}, models: [MODEL], unavailable_models: [] } };
        break;
      case "list_sessions_request":
        resp = { type: "list_sessions_response", sessions: [{ id: SID, summary: "Type", customTitle: "Type",
          lastModified: NOW, lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "main",
          isCurrentWorkspace: true }], folderKey: "k" };
        break;
      case "list_remote_sessions":
        resp = { type: "list_remote_sessions_response", sessions: [] };
        break;
      case "get_session_groups":
        resp = { type: "get_session_groups_response", groups: [] };
        break;
      // Without the surface report every message waits on the plugins.
      case "engine_ui_state":
        resp = { available: false };
        setTimeout(() => deliver({ type: "request", channelId: msg.channelId,
          requestId: "s" + msg.requestId, request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response", messages: msgs(), sessionDiffs: [] };
        break;
    }
    deliver({ type: "response", requestId: msg.requestId, response: resp });
  },
});
// Measures, by reply: what the row shows first, and its dot against that.
window.__rt = {
  ff: (el, ps) => el ? getComputedStyle(el, ps).fontFamily : null,
  fs: (el, ps) => el ? getComputedStyle(el, ps).fontSize : null,
  rows() {
    const out = [];
    for (const row of document.querySelectorAll('[data-testid="assistant-message"]')) {
      const kids = [...row.children].filter((k) => !k.hasAttribute("data-reply-stamp") &&
        getComputedStyle(k).display !== "none" && k.getBoundingClientRect().height > 0);
      let first = kids[0];
      if (first.classList.contains("ccup-rawmd-host")) first = first.querySelector(':scope > [class*="root_"]');
      const root = row.querySelector(':scope > [class*="root_"], :scope > .ccup-rawmd-host > [class*="root_"]');
      const narr = row.querySelector(':scope > [class*="narrationSummary_"]');
      let blk = first.matches('[class*="root_"]') ? first.firstElementChild
        : first === narr ? narr.querySelector('[class*="root_"]').firstElementChild
        : first.querySelector("summary") || first;
      const cs = getComputedStyle(blk);
      let center = blk.getBoundingClientRect().top + parseFloat(cs.paddingTop) +
        parseFloat(cs.borderTopWidth) + parseFloat(cs.lineHeight) / 2;
      if (blk.hasAttribute("data-language")) {
        const lb = getComputedStyle(blk, "::before");
        center = blk.getBoundingClientRect().top + parseFloat(cs.borderTopWidth) +
          parseFloat(lb.top) + parseFloat(lb.lineHeight) / 2;
      }
      const before = getComputedStyle(row, "::before");
      const dot = row.getBoundingClientRect().top + parseFloat(before.top) + parseFloat(before.height) / 2;
      const text = (root || narr).querySelector("p, li, h1, h2");
      const label = row.querySelector("[data-language]");
      const code = row.querySelector("pre code");
      out.push({
        first: first === narr ? "narration" : first.matches('[class*="root_"]') ? "root" : "other",
        dot: Math.round((dot - center) * 100) / 100,
        text: this.fs(text), textFf: this.ff(text),
        measure: text ? getComputedStyle(text).maxWidth : null,
        th: this.fs(row.querySelector("th")),
        code: this.fs(code), codeFf: this.ff(code),
        label: label && this.fs(label, "::before"), labelFf: label && this.ff(label, "::before"),
        actions: this.fs(row.querySelector(":scope > [data-message-actions]")),
        inlineP: this.fs(row.querySelector("p > code")),
        inlineH: this.fs(row.querySelector("h1 > code")),
        h1: this.fs(row.querySelector("h1")),
      });
    }
    return out;
  },
  user() {
    const span = document.querySelector('[class*="userMessageContainer_"] [class*="expandableContainer_"] span[dir]');
    const pin = document.querySelector("[data-pinned-line] span[dir]");
    if (!span) return null;
    const q = (sel) => [...span.querySelectorAll(sel)];
    const code = span.querySelector(".ccup-md-code");
    return {
      text: span.textContent,
      inner: span.innerText,
      native: q("[data-code=inline]").map((e) => e.textContent),
      nativeBlocks: q("[data-code=block]").length,
      codes: q(".ccup-md-code").map((e) => e.textContent),
      strong: q("strong").map((e) => e.textContent),
      em: q("em").map((e) => e.textContent),
      pre: q(".ccup-md-pre").map((e) => e.textContent),
      preDisplay: q(".ccup-md-pre").map((e) => getComputedStyle(e).display),
      chips: q('[class*="mentionChip_"]').map((e) => e.textContent),
      hidden: q("[hidden]").map((e) => getComputedStyle(e).display),
      codeFf: code && getComputedStyle(code).fontFamily,
      codeBg: code && getComputedStyle(code).backgroundColor,
      strongWeight: span.querySelector("strong") && getComputedStyle(span.querySelector("strong")).fontWeight,
      pin: pin && { codes: pin.querySelectorAll(".ccup-md-code").length, pre: pin.querySelectorAll(".ccup-md-pre").length,
        native: pin.querySelectorAll("[data-code]").length, lists: pin.querySelectorAll(".ccup-md-list").length,
        quotes: pin.querySelectorAll(".ccup-md-quote").length },
      lists: this.lists(span),
      quotes: this.quotes(span),
    };
  },
  // The message's quotes: each one's text as shown (its nested quotes left
  // out), whether it sits in another, and its bar and inset.
  quotes(span) {
    return [...span.querySelectorAll(".ccup-md-quote")].map((b) => {
      let t = "";
      for (const n of b.childNodes) {
        if (n.nodeType === 3) t += n.textContent;
        else if (n.nodeType === 1 && !n.hidden && !n.matches(".ccup-md-quote")) t += n.innerText;
      }
      const cs = getComputedStyle(b);
      return { tag: b.tagName.toLowerCase(), nested: !!b.parentElement.closest(".ccup-md-quote"), text: t,
        bar: cs.borderInlineStartWidth, inset: cs.paddingInlineStart };
    });
  },
  // The message's lists: each list's tag, start, its items' texts as shown,
  // its marker style and indent, and the gaps around the outermost one.
  lists(span) {
    const fs = parseFloat(getComputedStyle(span).fontSize);
    const lh = parseFloat(getComputedStyle(span.closest('[class*="userMessage_"]')).lineHeight) || fs * 1.5;
    return [...span.querySelectorAll(".ccup-md-list")].map((l) => {
      const li = l.querySelector(":scope > li");
      const outer = !l.parentElement.closest(".ccup-md-list");
      const r = l.getBoundingClientRect();
      // The text line above an outermost list, and the one below it.
      let above = null;
      if (outer) {
        const range = document.createRange();
        range.setStart(span, 0);
        range.setEndBefore(l);
        const rects = [...range.getClientRects()].filter((x) => x.height > 0 && x.bottom <= r.top + 1);
        if (rects.length) above = Math.round((r.top - Math.max(...rects.map((x) => x.bottom))) * 100) / 100;
      }
      return {
        tag: l.tagName.toLowerCase(),
        start: l.getAttribute("start"),
        nested: !outer,
        items: [...l.querySelectorAll(":scope > li")].map((x) => {
          let t = "";
          for (const n of x.childNodes) {
            if (n.nodeType === 3) t += n.textContent;
            else if (n.nodeType === 1 && !n.hidden && !n.matches(".ccup-md-list")) t += n.innerText;
          }
          return t;
        }),
        style: getComputedStyle(l).listStyleType,
        display: li && getComputedStyle(li).display,
        indent: li ? Math.round((li.getBoundingClientRect().left - r.left) / fs * 100) / 100 : null,
        above, lh, fs,
      };
    });
  },
};
</script>
<script type="module" src="/wv/index.js?mode=${mode}"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  console.log(`live bundle: ${dir}`);
  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!existsSync(join(dir, "newLook.css"))) {
    check("build: the bundle ships the new look (newLook.css)", false);
    return false;
  }
  // The new look's own script where an apply derived it, else the native one.
  const jsFile = existsSync(join(dir, "ccup-new-look.js"))
    ? "ccup-new-look.js"
    : "index.js";
  const jsNative = readFileSync(join(dir, jsFile), "utf8").replace(
    USERMD_FRAG_RE,
    "",
  );
  const cssNative = readFileSync(join(dir, "newLook.css"), "utf8")
    .replace(USERMD_CSS_LINE_RE, "")
    .replace(REPLY_LINE_RE, "");
  const typed = P.replyTypeCss(cssNative, EM, FAMILY);
  const coded = P.replyTypeCss(cssNative, EM, FAMILY, CODE);
  const md = typed && P.userMdWebview(jsNative, typed);
  if (
    !check(
      "build: the patcher writes the response's lines and the Markdown fragments into this bundle",
      !!typed &&
        !!md &&
        /\/\*ccup:replyEm\*\//.test(typed) &&
        /\/\*ccup:replyFamily\*\//.test(typed) &&
        /\/\*ccup:replyCode\*\//.test(coded) &&
        (md.js.match(/\/\*ccup:userMd\*\//g) || []).length === 2,
      typed ? (md ? "built" : "markdown site gone") : "reply root gone",
    )
  )
    return false;
  check(
    "build: stripping gives back the native bytes, and a second build changes nothing",
    P.replyTypeCss(typed, undefined, undefined) === cssNative &&
      P.replyTypeCss(coded, undefined, undefined) === cssNative &&
      P.replyTypeCss(typed, EM, FAMILY) === typed &&
      P.replyTypeCss(coded, EM, FAMILY, CODE) === coded &&
      md.js.replace(USERMD_FRAG_RE, "") === jsNative &&
      P.userMdWebview(md.js, md.css).js === md.js &&
      md.css.replace(USERMD_CSS_LINE_RE, "") === typed,
  );
  // Where the look draws a prompt's code itself, the build adds all but the
  // code, in that code's own function.
  const nocode = /\/\*ccup:userMd\*\/,[^)]*"nocode"/.test(md.js);
  console.log(
    `markdown site: ${nocode ? "the look's prompt code (nocode)" : "the plain-text renderer (all)"}`,
  );
  const files = {
    native: { js: jsNative, css: cssNative },
    patched: { js: md.js, css: md.css },
    coded: { js: md.js, css: P.userMdWebview(jsNative, coded).css },
  };

  let current = null;
  const server = createServer((req, res) => {
    const [rel, query] = req.url.split("?");
    const mode = new URLSearchParams(query ?? "").get("mode");
    if (rel === "/wv/index.js" || rel === "/wv/newLook.css") {
      const kind = rel.endsWith(".js") ? "js" : "css";
      res
        .writeHead(200, {
          "content-type": TYPES[`.${kind}`],
          "cache-control": "no-store",
        })
        .end(files[mode][kind]);
    } else if (rel.startsWith("/wv/")) {
      let data;
      try {
        data = readFileSync(join(dir, rel.slice(4)));
      } catch {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(200, {
          "content-type": TYPES[extname(rel)] ?? "application/octet-stream",
        })
        .end(data);
    } else res.writeHead(200, { "content-type": "text/html" }).end(current);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const until = async (expr, ms = 15000) => {
    for (let t = 0; t < ms; t += 100) {
      if (await ctx.evaluate(expr)) return true;
      await ctx.sleep(100);
    }
    return false;
  };
  const boot = async (mode, chat, chosen) => {
    current = page(mode, chat, chosen);
    await ctx.navigate(base);
    const up = await until(
      `document.querySelectorAll('[data-testid="assistant-message"]').length === ${REPLIES.length}`,
    );
    await ctx.sleep(800);
    return up;
  };
  const near = (a, b, tol = 0.1) => Math.abs(a - b) <= tol;

  try {
    const runs = {};
    for (const [name, mode, chat, chosen] of [
      ["native13", "native", 13],
      ["native16", "native", 13 * EM],
      ["patched", "patched", 13],
      ["coded", "coded", 13],
      // The look's own code size, as chat.editor.fontSize sets it.
      ["chosen13", "native", 13, Math.round(13 * CODE * 100) / 100],
    ]) {
      if (!(await boot(mode, chat, chosen))) {
        check(
          `boot (${name}): the transcript renders`,
          false,
          await ctx.evaluate(
            `document.getElementById("claude-error").textContent`,
          ),
        );
        return false;
      }
      runs[name] = {
        rows: await ctx.evaluate("__rt.rows()"),
        user: await ctx.evaluate("__rt.user()"),
      };
    }
    const {
      native13: n13,
      native16: n16,
      patched: pt,
      coded: cd,
      chosen13: ch,
    } = runs;
    const kinds = REPLIES.map(([k]) => k);
    const row = (run, k) => run.rows[kinds.indexOf(k)];

    // size: each opening block, against the native look at the larger chat.
    for (const k of ["p", "h1", "h2", "table", "list"]) {
      const a = row(n16, k);
      const b = row(pt, k);
      check(
        `size (${k} first): text, measure and dot as the native look at ${13 * EM}px`,
        a.text === b.text && a.measure === b.measure && near(a.dot, b.dot),
        JSON.stringify({
          native: [a.text, a.measure, a.dot],
          patched: [b.text, b.measure, b.dot],
        }),
      );
    }
    check(
      "size: a table's header and a code block's code as the native look at the larger chat",
      row(n16, "table").th === row(pt, "table").th &&
        row(n16, "code").code === row(pt, "code").code,
      JSON.stringify([row(pt, "table").th, row(pt, "code").code]),
    );
    check(
      "size: a code block's label keeps the chat's size, and the dot stays on it",
      row(pt, "code").label === row(n13, "code").label &&
        near(row(pt, "code").dot, row(n13, "code").dot),
      JSON.stringify([row(pt, "code").label, row(pt, "code").dot]),
    );
    check(
      "size: a thinking fold that comes first keeps the chat's size and its dot",
      near(row(pt, "thinking").dot, row(n13, "thinking").dot) &&
        row(pt, "thinking").first === "other",
      row(pt, "thinking").dot,
    );
    check(
      "size: a narration is sized and its dot placed as the native look at the larger chat",
      row(pt, "narration").first === "narration" &&
        row(pt, "narration").text === row(n16, "narration").text &&
        near(row(pt, "narration").dot, row(n16, "narration").dot),
      JSON.stringify([row(pt, "narration").text, row(pt, "narration").dot]),
    );
    check(
      "size: the replies' actions keep the chat's size",
      pt.rows.every((r) => r.actions === null || r.actions === "13px"),
    );

    // family.
    const p = row(pt, "p");
    const c = row(pt, "code");
    check(
      "family: prose takes it, code keeps the monospace, a code block's label the chat's family",
      p.textFf.includes(FAMILY) &&
        !c.codeFf.includes(FAMILY) &&
        c.labelFf === row(n13, "code").labelFf,
      JSON.stringify([p.textFf, c.codeFf, c.labelFf]),
    );

    // code.
    const px = (v) => parseFloat(v);
    const codePx = Math.round(13 * CODE * 100) / 100;
    check(
      "code: unset, inline code keeps the native look's size at the larger chat, in a paragraph and a heading",
      row(pt, "inline").inlineP === row(n16, "inline").inlineP &&
        row(pt, "inline").inlineH === row(n16, "inline").inlineH,
      JSON.stringify(
        [row(pt, "inline"), row(n16, "inline")].map((r) => [
          r.inlineP,
          r.inlineH,
        ]),
      ),
    );
    check(
      `code: a block's code at ${CODE}em, its dot as the native look has it with chat.editor.fontSize at that size`,
      near(px(row(cd, "code").code), codePx, 0.02) &&
        row(cd, "code").code === row(ch, "code").code &&
        near(row(cd, "code").dot, row(ch, "code").dot),
      JSON.stringify([
        row(cd, "code").code,
        row(cd, "code").dot,
        row(ch, "code").code,
        row(ch, "code").dot,
      ]),
    );
    const ci = row(cd, "inline");
    check(
      `code: inline code at ${CODE}em in a paragraph, and at its ratio to a heading's text`,
      near(px(ci.inlineP), codePx, 0.02) &&
        near(px(ci.inlineH), (px(ci.h1) * CODE) / EM, 0.05),
      JSON.stringify([ci.inlineP, ci.inlineH, ci.h1]),
    );
    check(
      "code: the response's text and a thinking fold's dot keep their sizes",
      row(cd, "p").text === row(pt, "p").text &&
        near(row(cd, "thinking").dot, row(pt, "thinking").dot),
    );

    // markdown.
    const u = pt.user;
    const code = nocode
      ? u?.native.some((t) => t.includes("src/patcher.ts")) &&
        u.nativeBlocks === 1 &&
        u.codes.length + u.pre.length === 0
      : JSON.stringify(u?.codes) === '["src/patcher.ts"]' &&
        JSON.stringify(u.pre) === '["const x = a * b;"]';
    check(
      `markdown: inline code and a fenced block (${nocode ? "the look's own" : "the point's"}), bold, italic and a mention chip`,
      !!u &&
        code &&
        JSON.stringify(u.strong) === '["fix","bold"]' &&
        JSON.stringify(u.em) === '["bug"]' &&
        JSON.stringify(u.chips) === '["@src/panel.ts"]',
      JSON.stringify(u),
    );
    check(
      "markdown: the message's text content is the text as typed, its rendered text drops the markers",
      u.text === MD_TEXT &&
        u.inner.includes("and fix the bug;") &&
        !u.inner.includes("**fix**") &&
        (nocode || !u.inner.includes("```")) &&
        u.hidden.length > 0 &&
        u.hidden.every((d) => d === "none"),
      JSON.stringify(u.inner),
    );
    check(
      "markdown: asterisks inside words, underscores and dunders stay as typed",
      u.inner.includes("2*3*4, x**2, __init__ and snake_case"),
    );
    check(
      nocode
        ? "markdown: bold at 600"
        : "markdown: drawn in the look's code font and fill, bold at 600, the fence as a block",
      u.strongWeight === "600" &&
        (nocode ||
          (u.codeFf.includes("Menlo") &&
            u.codeBg !== "rgba(0, 0, 0, 0)" &&
            u.preDisplay.every((d) => d === "flow-root"))),
      JSON.stringify([u.codeFf, u.codeBg, u.strongWeight, u.preDisplay]),
    );
    const ls = u.lists;
    const shape = ls.map((l) => [
      l.tag,
      l.start,
      l.nested,
      l.items,
      l.style,
      l.display,
    ]);
    check(
      "markdown: a bullet list with a nested one, then a list typed all 1. that the browser numbers",
      JSON.stringify(shape) ===
        JSON.stringify([
          ["ul", null, false, ["a bullet with bold"], "disc", "list-item"],
          ["ul", null, true, ["nested"], "circle", "list-item"],
          ["ol", null, false, ["one", "two"], "decimal", "list-item"],
        ]),
      JSON.stringify(shape),
    );
    // The gap is read off the glyphs of the line above, so it takes that
    // line's half-leading too: past the list's .35em margin, it stays under
    // half a line, where a blank line would add a whole one.
    check(
      "markdown: the lists indent their items 1.8em and sit .35em under the line above, no blank line between",
      ls.every((l) => near(l.indent, 1.8, 0.05)) &&
        ls
          .filter((l) => !l.nested)
          .every(
            (l) =>
              l.above !== null &&
              l.above >= 0.35 * l.fs - 0.5 &&
              l.above < 0.35 * l.fs + l.lh / 2,
          ),
      JSON.stringify(ls.map((l) => [l.indent, l.above, l.fs, l.lh])),
    );
    check(
      "markdown: the rendered text drops the list markers",
      u.inner.includes("a bullet with bold") &&
        !u.inner.includes("* a bullet") &&
        !u.inner.includes("1. two"),
      JSON.stringify(u.inner),
    );
    check(
      "markdown: a quote with a nested one, in the look's quote bar, its marks hidden",
      JSON.stringify(
        u.quotes.map((q) => [q.tag, q.nested, q.text.trim(), q.bar, q.inset]),
      ) ===
        JSON.stringify([
          ["blockquote", false, "a quoted line", "2px", "10px"],
          ["blockquote", true, "a nested quote", "2px", "10px"],
        ]) && !u.inner.includes("> a quoted"),
      JSON.stringify(u.quotes),
    );
    const nu = n13.user;
    check(
      nocode
        ? "markdown: the pinned preview stays the look's own"
        : "markdown: the pinned preview reads the fence as inline code, with no block",
      !!u.pin &&
        u.pin.pre === 0 &&
        u.pin.lists === 0 &&
        u.pin.quotes === 0 &&
        (nocode
          ? u.pin.codes === 0 && u.pin.native === nu?.pin?.native
          : u.pin.codes === 2),
      JSON.stringify([u.pin, nu?.pin]),
    );
    check(
      "markdown: natively the message keeps the text as typed, its emphasis markers shown",
      !!nu &&
        nu.text === MD_TEXT &&
        nu.codes.length +
          nu.strong.length +
          nu.pre.length +
          nu.lists.length +
          nu.quotes.length ===
          0 &&
        nu.inner.includes("**fix**"),
    );
  } finally {
    server.close();
  }
  return ok;
}
