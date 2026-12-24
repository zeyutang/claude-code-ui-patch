// Scenario for scripts/cdp-driver.mjs: the status chips on a Focus view
// group's row (newLook.chatToolGroupStatusChips), on the REAL webview bundle
// booted against a stub host in the new look with Focus view on. The session
// holds groups of tool calls between replies: one with failed and blocked
// calls among others (A), one with none (B), one whose failures include a
// call cancelled by a failed parallel call and whose other calls were
// declined, auto-blocked or interrupted (C), one of a single failed call (D),
// one whose failures came back without an error (E: a test run that hid its
// failure, a web page answered with HTTP 404, a web search that failed), one
// with a background command a later notification reports failed (F), and one
// with agents' reports before and between its calls (G). The checks:
//   native    the native bundle draws no chips (the control)
//   chips     each row carries a chip for its failed count and one for its
//             blocked count, and B none, reading Show Failed and Show
//             Blocked: the look's outcome pill, floated right on the row's
//             first line, inside the row and clear of its label
//   failed    a press on A's Show Failed chip opens A to just its failed
//             calls, in order, from the first frame it shows open, the chip
//             pressed
//   both      a press on Show Blocked adds the blocked calls in their places
//   fold      a second press on Show Failed leaves the blocked calls, and
//             one on Show Blocked folds the group and leaves nothing hidden
//   counts    on each group a chip shows as many calls as its count says,
//             C's call cancelled by a failed parallel call and the failures
//             of E and F under Show Failed, and nothing else the group draws,
//             the agents' reports in G included, so none opens its group
//             whole
//   row       a press on the row opens every call; the chips then filter the
//             open group, and the last one released gives back every call,
//             the group still open; the row folds a filtered group and lets
//             go of its chips, and opens it whole again
//   collapse  the group's Collapse row folds a narrowed group and lets go of
//             its chip
//   keys      Enter on a focused chip opens the group narrowed without the
//             row's own keydown folding it, and Space folds it again
//   hover     a chip's tip says what a press does, by how the group stands,
//             and the row's hover ink stays off while the pointer is on a
//             chip
//   live      the scenario plays the CLI on the session's channel: a group
//             growing in a running turn gets its Show Failed chip, which
//             opens it to its failed call; a call still running stays out
//             and shows once it fails; a blocked call brings a Show Blocked
//             chip, unpressed, whose press adds it in its place; the turn's
//             end leaves the group open and filtered, where the look itself
//             folds one opened during a turn (group-stays.mjs covers that at
//             length); in a next turn a background command that fails while
//             its group runs on, with nothing after it, brings a Show Failed
//             chip, which opens the group to just that command
//   find      with the find bar on the page too, a call a chip folds is
//             hidden until found with no height; Search Folded Content off
//             finds nothing in it, on counts it; a typed landing there
//             leaves it folded while typing goes on, with no ruler over the
//             chat, and opens it once typing pauses, its match showing and
//             the chip still pressed; a group opened again folds the call
//             anew, which a step then opens at once; what a find opened
//             stays open among a chip's calls while it holds the match;
//             a landing or step elsewhere, or the option turned off, folds
//             the call back into the chips' fold
//   errors    nothing threw, and the page reported no fault of the chips
//
//   node scripts/cdp-driver.mjs scripts/repro/group-chips.mjs 760 1000
//
// The patched bundle is the compiled patcher's own output for the install
// (foldChipsWebview with faultPageWebview, out/, so compile first), so the
// scenario runs exactly what an apply writes. The bundle is the newest Claude Code install under
// ~/.vscode/extensions or $CCUP_BUNDLE (the webview directory); the new
// look's script is CCUP's copy (ccup-new-look.js) where an apply has derived
// one, else index.js.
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

// The point's pieces in an installed copy, for the native pass, and the find
// bar's, which the find pass builds afresh.
const FRAG_RE =
  /\/\*ccup:foldChips(?:Of|Stay|Hold|Let)\*\/[\s\S]*?\/\*ccup:foldChipsOfEnd\*\//g;
const FAULT_RE = /\/\*ccup:fault:page\*\/[\s\S]*?\/\*ccup:faultEnd\*\//g;
const BLOCK_RE =
  /\n?\/\*ccup:foldChipsStart\*\/[\s\S]*?\/\*ccup:foldChipsEnd\*\//g;
const FIND_CFG_RE = /\n?\/\*ccup:findBarCfg\*\/[^\n]*/g;
const FIND_BLOCK_RE =
  /\n?\/\*ccup:findBarStart\*\/[\s\S]*?\/\*ccup:findBarEnd\*\//g;
const FIND_CSS_RE = /\n?\/\*ccup:findBarCss\*\/[^\n]*/g;

const R = "71717171-7171-4171-8171-717171717171";

// The session, and each group's calls by their status as the chips should
// read them.
function transcript() {
  const msgs = [];
  let n = 0;
  const now = Date.now();
  const base = (type) => ({
    type,
    uuid: `71717171-0000-4000-8000-${(n++).toString(16).padStart(12, "0")}`,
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
  const groups = {};
  let group = null;
  let id = 0;
  const call = (kind, name, input, result, meta, extra = {}) => {
    const t = `toolu_${group}${id++}`;
    asst([{ type: "tool_use", id: t, name, input }]);
    user(
      [{ type: "tool_result", tool_use_id: t, ...result }],
      meta ? { tool_result_meta: [{ id: t, ...meta }], ...extra } : extra,
    );
    groups[group].push({ id: t, kind });
  };
  const say = (text) => asst([{ type: "text", text }]);
  const open = (g) => {
    group = g;
    groups[g] = [];
  };
  const err = (content) => ({ content, is_error: true });
  const ok = (content) => ({ content });
  user([{ type: "text", text: "Fix the failing test zqprompt." }]);
  say("Let me look zqfirst.");
  open("A");
  call(
    "",
    "Bash",
    { command: "ls src", description: "List src" },
    ok("a.ts zqlisted zqboth"),
  );
  call(
    "failed",
    "Bash",
    { command: "npm test", description: "Run tests" },
    err("Exit code 1\nFAIL src/a.test.ts"),
  );
  call("", "Read", { file_path: "/repo/src/a.ts" }, ok("     1\tconst a = 1;"));
  call(
    "blocked",
    "Read",
    { file_path: "/etc/secret.txt" },
    err(
      "<tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>",
    ),
  );
  call(
    "blocked",
    "Bash",
    { command: "rm -rf build", description: "Clean build" },
    err("Permission to use Bash with command rm -rf build has been denied."),
    {
      permission_decision: {
        decision: "reject",
        reason_type: "rule",
        source: "config",
      },
    },
  );
  call(
    "",
    "Edit",
    {
      file_path: "/repo/src/a.ts",
      old_string: "const a = 1;",
      new_string: "const a = 2;",
    },
    ok("The file /repo/src/a.ts has been updated."),
  );
  call(
    "failed",
    "Bash",
    { command: "npm run lint", description: "Lint" },
    err("Exit code 2\nlint error"),
  );
  call("", "Bash", { command: "npm test", description: "Again" }, ok("PASS"));
  say("Fixed zqmiddle.");
  open("B");
  call("", "Grep", { pattern: "foo", path: "src" }, ok("src/a.ts"));
  call("", "Read", { file_path: "/repo/src/b.ts" }, ok("     1\tb"));
  say("Checked zqchecked.");
  open("C");
  call(
    "failed",
    "Bash",
    { command: "zz1", description: "Spawn" },
    err("Error: spawn /bin/zsh ENOENT"),
  );
  call(
    "failed",
    "Bash",
    { command: "zz2", description: "Cancelled" },
    err(
      "<tool_use_error>Cancelled: parallel tool call Bash(zz1) errored</tool_use_error>",
    ),
  );
  call(
    "",
    "Bash",
    { command: "zz3", description: "Declined" },
    err(
      "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.",
    ),
    {
      non_execution_kind: "user-rejected",
      permission_decision: { decision: "reject", source: "user_reject" },
    },
  );
  call(
    "blocked",
    "Bash",
    { command: "zz4", description: "Auto blocked" },
    err("Permission for this action has been denied. Reason: risky."),
    { non_execution_kind: "automode-blocked" },
  );
  call(
    "",
    "Bash",
    { command: "zz5", description: "Interrupted" },
    err("[Request interrupted by user for tool use]"),
    { non_execution_kind: "interrupted" },
  );
  call("", "Bash", { command: "zz6", description: "Fine" }, ok("done"));
  say("Third zqthird.");
  open("D");
  call(
    "failed",
    "Read",
    { file_path: "/repo/missing.ts" },
    err("<tool_use_error>File does not exist.</tool_use_error>"),
  );
  // Failures the look reads in a result that is no error.
  say("Fourth zqfourth.");
  open("E");
  call(
    "",
    "Bash",
    { command: "npm run build", description: "Build" },
    ok("built"),
  );
  call(
    "failed",
    "Bash",
    { command: "npm run test:ci", description: "Test" },
    ok("Tests: 3 failed, 12 passed"),
    null,
    {
      tool_use_result: {
        stdout: "Tests: 3 failed, 12 passed",
        stderr: "",
        interrupted: false,
        isImage: false,
        hiddenRunFailure: "tests",
      },
    },
  );
  call(
    "failed",
    "WebFetch",
    { url: "https://example.com/gone", prompt: "Read it" },
    ok("The server returned HTTP 404 Not Found."),
    null,
    {
      tool_use_result: {
        bytes: 0,
        code: 404,
        codeText: "Not Found",
        result: "The server returned HTTP 404 Not Found.",
        durationMs: 5,
        url: "https://example.com/gone",
      },
    },
  );
  call("", "Read", { file_path: "/repo/src/c.ts" }, ok("     1\tc"));
  call(
    "failed",
    "WebSearch",
    { query: "zqsearch" },
    ok(
      'Web search results for query: "zqsearch"\n\nWeb search error: unavailable',
    ),
  );
  // A background command, reported failed after its group.
  say("Fifth zqfifth.");
  open("F");
  call(
    "",
    "Bash",
    { command: "npm ci", description: "Install" },
    ok("added 12 packages"),
  );
  const task = { id: "bg_f1", out: "/tmp/bg_f1.output" };
  call(
    "failed",
    "Bash",
    {
      command: "npm run e2e",
      description: "End to end",
      run_in_background: true,
    },
    ok(
      `Command running in background with ID: ${task.id}. Output is being written to: ${task.out}`,
    ),
    null,
    {
      tool_use_result: {
        stdout: "",
        stderr: "",
        interrupted: false,
        isImage: false,
        noOutputExpected: false,
        backgroundTaskId: task.id,
        backgroundOutputPath: task.out,
      },
    },
  );
  call("", "Read", { file_path: "/repo/src/d.ts" }, ok("     1\td"));
  say("Started zqstarted.");
  user(
    `<task-notification>
<task-id>${task.id}</task-id>
<tool-use-id>${groups.F[1].id}</tool-use-id>
<output-file>${task.out}</output-file>
<status>failed</status>
<summary>Background command "End to end" failed with exit code 1</summary>
</task-notification>`,
    { origin: { kind: "task-notification" } },
  );
  // Reports of agents that ended while Claude went on, which the look draws
  // among the group's calls, the first ahead of them all.
  say("Sixth zqsixth.");
  open("G");
  const report = (from) =>
    user(
      `Another Claude session sent a message:\n<agent-message from="${from}">\nReport of ${from} zqreport.\n</agent-message>`,
      {
        is_meta: true,
        origin: { kind: "peer", from, senderTaskId: from },
      },
    );
  report("a1");
  call("", "Bash", { command: "pwd", description: "Where" }, ok("/repo"));
  call("", "Read", { file_path: "/repo/src/e.ts" }, ok("     1\te"));
  report("a2");
  call("", "Bash", { command: "ls", description: "List" }, ok("e.ts"));
  call(
    "failed",
    "Bash",
    { command: "npm run e2e", description: "Again" },
    err("Exit code 1\ne2e failed"),
  );
  report("a3");
  call("", "Bash", { command: "git status", description: "Status" }, ok("ok"));
  say("Final zqfinal, zqboth.");
  return { msgs, groups };
}

const VARS = `:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;--vscode-errorForeground:#f85149;
--vscode-editorError-foreground:#f14c4c;--vscode-editorWarning-foreground:#cca700;
--vscode-charts-red:#f14c4c;--vscode-charts-yellow:#cca700;--vscode-charts-green:#89d185;
--vscode-list-hoverBackground:#2a2d2e;--vscode-widget-border:#313131;--vscode-icon-foreground:#cccccc;
--vscode-toolbar-hoverBackground:#5a5d5e50;--vscode-textLink-foreground:#4daafc;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}`;

const page = () => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css">
<style>${VARS}</style></head><body class="vscode-dark" data-look="new">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script src="/messages.js"></script>
<script>
window.__errors = [];
addEventListener("error", (e) => /^ResizeObserver loop/.test(e.message) || __errors.push(String(e.message)));
addEventListener("unhandledrejection", (e) => __errors.push(String(e.reason)));
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const R = "${R}", NOW = Date.now();
const SESSION = { id: R, summary: "Groups", customTitle: "Groups", lastModified: NOW,
  lastActivity: NOW, archived: false, fileSize: 4096, gitBranch: "develop",
  isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
// One CLI message on the session's channel, which the chat names at launch.
window.__chan = null;
window.__io = (message) => deliver({ type: "io_message", channelId: window.__chan, message, done: false });
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  displayName: "Default", description: "", supportsAutoMode: true, supportsFastMode: false,
  supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "ccup_fault") (window.__faults ??= []).push(msg);
    if (msg && msg.type === "launch_claude" && msg.resume === R) window.__chan = msg.channelId;
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: { sweptStaleChannels: false,
          authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
          experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false,
          focusViewEnabled: true } };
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
<script type="module" src="/wv/look.js"></script>
</body></html>`;

const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

// Page-side probes. A group is found by the first call id it holds.
const PROBES = `(() => {
  const ROW = '[data-testid="focus-fold-row"]', END = '[data-testid="focus-fold-end-row"]';
  const rows = () => [...document.querySelectorAll(ROW)];
  // The row of the group whose label words came first in the transcript,
  // by position among the rows.
  const row = (i) => rows()[i];
  const calls = (r) => {
    const out = [];
    for (let s = r.nextElementSibling; s && !s.matches(END) && !s.matches(ROW); s = s.nextElementSibling)
      if (s.hasAttribute("data-in-fold")) out.push(s);
    return out;
  };
  // A call shows unless folded: hidden until found, and of no height.
  const shown = (r) => calls(r).filter((s) => !s.hasAttribute("hidden") && s.getBoundingClientRect().height > 0)
    .map((s) => s.getAttribute("data-row-id"));
  // All that shows in an open group, its calls and what is not marked as one.
  const drawn = (r) => {
    let n = 0;
    for (let s = r.nextElementSibling; s && !s.matches(END) && !s.matches(ROW); s = s.nextElementSibling)
      if (!s.hasAttribute("hidden") && s.getBoundingClientRect().height > 0) n++;
    return n;
  };
  const chips = (r) => [...r.querySelectorAll(":scope>.ccup-fold-chips>button")];
  const chip = (r, kind) => chips(r).find((b) => b.dataset.kind === kind);
  const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  window.__gc = {
    count: () => rows().length,
    open: (i) => row(i).getAttribute("aria-expanded"),
    calls: (i) => calls(row(i)).length,
    shown: (i) => shown(row(i)),
    drawn: (i) => drawn(row(i)),
    hidden: () => document.querySelectorAll("[data-ccup-fold-off]").length,
    // A folded call: hidden until found, of no height, between its group's
    // calls on either side.
    folded: (i) => calls(row(i)).filter((s) => s.hasAttribute("data-ccup-fold-off")).map((s) => {
      const b = s.getBoundingClientRect();
      return { id: s.getAttribute("data-row-id"), hidden: s.getAttribute("hidden"), h: b.height };
    }),
    found: (i) => calls(row(i)).filter((s) => s.hasAttribute("data-ccup-fold-found")).map((s) => s.getAttribute("data-row-id")),
    kinds: (i) => chips(row(i)).map((b) => b.dataset.kind),
    texts: (i) => chips(row(i)).map((b) => b.textContent),
    pressed: (i) => chips(row(i)).filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.kind),
    // The number each count of the label gives, by its chip's kind.
    counted: (i, kind) => {
      const w = [...row(i).querySelectorAll(kind === "failed" ? "i[data-failed]" : "i[data-blocked]")]
        .map((e) => e.textContent.trim()).find((t) => kind === "failed" || /blocked$/.test(t));
      if (!w) return 0;
      const m = /^(\\d+)/.exec(w);
      return m ? Number(m[1]) : 1;
    },
    // Where a chip sits: inside its row, at its right end, on its first line,
    // clear of the label's text, and drawn as a pill.
    place: (i) => {
      const r = row(i), b = r.querySelector(":scope>.ccup-fold-chips");
      if (!b) return null;
      const lab = r.querySelector(":scope>label") || r.querySelector(":scope>span");
      const rr = box(r), bb = box(b);
      const pad = parseFloat(getComputedStyle(r).paddingRight) || 0;
      const first = lab.getClientRects()[0];
      const range = document.createRange(); range.selectNodeContents(lab);
      const text = [...range.getClientRects()].filter((q) => q.width > 0);
      const overlap = text.some((q) => q.right > bb.l + 0.5 && q.left < bb.r - 0.5 && q.bottom > bb.t + 0.5 && q.top < bb.b - 0.5);
      const c = chips(r)[0], cs = getComputedStyle(c);
      return { inRow: bb.l >= rr.l && bb.r <= rr.r + 0.5 && bb.t >= rr.t - 0.5 && bb.b <= rr.b + 0.5,
        atEnd: Math.abs(rr.r - pad - bb.r) <= 1, firstLine: !!first && bb.t < first.bottom && bb.b > first.top,
        overlap, radius: parseFloat(cs.borderTopLeftRadius), bg: cs.backgroundColor, cls: c.className,
        chipH: Math.round(box(c).h * 10) / 10, lineH: Math.round(first.height * 10) / 10 };
    },
    // A chip's or the row's label center, for a real pointer.
    at: (i, kind) => {
      const r = row(i);
      const e = kind === "row" ? (r.querySelector(":scope>label") || r)
        : kind === "end" ? calls(r).at(-1)?.nextElementSibling : chip(r, kind);
      if (!e) return null;
      const q = kind === "row" ? e.getClientRects()[0] : e.getBoundingClientRect();
      const x = q.left + Math.min(q.width / 2, 40), y = q.top + q.height / 2;
      const hit = document.elementFromPoint(x, y);
      return { x, y, lands: !!hit && (e === hit || e.contains(hit)) };
    },
    focus: (i, kind) => { chip(row(i), kind).focus(); return document.activeElement === chip(row(i), kind); },
    tip: (i, kind) => { const b = chip(row(i), kind); return b.title || b.dataset.tip || ""; },
    ink: (i) => getComputedStyle(row(i).querySelector(":scope>label") || row(i)).color,
    // Arm a sampler for the first frame a group shows open: what it shows.
    arm: (i) => {
      window.__first = null;
      const r = row(i);
      const tick = () => {
        if (r.getAttribute("aria-expanded") === "true") window.__first = shown(r);
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    first: () => window.__first,
    scrollTo: (i) => { row(i).scrollIntoView({ block: "center" }); },
  };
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
  const nativeJs = readFileSync(join(dir, jsFile), "utf8")
    .replace(BLOCK_RE, "")
    .replace(FRAG_RE, "")
    .replace(FAULT_RE, "")
    .replace(FIND_CFG_RE, "")
    .replace(FIND_BLOCK_RE, "");
  const nativeCss = readFileSync(join(dir, "newLook.css"), "utf8").replace(
    FIND_CSS_RE,
    "",
  );
  const bytes = (rel) => {
    try {
      return readFileSync(join(dir, "..", rel));
    } catch {
      return undefined;
    }
  };
  const chips = P.foldChipsWebview(nativeJs);
  const patched = chips ? P.faultPageWebview(chips, "new") : null;
  // The chips with the find bar, for the find pass.
  const found = patched
    ? P.findBarWebview(patched, nativeCss, bytes, "new")
    : null;
  const files = {
    native: { js: nativeJs, css: nativeCss },
    patched: { js: patched ?? nativeJs, css: nativeCss },
    find: found ?? { js: nativeJs, css: nativeCss },
  };

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (!check("the patcher builds the chips", !!patched)) return false;
  if (!check("the patcher builds the find bar over them", !!found))
    return false;

  const { msgs, groups } = transcript();
  const GROUPS = Object.keys(groups);
  const ids = (g, kinds) =>
    groups[g].filter((c) => kinds.includes(c.kind)).map((c) => c.id);
  let mode = "native";
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/wv/look.js" || url.pathname === "/wv/look.css") {
      const js = url.pathname.endsWith(".js");
      res
        .writeHead(200, {
          "content-type": TYPES[js ? ".js" : ".css"],
          "cache-control": "no-store",
        })
        .end(js ? files[mode].js : files[mode].css);
    } else if (url.pathname === "/messages.js") {
      res
        .writeHead(200, { "content-type": TYPES[".js"] })
        .end(`window.MESSAGES = ${JSON.stringify(msgs)};`);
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
      res.writeHead(200, { "content-type": "text/html" }).end(page());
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
  // What each page reported of the chips, read before the next one loads.
  const faults = [];
  const heard = async () => faults.push(...(await ev(`window.__faults ?? []`)));
  const boot = async () => {
    await heard();
    await ctx.navigate(`${base}?mode=${mode}`);
    if (!(await until(`document.body.innerText.includes("zqfinal")`)))
      return false;
    await ctx.sleep(800);
    await ev(PROBES);
    return true;
  };
  // A real press at an element's center, once the pointer lands on it.
  const click = async (i, kind) => {
    await ev(`__gc.scrollTo(${i})`);
    await ctx.sleep(150);
    const p = await ev(`__gc.at(${i}, ${J(kind)})`);
    if (!p || !p.lands) return false;
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
      await ctx.cdp("Input.dispatchMouseEvent", {
        type,
        x: p.x,
        y: p.y,
        button: type === "mouseMoved" ? "none" : "left",
        clickCount: type === "mouseMoved" ? 0 : 1,
      });
    }
    await ctx.sleep(300);
    return true;
  };
  const hover = async (i, kind) => {
    const p = await ev(`__gc.at(${i}, ${J(kind)})`);
    if (!p) return false;
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: p.x,
      y: p.y,
    });
    await ev("document.body.offsetHeight");
    await ctx.sleep(900);
    return p.lands;
  };
  const key = async (k) => {
    const def =
      k === "Enter"
        ? { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }
        : { key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " };
    await ctx.cdp("Input.dispatchKeyEvent", { type: "keyDown", ...def });
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.windowsVirtualKeyCode,
    });
    await ctx.sleep(300);
  };
  const same = (a, b) => J(a) === J(b);

  try {
    // Native: no chips.
    if (!check("native: the session boots", await boot())) return false;
    check(
      "native: no chips",
      (await ev(`document.querySelectorAll(".ccup-fold-chips").length`)) === 0,
    );

    mode = "patched";
    if (!check("patched: the session boots", await boot())) return false;
    check(
      "patched: a row per group",
      (await ev(`__gc.count()`)) === GROUPS.length,
      await ev(`__gc.count()`),
    );
    const want = [
      ["failed", "blocked"],
      [],
      ["failed", "blocked"],
      ["failed"],
      ["failed"],
      ["failed"],
      ["failed"],
    ];
    for (const [i, g] of GROUPS.entries()) {
      const got = await ev(`__gc.kinds(${i})`);
      check(
        `chips: group ${g} carries ${want[i].join(" and ") || "none"}`,
        same(got, want[i]),
        J(got),
      );
    }
    const texts = await ev(`__gc.texts(0)`);
    check(
      "chips: group A's chips read Show Failed and Show Blocked",
      same(texts, ["Show Failed", "Show Blocked"]),
      J(texts),
    );
    for (const i of [0, 2, 3]) {
      const p = await ev(`__gc.place(${i})`);
      check(
        `chips: group ${"ABCD"[i]}'s chips sit at the row's right end, on its first line, clear of its label`,
        !!p && p.inRow && p.atEnd && p.firstLine && !p.overlap,
        J(p),
      );
      check(
        `chips: group ${"ABCD"[i]}'s chips are the look's outcome pill`,
        !!p &&
          /\boutcome_/.test(p.cls) &&
          p.radius > 0 &&
          p.bg !== "rgba(0, 0, 0, 0)",
        p && `${p.cls}, radius ${p.radius}, ${p.bg}`,
      );
    }
    await ctx.shot("chips");

    // A: Show Failed, then Show Blocked, then each again.
    const A = 0;
    await ev(`__gc.arm(${A})`);
    check(
      "failed: the Show Failed chip takes a press",
      await click(A, "failed"),
    );
    check(
      "failed: the group opens to just its failed calls, in order",
      (await ev(`__gc.open(${A})`)) === "true" &&
        same(await ev(`__gc.shown(${A})`), ids("A", ["failed"])),
      J(await ev(`__gc.shown(${A})`)),
    );
    check(
      "failed: from the first frame it shows open",
      same(await ev(`__gc.first()`), ids("A", ["failed"])),
      J(await ev(`__gc.first()`)),
    );
    check(
      "failed: the Show Failed chip reads pressed",
      same(await ev(`__gc.pressed(${A})`), ["failed"]),
    );
    await ctx.shot("failed");
    await click(A, "blocked");
    check(
      "both: Show Blocked adds the blocked calls in their places",
      same(await ev(`__gc.shown(${A})`), ids("A", ["failed", "blocked"])),
      J(await ev(`__gc.shown(${A})`)),
    );
    check(
      "both: both chips read pressed",
      same(await ev(`__gc.pressed(${A})`), ["failed", "blocked"]),
    );
    await ctx.shot("both");
    await click(A, "failed");
    check(
      "fold: a second press on Show Failed leaves the blocked calls",
      (await ev(`__gc.open(${A})`)) === "true" &&
        same(await ev(`__gc.shown(${A})`), ids("A", ["blocked"])),
      J(await ev(`__gc.shown(${A})`)),
    );
    await click(A, "blocked");
    check(
      "fold: a press on the last pressed chip folds the group",
      (await ev(`__gc.open(${A})`)) === "false" &&
        (await ev(`__gc.pressed(${A})`)).length === 0 &&
        (await ev(`__gc.hidden()`)) === 0,
      `open ${await ev(`__gc.open(${A})`)}, hidden ${await ev(`__gc.hidden()`)}`,
    );

    // Each group's chips show as many calls as its counts say.
    for (const [i, g] of GROUPS.entries()) {
      for (const kind of await ev(`__gc.kinds(${i})`)) {
        await click(i, kind);
        const shown = await ev(`__gc.shown(${i})`);
        const counted = await ev(`__gc.counted(${i}, ${J(kind)})`);
        const drawn = await ev(`__gc.drawn(${i})`);
        check(
          `counts: group ${g}'s ${kind} chip shows its ${counted} counted calls alone`,
          shown.length === counted &&
            drawn === counted &&
            same(shown, ids(g, [kind])),
          `${J(shown)}, ${drawn} rows in all`,
        );
        await click(i, kind);
        check(
          `counts: group ${g} folds again`,
          (await ev(`__gc.open(${i})`)) === "false",
        );
      }
    }

    // The row's own press, and a chip on the open group.
    await click(A, "row");
    check(
      "row: a press on the row opens every call",
      (await ev(`__gc.open(${A})`)) === "true" &&
        (await ev(`__gc.shown(${A})`)).length === groups.A.length &&
        (await ev(`__gc.pressed(${A})`)).length === 0,
      J(await ev(`__gc.shown(${A})`)),
    );
    const tips = async () => [
      await ev(`__gc.tip(${A}, "failed")`),
      await ev(`__gc.tip(${A}, "blocked")`),
    ];
    await click(A, "failed");
    check(
      "row: Show Failed filters the open group",
      same(await ev(`__gc.shown(${A})`), ids("A", ["failed"])),
      J(await ev(`__gc.shown(${A})`)),
    );
    check(
      "hover: over a group its row opened, the pressed chip's tip offers every call, the other's its own",
      same(await tips(), ["Show every call", "Show the blocked calls too"]),
      J(await tips()),
    );
    await click(A, "blocked");
    check(
      "hover: with both pressed, each tip offers to hide its calls",
      same(await tips(), ["Hide the failed calls", "Hide the blocked calls"]),
      J(await tips()),
    );
    await click(A, "failed");
    await click(A, "blocked");
    check(
      "row: the last chip released gives back every call, the group still open",
      (await ev(`__gc.open(${A})`)) === "true" &&
        (await ev(`__gc.shown(${A})`)).length === groups.A.length &&
        (await ev(`__gc.hidden()`)) === 0 &&
        (await ev(`__gc.pressed(${A})`)).length === 0,
      J(await ev(`__gc.shown(${A})`)),
    );
    await click(A, "blocked");
    check(
      "row: Show Blocked filters it as well",
      same(await ev(`__gc.shown(${A})`), ids("A", ["blocked"])),
      J(await ev(`__gc.shown(${A})`)),
    );
    await click(A, "row");
    check(
      "row: the row folds the filtered group and lets go of the chip",
      (await ev(`__gc.open(${A})`)) === "false" &&
        (await ev(`__gc.pressed(${A})`)).length === 0,
    );
    await click(A, "row");
    check(
      "row: the row opens it whole again",
      (await ev(`__gc.open(${A})`)) === "true" &&
        (await ev(`__gc.shown(${A})`)).length === groups.A.length &&
        (await ev(`__gc.hidden()`)) === 0,
      J(await ev(`__gc.shown(${A})`)),
    );
    await click(A, "row");

    // The Collapse row.
    await click(A, "blocked");
    check(
      "hover: over a group the chip opened, its tip offers to fold it",
      (await tips())[1] === "Fold the blocked calls",
      J(await tips()),
    );
    const end = await click(A, "end");
    check(
      "collapse: the Collapse row folds the filtered group and lets go of its chip",
      end &&
        (await ev(`__gc.open(${A})`)) === "false" &&
        (await ev(`__gc.pressed(${A})`)).length === 0,
      `pressed ${J(await ev(`__gc.pressed(${A})`))}`,
    );

    // Keys.
    check("keys: a chip takes focus", await ev(`__gc.focus(${A}, "failed")`));
    await key("Enter");
    check(
      "keys: Enter opens the group filtered",
      (await ev(`__gc.open(${A})`)) === "true" &&
        same(await ev(`__gc.shown(${A})`), ids("A", ["failed"])),
      `open ${await ev(`__gc.open(${A})`)}, ${J(await ev(`__gc.shown(${A})`))}`,
    );
    await key(" ");
    check(
      "keys: Space folds it again",
      (await ev(`__gc.open(${A})`)) === "false",
      `open ${await ev(`__gc.open(${A})`)}`,
    );

    // Hover.
    await ev(`__gc.scrollTo(${A})`);
    await ctx.sleep(150);
    await hover(A, "row");
    const inkRow = await ev(`__gc.ink(${A})`);
    await hover(A, "failed");
    const inkChip = await ev(`__gc.ink(${A})`);
    const tip = await ev(`__gc.tip(${A}, "failed")`);
    check(
      "hover: the chip's tip says what a press does",
      tip === "Show only the failed calls",
      J(tip),
    );
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 2,
      y: 2,
    });
    await ctx.sleep(300);
    const inkRest = await ev(`__gc.ink(${A})`);
    check(
      "hover: the row's hover ink stays off while the pointer is on a chip",
      inkChip === inkRest && inkRow !== inkRest,
      `rest ${inkRest}, row ${inkRow}, chip ${inkChip}`,
    );

    // A live turn: calls streaming into a group narrowed to its failed calls.
    check(
      "live: the chat launched the session",
      await until(`!!window.__chan`, 3000),
    );
    let seq = 0;
    const stamp = () => ({
      uuid: `71717171-1111-4000-8000-${(++seq).toString(16).padStart(12, "0")}`,
      session_id: R,
      parent_tool_use_id: null,
      timestamp: new Date().toISOString(),
    });
    const io = (m) => ev(`window.__io(${J(m)})`);
    const ask = (id, name, input) =>
      io({
        type: "assistant",
        ...stamp(),
        message: {
          id: `msg_live${seq}`,
          type: "message",
          role: "assistant",
          model: "claude-fable-5",
          content: [{ type: "tool_use", id, name, input }],
          stop_reason: "tool_use",
          usage: { input_tokens: 1, output_tokens: 1 },
        },
      });
    const answer = (id, content, is_error) =>
      io({
        type: "user",
        ...stamp(),
        message: {
          role: "user",
          content: [
            { type: "tool_result", tool_use_id: id, content, is_error },
          ],
        },
      });
    await io({
      type: "system",
      subtype: "init",
      ...stamp(),
      model: "claude-fable-5",
      permissionMode: "default",
      tools: [],
      mcp_servers: [],
      slash_commands: [],
    });
    await ask("toolu_L0", "Bash", { command: "echo ok", description: "Echo" });
    await answer("toolu_L0", "ok", false);
    await ask("toolu_L1", "Bash", { command: "false", description: "Fail" });
    await answer("toolu_L1", "Exit code 1", true);
    const L = GROUPS.length;
    check(
      "live: the live group's row carries a Show Failed chip",
      await until(
        `__gc.count() === ${L + 1} && __gc.kinds(${L}).join() === "failed"`,
        4000,
      ),
      J(await ev(`__gc.count() === ${L + 1} && __gc.kinds(${L})`)),
    );
    await click(L, "failed");
    check(
      "live: Show Failed opens the live group to its failed call",
      same(await ev(`__gc.shown(${L})`), ["toolu_L1"]),
      J(await ev(`__gc.shown(${L})`)),
    );
    await ask("toolu_L2", "Bash", { command: "make", description: "Build" });
    await ctx.sleep(400);
    check(
      "live: a call still running stays out",
      same(await ev(`__gc.shown(${L})`), ["toolu_L1"]) &&
        (await ev(`__gc.calls(${L})`)) === 3,
      `${J(await ev(`__gc.shown(${L})`))} of ${await ev(`__gc.calls(${L})`)}`,
    );
    await answer("toolu_L2", "Exit code 2\nmake: *** Error 2", true);
    await ctx.sleep(400);
    check(
      "live: the call shows once it fails",
      same(await ev(`__gc.shown(${L})`), ["toolu_L1", "toolu_L2"]),
      J(await ev(`__gc.shown(${L})`)),
    );
    await ask("toolu_L3", "Read", { file_path: "/etc/hosts.deny" });
    await answer(
      "toolu_L3",
      "<tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>",
      true,
    );
    await ctx.sleep(400);
    check(
      "live: a Show Blocked chip joins, unpressed, and the blocked call stays out",
      same(await ev(`__gc.kinds(${L})`), ["failed", "blocked"]) &&
        same(await ev(`__gc.pressed(${L})`), ["failed"]) &&
        same(await ev(`__gc.shown(${L})`), ["toolu_L1", "toolu_L2"]),
      `${J(await ev(`__gc.kinds(${L})`))}, pressed ${J(await ev(`__gc.pressed(${L})`))}, ${J(await ev(`__gc.shown(${L})`))}`,
    );
    await click(L, "blocked");
    check(
      "live: Show Blocked adds it in its place",
      same(await ev(`__gc.shown(${L})`), ["toolu_L1", "toolu_L2", "toolu_L3"]),
      J(await ev(`__gc.shown(${L})`)),
    );
    await io({
      type: "result",
      subtype: "success",
      is_error: false,
      duration_ms: 10,
      duration_api_ms: 10,
      num_turns: 1,
      result: "",
      total_cost_usd: 0,
      usage: { input_tokens: 1, output_tokens: 1 },
      ...stamp(),
    });
    await ctx.sleep(500);
    // The look itself folds a group opened during a turn once the turn ends.
    check(
      "live: the turn's end leaves the group open and filtered",
      (await ev(`__gc.open(${L})`)) === "true" &&
        same(await ev(`__gc.pressed(${L})`), ["failed", "blocked"]) &&
        same(await ev(`__gc.shown(${L})`), [
          "toolu_L1",
          "toolu_L2",
          "toolu_L3",
        ]),
      `open ${await ev(`__gc.open(${L})`)}, pressed ${J(await ev(`__gc.pressed(${L})`))}, ${J(await ev(`__gc.shown(${L})`))}`,
    );
    await ctx.shot("live");

    // A next turn, with a background command that fails while the group it
    // belongs to runs on.
    const M = L + 1;
    await io({
      type: "user",
      ...stamp(),
      message: {
        role: "user",
        content: [{ type: "text", text: "Go on zqnext." }],
      },
    });
    const bg = { id: "bg_m1", out: "/tmp/bg_m1.output" };
    const tasks = (list) =>
      io({
        type: "system",
        subtype: "background_tasks_changed",
        ...stamp(),
        tasks: list,
      });
    await ask("toolu_M0", "Bash", { command: "ls", description: "List" });
    await answer("toolu_M0", "a.ts", false);
    await ask("toolu_M1", "Bash", {
      command: "npm run watch",
      description: "Watch",
      run_in_background: true,
    });
    await io({
      type: "system",
      subtype: "task_started",
      ...stamp(),
      task_id: bg.id,
      tool_use_id: "toolu_M1",
      description: "Watch",
      task_type: "local_bash",
      is_backgrounded: true,
    });
    await tasks([
      { task_id: bg.id, task_type: "local_bash", description: "Watch" },
    ]);
    await io({
      type: "user",
      ...stamp(),
      message: {
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: "toolu_M1",
            content: `Command running in background with ID: ${bg.id}. Output is being written to: ${bg.out}`,
            is_error: false,
          },
        ],
      },
      tool_use_result: {
        stdout: "",
        stderr: "",
        interrupted: false,
        isImage: false,
        noOutputExpected: false,
        backgroundTaskId: bg.id,
        backgroundOutputPath: bg.out,
      },
    });
    await ask("toolu_M2", "Bash", { command: "pwd", description: "Where" });
    await answer("toolu_M2", "/repo", false);
    await tasks([]);
    await ctx.sleep(300);
    // The last the page hears, so the group is drawn once more and no oftener.
    await io({
      type: "system",
      subtype: "task_notification",
      ...stamp(),
      task_id: bg.id,
      tool_use_id: "toolu_M1",
      status: "failed",
      output_file: bg.out,
      summary: 'Background command "Watch" failed with exit code 1',
    });
    check(
      "live: a background command that fails brings its group a Show Failed chip",
      await until(
        `__gc.count() === ${M + 1} && __gc.kinds(${M}).join() === "failed"`,
        4000,
      ),
      J(await ev(`[__gc.count(), __gc.kinds(${M})]`)),
    );
    await click(M, "failed");
    check(
      "live: Show Failed opens that group to just the background command",
      same(await ev(`__gc.shown(${M})`), ["toolu_M1"]) &&
        (await ev(`__gc.calls(${M})`)) === 3,
      `${J(await ev(`__gc.shown(${M})`))} of ${await ev(`__gc.calls(${M})`)}`,
    );

    // Find: Search Folded Content takes a folded call for folded content.
    mode = "find";
    await heard();
    await ctx.navigate(`${base}?mode=find`);
    await ev(`localStorage.setItem("ccup-find-options", "{}")`);
    check("find: the session boots with the find bar", await boot());
    await click(A, "failed");
    const folded = await ev(`__gc.folded(${A})`);
    check(
      "find: a folded call is hidden until found, with no height",
      folded.length === groups.A.length - ids("A", ["failed"]).length &&
        folded.every((f) => f.hidden === "until-found" && f.h === 0),
      J(folded),
    );
    const mod = process.platform === "darwin" ? "metaKey" : "ctrlKey";
    await ev(
      `window.dispatchEvent(new KeyboardEvent("keydown", { key: "f", ${mod}: true, bubbles: true, cancelable: true }))`,
    );
    check(
      "find: the find bar opens",
      await until(`!!document.querySelector(".ccup-find-bar input")`, 3000),
    );
    const query = async (q, wait = 300) => {
      await ev(
        `(() => { const i = document.querySelector(".ccup-find-bar input"); i.focus(); i.select(); })()`,
      );
      await ctx.cdp("Input.insertText", { text: q });
      await ctx.sleep(wait);
    };
    const count = () =>
      ev(
        `document.querySelector(".ccup-find-bar .ccup-find-count span")?.textContent ?? null`,
      );
    const toggle = async () => {
      await ev(
        `document.querySelector('.ccup-find-opt[data-opt="u"]').click()`,
      );
      await ctx.sleep(400);
    };
    const step = async () => {
      await ev(`document.querySelector(".ccup-find-bar input").focus()`);
      const enter = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 };
      await ctx.cdp("Input.dispatchKeyEvent", {
        type: "keyDown",
        ...enter,
        text: "\r",
      });
      await ctx.cdp("Input.dispatchKeyEvent", { type: "keyUp", ...enter });
      await ctx.sleep(600);
    };
    const active = () =>
      ev(`(() => {
        const h = CSS.highlights.get("ccup-find-active");
        const r = h ? [...h][0] : null;
        if (!r) return { text: null, shows: false };
        const b = r.getBoundingClientRect();
        const at = b.width > 0 && b.height > 0
          ? document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) : null;
        const p = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
        return { text: r.toString(), shows: !!at && (at.contains(p) || p.contains(at)) };
      })()`);
    const ruler = () =>
      ev(`(() => {
        const r = document.querySelector(".ccup-find-ruler");
        return r && getComputedStyle(r).display !== "none" ? r.getBoundingClientRect().height : 0;
      })()`);
    const A0 = groups.A[0].id;
    await query("zqlisted");
    check(
      "find: with Search Folded Content off, a folded call's text is not found",
      (await count()) === "No results",
      await count(),
    );
    await toggle();
    check(
      "find: with it on, the folded call's text counts",
      /of 1$/.test(String(await count())),
      await count(),
    );
    // An empty query lands nowhere, which folds back what the option's
    // own landing opened, so the query typed next lands in the fold anew.
    await query("", 300);
    await query("zqlisted", 150);
    const held = await ev(`__gc.folded(${A}).map((f) => f.id)`);
    const bar = await ruler();
    check(
      "find: a typed landing in a folded call leaves it folded while typing goes on, with no ruler over the chat",
      held.includes(A0) && bar === 0,
      `folded ${J(held)}, ruler ${bar}px`,
    );
    await ctx.sleep(1300);
    let a = await active();
    check(
      "find: once typing pauses the call opens, its match showing, and the Show Failed chip stays pressed",
      same(await ev(`__gc.found(${A})`), [A0]) &&
        same(await ev(`__gc.shown(${A})`), [A0, ...ids("A", ["failed"])]) &&
        a.text === "zqlisted" &&
        a.shows &&
        same(await ev(`__gc.pressed(${A})`), ["failed"]),
      `shown ${J(await ev(`__gc.shown(${A})`))}, active ${J(a)}`,
    );
    await ctx.shot("find-typed");
    // A group folded and opened again draws its calls anew, folded.
    await click(A, "failed");
    await click(A, "failed");
    check(
      "find: the group opened again folds the call anew",
      (await ev(`__gc.folded(${A}).map((f) => f.id)`)).includes(A0) &&
        (await ev(`__gc.found(${A})`)).length === 0,
      J(await ev(`__gc.folded(${A}).map((f) => f.id)`)),
    );
    await step();
    a = await active();
    check(
      "find: a step opens the folded call at once, its match showing",
      same(await ev(`__gc.shown(${A})`), [A0, ...ids("A", ["failed"])]) &&
        a.text === "zqlisted" &&
        a.shows,
      `shown ${J(await ev(`__gc.shown(${A})`))}, active ${J(a)}`,
    );
    // A search runs against the folds as they were before the search: a
    // landing elsewhere folds the call back, the chips' fold once more.
    const shut = async () =>
      (await ev(`__gc.folded(${A}).map((f) => f.id)`)).includes(A0) &&
      (await ev(`__gc.found(${A})`)).length === 0;
    await query("zqboth", 300);
    a = await active();
    check(
      "find: a landing elsewhere folds the opened call back into the chips' fold",
      /of 2$/.test(String(await count())) &&
        a.text === "zqboth" &&
        (await shut()) &&
        same(await ev(`__gc.shown(${A})`), ids("A", ["failed"])),
      `${await count()}, shown ${J(await ev(`__gc.shown(${A})`))}`,
    );
    await step();
    a = await active();
    check(
      "find: a step into the call opens it again",
      same(await ev(`__gc.shown(${A})`), [A0, ...ids("A", ["failed"])]) &&
        a.text === "zqboth" &&
        a.shows,
      `shown ${J(await ev(`__gc.shown(${A})`))}, active ${J(a)}`,
    );
    await click(A, "blocked");
    check(
      "find: the opened call stays among the calls a chip adds",
      same(await ev(`__gc.shown(${A})`), [
        A0,
        ...ids("A", ["failed", "blocked"]),
      ]),
      J(await ev(`__gc.shown(${A})`)),
    );
    await step();
    check(
      "find: a step out of it folds it back",
      (await shut()) &&
        same(await ev(`__gc.shown(${A})`), ids("A", ["failed", "blocked"])),
      J(await ev(`__gc.shown(${A})`)),
    );
    await step();
    await toggle();
    check(
      "find: turning the option off folds back what the search opened and finds only what shows",
      (await shut()) && /of 1$/.test(String(await count())),
      `${await count()}, shown ${J(await ev(`__gc.shown(${A})`))}`,
    );

    const errors = await ev(`window.__errors`);
    await heard();
    check(
      "errors: nothing threw, and no page reported a fault",
      errors.length === 0 && faults.length === 0,
      J([errors, faults]),
    );
  } finally {
    server.close();
  }
  return ok;
}
