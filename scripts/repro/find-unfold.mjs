// Scenario for scripts/cdp-driver.mjs: the find bar's Search Folded Content
// toggle, on the REAL webview bundle booted against a stub host, in each
// look the install ships, with Focus view off and on. The session holds
// text behind every kind of fold the chat draws in place: closed thinking
// blocks, a long prompt cut at its Show more, tool output past the lines a
// card shows (hidden until found in the new look), a subagent's prompt
// (hidden until found in the new look), and, with Focus view on, two
// collapsed groups of tool steps, which mount only once opened, holding the
// tools whose cards the record reader mirrors (Bash, Read, Edit, Write,
// Task, Grep, Glob, WebFetch, a tool with no card of its own, an MCP tool,
// todos). Text no card shows (a Read call's output, a subagent's result, an
// MCP tool's other input) is the control for text the chat never draws.
// The checks:
//   off      with the toggle off, a query counts only the text that shows,
//            by an oracle that leaves out text a fold holds back (a hidden
//            attribute, a closed details element), copies that show
//            nowhere and the chat's interface text; a prompt counts once
//   toggle   the fourth toggle reads checked once pressed, persists, and
//            draws its glyph
//   on       with it on, the count adds what the folds hold, by the oracle
//            counting that text in; with Focus view on, the count read off
//            the collapsed groups' records equals the count the same words
//            reach with Focus view off, where the steps render
//   step     a typed landing on a match a fold holds back leaves the fold
//            shut while typing goes on and opens it once typing pauses, and
//            Enter and Shift+Enter open it at once; the active match is
//            then the query's text, showing on screen, with the counter
//            unchanged
//   refold   each search runs against the folds as they were before the
//            search: a landing folds back what the landing before it opened
//            (a thinking block, a long prompt, an output's or a file's lines
//            past what it shows, a subagent's prompt, a group), a landing
//            on what shows folds back all of it, and steps leave open only
//            the group holding the match
//   focus    focus stays in the bar past an output's button for more lines,
//            so Enter on whatever holds focus keeps stepping
//   back     turning the toggle off again folds back what the search opened,
//            then counts only what shows
//   ruler    the ruler marking a landing's block keeps the gutter left of
//            the column the turns share, its right edge 5.5px short of
//            their left edge, at the scenario's width and in a view wide
//            enough for the new look to center its column (that look draws
//            a prompt as a bubble on the right and pins a narrower copy of
//            a tall one, so neither edge is the column's)
// The old look cuts a long output or file at a few lines with no way to
// show more in place (a press opens it in an editor tab), so there the bar
// shows the card and leaves the lines cut, as it does with the toggle off.
//
//   node scripts/cdp-driver.mjs scripts/repro/find-unfold.mjs 760 1000
//
// The bundle served is the compiled patcher's own output for the live
// install (findBarWebview, out/, so compile first), or for $CCUP_BUNDLE (a
// webview directory, such as a pristine one). The new look runs where the
// install ships newLook.css, on ccup-new-look.js where an apply derived it.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The compiled patcher. The find bar's config build reads its key chord
// settings, so the vscode stand-in answers every setting with its default.
function loadPatcher() {
  const require = createRequire(import.meta.url);
  const Module = require("node:module");
  const load = Module._load;
  const vscode = {
    workspace: { getConfiguration: () => ({ get: (_k, d) => d }) },
  };
  Module._load = (request, ...rest) =>
    request === "vscode" ? vscode : load(request, ...rest);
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

const R = "99999999-9999-4999-8999-999999999999";

// The session. Each word is unique to its place, but zqcommon, which shows
// in a group's output, the final reply and the answer.
function transcript() {
  const msgs = [];
  let n = 0;
  const now = Date.now();
  const base = (type) => ({
    type,
    uuid: `99999999-0000-4000-8000-${(n++).toString(16).padStart(12, "0")}`,
    session_id: R,
    parent_tool_use_id: null,
    timestamp: new Date(now - (300 - n) * 1000).toISOString(),
  });
  const user = (content, extra = {}) =>
    msgs.push({
      ...base("user"),
      message: { role: "user", content },
      ...extra,
    });
  const asst = (content) =>
    msgs.push({
      ...base("assistant"),
      message: {
        id: `msg_${n}`,
        type: "message",
        role: "assistant",
        model: "claude-fable-5",
        content,
        stop_reason: "end_turn",
        usage: { input_tokens: 1, output_tokens: 1 },
      },
    });
  let id = 0;
  const call = (name, input, result, extra) => {
    const t = `toolu_zq${id++}`;
    asst([{ type: "tool_use", id: t, name, input }]);
    user([{ type: "tool_result", tool_use_id: t, ...result }], extra);
  };
  const lines = (k, marks) =>
    Array.from(
      { length: k },
      (_, i) => `out line ${i + 1}${marks[i + 1] ? ` ${marks[i + 1]}` : ""}`,
    ).join("\n");
  user([
    {
      type: "text",
      text: [
        "Prompt zqpromptfirst opens.",
        ...Array.from({ length: 40 }, (_, i) =>
          i === 30 ? "a line zqpromptdeep far down" : `prompt line ${i}`,
        ),
      ].join("\n"),
    },
  ]);
  asst([
    {
      type: "thinking",
      thinking: "Think about zqthinkone first.",
      signature: "s1",
    },
    { type: "text", text: "Narration zqnarrate starts." },
  ]);
  call(
    "Bash",
    { command: "seq zqcmdalpha", description: "Count zqdescalpha" },
    { content: lines(60, { 3: "zqbashtop", 52: "zqbashdeep" }) },
  );
  call(
    "Read",
    { file_path: "/repo/src/zqreadpath.ts" },
    { content: "     1\tconst zqreadout = 1;" },
  );
  call(
    "Edit",
    {
      file_path: "/repo/src/zqedit.ts",
      old_string: "let zqeditold = 1;",
      new_string: "let zqeditnew = 2;",
    },
    { content: "The file /repo/src/zqedit.ts has been updated." },
    {
      tool_use_result: {
        originalFile: "a\nlet zqeditold = 1;\nb",
        oldString: "let zqeditold = 1;",
        replaceAll: false,
      },
    },
  );
  call(
    "Write",
    {
      file_path: "/repo/src/zqwrite.ts",
      content: lines(50, { 45: "zqwritedeep" }),
    },
    { content: "File created successfully at: /repo/src/zqwrite.ts" },
  );
  call(
    "Task",
    {
      description: "Find zqtaskdesc",
      prompt: "Search for zqtaskprompt",
      subagent_type: "Explore",
    },
    { content: [{ type: "text", text: "Agent zqtaskresult found." }] },
  );
  asst([
    { type: "thinking", thinking: "Then zqthinktwo.", signature: "s2" },
    { type: "text", text: "Middle zqmiddle text." },
  ]);
  call(
    "Grep",
    { pattern: "zqgreppat", path: "src" },
    { content: "src/a.ts\nsrc/b.ts" },
  );
  call(
    "Bash",
    { command: "echo zqcmdbeta", description: "Echo zqdescbeta" },
    { content: "zqcommon one\nzqcommon two" },
  );
  call(
    "Glob",
    { pattern: "**/*.zqglobpat", path: "zqglobdir" },
    { content: "src/zqglobout.ts" },
  );
  call(
    "WebFetch",
    { url: "https://example.com/zqfetchurl", prompt: "Sum zqfetchprompt" },
    { content: "zqfetchresult text" },
  );
  call("LS", { path: "/repo/zqlspath" }, { content: "- zqlsout" });
  call(
    "mcp__srv__lookup",
    { query: "zqmcpin", limit: "zqmcplimit" },
    { content: [{ type: "text", text: "zqmcpout found" }] },
  );
  call(
    "TodoWrite",
    {
      todos: [
        {
          content: "Fix zqtodoitem",
          status: "pending",
          activeForm: "Fixing zqtodoactive",
        },
      ],
    },
    { content: "Todos have been modified successfully." },
  );
  asst([{ type: "text", text: "Final zqfinal with zqcommon." }]);
  user([{ type: "text", text: "Second zqsecond prompt." }]);
  asst([{ type: "text", text: "Answer zqanswer zqcommon." }]);
  return msgs;
}

// Words each check reads, by where they sit.
const WORDS = {
  prompt: ["zqpromptfirst", "zqpromptdeep", "zqsecond"],
  thinking: ["zqthinkone", "zqthinktwo"],
  shown: ["zqnarrate", "zqmiddle", "zqfinal", "zqanswer"],
  groupA: [
    "zqcmdalpha",
    "zqdescalpha",
    "zqbashtop",
    "zqbashdeep",
    "zqreadpath",
    "zqeditold",
    "zqeditnew",
    "zqwritedeep",
    "zqtaskdesc",
    "zqtaskprompt",
  ],
  groupB: [
    "zqgreppat",
    "zqcmdbeta",
    "zqdescbeta",
    "zqglobpat",
    "zqglobdir",
    "zqfetchurl",
    "zqlspath",
    "zqlsout",
    "zqmcpin",
    "zqmcpout",
    "zqtodoitem",
  ],
  never: [
    "zqreadout",
    "zqtaskresult",
    "zqglobout",
    "zqfetchprompt",
    "zqfetchresult",
    "zqmcplimit",
    "zqtodoactive",
  ],
  spread: ["zqcommon", "line", "out line 5", "src", "zq"],
};
const ALL = Object.values(WORDS).flat();

const page = (look, focus) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/${look === "new" ? "newLook.css" : "index.css"}">
<style>
:root{--vscode-editor-font-family:monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-font-family:system-ui;--vscode-font-size:13px;
--vscode-foreground:#cccccc;--vscode-sideBar-background:#181818;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${look === "new" ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script src="/messages.js"></script>
<script>
window.__errors = [];
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) || __errors.push(String(e.message)));
addEventListener("unhandledrejection", (e) => __errors.push(String(e.reason)));
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const R = "${R}", NOW = Date.now();
const SESSION = { id: R, summary: "Folds", customTitle: "Folds", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  displayName: "Default", description: "", supportsAutoMode: true, supportsFastMode: false,
  supportedEffortLevels: [] };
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
          focusViewEnabled: ${focus} } };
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
      case "get_code_colors":
        resp = { type: "get_code_colors_response", colors: {}, boldKeywords: false, thumbColors: {}, ownColors: {} };
        break;
      case "engine_ui_state":
        resp = { available: false };
        setTimeout(() => deliver({ type: "request", channelId: msg.channelId,
          requestId: "s" + msg.requestId,
          request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response",
          messages: r.sessionId === R ? window.MESSAGES : [], sessionDiffs: [] };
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

// Page-side probes: the counter, the active match, and the oracle. The
// oracle builds a haystack of its own as the engine defines it (text nodes
// joined within their nearest non-inline element, "\n" between those) and
// counts a query in it: in mode "off" the text that shows, leaving out text
// a fold holds back, inert text, text for screen readers alone and the
// chat's interface text, and in mode "on" that plus what folds the find
// opens hold back (keep it in step with the engine's collect).
const PROBES = `(() => {
  const sc = () => document.querySelector('[class*="messagesContainer_"]');
  const OUT = ["visuallyHidden_", "srOnly_", "thinkingSummary_", "thinkingTokenCount_",
    "toolNameText_", "toolBodyRowLabel_", "focusFoldRow_", "divider_", "dayLine_", "stamp_",
    "interruptedMessage_", "compactSummary_", "statusLine_", "spinnerRow_", "replyAdvice_"]
    .map((c) => '[class*="' + c + '"]')
    .concat(["button", "time", ".margin-view-overlays", "[inert]", "[data-inert]",
      ".monaco-diff-editor:not(.side-by-side) .editor.original"]).join(",");
  const NOTE = '[class*="secondaryLine_"]';
  const INLINE = new Set(["A", "ABBR", "B", "BDI", "BDO", "CITE", "CODE", "DATA", "DEL", "DFN",
    "EM", "FONT", "I", "INS", "KBD", "LABEL", "MARK", "Q", "S", "SAMP", "SMALL", "SPAN",
    "STRONG", "SUB", "SUP", "TIME", "U", "VAR", "WBR"]);
  const left = (p) => {
    if (p.closest(OUT)) return true;
    const line = p.closest(NOTE);
    if (!line) return false;
    const lead = line.querySelector("b,strong");
    return lead ? lead.contains(p) : true;
  };
  const held = (p, root) => {
    let any = false, plain = false;
    for (let x = p, c = null; x && x !== root; c = x, x = x.parentElement) {
      if (x.hasAttribute("hidden")) {
        any = true;
        if (x.getAttribute("hidden") !== "until-found") plain = true;
      } else if (x.tagName === "DETAILS" && !x.open && !(c && c.tagName === "SUMMARY")) any = true;
    }
    return { any, plain };
  };
  const shows = (p, mode, root) => {
    if (left(p)) return false;
    const h = held(p, root);
    if (!h.any) return p.checkVisibility();
    if (mode !== "on" || h.plain) return false;
    for (let x = p; x && x !== root; x = x.parentElement) {
      if (x.hasAttribute("hidden")) continue;
      const cs = getComputedStyle(x);
      if (cs.display === "none" || cs.visibility === "hidden") return false;
    }
    return true;
  };
  const hay = (mode) => {
    const root = sc();
    if (!root) return "";
    const w = document.createTreeWalker(root, 4);
    let out = "", prev = null;
    while (w.nextNode()) {
      const n = w.currentNode, p = n.parentElement;
      if (!p || !n.nodeValue || p.closest("script,style")) continue;
      if (!shows(p, mode, root)) continue;
      let b = p;
      while (b && INLINE.has(b.tagName)) b = b.parentElement;
      if (out && b !== prev) out += "\\n";
      prev = b;
      out += n.nodeValue;
    }
    return out.toLowerCase();
  };
  window.__fu = {
    sc,
    input: () => document.querySelector(".ccup-find-bar input"),
    count: () => document.querySelector(".ccup-find-bar .ccup-find-count span")?.textContent ?? null,
    total() {
      const c = __fu.count();
      if (c === "No results") return 0;
      const m = /of (\\d+)/.exec(String(c));
      return m ? Number(m[1]) : null;
    },
    place() {
      const m = /^(\\d+) of/.exec(String(__fu.count()));
      return m ? Number(m[1]) : null;
    },
    want(q, mode) {
      const h = hay(mode), Q = q.toLowerCase();
      let c = 0;
      for (let k = h.indexOf(Q); k >= 0; k = h.indexOf(Q, k + Q.length)) c++;
      return c;
    },
    opt: (k) => document.querySelector('.ccup-find-opt[data-opt="' + k + '"]'),
    // The active match: its text, and whether it shows on screen, inside
    // the view and the scroller, and the topmost element at its middle.
    active() {
      const h = CSS.highlights.get("ccup-find-active");
      const r = h ? [...h][0] : null;
      if (!r) return { text: null, shows: false };
      const box = r.getBoundingClientRect();
      const s = sc().getBoundingClientRect();
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      const at = box.width > 0 && box.height > 0 && y > s.top && y < Math.min(s.bottom, innerHeight)
        ? document.elementFromPoint(x, y) : null;
      const p = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
      return { text: r.toString(), shows: !!at && (at.contains(p) || p.contains(at)),
        y: Math.round(box.top) };
    },
    rows: (state) => document.querySelectorAll('[data-testid="focus-fold-row"]' +
      (state ? '[aria-expanded="' + state + '"]' : "")).length,
    details: () => [...sc().querySelectorAll("details")].filter((d) => !d.open).length,
    // What the search can open, as it stands: thinking blocks open, prompts
    // cut short (each draws a fade over its cut), outputs or files showing
    // more lines (each brought a Show less), subagent prompts shown.
    folds: () => ({
      open: [...sc().querySelectorAll("details")].filter((d) => d.open).length,
      cut: sc().querySelectorAll('[class*="truncationGradient_"]').length,
      less: sc().querySelectorAll('[data-unfold="less"]').length,
      prompts: sc().querySelectorAll('[data-prompt-box=""]').length,
    }),
    inBar: () => !!document.activeElement && document.activeElement === __fu.input(),
    // The Show less buttons in the tool cell holding a word.
    lessNear: (w) => {
      const t = document.createTreeWalker(sc(), 4);
      while (t.nextNode()) {
        if (!t.currentNode.nodeValue.includes(w)) continue;
        const c = t.currentNode.parentElement.closest('[class*="toolBodyGrid"] > *');
        return c ? c.querySelectorAll('[data-unfold="less"]').length : -1;
      }
      return -1;
    },
    // The ruler against the column the turns share: its box, and the room
    // between its right edge and the turns' left edge.
    ruler() {
      const el = document.querySelector(".ccup-find-ruler");
      const turns = [...sc().querySelectorAll('[class^="turn_"]')];
      if (!el || getComputedStyle(el).display === "none" || !turns.length)
        return { shown: false, turns: turns.length };
      const r = el.getBoundingClientRect();
      const col = Math.min(...turns.map((t) => t.getBoundingClientRect().left));
      return { shown: true, left: r.left, right: r.right, col, gap: col - r.right };
    },
  };
})()`;

export async function run(ctx) {
  const dir = liveBundleDir();
  const patcher = loadPatcher();
  const looks = existsSync(join(dir, "newLook.css")) ? ["old", "new"] : ["old"];
  const bytes = (rel) => {
    try {
      return readFileSync(join(dir, "..", rel));
    } catch {
      return undefined;
    }
  };
  const builds = {};
  for (const look of looks) {
    const base =
      look === "new" && existsSync(join(dir, "ccup-new-look.js"))
        ? "ccup-new-look.js"
        : "index.js";
    builds[look] = patcher.findBarWebview(
      readFileSync(join(dir, base), "utf8"),
      readFileSync(
        join(dir, look === "new" ? "newLook.css" : "index.css"),
        "utf8",
      ),
      bytes,
      look,
    );
  }
  console.log(`bundle: ${dir} (looks: ${looks.join(", ")})`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  for (const look of looks) {
    if (!check(`${look}: the patcher builds the find bar`, !!builds[look]))
      return false;
  }
  const msgs = `window.MESSAGES = ${JSON.stringify(transcript())};`;

  let look = looks[0];
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    const sheet = look === "new" ? "/wv/newLook.css" : "/wv/index.css";
    if (url.pathname === "/wv/index.js" || url.pathname === sheet) {
      const js = url.pathname.endsWith(".js");
      res
        .writeHead(200, {
          "content-type": TYPES[js ? ".js" : ".css"],
          "cache-control": "no-store",
        })
        .end(js ? builds[look].js : builds[look].css);
    } else if (url.pathname === "/messages.js") {
      res.writeHead(200, { "content-type": TYPES[".js"] }).end(msgs);
    } else if (url.pathname.startsWith("/wv/")) {
      let body;
      try {
        body = readFileSync(join(dir, url.pathname.slice(4)));
      } catch {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(200, {
          "content-type":
            TYPES[extname(url.pathname)] ?? "application/octet-stream",
        })
        .end(body);
    } else {
      res
        .writeHead(200, { "content-type": "text/html" })
        .end(page(look, url.searchParams.get("focus") === "1"));
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const ev = (s) => ctx.evaluate(s);
  const J = (o) => JSON.stringify(o);
  const until = async (expr, ms = 10000) => {
    for (let t = 0; t < ms; t += 100) {
      if (await ev(expr)) return true;
      await ctx.sleep(100);
    }
    return !!(await ev(expr));
  };
  const mod = process.platform === "darwin" ? "metaKey" : "ctrlKey";
  const open = async () => {
    await ev(
      `window.dispatchEvent(new KeyboardEvent("keydown", { key: "f", ${mod}: true, bubbles: true, cancelable: true }))`,
    );
    await until(`!!__fu.input()`, 3000);
  };
  // Replace the query at once, then wait out the input debounce, or with
  // wait set, the pause after which a typed landing unfolds and the frames
  // its unfolding takes.
  const query = async (q, wait) => {
    await ev(`(() => { const i = __fu.input(); i.focus(); i.select(); })()`);
    await ctx.cdp("Input.insertText", { text: q });
    await ctx.sleep(wait ? 1200 : 250);
  };
  // Enter on whatever holds focus, as a user's next press lands.
  const press = async () => {
    for (const type of ["keyDown", "keyUp"]) {
      await ctx.cdp("Input.dispatchKeyEvent", {
        type,
        key: "Enter",
        code: "Enter",
        windowsVirtualKeyCode: 13,
        ...(type === "keyDown" ? { text: "\r" } : {}),
      });
    }
    await ctx.sleep(600);
  };
  const key = async (shift) => {
    await ev(`__fu.input().focus()`);
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Enter",
      code: "Enter",
      windowsVirtualKeyCode: 13,
      modifiers: shift ? 8 : 0,
    });
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Enter",
      code: "Enter",
      windowsVirtualKeyCode: 13,
      modifiers: shift ? 8 : 0,
    });
    await ctx.sleep(400);
  };
  const toggle = async () => {
    await ev(`__fu.opt("u").click()`);
    await ctx.sleep(400);
  };
  const boot = async (focus, opts) => {
    // The options persist in the webview's localStorage, so each boot
    // starts from the state asked for.
    await ctx.navigate(`${base}?focus=${focus ? 1 : 0}`);
    await ev(`localStorage.setItem("ccup-find-options", ${J(J(opts))})`);
    await ctx.navigate(`${base}?focus=${focus ? 1 : 0}`);
    if (!(await until(`document.body.innerText.includes("zqanswer")`)))
      return false;
    await ctx.sleep(1000);
    await ev(PROBES);
    await open();
    return true;
  };
  // The counter for each word, by query.
  const counts = async (words) => {
    const out = {};
    for (const w of words) {
      await query(w);
      out[w] = await ev(`__fu.total()`);
    }
    return out;
  };
  // The counter against the oracle, for each word.
  const agree = async (name, words, mode) => {
    const bad = [];
    for (const w of words) {
      await query(w);
      const want = await ev(`__fu.want(${J(w)}, ${J(mode)})`);
      const got = await ev(`__fu.total()`);
      if (want !== got) bad.push(`${w}: want ${want}, counter ${got}`);
    }
    check(name, bad.length === 0, bad.join("; ") || `${words.length} words`);
  };
  // A typed landing or a step reaching a match a fold held back: the match
  // is the query's text and shows, the counter's total stays.
  const lands = async (name, q, total) => {
    const a = await ev(`__fu.active()`);
    const t = await ev(`__fu.total()`);
    check(
      name,
      a.text !== null &&
        a.text.toLowerCase() === q.toLowerCase() &&
        a.shows &&
        (total === undefined || t === total),
      `active ${J(a.text)}, shows ${a.shows}, counter ${await ev("__fu.count()")}`,
    );
  };

  try {
    for (const lk of looks) {
      look = lk;
      // Focus view off: every step renders, its in-place folds closed.
      if (
        !check(
          `${look}: the session boots (Focus view off)`,
          await boot(false, {}),
        )
      )
        return false;
      await agree(`${look} off: the counter counts what shows`, ALL, "off");
      await query("zqpromptfirst");
      check(
        `${look} off: a prompt counts once`,
        (await ev(`__fu.total()`)) === 1,
        await ev(`__fu.count()`),
      );
      for (const w of WORDS.thinking) {
        await query(w);
        check(
          `${look} off: ${w} in a closed thinking block is no match`,
          (await ev(`__fu.total()`)) === 0,
          await ev(`__fu.count()`),
        );
      }
      check(
        `${look} toggle: Search Folded Content is the fourth toggle, unchecked`,
        await ev(
          `(() => { const b = __fu.opt("u"); return !!b && b.getAttribute("aria-checked") === "false" && b.getAttribute("aria-label") === "Search Folded Content" && [...b.parentElement.querySelectorAll(".ccup-find-opt")].indexOf(b) === 3; })()`,
        ),
      );
      check(
        `${look} toggle: it draws its glyph`,
        await ev(
          `(() => { const s = getComputedStyle(__fu.opt("u"), "::before"); return (s.webkitMaskImage || s.maskImage || "").includes("svg") || /\\S/.test(s.content.replace(/["']/g, "")); })()`,
        ),
      );
      await toggle();
      check(
        `${look} toggle: pressed, it reads checked and persists`,
        await ev(
          `__fu.opt("u").getAttribute("aria-checked") === "true" && JSON.parse(localStorage.getItem("ccup-find-options")).u === 1`,
        ),
      );
      await agree(
        `${look} on: the counter adds what the folds hold`,
        ALL,
        "on",
      );
      const flat = await counts(ALL);
      for (const w of WORDS.never) {
        check(
          `${look} on: ${w}, which no card shows, is no match`,
          flat[w] === 0,
          `counter ${flat[w]}`,
        );
      }
      for (const w of WORDS.thinking) {
        check(
          `${look} on: ${w} in a closed thinking block counts`,
          flat[w] === 1,
          `counter ${flat[w]}`,
        );
      }

      // Typed landings on what folds hold: each opens its fold, the fold the
      // landing before it opened folds back, and focus stays in the bar.
      const base0 = await ev(`__fu.folds()`);
      await query("zqthinktwo", true);
      await lands(
        `${look} on: a typed landing opens a thinking block`,
        "zqthinktwo",
        1,
      );
      const f1 = await ev(`__fu.folds()`);
      check(
        `${look} on: the thinking block is all the landing opened`,
        f1.open > base0.open &&
          J({ ...f1, open: 0 }) === J({ ...base0, open: 0 }),
        J(f1),
      );
      await query("zqpromptdeep", true);
      await lands(
        `${look} on: a typed landing opens a long prompt`,
        "zqpromptdeep",
        1,
      );
      check(
        `${look} on: the thinking block folds back as the landing moves on`,
        J(await ev(`__fu.folds()`)) === J({ ...base0, cut: base0.cut - 1 }),
        J(await ev(`__fu.folds()`)),
      );
      // Only the new look shows a long output's or file's lines in place.
      if (look === "new") {
        await query("zqbashdeep", true);
        await lands(
          `${look} on: a typed landing shows a long output's line`,
          "zqbashdeep",
          1,
        );
        const f2 = await ev(`__fu.folds()`);
        check(
          `${look} on: the prompt folds back, and focus stays in the bar past the output's button for more lines`,
          f2.cut === base0.cut &&
            f2.open === base0.open &&
            (await ev(`__fu.lessNear("zqbashdeep")`)) > 0 &&
            (await ev(`__fu.inBar()`)),
          `${J(f2)}, in bar ${await ev(`__fu.inBar()`)}`,
        );
        // Enter on whatever holds focus steps on, between an output's top
        // and the lines past what it shows.
        await query("zqbash", true);
        const at0 = await ev(`__fu.place()`);
        const went = [];
        for (let i = 0; i < 3; i++) {
          await press();
          went.push(
            `${await ev(`__fu.place()`)}:${(await ev(`__fu.active()`)).text}:${(await ev(`__fu.inBar()`)) ? "bar" : "out"}`,
          );
        }
        check(
          `${look} on: Enter keeps stepping between an output's lines, focus in the bar`,
          went.every((w) => w.endsWith(":bar")) &&
            new Set(went.map((w) => w.split(":")[0])).size === 2 &&
            went.every((w) => /^\d+:zqbash/.test(w)),
          `from ${at0}: ${went.join(" ")}`,
        );
        await query("zqwritedeep", true);
        await lands(
          `${look} on: a typed landing shows a long file's line`,
          "zqwritedeep",
          1,
        );
        check(
          `${look} on: the output folds back as the file's lines show`,
          (await ev(`__fu.lessNear("zqbashdeep")`)) === 0,
          `${await ev(`__fu.lessNear("zqbashdeep")`)} Show less in the output`,
        );
      }
      await query("zqtaskprompt", true);
      await lands(
        `${look} on: a typed landing shows a subagent's prompt`,
        "zqtaskprompt",
        1,
      );
      check(
        `${look} on: what the landing before opened folds back`,
        J(await ev(`__fu.folds()`)) ===
          J(look === "new" ? { ...base0, prompts: base0.prompts + 1 } : base0),
        J(await ev(`__fu.folds()`)),
      );
      await query("zqnarrate", true);
      check(
        `${look} on: a landing on what shows folds back all the search opened`,
        J(await ev(`__fu.folds()`)) === J(base0),
        J(await ev(`__fu.folds()`)),
      );
      // The ruler beside that landing keeps the gutter left of the column
      // the turns share, its right edge as far short of their left edge as
      // the engine sets it (a 3px step and 7.5px back, less its 5px width),
      // here and in a view wide enough for the new look to center its
      // column.
      const metrics = (width) =>
        ctx.cdp("Emulation.setDeviceMetricsOverride", {
          ...ctx.viewport,
          width,
          deviceScaleFactor: 2,
          mobile: false,
        });
      for (const width of [ctx.viewport.width, 1600]) {
        if (width !== ctx.viewport.width) await metrics(width);
        await ctx.sleep(400);
        const ru = await ev(`__fu.ruler()`);
        check(
          `${look} ruler: ${width}px wide, the ruler keeps the gutter left of the column`,
          ru.shown && Math.abs(ru.gap - 5.5) <= 0.5,
          J(ru),
        );
      }
      await metrics(ctx.viewport.width);

      // Focus view on: the tool steps fold into collapsed groups.
      if (
        !check(
          `${look}: the session boots (Focus view on)`,
          await boot(true, { u: 1 }),
        )
      )
        return false;
      const rows = await ev(`__fu.rows("false")`);
      check(`${look} focus: two groups show collapsed`, rows === 2, `${rows}`);
      const grouped = await counts(ALL);
      const differ = ALL.filter((w) => grouped[w] !== flat[w]).map(
        (w) => `${w}: ${grouped[w]} collapsed, ${flat[w]} rendered`,
      );
      check(
        `${look} focus on: the groups' records count as their steps render`,
        differ.length === 0,
        differ.join("; ") || `${ALL.length} words`,
      );
      check(
        `${look} focus on: searching opened no group`,
        (await ev(`__fu.rows("true")`)) === 0,
      );
      // A typed landing inside the second group, then a step back to the
      // first: each group opens as the step reaches it.
      await query("zqcmdbeta");
      check(
        `${look} focus on: a typed landing leaves its group shut while typing goes on`,
        (await ev(`__fu.rows("true")`)) === 0,
      );
      await ctx.sleep(950);
      await lands(
        `${look} focus on: a typed landing opens its group`,
        "zqcmdbeta",
        1,
      );
      check(
        `${look} focus on: one group open`,
        (await ev(`__fu.rows("true")`)) === 1,
      );
      await query(look === "new" ? "zqbashdeep" : "zqcmdalpha", true);
      await lands(
        `${look} focus on: a typed landing opens the other group${look === "new" ? " and the output fold in it" : ""}`,
        look === "new" ? "zqbashdeep" : "zqcmdalpha",
        1,
      );
      check(
        `${look} focus on: the group the landing left folds back`,
        (await ev(`__fu.rows("true")`)) === 1,
      );
      // Steps through a word spread over a group, replies and an answer:
      // a fresh boot, so the group starts collapsed.
      await boot(true, { u: 1 });
      await query("zqcommon");
      const n = await ev(`__fu.total()`);
      const seen = [];
      let fine = n === flat.zqcommon;
      for (let i = 0; i <= n; i++) {
        const a = await ev(`__fu.active()`);
        const at = await ev("__fu.place()");
        seen.push(`${at}:${a.shows ? "shows" : "hidden"}`);
        if (!a.shows || (a.text || "").toLowerCase() !== "zqcommon")
          fine = false;
        if ((await ev(`__fu.total()`)) !== n) fine = false;
        if (i < n) await key(false);
      }
      const places = seen.slice(0, n).map((s) => Number(s.split(":")[0]));
      check(
        `${look} focus on: Enter steps through every match once, each showing, the count steady`,
        fine &&
          new Set(places).size === n &&
          places.every((p) => p >= 1 && p <= n) &&
          seen[n] === seen[0],
        seen.join(" "),
      );
      await key(true);
      await lands(`${look} focus on: Shift+Enter steps back`, "zqcommon", n);
      check(
        `${look} focus on: the steps leave open only the group holding the match`,
        (await ev(`__fu.rows("true")`)) <= 1,
        `${await ev(`__fu.rows("true")`)} open`,
      );
      // Off again: what the search opened folds back, then what shows counts.
      await toggle();
      check(
        `${look} back: off again, every group the search opened folds back`,
        (await ev(`__fu.rows("true")`)) === 0,
        `${await ev(`__fu.rows("true")`)} open`,
      );
      await agree(
        `${look} back: off again, the counter counts what shows`,
        ["zqcommon", "zqcmdbeta", "zqthinkone", "zqbashdeep", "line"],
        "off",
      );
      check(
        `${look}: the app reported no error`,
        (await ev(`window.__errors.length`)) === 0 &&
          !(await ev(`document.getElementById("claude-error").textContent`)),
        J(await ev(`window.__errors`)),
      );
      await ctx.shot(`find-unfold-${look}`);
    }
  } finally {
    server.close();
  }
  return ok;
}
