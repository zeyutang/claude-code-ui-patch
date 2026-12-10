// Scenario for scripts/cdp-driver.mjs: the find bar leaves the chat's own
// interface text unsearched, on the REAL webview bundle booted against a stub
// host into one session that holds the chat's native displays (a thinking
// block, tool calls with their bodies and summary lines, a diff card, a todo
// list, a declined call with the reason the user typed, an interruption, a
// compaction, a slash command and a model switch), with timestamps on. The
// checks, once with Focus view off and once with it on:
//   labels   a query for the text of a label alone finds nothing: a
//            thinking block's "Thinking", a tool's name, a call's summary
//            line ("2 lines of output", "Found 1 file", "Modified"), the
//            interruption marker, the compaction line, a divider, a
//            timestamp, a day line, Focus view's "N tool calls" and
//            "Collapse", the "Reason" leading a declined call's note, and a
//            diff card's line number (where the install numbers its lines)
//   content  what was written, run, and answered stays found, the thinking
//            text and the compaction summary once opened, the reason the
//            user typed, and a word in both a label and the content counts
//            in the content alone
//   agree    for a spread of queries the counter matches an oracle that
//            walks the visible text and leaves out the same interface text
//            by its own selectors (keep them in step with FINDBAR_UI_RE and
//            FINDBAR_NOTE_RE and the engine's tags)
//
//   node scripts/cdp-driver.mjs scripts/repro/find-interface.mjs 760 1200
//
// The bundle served is the compiled patcher's own output for the live install
// (findBarWebview, out/, so compile first), as in find-options.mjs. The live
// bundle is found under ~/.vscode/extensions (newest Claude Code install) or
// via $CCUP_BUNDLE (the webview directory).
import { readFileSync, readdirSync } from "node:fs";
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

const R = "88888888-8888-4888-8888-888888888888";
// The line a diff card's edit sits on, a number no text in the session holds.
const LINE = 7777;

// The session: each native display once, its content words unique to it.
// `rejected` is the text Claude Code records for a call the user declined
// with a reason, read from the bundle.
function transcript(rejected) {
  const msgs = [];
  let n = 0;
  const now = Date.now();
  const base = (type) => ({
    type,
    uuid: `88888888-0000-4000-8000-${(n++).toString(16).padStart(12, "0")}`,
    session_id: R,
    parent_tool_use_id: null,
    timestamp: new Date(now - (200 - n) * 1000).toISOString(),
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
  const call = (id, name, input, result, extra) => {
    asst([{ type: "tool_use", id, name, input }]);
    user([{ type: "tool_result", tool_use_id: id, ...result }], extra);
  };
  const file = Array.from({ length: LINE + 2 }, (_, i) =>
    i === LINE - 1 ? "const thetaword = 1;" : `filler ${i + 1}`,
  ).join("\n");
  user([{ type: "text", text: "Prompt alphaword about the parser." }]);
  asst([
    {
      type: "thinking",
      thinking: "I keep thinking about betaword first.",
      signature: "sig",
    },
    { type: "text", text: "Reply gammaword with **bold** and `code`." },
  ]);
  call(
    "toolu_bash1",
    "Bash",
    {
      command: "grep -n deltaword src/x.ts",
      description: "Search for deltaword",
    },
    { content: "12: const deltaword = 1;\n13: return deltaword;" },
  );
  call(
    "toolu_read1",
    "Read",
    { file_path: "/repo/src/epsilon.ts" },
    { content: "     1\tconst epsilonword = 2;" },
  );
  call(
    "toolu_grep1",
    "Grep",
    { pattern: "zetaword", path: "src" },
    { content: "src/a.ts\nsrc/b.ts" },
  );
  call(
    "toolu_glob1",
    "Glob",
    { pattern: "**/*.etaword" },
    { content: "src/one.etaword" },
  );
  call(
    "toolu_edit1",
    "Edit",
    {
      file_path: "/repo/src/theta.ts",
      old_string: "const thetaword = 1;",
      new_string: "const thetaword = 2;",
    },
    { content: "The file /repo/src/theta.ts has been updated." },
    {
      tool_use_result: {
        originalFile: file,
        oldString: "const thetaword = 1;",
        replaceAll: false,
      },
    },
  );
  call(
    "toolu_todo1",
    "TodoWrite",
    {
      todos: [
        {
          content: "Fix iotaword parser",
          status: "in_progress",
          activeForm: "Fixing iotaword parser",
        },
        {
          content: "Write kappaword tests",
          status: "pending",
          activeForm: "Writing kappaword tests",
        },
      ],
    },
    { content: "Todos have been modified successfully." },
  );
  call(
    "toolu_web1",
    "WebFetch",
    { url: "https://example.com/xiword", prompt: "Summarize xiword" },
    { content: "Omicronword summary." },
  );
  call(
    "toolu_bash2",
    "Bash",
    { command: "rm -rf build", description: "Clear the build" },
    { is_error: true, content: `${rejected}keep build, mypreference` },
  );
  asst([
    { type: "thinking", thinking: "", signature: "sig2" },
    { type: "text", text: "Final sigmaword reply." },
  ]);
  user([{ type: "text", text: "[Request interrupted by user]" }]);
  user(
    [
      {
        type: "text",
        text: "Compaction summary chiword: we fixed the parser.",
      },
    ],
    { isCompactSummary: true, is_meta: true },
  );
  user([
    {
      type: "text",
      text: "<command-name>/model</command-name>\n<command-message>model</command-message>\n<command-args>psiword</command-args>",
    },
  ]);
  user([
    {
      type: "text",
      text: "<local-command-stdout>Set model to omegaword</local-command-stdout>",
    },
  ]);
  user([{ type: "text", text: "Second prompt tauword." }]);
  asst([
    {
      type: "text",
      text: "Answer upsilonword.\n\n```ts\nconst phiword = 1;\n```",
    },
  ]);
  return msgs;
}

const page = (focus) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/index.css">
<style>
:root{--vscode-editor-font-family:monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-font-family:system-ui;--vscode-font-size:13px;
--vscode-foreground:#cccccc;--vscode-sideBar-background:#181818;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script src="/messages.js"></script>
<script>
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const R = "${R}", NOW = Date.now();
const SESSION = { id: R, summary: "Interface", customTitle: "Interface", lastModified: NOW,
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
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false,
          focusViewEnabled: ${focus}, showMessageTimestamps: true } };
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

// Page-side probes: the counter, and the oracle. The oracle counts a query
// over the transcript's visible text nodes, case folded, leaving out text for
// screen readers alone, copies that show nowhere, and the chat's interface
// text by selectors of its own: the label classes by their names, buttons,
// timestamps, a diff card's line numbers, inert text, the original side of a
// diff card drawn inline, and the bold lead of a summary line (the rest of
// such a line when it has no lead).
const PROBES = `(() => {
  const sc = () => document.querySelector('[class*="messagesContainer_"]');
  const OUT = ["visuallyHidden_", "srOnly_", "thinkingSummary_", "thinkingTokenCount_",
    "toolNameText_", "toolBodyRowLabel_", "focusFoldRow_", "divider_", "dayLine_", "stamp_",
    "interruptedMessage_", "compactSummary_", "statusLine_", "spinnerRow_", "replyAdvice_"]
    .map((c) => '[class*="' + c + '"]').concat(["button", "time", ".margin-view-overlays",
      "[inert]", "[data-inert]", ".monaco-diff-editor:not(.side-by-side) .editor.original"]).join(",");
  const NOTE = '[class*="secondaryLine_"]';
  const out = (p) => {
    if (p.closest(OUT)) return true;
    const line = p.closest(NOTE);
    if (!line) return false;
    const lead = line.querySelector("b,strong");
    return lead ? lead.contains(p) : true;
  };
  window.__fi = {
    sc,
    input: () => document.querySelector(".ccup-find-bar input"),
    count: () => document.querySelector(".ccup-find-bar .ccup-find-count span")?.textContent ?? null,
    total() {
      const c = __fi.count();
      if (c === "No results") return 0;
      const m = /of (\\d+)/.exec(String(c));
      return m ? Number(m[1]) : null;
    },
    want(q, all) {
      const Q = q.toLowerCase();
      const w = document.createTreeWalker(sc(), 4);
      let c = 0;
      while (w.nextNode()) {
        const n = w.currentNode, p = n.parentElement;
        if (!p || !n.nodeValue || !p.checkVisibility()) continue;
        if (!all && out(p)) continue;
        const t = n.nodeValue.toLowerCase();
        for (let k = t.indexOf(Q); k >= 0; k = t.indexOf(Q, k + Q.length)) c++;
      }
      return c;
    },
    text: (sel) => document.querySelector(sel)?.textContent.trim() ?? null,
  };
})()`;

export async function run(ctx) {
  const dir = liveBundleDir();
  const native = readFileSync(join(dir, "index.js"), "utf8");
  const built = loadPatcher().findBarWebview(
    native,
    readFileSync(join(dir, "index.css"), "utf8"),
    (rel) => {
      try {
        return readFileSync(join(dir, "..", rel));
      } catch {
        return undefined;
      }
    },
  );
  console.log(`live bundle: ${dir}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds the find bar", !!built)) return false;
  const rejected =
    /"(The user doesn't want to proceed with this tool use\. The tool use was rejected[^"]*reason for the rejection: )"/.exec(
      native,
    )?.[1];
  if (!check("the bundle names the declined call's reason text", !!rejected))
    return false;
  const msgs = `window.MESSAGES = ${JSON.stringify(transcript(rejected))};`;

  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/wv/index.js" || url.pathname === "/wv/index.css") {
      const js = url.pathname.endsWith(".js");
      res
        .writeHead(200, {
          "content-type": TYPES[js ? ".js" : ".css"],
          "cache-control": "no-store",
        })
        .end(js ? built.js : built.css);
    } else if (url.pathname === "/messages.js") {
      res.writeHead(200, { "content-type": TYPES[".js"] }).end(msgs);
    } else if (url.pathname.startsWith("/wv/")) {
      const file = join(dir, url.pathname.slice(4));
      let body;
      try {
        body = readFileSync(file);
      } catch {
        res.writeHead(404).end();
        return;
      }
      res
        .writeHead(200, {
          "content-type": TYPES[extname(file)] ?? "application/octet-stream",
        })
        .end(body);
    } else {
      res
        .writeHead(200, { "content-type": "text/html" })
        .end(page(url.searchParams.get("focus") === "1"));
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
    await until(`!!__fi.input()`, 3000);
  };
  // Replace the query at once, then wait out the input debounce.
  const query = async (q) => {
    await ev(`(() => { const i = __fi.input(); i.focus(); i.select(); })()`);
    await ctx.cdp("Input.insertText", { text: q });
    await ctx.sleep(300);
  };
  const boot = async (focus) => {
    await ctx.navigate(`${base}?focus=${focus ? 1 : 0}`);
    if (!(await until(`document.body.innerText.includes("upsilonword")`)))
      return false;
    await ctx.sleep(800);
    await ev(PROBES);
    return true;
  };
  // Open every closed fold and details element, a few rounds, as what one
  // opens can hold more.
  const expandAll = async () => {
    for (let k = 0; k < 3; k++) {
      await ev(
        `document.querySelectorAll('[data-testid="focus-fold-row"][aria-expanded="false"]').forEach((d) => d.click())`,
      );
      await ctx.sleep(400);
      await ev(
        `document.querySelectorAll("details:not([open])").forEach((d) => (d.open = true))`,
      );
      await ctx.sleep(400);
    }
  };
  // The counter for q reads no match at all, while the label shows.
  const none = async (pass, name, q) => {
    await query(q);
    const shown = await ev(`__fi.want(${J(q)}, true)`);
    const total = await ev(`__fi.total()`);
    check(
      `labels (${pass}): ${name} is no match`,
      shown > 0 && total === 0,
      `shown ${shown}, counter ${await ev("__fi.count()")}`,
    );
  };
  // The counter for q counts the content's matches, at least one.
  const found = async (pass, name, q) => {
    await query(q);
    const want = await ev(`__fi.want(${J(q)})`);
    const total = await ev(`__fi.total()`);
    check(
      `content (${pass}): ${name} is found, in the content alone`,
      want > 0 && total === want,
      `want ${want}, counter ${await ev("__fi.count()")}`,
    );
  };
  const agree = async (pass, qs) => {
    const bad = [];
    for (const q of qs) {
      await query(q);
      const want = await ev(`__fi.want(${J(q)})`);
      const total = await ev(`__fi.total()`);
      if (want !== total) bad.push(`${q}: want ${want}, counter ${total}`);
    }
    check(
      `agree (${pass}): the counter matches the oracle for ${qs.length} queries`,
      bad.length === 0,
      bad.join("; ") || undefined,
    );
  };

  try {
    // Focus view off: every call shows its row.
    if (!check("off: the session boots", await boot(false))) return false;
    await open();
    await none("off", 'a thinking block\'s "Thinking"', "Thinking");
    await none("off", "a tool's name", "Bash");
    await none("off", "Web Fetch's name", "Web Fetch");
    await none("off", "TodoWrite's name", "Update Todos");
    await none("off", "a Grep summary", "lines of output");
    await none("off", "a Glob summary", "Found 1 file");
    await none("off", "an Edit summary", "Modified");
    await none("off", "the interruption marker", "Interrupted");
    // The compaction line's words, as this build writes them.
    const compacted = await ev(
      `__fi.text('[class*="compactSummary_"]')?.split(" · ")[0] ?? null`,
    );
    if (compacted) await none("off", "the compaction line", compacted);
    else console.log("SKIP  labels (off): this build draws no compaction line");
    await none("off", "a model switch divider", "Switched to");
    await none("off", 'a declined call\'s "Reason" lead', "Reason");
    const stamp = await ev(`__fi.text('[class*="messagesContainer_"] time')`);
    if (check("off: a timestamp shows", !!stamp, stamp))
      await none("off", "a timestamp", stamp);
    const day = await ev(`__fi.text('[class*="dayLine_"]')`);
    if (day) await none("off", "the day line", day);
    const numbered = await ev(
      `[...document.querySelectorAll(".line-numbers")].some((e) => e.textContent.trim() === "${LINE}")`,
    );
    if (numbered) await none("off", "a diff card's line number", String(LINE));
    else
      console.log(
        `SKIP  labels (off): this install's diff cards carry no line numbers`,
      );
    await found(
      "off",
      "a Bash call's description, command and output",
      "deltaword",
    );
    await found("off", "a Read call's file name", "epsilon.ts");
    await found("off", "a Grep pattern", "zetaword");
    await found("off", "a diff card's code", "thetaword");
    await found("off", "a todo", "kappaword");
    await found("off", "the reason the user typed", "mypreference");
    await found("off", "a slash command", "psiword");
    await found("off", "a reply", "gammaword");
    await ev(`void (__fi.thinkWas = __fi.want("thinking"))`);
    await expandAll();
    await query("x");
    await found(
      "off",
      "the thinking text, opened, though its label is not",
      "thinking",
    );
    await found("off", "the compaction summary, opened", "chiword");
    await agree("off", [
      "e",
      "word",
      "the",
      "in",
      "out",
      "of",
      "for",
      "src",
      "1",
    ]);

    // Focus view on: tool runs fold behind a row.
    if (!check("on: the session boots", await boot(true))) return false;
    await open();
    await none("on", 'a fold row\'s "tool calls"', "tool calls");
    await none("on", 'a thinking block\'s "Thinking"', "Thinking");
    await found("on", "a reply", "sigmaword");
    await agree("on", ["e", "word", "the", "in", "of"]);
    await expandAll();
    await query("x");
    await none("on", 'an open fold\'s "Collapse"', "Collapse");
    await none("on", "a tool's name inside the fold", "Bash");
    await found("on", "a Bash call inside the fold", "deltaword");
    await agree("on", [
      "e",
      "word",
      "the",
      "in",
      "out",
      "of",
      "for",
      "src",
      "1",
    ]);
    await ctx.shot("find-interface");

    const err = await ev(`document.getElementById("claude-error").textContent`);
    check("the app reported no error", !err, err.slice(0, 200));
  } finally {
    server.close();
  }
  return ok;
}
