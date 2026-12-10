// Scenario for scripts/cdp-driver.mjs: the prompt history button, on the REAL
// webview bundle booted against a stub host into a session whose transcript
// holds fourteen prompts (multi-line ones, one with a blank line, a long one, a
// slash command, short ones) and replies long enough to scroll. Real clicks and
// keys drive it, and the checks assert:
//   row       the button sits one 30px slot left of the jump pair's up
//             button, or alone in the corner slot when the others are off
//   list      one entry per user message, numbered from 1, the text read back
//             with each run of line breaks as one muted \n per break (a slash
//             command as its command line), every entry at line-height 2 and
//             exactly two lines tall (one-line messages included, \n markers
//             not growing a line), the long prompt clamped, numbers in
//             Claude's clay except on the current entry, and a 1px divider
//             between entries that hides beside the current one
//   geometry  right edge on the input box's, width between min(260px, input
//             box) and the input box (a compact list of short prompts, a full
//             width one of long prompts, a narrow panel capping the floor),
//             the input box's corner, list plus button row plus composer
//             within two thirds of the viewport, the list scrolling inside
//             itself
//   jump      a click lands the transcript on the message's natural header
//             position, the same scrollTop the up button reaches, the list
//             stays open (the jump buttons too), and the current entry follows:
//             the clicked one, even where its jump clamps to the bottom, the
//             last one at the bottom, the stuck header's elsewhere
//   keys      Up/Down then Enter jump from the keyboard, and Escape closes and
//             hands focus back to the input box with its caret where it was
//   close     a click on the transcript closes it, and so does the button
//   hide      an entry's hover button, one line square on the second line
//             with an icon 1.25em of the text (the fold's chevron .9em),
//             under its number and clear of the list's right edge where the
//             scrollbar draws, as close to the row's left edge and the text
//             as to its bottom (2px) while the number keeps 8px to the text,
//             at 13px and at 15.25px chat text, folds it away without a jump,
//             a neighbor joins the same fold, which carries the dividers an
//             entry does and keeps the entries' columns, the other numbers
//             stay, the fold survives a reload
//             (stored under the conversation's id), and a click on it brings
//             the run back. From the keyboard, Delete hides and Enter on the
//             fold restores, and a hidden current entry hands its highlight
//             to the fold
//   auto      the /model echo starts folded with no mark stored, the fold
//             opened keeps it in view across a reload (an unhide mark), and
//             hiding it again folds it
//   compact   a reopened session stitched across two compactions, its
//             frames as the compacted history point's host half sends them:
//             each marked summary renders as the chat's own compaction row
//             with its trigger and token count and the summary inside it,
//             the auto one in the turn it interrupted and the manual one in
//             its /compact turn, and no summary is a header; the list holds
//             every prompt and every
//             compaction as an entry, numbers running across, each
//             compaction, the /model and /compact echoes and the prompt with
//             no text ("Your message") folded by themselves; a compaction's
//             entry reads its summary, has no delete button and lands its row
//             just below the stuck header; a click on an earlier entry jumps
//             to it like any entry; hiding an earlier entry stores its uuid
//             (its position and text where the last turn delete does not
//             land, as on 2.1.334, and then no entry has a delete button)
//             and survives a reload; a compaction that happens live adds a
//             folded entry at its row, reading its summary once it arrives,
//             and opened, leaves the compaction whose row reads the same line
//             folded
//   resume    a reload that interrupted a running turn in a stitched session
//             asks the CLI to resume it exactly when a native load would:
//             a background agent launched before the compaction with no end
//             recorded leaves the decision alone, and the same load served
//             without the decision fragments holds the resume back
//   quiet     a reload of a stitched session whose last turn had finished
//             asks for no resume, with the decision fragments and without,
//             as a native load asks for none; where the chat makes the
//             compaction rows itself, the same frames in the order the turns
//             were lived, the kept reply ahead of its summary, would ask
//   popup     a permission card coming up closes a list open on the
//             composer, whether it hides the composer or, from Claude Code
//             2.1.341, keeps the input box under it, whose row of buttons
//             then stands down, so the card's row is the one that shows; the
//             button riding the card's wrapper opens one aligned to that
//             wrapper, and once the card is answered the composer's row is
//             back
//   look      in the new look, where the bundle ships it, the list spans the
//             input box edge to edge, a list of short prompts included, takes
//             the box's corner while its rows take the corner of the look's
//             menu rows, sits 6px over the look's button row, and over a card
//             one row shows, the card's, and a list of short prompts spans the
//             card and takes its corner, 6px over the row there
//   settle    an open list over an idle transcript mutates nothing
//   empty     with no user message the button dims and opens nothing
//
//   node scripts/cdp-driver.mjs scripts/repro/prompt-history.mjs 760 620
//
// The bundle served is the compiled patcher's own output for the live install
// (turnRewindWebview, compactStitchWebview and promptHistWebview, out/, so
// compile first), so the scenario runs exactly what an apply writes and
// doubles as the drift canary. The last turn delete's view half (always on)
// is part of that output: it stamps each header with its message's uuid,
// which the list names hide marks by, and gives the entries their delete
// buttons, so a pristine bundle gets it here as an applied one has it. The
// live bundle is found under ~/.vscode/extensions (newest Claude Code
// install) or via $CCUP_BUNDLE (the webview directory). The live stylesheet
// carries your own text settings, so every geometry check reads measured
// boxes, and the run passes on a pristine bundle's native sizes as well. The
// new look's pass builds on the look's own script where an apply derived it
// (ccup-new-look.js), else on index.js, under newLook.css.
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

const R = "33333333-3333-4333-8333-333333333333";
const LONG =
  "Walk through the whole request pipeline, from the moment the webview " +
  "posts a message to the moment the host answers, and list every place a " +
  "message can be dropped, duplicated, or reordered along the way, with the " +
  "file and function for each, then propose the smallest change that makes " +
  "each of them impossible, and say which ones need a test before anything " +
  "else changes, because I would rather see the failing test first.";
// The prompts, in transcript order: index 1 and 6 carry line breaks, index 2
// is the long one, and index 9 is a slash command in the CLI's tag form, which
// the transcript echoes as its command line.
const PROMPTS = [
  "Summarize the README in one paragraph.",
  "Rename the helper to fetchAll.\nThen update every call site.\n\nKeep the old name as an alias.",
  LONG,
  "yes",
  "Add tests for the parser.",
  "go on",
  "Three things:\n1. fix the lint\n2. bump the lockfile\n3. rerun the build",
  "Why did the second test fail?",
  "Use the fixture from the other suite instead.",
  "<command-name>/model</command-name>\n<command-message>model</command-message>\n<command-args>opus</command-args>",
  "Explain the retry logic in plain words.",
  "Now make the retry delay configurable.",
  "Ship it.",
  "Write the changelog entry.",
];
// A second session of short prompts only, for the width floor.
const SHORT = ["yes", "go on", "ok", "Ship it.", "thanks"];
// The stitched session: frames as the host's compacted history half sends a
// conversation reopened after two compactions. The turns from before them
// come first, and each compaction's summary frame stays where its row goes,
// marked with the boundary's trigger and token count (ccupCompact): an auto
// compaction in the middle of the third turn, whose reply goes on after it,
// and a manual one after its /compact echo, followed by the command's output.
// The loaded epoch holds a prompt with no text (an image alone) and two more.
// Kinds: p a prompt, r a reply, s a marked summary, o a command's output, i
// an image alone.
const PNG1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const summary = (topic) =>
  "This session is being continued from a previous conversation that ran out of context. " +
  `The summary below covers the earlier portion of the conversation.\n\nSummary:\n- ${topic}`;
const STITCHED = [
  ["p", "First question before the compaction, about the retry pipeline."],
  ["r"],
  [
    "p",
    "<command-name>/model</command-name>\n<command-message>model</command-message>\n<command-args>opus</command-args>",
  ],
  ["r"],
  [
    "p",
    "Three things:\n1. fix the lint\n2. bump the lockfile\n\n3. rerun the build",
  ],
  ["r"],
  ["s", "auto", 974000, summary("the retry pipeline")],
  ["r"],
  ["p", "Pick up where the summary left off."],
  ["r"],
  [
    "p",
    "<command-name>/compact</command-name>\n<command-message>compact</command-message>\n<command-args></command-args>",
  ],
  ["s", "manual", 123456, summary("the open items")],
  ["o", "<local-command-stdout>Compacted </local-command-stdout>"],
  ["i"],
  ["r"],
  ["p", "What did the earlier run conclude?\nList the open items."],
  ["r"],
  ["p", "Ship the fix."],
  ["r"],
];
// Frames ahead of this index are the ones the host marks as earlier
// (ccupEarlier), since a native load would not hold them: everything before
// the /compact echo, whose summary opens the loaded conversation.
const EARLY = 10;
// The resume session: a reload interrupted a running turn in a reopened
// conversation. Before its compaction a background agent was launched and
// never reported back. The record the compaction preserved and a prompt with
// no reply follow its summary, as the loader orders them. Kinds as above,
// plus t an Agent call launched in the background and u its launch result.
const RESUME = [
  ["p", "Start the background survey."],
  ["t"],
  ["u"],
  ["s", "auto", 500000, summary("the survey")],
  ["r"],
  ["p", "Continue the analysis."],
];
const RESUME_EARLY = 3;
// The quiet session: a reload after the last turn had finished. The reply the
// compaction preserved follows its summary and nothing follows the reply.
// QUIET_LIVED is the same conversation in the order its turns were lived,
// the kept reply ahead of the summary, which the host does not send.
const QUIET = [
  ["p", "Summarize the design notes."],
  ["s", "auto", 400000, summary("the design notes")],
  ["r"],
];
const QUIET_LIVED = [QUIET[0], QUIET[2], QUIET[1]];
const QUIET_EARLY = 1;
// The uuid of the stitched session's k-th frame.
const sUuid = (k) =>
  `c${String(k).padStart(7, "0")}-0000-4000-8000-000000000000`;
// The last two replies are one paragraph each, so turns 13 and 14 share the
// final screen and entry 13's jump clamps to the bottom.
const reply = (i) =>
  Array.from(
    { length: i >= 12 ? 1 : 2 + (i % 3) },
    (_, k) =>
      `Reply ${i + 1}, paragraph ${k + 1}. ` +
      "This paragraph is long enough to wrap over a few lines in a narrow " +
      "chat, so that every turn takes up real height in the transcript and " +
      "the history has somewhere to scroll to.",
  ).join("\n\n");
// What an entry should read: each run of k breaks becomes k literal \n, and
// the slash command reads as its command line.
const shown = (p) => p.replace(/\n+/g, (m) => "\\n".repeat(m.length));
const EXPECT = PROMPTS.map((p, i) => (i === 9 ? "/model opus" : shown(p)));

// The stub host: just enough of the init state for the chat to mount (see the
// real-webview-mock notes), one session on disk and its transcript in SDK
// message form (?s=short picks the short one, ?s=empty none at all). The root names the session, so
// the view opens it at boot, and the host reports no plugins, without which
// every row stays hidden as "Waiting for your plugins". Responses go out
// synchronously, or the first render races ahead of get_claude_state. With
// ?look=new the page boots the new look, its stylesheet and the body's mark.
const page = (look) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/${look ? "newLook" : "index"}.css">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#262626;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;
--vscode-list-activeSelectionBackground:#04395e;--vscode-list-activeSelectionForeground:#ffffff;
--vscode-list-hoverBackground:#2a2d2e;--vscode-widget-border:#313131;--vscode-menu-background:#1f1f1f;
--vscode-toolbar-hoverBackground:#5a5d5e50;--vscode-icon-foreground:#cccccc;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${look ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${R}"></div>
<script>
window.IS_SIDEBAR = true; window.IS_FULL_EDITOR = false; window.IS_SESSION_LIST_ONLY = false;
const R = "${R}", NOW = Date.now();
const WHICH = new URLSearchParams(location.search).get("s");
const PROMPTS = WHICH === "short" ? ${JSON.stringify(SHORT)}
  : WHICH === "empty" ? [] : ${JSON.stringify(PROMPTS)};
const REPLIES = ${JSON.stringify(PROMPTS.map((_, i) => reply(i)))};
const STITCHED = ${JSON.stringify(STITCHED)}, EARLY = ${EARLY};
const RESUME = ${JSON.stringify(RESUME)}, RESUME_EARLY = ${RESUME_EARLY};
const QUIET = ${JSON.stringify(QUIET)}, QUIET_LIVED = ${JSON.stringify(QUIET_LIVED)}, QUIET_EARLY = ${QUIET_EARLY};
const sUuid = ${sUuid.toString()};
const at = (i) => new Date(NOW - (PROMPTS.length - i) * 60e3).toISOString();
const MESSAGES = PROMPTS.flatMap((p, i) => [
  { type: "user", uuid: "u" + i + "-0000-4000-8000-000000000000", session_id: R,
    parent_tool_use_id: null, timestamp: at(i),
    message: { role: "user", content: [{ type: "text", text: p }] } },
  { type: "assistant", uuid: "a" + i + "-0000-4000-8000-000000000000", session_id: R,
    parent_tool_use_id: null, timestamp: at(i),
    message: { id: "msg_" + i, type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text: REPLIES[i] }], stop_reason: "end_turn",
      usage: { input_tokens: 1, output_tokens: 1 } } },
]);
const frameOf = (f, k) => {
  const base = { uuid: sUuid(k), session_id: R, parent_tool_use_id: null, timestamp: at(k % 14) };
  const user = (content, more) => ({ type: "user", ...base, ...more, message: { role: "user", content } });
  const said = (content) => ({ type: "assistant", ...base,
    message: { id: "msg_s" + k, type: "message", role: "assistant", model: "claude-fable-5",
      content, stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } } });
  switch (f[0]) {
    case "p": return user([{ type: "text", text: f[1] }]);
    case "i": return user([{ type: "image", source: { type: "base64", media_type: "image/png", data: ${JSON.stringify(PNG1)} } }]);
    case "o": return user(f[1], { isCompletedLocalCommand: true });
    case "s": return user(f[3], { is_meta: true, isCompactSummary: true, ccupCompact: { trigger: f[1], preTokens: f[2] } });
    case "t": return said([{ type: "tool_use", id: "toolu_bg1", name: "Agent",
      input: { description: "survey", prompt: "Survey the repo.", subagent_type: "general-purpose", run_in_background: true } }]);
    case "u": return user([{ type: "tool_result", tool_use_id: "toolu_bg1",
      content: "Async agent launched successfully. (This tool result is internal metadata for the agent harness.)\\nagentId: agsurvey1 (use it to check on progress)" }]);
    default: return said([{ type: "text", text: REPLIES[k % REPLIES.length] }]);
  }
};
const marked = (list, early) =>
  list.map((f, k) => Object.assign(frameOf(f, k), k < early ? { ccupEarlier: true } : {}));
const COMPACT = marked(STITCHED, EARLY);
// What a native load of such a session holds: the loaded conversation
// alone, its summary a plain summary frame.
const nativeOf = (list, early) => list.slice(early).map((f, k) => {
  const x = frameOf(f, k + early);
  delete x.ccupCompact;
  return x;
});
const RESUME_NATIVE = nativeOf(RESUME, RESUME_EARLY);
const SAVED = /^(resume|quiet)/.test(WHICH || "")
  ? { sessionID: R, sessionUpdatedAt: NOW } : undefined;
window.__launches = [];
const SESSION = { id: R, summary: "History pane", customTitle: "History pane",
  lastModified: NOW, lastActivity: NOW, archived: false, fileSize: 4096,
  gitBranch: "develop", isCurrentWorkspace: true };
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return SAVED; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "launch_claude") {
      window.__chan = msg.channelId;
      window.__launches.push(msg);
    }
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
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
          messages: r.sessionId !== R ? [] : WHICH === "compact" ? COMPACT
            : WHICH === "resume" ? marked(RESUME, RESUME_EARLY)
            : WHICH === "resume-native" ? RESUME_NATIVE
            : WHICH === "quiet" ? marked(QUIET, QUIET_EARLY)
            : WHICH === "quiet-lived" ? marked(QUIET_LIVED, QUIET_EARLY)
            : WHICH === "quiet-native" ? nativeOf(QUIET, QUIET_EARLY) : MESSAGES, sessionDiffs: [] };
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

const BTN = ".ccup-hist-btn";
const PANE = ".ccup-hist-pane";
const INPUT = '[aria-label="Message input"]';

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const native = readFileSync(join(dir, "index.js"), "utf8");
  const host = readFileSync(join(dir, "..", "extension.js"), "utf8");
  // The last turn delete's view half, rebuilt from the install's own bundles
  // (see the note at the top), and on a build where it does not land the
  // bundle as an apply leaves it.
  const rewound = P.turnRewindWebview(native, host) ?? native;
  // Whether the served bundle stamps headers with their uuids.
  const rewind = rewound.includes("/*ccup:trw:row*/");
  // The compacted history's points for the view, built against the install's
  // own host bundle, under the list. Where the chat makes a compaction row
  // of a loaded summary itself (Claude Code 2.1.332 on) they are the resume
  // decision and the row's details, and before that the rows and the
  // decision.
  const stitched = P.compactStitchWebview(rewound, host);
  const variants = stitched && {
    full: P.promptHistWebview(stitched, true, true),
    alone: P.promptHistWebview(stitched, false, false),
  };
  const rowsBuiltIn = !!stitched && !stitched.includes("/*ccup:cst:row*/");
  const landed =
    !!stitched &&
    (rowsBuiltIn
      ? stitched.includes("/*ccup:cstCut:open*/") &&
        stitched.includes("/*ccup:cstMeta:make*/")
      : stitched.includes("/*ccup:cst:tail*/"));
  // The same bundle without the decision fragments, to show the resume check
  // tells the two apart.
  const untailed =
    variants &&
    variants.full
      .replace(/\/\*ccup:cst:tail\*\/[\s\S]*?\/\*ccup:cstEnd\*\//, "")
      .replace(/\/\*ccup:cstCut:[-\w]+\*\/[\s\S]*?\/\*ccup:cstCutEnd\*\//g, "");
  // The new look's set on the look's own script, where the bundle ships the
  // look.
  const lookFile = existsSync(join(dir, "ccup-new-look.js"))
    ? "ccup-new-look.js"
    : "index.js";
  const lookLine = existsSync(join(dir, "newLook.css"))
    ? P.promptHistWebview(
        readFileSync(join(dir, lookFile), "utf8"),
        true,
        true,
        "new",
      )
    : undefined;
  const cls = (key) =>
    native.match(new RegExp(`${key}:"(${key}_[-\\w]+)"`))?.[1];
  const SC = `.${cls("messagesContainer")}`;
  const HDR = `.${cls("stickyHeader")}`;
  const WRAP = `.${cls("inputWrapper")}`;
  const CARD = `.${cls("permissionRequestContainer")}`;
  console.log(`live bundle: ${dir}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  if (
    !check(
      "the patcher builds the compacted history's points for the view, and the line in both slots",
      !!variants &&
        !!variants.full &&
        !!variants.alone &&
        landed &&
        untailed !== variants.full,
      rowsBuiltIn ? "the chat makes the rows" : "the patch makes the rows",
    )
  )
    return false;
  let serve = variants.full;

  const server = createServer((req, res) => {
    const rel = req.url.split("?")[0];
    if (rel === "/wv/index.js") {
      res.writeHead(200, { "content-type": TYPES[".js"] }).end(serve);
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
    } else {
      const look = new URLSearchParams(req.url.split("?")[1] ?? "").get("look");
      res
        .writeHead(200, { "content-type": "text/html" })
        .end(page(look === "new"));
    }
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
  const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
  const rect = (sel) =>
    json(
      `(function(){var e=${q(sel)};if(!e)return null;var r=e.getBoundingClientRect();` +
        `return{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}})()`,
    );
  const click = async (p) => {
    for (const type of ["mousePressed", "mouseReleased"]) {
      await ctx.cdp("Input.dispatchMouseEvent", {
        type,
        x: p.x,
        y: p.y,
        button: "left",
        buttons: type === "mousePressed" ? 1 : 0,
        clickCount: 1,
      });
    }
  };
  const center = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const clickSel = async (sel) => click(center(await rect(sel)));
  const key = async (k, code, vk) => {
    for (const type of ["keyDown", "keyUp"]) {
      await ctx.cdp("Input.dispatchKeyEvent", {
        type,
        key: k,
        code,
        windowsVirtualKeyCode: vk,
      });
    }
  };
  // The headers' natural positions, read the way the jump buttons read them.
  const natural = () =>
    json(
      `(function(){var t=${q(SC)},h=t.querySelectorAll(${JSON.stringify(HDR)}),a=[],i;` +
        `for(i=0;i<h.length;i++){h[i].style.position="static";var y=0,n=h[i];` +
        `while(n&&n!==t){y+=n.offsetTop;n=n.offsetParent}h[i].style.position="";` +
        `a.push(Math.min(y,t.scrollHeight-t.clientHeight))}return a})()`,
    );
  const scrollTop = () => ctx.evaluate(`${q(SC)}.scrollTop`);
  const curEntry = () =>
    ctx.evaluate(
      `(function(){var c=${q(`${PANE} [data-cur]`)};return c?+c.getAttribute("data-i"):-1})()`,
    );
  const isOpen = () => ctx.evaluate(`!!${q(PANE)}&&${q(PANE)}.isConnected`);
  // The buttons above the input box that show, by kind, how many show in all,
  // and how many of those a card's wrapper hosts.
  const floatRows = () =>
    json(
      `(function(){var o={kinds:{},n:0,inCard:0};[".ccup-hist-btn",".ccup-nav-prev",".ccup-nav-next",".ccup-scroll-btn"].forEach(function(s){` +
        `var v=[].filter.call(document.querySelectorAll(s),function(b){return b.getClientRects().length>0});o.kinds[s]=v.length;` +
        `v.forEach(function(b){o.n++;if(b.closest(".ccup-btn-host"))o.inCard++})});return o})()`,
    );
  // One of each kind that shows at all, and the history button among them.
  const oneRow = (r) =>
    r.kinds[".ccup-hist-btn"] === 1 &&
    Object.values(r.kinds).every((v) => v <= 1);
  const entryBox = (i) => rect(`${PANE} .ccup-hist-item[data-i="${i}"]`);
  // Scroll entry i to the middle of the list, then click it.
  const clickEntry = async (i) => {
    await ctx.evaluate(
      `(function(){var p=${q(PANE)},it=p.querySelector('.ccup-hist-item[data-i="${i}"]');` +
        `p.scrollTop=it.offsetTop-(p.clientHeight-it.offsetHeight)/2})()`,
    );
    await click(center(await entryBox(i)));
  };
  const boot = async (query = "") => {
    await ctx.navigate(base + query);
    return until(
      `document.querySelectorAll(${JSON.stringify(HDR)}).length>0&&` +
        `!!${q(`${BTN}[data-show]`)}&&` +
        `getComputedStyle(${q(HDR)}).visibility==="visible"`,
    );
  };

  try {
    // Full row: history, up, down, scroll-to-bottom.
    check("full: the transcript and the button mount", !!(await boot()));
    await ctx.sleep(400);
    const row = await json(
      `[${JSON.stringify(BTN)},".ccup-nav-prev",".ccup-nav-next",".ccup-scroll-btn"]` +
        `.map(function(s){var r=document.querySelector(s).getBoundingClientRect();return[r.x,r.y]})`,
    );
    check(
      "full: one 30px slot left of the up button, same row",
      Math.abs(row[1][0] - row[0][0] - 30) < 0.5 &&
        Math.abs(row[1][1] - row[0][1]) < 0.5,
      `x ${row.map((p) => p[0]).join(", ")}`,
    );
    const nHeaders = await ctx.evaluate(
      `document.querySelectorAll(${JSON.stringify(HDR)}).length`,
    );
    check("full: one header per prompt", nHeaders === PROMPTS.length, nHeaders);

    // Open from the composer with a caret mid-text, to check the hand-back.
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    await ctx.insertText("hello world");
    for (let i = 0; i < 5; i++) await key("ArrowLeft", "ArrowLeft", 37);
    const caret0 = await ctx.evaluate(
      `(function(){var s=getSelection();return s.anchorNode&&s.anchorNode.textContent+"|"+s.anchorOffset})()`,
    );
    await clickSel(BTN);
    await ctx.sleep(250);
    check("open: a click opens the list", await isOpen());
    check(
      "open: the button reads expanded",
      (await ctx.evaluate(`${q(BTN)}.getAttribute("aria-expanded")`)) ===
        "true",
    );
    check(
      "open: focus moves to the list itself",
      await ctx.evaluate(`document.activeElement===${q(PANE)}`),
    );
    await ctx.shot("open");

    // Entries: numbers, text, \n markers, two lines each, dividers. nat is
    // the text's own height with the fixed two-line box lifted, which shrinks
    // the list for a moment, so its scroll position is put back afterwards.
    const entries = await json(
      `(function(){var p=${q(PANE)},s0=p.scrollTop,` +
        `r=[...p.querySelectorAll(".ccup-hist-item")].map(function(it){` +
        `var t=it.querySelector(".ccup-hist-txt"),cs=getComputedStyle(t),lh=parseFloat(cs.lineHeight),` +
        `d=getComputedStyle(it,"::before"),num=it.querySelector(".ccup-hist-num");` +
        `t.style.height="auto";var nat=t.getBoundingClientRect().height;t.style.height="";` +
        `return{n:num.textContent,txt:t.textContent,nat:nat,rowH:it.getBoundingClientRect().height,` +
        `numColor:getComputedStyle(num).color,rowColor:getComputedStyle(it).color,` +
        `nl:[...t.querySelectorAll(".ccup-hist-nl")].map(function(e){return e.textContent}),` +
        `nlColor:t.querySelector(".ccup-hist-nl")?getComputedStyle(t.querySelector(".ccup-hist-nl")).color:"",` +
        `color:cs.color,h:t.getBoundingClientRect().height,lh:lh,fs:parseFloat(cs.fontSize),` +
        `clamped:t.scrollHeight>t.clientHeight+1,cur:it.hasAttribute("data-cur"),` +
        `div:{content:d.content,h:d.height,bg:d.backgroundColor,vis:d.visibility}}});` +
        `p.scrollTop=s0;return r})()`,
    );
    // The /model echo, index 9, starts folded (see the auto checks), so the
    // entries are the other thirteen.
    const SHOWN = PROMPTS.map((_, i) => i).filter((i) => i !== 9);
    check(
      "list: one entry per user message, the /model echo folded",
      entries.length === SHOWN.length,
      entries.length,
    );
    check(
      "list: numbered from 1, the fold keeping its number",
      entries.every((e, i) => e.n === String(SHOWN[i] + 1)),
      entries.map((e) => e.n).join(","),
    );
    const badText = entries.findIndex((e, i) => e.txt !== EXPECT[SHOWN[i]]);
    check(
      "list: each entry reads its prompt, line breaks as \\n",
      badText < 0,
      badText < 0 ? undefined : JSON.stringify(entries[badText].txt),
    );
    check(
      "list: a break run is one muted marker per run",
      JSON.stringify(entries[1].nl) === JSON.stringify(["\\n", "\\n\\n"]) &&
        entries[6].nl.length === 3 &&
        entries[1].nlColor !== entries[1].color,
      `${JSON.stringify(entries[1].nl)} ${entries[1].nlColor} vs ${entries[1].color}`,
    );
    const off = entries.filter((e) => Math.abs(e.h - 2 * e.lh) > 0.5);
    const rows = entries.map((e) => e.rowH);
    check(
      "list: every entry exactly two lines tall, one-liners included",
      off.length === 0 && Math.max(...rows) - Math.min(...rows) < 0.5,
      off.map((e) => `${e.n}:${e.h.toFixed(1)}`).join(" ") ||
        `${entries[0].h}px text, ${rows[0]}px rows`,
    );
    const ones = entries.filter((e) => e.nat < 1.5 * e.lh);
    check(
      "list: a \\n marker leaves its line box at one line height",
      ones.includes(entries[1]) &&
        ones.every((e) => Math.abs(e.nat - e.lh) < 0.5),
      ones.map((e) => `${e.n}:${e.nat.toFixed(2)}`).join(" "),
    );
    check("list: the long prompt is clamped", entries[2].clamped);
    const clay = "rgb(217, 119, 87)";
    const numsOff = entries.filter((e) =>
      e.cur ? e.numColor !== e.rowColor : e.numColor !== clay,
    );
    check(
      "list: numbers in Claude's clay, the current one in its row's color",
      numsOff.length === 0,
      numsOff.map((e) => `${e.n}:${e.numColor}`).join(" ") || clay,
    );
    check(
      "list: entries at line-height 2",
      entries.every((e) => Math.abs(e.lh / e.fs - 2) < 0.01),
      `${entries[0].lh}px on ${entries[0].fs}px`,
    );
    check(
      "list: a 1px divider between entries, none above the first",
      entries[0].div.content === "none" &&
        entries
          .slice(1)
          .every(
            (e) =>
              e.div.content === '""' &&
              e.div.h === "1px" &&
              e.div.bg !== "rgba(0, 0, 0, 0)",
          ),
      `${entries[1].div.h} ${entries[1].div.bg}`,
    );
    const k = entries.findIndex((e) => e.cur);
    check(
      "list: the divider hides beside the current entry only",
      k > 1 &&
        entries[k].div.vis === "hidden" &&
        (k + 1 >= entries.length || entries[k + 1].div.vis === "hidden") &&
        entries
          .filter((_, i) => i > 0 && i !== k && i !== k + 1)
          .every((e) => e.div.vis === "visible"),
      `current ${k + 1}`,
    );

    // Geometry against the input box and the viewport.
    const g = await json(
      `(function(){var p=${q(PANE)},w=${q(WRAP)},f=w.querySelector("fieldset"),pr=p.getBoundingClientRect(),` +
        `wr=w.getBoundingClientRect(),fr=f.getBoundingClientRect();` +
        `return{pr:pr.right,pw:pr.width,pt:pr.top,pb:pr.bottom,fr:fr.right,fw:fr.width,fb:fr.bottom,wt:wr.top,wb:wr.bottom,` +
        `vh:innerHeight,sh:p.scrollHeight,ch:p.clientHeight,st:p.scrollTop,` +
        `pc:getComputedStyle(p).borderTopLeftRadius,fc:getComputedStyle(f).borderTopLeftRadius}})()`,
    );
    check(
      "geometry: right edge on the input box's",
      Math.abs(g.pr - g.fr) < 0.6,
      `${g.pr} vs ${g.fr}`,
    );
    check(
      "geometry: it takes the input box's corner",
      g.pc === g.fc,
      `${g.pc} vs ${g.fc}`,
    );
    check(
      "geometry: long prompts widen it to the input box",
      Math.abs(g.pw - g.fw) < 0.6,
      `${g.pw} vs ${g.fw}`,
    );
    check(
      "geometry: list, row and composer within 2/3 of the viewport",
      g.wb - g.pt <= (g.vh * 2) / 3 + 1,
      `${(g.wb - g.pt).toFixed(1)} of ${((g.vh * 2) / 3).toFixed(1)}`,
    );
    check(
      "geometry: it clears the button row by 6px",
      Math.abs(g.wt - 34 - 6 - g.pb) < 0.6,
      `${(g.wt - g.pb).toFixed(1)}px above the wrapper`,
    );
    check(
      "geometry: it scrolls inside itself",
      g.sh > g.ch + 1,
      `${g.sh} > ${g.ch}`,
    );

    // The current entry at the bottom: the last one, though the stuck header
    // is the one before it (the last turn fits on the final screen).
    const nat = await natural();
    const cur = await curEntry();
    check(
      "open: at the bottom the last entry is current",
      cur === PROMPTS.length - 1,
      cur,
    );
    const cb = await entryBox(cur);
    check(
      "open: and it is in view in the list",
      !!cb && cb.y >= g.pt - 0.5 && cb.b <= g.pb + 0.5,
    );

    // Jump: a click lands on the header's natural position, the list stays.
    await clickEntry(2);
    await ctx.sleep(350);
    let st = await scrollTop();
    check(
      "jump: entry 3 lands on its header's natural position",
      Math.abs(st - nat[2]) < 1,
      `${st} vs ${nat[2]}`,
    );
    check("jump: the list stays open", await isOpen());
    await ctx.sleep(100);
    check("jump: the current entry follows", (await curEntry()) === 2);
    await ctx.shot("jumped");
    await clickEntry(1);
    await ctx.sleep(350);
    const viaList = await scrollTop();
    await clickEntry(2);
    await ctx.sleep(350);
    await clickSel(".ccup-nav-prev");
    await ctx.sleep(350);
    const viaUp = await scrollTop();
    check(
      "jump: the list and the up button land on the same scrollTop",
      Math.abs(viaList - viaUp) < 1,
      `${viaList} vs ${viaUp}`,
    );
    check("jump: the up button leaves the list open", await isOpen());
    await ctx.sleep(100);
    check(
      "jump: the current entry follows the up button",
      (await curEntry()) === 1,
    );
    await clickEntry(12);
    await ctx.sleep(350);
    st = await scrollTop();
    const bottom = await ctx.evaluate(
      `${q(SC)}.scrollHeight-${q(SC)}.clientHeight`,
    );
    check(
      "jump: entry 13's jump clamps to the bottom",
      Math.abs(st - bottom) < 1 && nat[12] === nat[13],
      `${st} vs ${bottom}`,
    );
    check(
      "jump: and entry 13, not 14, reads current",
      (await curEntry()) === 12,
      await curEntry(),
    );
    await clickEntry(1);
    await ctx.sleep(450);
    check("jump: back to entry 2 for the key checks", (await curEntry()) === 1);

    // Settle: an open list over an idle transcript writes nothing.
    await ctx.evaluate(
      `window.__mut=0;window.__mo=new MutationObserver(function(r){window.__mut+=r.length});` +
        `window.__mo.observe(document.body,{subtree:!0,childList:!0,attributes:!0,characterData:!0})`,
    );
    await ctx.sleep(600);
    const muts = await ctx.evaluate(`window.__mo.disconnect(),window.__mut`);
    check("settle: no mutations while open and idle", muts === 0, muts);

    // Keys: Down from the list lands on the current entry, Down again moves
    // on, Enter jumps, Escape closes and gives the caret back.
    await key("ArrowDown", "ArrowDown", 40);
    await key("ArrowDown", "ArrowDown", 40);
    const focused = await ctx.evaluate(
      `document.activeElement&&document.activeElement.getAttribute("data-i")`,
    );
    check(
      "keys: Down twice focuses the entry after the current",
      focused === "2",
      focused,
    );
    await key("Enter", "Enter", 13);
    await ctx.sleep(350);
    st = await scrollTop();
    check(
      "keys: Enter jumps to it",
      Math.abs(st - nat[2]) < 1,
      `${st} vs ${nat[2]}`,
    );
    await key("Escape", "Escape", 27);
    await ctx.sleep(100);
    check("keys: Escape closes", !(await isOpen()));
    check(
      "keys: the button reads collapsed",
      (await ctx.evaluate(`${q(BTN)}.getAttribute("aria-expanded")`)) ===
        "false",
    );
    const back = await ctx.evaluate(
      `(function(){var s=getSelection();return (document.activeElement===${q(INPUT)})+" "+(s.anchorNode&&s.anchorNode.textContent+"|"+s.anchorOffset)})()`,
    );
    check(
      "keys: focus is back in the input box, caret unmoved",
      back === `true ${caret0}`,
      `${back} vs ${caret0}`,
    );
    const st1 = await scrollTop();
    check(
      "keys: Escape left the transcript where it was",
      Math.abs(st1 - nat[2]) < 1,
    );

    // Close: a click on the transcript closes it, and so does the button.
    await clickSel(BTN);
    await ctx.sleep(200);
    check("close: reopened", await isOpen());
    const sc = await rect(SC);
    await click({ x: sc.x + sc.w / 2, y: sc.y + 80 });
    await ctx.sleep(150);
    check("close: a click on the transcript closes it", !(await isOpen()));
    await clickSel(BTN);
    await ctx.sleep(200);
    await clickSel(BTN);
    await ctx.sleep(150);
    check("close: the button toggles it shut", !(await isOpen()));

    // Hide: hover an entry, click its button, and read the folds back.
    const moveTo = (p) =>
      ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: p.x,
        y: p.y,
      });
    const hideBtn = (i) =>
      `${PANE} .ccup-hist-item[data-i="${i}"] .ccup-hist-hide`;
    // Hovers entry i and reads its hide button: visibility, box and icon
    // size, the line it sits on, its air to the row's left and bottom edges
    // and to the text, and how far the number's digits end from the text.
    const hoverHide = async (i) => {
      await ctx.evaluate(
        `(function(){var p=${q(PANE)},it=p.querySelector('.ccup-hist-item[data-i="${i}"]');` +
          `p.scrollTop=it.offsetTop-(p.clientHeight-it.offsetHeight)/2})()`,
      );
      await moveTo(center(await entryBox(i)));
      await ctx.sleep(60);
      return json(
        `(function(){var b=${q(hideBtn(i))},r=b.getBoundingClientRect(),s=b.querySelector("svg").getBoundingClientRect(),` +
          `it=b.closest(".ccup-hist-item"),n=it.querySelector(".ccup-hist-num"),nr=n.getBoundingClientRect(),` +
          `t=it.querySelector(".ccup-hist-txt").getBoundingClientRect(),w=it.getBoundingClientRect(),` +
          `p=${q(PANE)}.getBoundingClientRect(),g=document.createRange();g.selectNodeContents(n);var d=g.getBoundingClientRect();` +
          `return{vis:getComputedStyle(b).visibility,w:r.width,h:r.height,lh:parseFloat(getComputedStyle(b).lineHeight),` +
          `fs:parseFloat(getComputedStyle(b).fontSize),iw:s.width,ih:s.height,line2:r.top-t.top,` +
          `under:r.top>=nr.bottom-0.5,beforeText:r.right<=t.left+0.5,` +
          `inRow:r.bottom<=w.bottom+0.5,fromRight:Math.round(p.right-r.right),` +
          `left:+(r.left-w.left).toFixed(2),bottom:+(w.bottom-r.bottom).toFixed(2),toText:+(t.left-r.right).toFixed(2),` +
          `numToText:+(t.left-d.right).toFixed(2),textX:+(t.left-w.left).toFixed(2)}})()`,
      );
    };
    // The square keeps the 2px it has below it (the row's padding) to the
    // row's left edge and to the text too, while the number's digits keep
    // the row's full 8px gap to the text.
    const airOk = (b) =>
      b.under &&
      b.beforeText &&
      b.inRow &&
      b.fromRight > 100 &&
      Math.abs(b.bottom - 2) < 0.6 &&
      Math.abs(b.left - b.bottom) < 0.6 &&
      Math.abs(b.toText - b.bottom) < 0.6 &&
      Math.abs(b.numToText - 8) < 0.6;
    // The icon is 1.25em of the list's text, whatever its size.
    const iconOk = (b) =>
      Math.abs(b.iw - 1.25 * b.fs) < 0.05 &&
      Math.abs(b.ih - 1.25 * b.fs) < 0.05;
    // Hovers entry i, optionally shoots its hide button hovered, then clicks it.
    const hideVia = async (i, shot) => {
      const b = await hoverHide(i);
      if (shot) {
        await moveTo(center(await rect(hideBtn(i))));
        await ctx.sleep(60);
        await ctx.shot(shot);
      }
      await click(center(await rect(hideBtn(i))));
      await ctx.sleep(100);
      return b;
    };
    const folds = () =>
      json(
        `[...document.querySelectorAll("${PANE} .ccup-hist-fold")].map(function(g){` +
          `return{a:+g.getAttribute("data-a"),b:+g.getAttribute("data-b"),` +
          `n:g.querySelector(".ccup-hist-fold-n").textContent,` +
          `r:g.querySelector(".ccup-hist-fold-r").textContent,cur:g.hasAttribute("data-cur")}})`,
      );
    // The folds the user made: the /model echo's own fold is left out.
    const userFolds = async () => (await folds()).filter((f) => f.a !== 9);
    const stored = () =>
      json(
        `(function(){try{return JSON.parse(localStorage.getItem("ccup-prompt-history-hidden")||"{}")}catch(e){return null}})()`,
      );
    const has = (i) =>
      ctx.evaluate(`!!${q(`${PANE} .ccup-hist-item[data-i="${i}"]`)}`);

    await clickSel(BTN);
    await ctx.sleep(200);
    const stH = await scrollTop();
    const hv = await hideVia(3, "hide-hover");
    check(
      "hide: a one-line square button with a 1.25em icon shows on hover, on the second line",
      hv.vis === "visible" &&
        Math.abs(hv.w - hv.lh) < 0.5 &&
        Math.abs(hv.h - hv.lh) < 0.5 &&
        iconOk(hv) &&
        Math.abs(hv.line2 - hv.lh) < 0.6,
      JSON.stringify(hv),
    );
    check(
      "hide: under the number, 2px from the row's left edge and the text as from its bottom, the number 8px from the text, clear of the scrollbar edge",
      airOk(hv),
      JSON.stringify(hv),
    );
    let fs = await userFolds();
    check(
      "hide: entry 4 folds into one row",
      fs.length === 1 &&
        fs[0].a === 3 &&
        fs[0].b === 3 &&
        fs[0].n === "1 hidden" &&
        fs[0].r === "4" &&
        !(await has(3)),
      JSON.stringify(fs),
    );
    check(
      "hide: the click neither jumps nor closes",
      Math.abs((await scrollTop()) - stH) < 1 && (await isOpen()),
    );
    await hideVia(4);
    fs = await userFolds();
    check(
      "hide: a neighbor joins the same fold",
      fs.length === 1 &&
        fs[0].a === 3 &&
        fs[0].b === 4 &&
        fs[0].n === "2 hidden" &&
        fs[0].r === "4–5",
      JSON.stringify(fs),
    );
    // A fold is a row like an entry: a divider above it and one below.
    const fd = await json(
      `(function(){var g=${q(`${PANE} .ccup-hist-fold`)},n=g.nextElementSibling,` +
        `a=getComputedStyle(g,"::before"),b=n?getComputedStyle(n,"::before"):null;` +
        `return{above:a.content+" "+a.height,below:b?b.content+" "+b.height:"none"}})()`,
    );
    check(
      "hide: the fold has a divider above and below, like an entry",
      fd.above === '"" 1px' && fd.below === '"" 1px',
      JSON.stringify(fd),
    );
    // The fold keeps the entries' columns: its chevron, .9em of the text, ends
    // where the next entry's number does, and its label starts where that
    // entry's text does.
    const fa = await json(
      `(function(){var g=${q(`${PANE} .ccup-hist-fold`)},e=g.nextElementSibling,r=document.createRange();` +
        `r.selectNodeContents(e.querySelector(".ccup-hist-num"));` +
        `var c=g.querySelector(".ccup-hist-num svg").getBoundingClientRect(),n=r.getBoundingClientRect(),` +
        `l=g.querySelector(".ccup-hist-fold-n").getBoundingClientRect(),t=e.querySelector(".ccup-hist-txt").getBoundingClientRect();` +
        `return{chevron:+(c.right-n.right).toFixed(2),label:+(l.left-t.left).toFixed(2),` +
        `size:+(c.width/parseFloat(getComputedStyle(g).fontSize)).toFixed(3)}})()`,
    );
    check(
      "hide: the fold's .9em chevron ends with the numbers, its label starts with the text",
      Math.abs(fa.chevron) < 0.6 &&
        Math.abs(fa.label) < 0.6 &&
        Math.abs(fa.size - 0.9) < 0.005,
      JSON.stringify(fa),
    );
    const nums = await json(
      `[...document.querySelectorAll("${PANE} .ccup-hist-item .ccup-hist-num")]` +
        `.map(function(e){return e.textContent}).join(",")`,
    );
    check(
      "hide: the other entries keep their numbers",
      nums === "1,2,3,6,7,8,9,11,12,13,14",
      nums,
    );
    const sid = await ctx.evaluate(
      `new URLSearchParams(location.search).get("session")||""`,
    );
    let sto = await stored();
    check(
      "hide: stored under the conversation's id",
      sid === R && !!sto && !!sto[R] && sto[R].k.length === 2,
      `session=${sid} ${JSON.stringify(sto)}`,
    );
    await ctx.shot("hidden");

    // The fold survives a reload, and a click on it brings the run back.
    check("hide: remounts", !!(await boot()));
    await ctx.sleep(300);
    await clickSel(BTN);
    await ctx.sleep(250);
    fs = await userFolds();
    check(
      "hide: the fold survives a reload",
      fs.length === 1 && fs[0].a === 3 && fs[0].b === 4,
      JSON.stringify(fs),
    );
    await ctx.evaluate(
      `(function(){var p=${q(PANE)},g=p.querySelector(".ccup-hist-fold");` +
        `p.scrollTop=g.offsetTop-(p.clientHeight-g.offsetHeight)/2})()`,
    );
    await ctx.shot("fold");
    const stF = await scrollTop();
    await clickSel(`${PANE} .ccup-hist-fold`);
    await ctx.sleep(100);
    check(
      "hide: clicking the fold brings both back, with no jump",
      (await userFolds()).length === 0 &&
        (await has(3)) &&
        (await has(4)) &&
        Math.abs((await scrollTop()) - stF) < 1,
    );
    sto = await stored();
    check(
      "hide: and clears the conversation's marks",
      !!sto && !sto[R],
      JSON.stringify(sto),
    );

    // Auto: the /model echo is folded with nothing stored, its fold opened
    // keeps it in view (an unhide mark) across a reload, and hiding it again
    // folds it with a hide mark alone.
    const autoFold = async () => (await folds()).find((f) => f.a === 9);
    check(
      "auto: the /model echo starts folded by itself, with no mark stored",
      !!(await autoFold()) &&
        (await autoFold()).r === "10" &&
        !(await has(9)) &&
        !sto[R],
      JSON.stringify(await autoFold()),
    );
    await ctx.evaluate(
      `(function(){var p=${q(PANE)},g=p.querySelector('.ccup-hist-fold[data-a="9"]');` +
        `p.scrollTop=g.offsetTop-(p.clientHeight-g.offsetHeight)/2})()`,
    );
    await clickSel(`${PANE} .ccup-hist-fold[data-a="9"]`);
    await ctx.sleep(100);
    sto = await stored();
    check(
      "auto: its fold opened shows it, with an unhide mark and no hide mark",
      (await has(9)) &&
        !(await autoFold()) &&
        !!sto[R] &&
        sto[R].u.length === 1 &&
        sto[R].k.length === 0,
      JSON.stringify(sto),
    );
    check("auto: remounts", !!(await boot()));
    await ctx.sleep(300);
    await clickSel(BTN);
    await ctx.sleep(250);
    check(
      "auto: it stays in view across a reload",
      (await has(9)) && !(await autoFold()),
    );
    await hideVia(9);
    sto = await stored();
    check(
      "auto: hidden again, it folds with a hide mark alone",
      !!(await autoFold()) &&
        !(await has(9)) &&
        !!sto[R] &&
        sto[R].k.length === 1 &&
        sto[R].u.length === 0,
      JSON.stringify(sto),
    );
    await ctx.evaluate(`localStorage.removeItem("ccup-prompt-history-hidden")`);
    await key("Escape", "Escape", 27);
    await ctx.sleep(100);
    check("auto: remounts clean", !!(await boot()));
    await ctx.sleep(300);
    await clickSel(BTN);
    await ctx.sleep(250);

    // Keyboard: Delete hides the focused entry and leaves focus on its fold,
    // Enter there restores it. The current entry's fold takes the highlight.
    await ctx.evaluate(`${q(PANE)}.focus()`);
    await key("Home", "Home", 36);
    await key("Delete", "Delete", 46);
    await ctx.sleep(80);
    const kf = await json(
      `(function(){var a=document.activeElement;` +
        `return{fold:!!a&&a.classList.contains("ccup-hist-fold"),a:a&&a.getAttribute("data-a")}})()`,
    );
    check(
      "hide: Delete hides the focused entry, focus on its fold",
      kf.fold && kf.a === "0",
      JSON.stringify(kf),
    );
    await key("Enter", "Enter", 13);
    await ctx.sleep(80);
    const ke = await ctx.evaluate(
      `document.activeElement&&document.activeElement.getAttribute("data-i")`,
    );
    check(
      "hide: Enter on the fold restores it, focus on the entry",
      ke === "0" && (await userFolds()).length === 0,
      ke,
    );
    await key("End", "End", 35);
    await key("Delete", "Delete", 46);
    await ctx.sleep(80);
    fs = await userFolds();
    check(
      "hide: a hidden current entry hands the highlight to its fold",
      fs.length === 1 && fs[0].a === PROMPTS.length - 1 && fs[0].cur,
      JSON.stringify(fs),
    );
    await key("Enter", "Enter", 13);
    await ctx.sleep(80);
    check(
      "hide: and comes back current",
      (await curEntry()) === PROMPTS.length - 1,
    );
    // At a larger chat font (15.25px) the square grows with the line and its
    // icon with the text, and the air stays the same.
    await ctx.evaluate(
      `document.documentElement.style.setProperty("--vscode-chat-font-size","15.25px")`,
    );
    await ctx.sleep(60);
    const hl = await hoverHide(5);
    await ctx.evaluate(
      `document.documentElement.style.removeProperty("--vscode-chat-font-size")`,
    );
    check(
      "hide: at a 15.25px chat font the square grows to the 30.5px line, its icon to 1.25em, same air",
      hl.vis === "visible" &&
        Math.abs(hl.lh - 30.5) < 0.1 &&
        Math.abs(hl.w - hl.lh) < 0.5 &&
        Math.abs(hl.h - hl.lh) < 0.5 &&
        iconOk(hl) &&
        airOk(hl),
      JSON.stringify(hl),
    );
    await ctx.evaluate(`localStorage.removeItem("ccup-prompt-history-hidden")`);
    await key("Escape", "Escape", 27);
    await ctx.sleep(100);

    // Compact: a reopened session stitched across two compactions.
    const rowsOf = () =>
      json(
        `[...${q(PANE)}.children].map(function(r){var t=r.querySelector(".ccup-hist-txt,.ccup-hist-sep-t,.ccup-hist-fold-n"),n=r.querySelector(".ccup-hist-num");` +
          `return{k:r.classList.contains("ccup-hist-item")?"item":r.classList.contains("ccup-hist-fold")?"fold":"sep",` +
          `i:r.getAttribute("data-i"),n:r.classList.contains("ccup-hist-item")?n.textContent:r.classList.contains("ccup-hist-fold")?r.querySelector(".ccup-hist-fold-r").textContent:"",` +
          `t:t?t.textContent:"",go:r.hasAttribute("data-go"),cur:r.hasAttribute("data-cur"),del:!!r.querySelector(".ccup-hist-del")}})`,
      );
    check("compact: the stitched session mounts", !!(await boot("?s=compact")));
    await ctx.sleep(300);
    // The chat: headers and compaction rows in document order.
    const chat = await json(
      `[...document.querySelectorAll(${JSON.stringify(HDR)}+',details[class*="compact_"]')].map(function(e){` +
        `if(e.tagName==="DETAILS"){var c=e.querySelector('[class*="compactContent_"]');return{row:e.querySelector("summary").textContent,body:c?c.textContent:""}}` +
        `return{h:e.getAttribute("data-ccup-uuid")||"",t:e.textContent.slice(0,40)}})`,
    );
    const heads = chat.filter((x) => "h" in x);
    const crows = chat.filter((x) => "row" in x);
    check(
      "compact: every prompt has a header and no summary is one",
      heads.length === 8 &&
        heads.every((x) => !/This session is being continued/.test(x.t)),
      heads.map((x) => x.t.slice(0, 20)).join(" | "),
    );
    check(
      "compact: each marked summary is the chat's compaction row, its summary inside",
      crows.length === 2 &&
        /^Compacted(?: chat)? · auto · (?:974k tokens freed|from 974k tokens)$/.test(
          crows[0].row,
        ) &&
        /^Compacted(?: chat)? · manual · (?:123k tokens freed|from 123k tokens)$/.test(
          crows[1].row,
        ) &&
        crows[0].body.includes("the retry pipeline") &&
        crows[1].body.includes("the open items"),
      JSON.stringify(crows.map((x) => [x.row, x.body.slice(-20)])),
    );
    // Headers by their uuid where the bundle stamps them, else by place.
    if (!rewind)
      console.log(
        "  the last turn delete's view half does not land: headers carry no uuid, marks name an entry by its position and text",
      );
    const order = chat
      .map((x) =>
        "row" in x ? x.row.split(" · ")[1] : rewind ? x.h.slice(0, 8) : "h",
      )
      .join(" ");
    check(
      "compact: the auto row sits in the turn it interrupted, the manual one in its /compact turn",
      order ===
        [0, 2, 4, "auto", 8, 10, "manual", 13, 15, 17]
          .map((k) =>
            typeof k === "string"
              ? k
              : rewind
                ? `c${String(k).padStart(7, "0")}`
                : "h",
          )
          .join(" "),
      order,
    );
    await clickSel(BTN);
    await ctx.sleep(250);
    let cr = await rowsOf();
    const shape = cr.map((r) => `${r.k}:${r.n}`).join(" ");
    check(
      "compact: every prompt and compaction an entry, numbers across, compactions, echoes and the text-less prompt folded",
      shape === "item:1 fold:2 item:3 fold:4 item:5 fold:6–8 item:9 item:10",
      shape,
    );
    check(
      rewind
        ? "compact: every prompt entry in view has a delete button"
        : "compact: no entry has a delete button without the last turn delete",
      cr.filter((r) => r.k === "item").every((r) => r.del === rewind),
      JSON.stringify(cr.map((r) => r.del)),
    );
    check(
      "compact: the entries read their prompts",
      cr[0].t === STITCHED[0][1] &&
        cr[2].t ===
          "Three things:\\n1. fix the lint\\n2. bump the lockfile\\n\\n3. rerun the build" &&
        cr[4].t === STITCHED[8][1] &&
        cr[6].t === "What did the earlier run conclude?\\nList the open items.",
      JSON.stringify([cr[0].t, cr[2].t, cr[4].t, cr[6].t]),
    );
    await ctx.shot("compact");
    // A row of the list, scrolled to the list's middle, then clicked.
    const clickRow = async (sel) => {
      await ctx.evaluate(
        `(function(){var p=${q(PANE)},r=p.querySelector(${JSON.stringify(sel)});` +
          `p.scrollTop=r.offsetTop-(p.clientHeight-r.offsetHeight)/2})()`,
      );
      await click(center(await rect(`${PANE} ${sel}`)));
    };
    // An earlier entry jumps to its header like any entry.
    const cnat = await natural();
    await clickRow('.ccup-hist-item[data-i="0"]');
    await ctx.sleep(350);
    check(
      "compact: a click on an entry from before both compactions jumps to its header",
      Math.abs((await scrollTop()) - cnat[0]) < 1 && (await isOpen()),
      `${await scrollTop()} vs ${cnat[0]}`,
    );
    cr = await rowsOf();
    check(
      "compact: and it reads current",
      cr[0].cur && !cr.some((r, i) => i !== 0 && r.cur),
    );
    // A compaction's entry: its fold opened, it reads the summary, has no
    // delete button, keeps an unhide mark of its own, and lands its row just
    // below the stuck header.
    const rowTop = (k) =>
      ctx.evaluate(
        `(function(){var t=${q(SC)},el=document.querySelectorAll('details[class*="compact_"]')[${k}],hs=t.querySelectorAll(${JSON.stringify(HDR)}),h=null,y=0,n=el,i;` +
          `for(i=0;i<hs.length;i++){if(hs[i].compareDocumentPosition(el)&4)h=hs[i];else break}` +
          `while(n&&n!==t){y+=n.offsetTop;n=n.offsetParent}if(h)y-=h.offsetHeight;return Math.max(0,Math.min(y,t.scrollHeight-t.clientHeight))})()`,
      );
    await clickRow('.ccup-hist-fold[data-a="3"]');
    await ctx.sleep(100);
    cr = await rowsOf();
    let cs = await stored();
    check(
      "compact: the auto compaction's fold opens to an entry reading its summary, with no delete button",
      cr[3].k === "item" &&
        cr[3].n === "4" &&
        cr[3].t.startsWith(
          "This session is being continued from a previous conversation that ran out of context.",
        ) &&
        !cr[3].del,
      JSON.stringify(cr[3]),
    );
    check(
      "compact: and keeps it open with an unhide mark named by its row",
      !!cs[R] &&
        cs[R].u.length === 1 &&
        cs[R].u[0].startsWith("c:") &&
        cs[R].k.length === 0,
      JSON.stringify(cs),
    );
    const want0 = await rowTop(0);
    await clickRow('.ccup-hist-item[data-i="3"]');
    await ctx.sleep(350);
    check(
      "compact: its click lands the row just below the stuck header",
      Math.abs((await scrollTop()) - want0) < 1,
      `${await scrollTop()} vs ${want0}`,
    );
    await ctx.evaluate(`localStorage.removeItem("ccup-prompt-history-hidden")`);
    // Hiding an earlier entry stores its uuid, and the mark survives a reload.
    await hideVia(0);
    cs = await stored();
    cr = await rowsOf();
    // The mark an entry's header names it by: its uuid, or its position and
    // the hash of its text.
    const markOf = (i) =>
      rewind ? (k) => k === "u:" + heads[i].h : (k) => k.startsWith(`${i}:`);
    check(
      rewind
        ? "compact: hiding an earlier entry stores its uuid, and it joins the /model fold"
        : "compact: hiding an earlier entry stores its position and text, and it joins the /model fold",
      !!cs[R] &&
        cs[R].k.length === 1 &&
        markOf(0)(cs[R].k[0]) &&
        cr[0].k === "fold" &&
        cr[0].n === "1–2",
      JSON.stringify(cs),
    );
    check("compact: remounts", !!(await boot("?s=compact")));
    await ctx.sleep(300);
    await clickSel(BTN);
    await ctx.sleep(250);
    cr = await rowsOf();
    check(
      "compact: the mark survives a reload",
      cr[0].k === "fold" && cr[0].n === "1–2",
      JSON.stringify(cr[0]),
    );
    await clickRow(".ccup-hist-fold");
    await ctx.sleep(100);
    cs = await stored();
    cr = await rowsOf();
    check(
      "compact: the fold opened shows both, the /model echo kept by an unhide mark",
      cr[0].k === "item" &&
        cr[1].k === "item" &&
        cr[1].t === "/model opus" &&
        !!cs[R] &&
        cs[R].k.length === 0 &&
        cs[R].u.length === 1 &&
        markOf(1)(cs[R].u[0]),
      JSON.stringify(cs),
    );
    await ctx.evaluate(`localStorage.removeItem("ccup-prompt-history-hidden")`);
    // A compaction that happens live adds a folded entry at the chat's row,
    // which reads its summary once the summary arrives.
    await ctx.evaluate(
      `deliver({type:"io_message",channelId:window.__chan,done:false,message:{type:"system",subtype:"compact_boundary",` +
        `compact_metadata:{trigger:"manual",pre_tokens:123456}}});` +
        `deliver({type:"io_message",channelId:window.__chan,done:false,message:{type:"user",isSynthetic:true,` +
        `message:{role:"user",content:"This session is being continued from a previous conversation that ran out of context. Live."}}})`,
    );
    const liveRow = await until(
      `document.querySelectorAll('details[class*="compact_"]').length===3&&!!${q(`${PANE} .ccup-hist-fold[data-a="10"]`)}`,
      3000,
    );
    cr = await rowsOf();
    const last = cr[cr.length - 1];
    check(
      "compact: a live compaction adds a folded entry after the last one",
      !!liveRow && last.k === "fold" && last.n === "11",
      JSON.stringify(last),
    );
    await clickRow('.ccup-hist-fold[data-a="10"]');
    await ctx.sleep(150);
    cr = await rowsOf();
    check(
      "compact: opened, it reads the summary that arrived",
      cr[cr.length - 1].t ===
        "This session is being continued from a previous conversation that ran out of context. Live.",
      JSON.stringify(cr[cr.length - 1]),
    );
    // Its row reads the same line as the manual compaction's (manual, 123k
    // tokens), and that one stays folded: each keeps a mark of its own.
    const lines = await json(
      `[...document.querySelectorAll('details[class*="compact_"]')].map(function(d){return d.querySelector("summary").textContent})`,
    );
    check(
      "compact: the compaction whose row reads the same line stays folded",
      lines.length === 3 &&
        lines[1] === lines[2] &&
        cr.some((r) => r.k === "fold" && r.n === "6–8"),
      `${JSON.stringify(lines)} ${cr.map((r) => `${r.k}:${r.n}`).join(" ")}`,
    );
    const want = await rowTop(2);
    await clickRow('.ccup-hist-item[data-i="10"]');
    await ctx.sleep(350);
    check(
      "compact: its click lands the row just under the stuck header",
      Math.abs((await scrollTop()) - want) < 1,
      `${await scrollTop()} vs ${want}`,
    );
    await ctx.evaluate(`localStorage.removeItem("ccup-prompt-history-hidden")`);
    await key("Escape", "Escape", 27);
    await ctx.sleep(100);

    // Resume: a reload interrupted a running turn. The view restores the
    // session from its saved state and decides whether to ask the CLI to
    // resume, which must come out as a native load's decision.
    const launchedWith = async (query) => {
      await ctx.navigate(base + query);
      const got = await until(
        "window.__launches&&window.__launches.length>0",
        8000,
      );
      return got
        ? json(
            "window.__launches.map(function(m){return m.resumeInterruptedTurn})",
          )
        : null;
    };
    const nativeAsk = await launchedWith("?s=resume-native");
    check(
      "resume: a native load of the session asks the CLI to resume the turn",
      !!nativeAsk && nativeAsk[0] === true,
      JSON.stringify(nativeAsk),
    );
    const sti = await launchedWith("?s=resume");
    check(
      "resume: the stitched load asks the same, past the earlier background agent",
      !!sti && sti[0] === true,
      JSON.stringify(sti),
    );
    serve = untailed;
    const unt = await launchedWith("?s=resume");
    serve = variants.full;
    check(
      "resume: served without the decision fragments, the stitched load holds it back",
      !!unt && unt.length > 0 && !unt[0],
      JSON.stringify(unt),
    );

    // Quiet: the last turn had finished, so no load may ask for a resume.
    const quietNative = await launchedWith("?s=quiet-native");
    check(
      "quiet: a native load of the session asks for no resume",
      !!quietNative && quietNative.length > 0 && !quietNative[0],
      JSON.stringify(quietNative),
    );
    const quiet = await launchedWith("?s=quiet");
    check(
      "quiet: neither does the stitched load",
      !!quiet && quiet.length > 0 && !quiet[0],
      JSON.stringify(quiet),
    );
    serve = untailed;
    const quietUnt = await launchedWith("?s=quiet");
    const quietLived = rowsBuiltIn
      ? await launchedWith("?s=quiet-lived")
      : null;
    serve = variants.full;
    check(
      "quiet: nor served without the decision fragments",
      !!quietUnt && quietUnt.length > 0 && !quietUnt[0],
      JSON.stringify(quietUnt),
    );
    if (rowsBuiltIn)
      check(
        "quiet: the frames in the order the turns were lived would ask, so the order is what keeps it quiet",
        !!quietLived && quietLived[0] === true,
        JSON.stringify(quietLived),
      );

    // Popup: a permission card comes up under an open list.
    check("popup: the full session mounts again", !!(await boot()));
    await ctx.sleep(300);
    await clickSel(BTN);
    await ctx.sleep(200);
    check("popup: list open on the composer", await isOpen());
    await ctx.evaluate(
      `deliver({type:"request",channelId:window.__chan,requestId:"perm1",` +
        `request:{type:"tool_permission_request",toolName:"Bash",` +
        `inputs:{command:"ls -la",description:"List files"},suggestions:[],toolUseId:"toolu_1"}})`,
    );
    const hostBtn = await until(
      `!!document.querySelector(".ccup-btn-host ${BTN}[data-show]")`,
    );
    check("popup: the button rides the popup's wrapper", !!hostBtn);
    const under = await floatRows();
    // Whether the input box stays under the card (2.1.341 on).
    const folded = await ctx.evaluate(
      `!!document.querySelector('[aria-label="Message input"][data-under-fold]')`,
    );
    check(
      "popup: one row shows, the card's, the input box's under it standing down",
      oneRow(under) && under.inCard === under.n,
      JSON.stringify(under),
    );
    check(
      "popup: the composer's list closed under the card",
      !(await isOpen()),
    );
    await clickSel(`.ccup-btn-host ${BTN}`);
    await ctx.sleep(250);
    const pp = await json(
      `(function(){var p=${q(PANE)},h=document.querySelector(".ccup-btn-host");if(!p||!h)return null;` +
        `var pr=p.getBoundingClientRect(),hr=h.getBoundingClientRect();` +
        `return{inHost:h.contains(p),pr:pr.right,hr:hr.right,gap:hr.top-pr.bottom,n:p.children.length,top:pr.top,hb:hr.bottom,vh:innerHeight}})()`,
    );
    check(
      "popup: the list opens on the popup's wrapper, right-aligned, above the row",
      !!pp &&
        pp.inHost &&
        Math.abs(pp.pr - pp.hr) < 0.6 &&
        Math.abs(pp.gap - 40) < 0.6,
      pp && `right ${pp.pr} vs ${pp.hr}, gap ${pp.gap}`,
    );
    check(
      "popup: with every entry",
      !!pp && pp.n === PROMPTS.length,
      pp && pp.n,
    );
    await ctx.shot("popup");
    await key("Escape", "Escape", 27);
    await ctx.sleep(100);
    check("popup: Escape closes it", !(await isOpen()));
    // Where the input box stays under the card, answering the card brings
    // the composer's row back (earlier builds bring the whole composer back,
    // natively).
    if (folded) {
      const yes = await json(
        `(function(){var b=[].find.call(document.querySelectorAll('${CARD} button'),function(b){return /Yes/.test(b.textContent)});` +
          `if(!b)return null;var r=b.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})()`,
      );
      if (yes) await click(yes);
      const answered = await until(`!document.querySelector('${CARD}')`);
      await ctx.sleep(150);
      const restored = await floatRows();
      check(
        "popup: answered, the card goes and the composer's row shows again",
        !!yes && !!answered && oneRow(restored) && restored.inCard === 0,
        JSON.stringify(restored),
      );
    }

    // Short prompts: the width floor, right-aligned.
    check("short: the short session mounts", !!(await boot("?s=short")));
    await ctx.sleep(300);
    await clickSel(BTN);
    await ctx.sleep(250);
    const s = await json(
      `(function(){var p=${q(PANE)}.getBoundingClientRect(),f=${q(WRAP)}.querySelector("fieldset").getBoundingClientRect();` +
        `return{pw:p.width,pr:p.right,fw:f.width,fr:f.right,n:document.querySelectorAll("${PANE} .ccup-hist-item").length}})()`,
    );
    check("short: five entries", s.n === SHORT.length, s.n);
    check(
      "short: the list keeps its 260px floor, right-aligned",
      Math.abs(s.pw - 260) < 0.6 && Math.abs(s.pr - s.fr) < 0.6,
      `${s.pw} wide, right ${s.pr} vs ${s.fr}`,
    );
    await ctx.shot("short");

    // Narrow panel: an input box under 260px caps the floor.
    await ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width: 250,
      height: 620,
      deviceScaleFactor: 2,
      mobile: false,
    });
    check("narrow: remounts at 250px", !!(await boot()));
    await ctx.sleep(300);
    await clickSel(BTN);
    await ctx.sleep(250);
    const n = await json(
      `(function(){var p=${q(PANE)}.getBoundingClientRect(),f=${q(WRAP)}.querySelector("fieldset").getBoundingClientRect();` +
        `return{pw:p.width,pr:p.right,pl:p.left,fw:f.width,fr:f.right,fl:f.left}})()`,
    );
    check(
      "narrow: the list never outgrows the input box",
      n.fw < 260 && Math.abs(n.pw - n.fw) < 0.6 && Math.abs(n.pl - n.fl) < 0.6,
      `${n.pw} vs ${n.fw}`,
    );
    await ctx.shot("narrow");
    await ctx.cdp("Emulation.setDeviceMetricsOverride", {
      ...ctx.viewport,
      deviceScaleFactor: 2,
      mobile: false,
    });

    // The new look: the list spans the input box whatever it holds, and the
    // card over a card. The look's row stands 31px over the box, or over the
    // card, so the list's bottom sits 37px over it.
    if (lookLine === undefined)
      console.log("look: skipped, the bundle has no new look (newLook.css)");
    else if (
      check("look: the patcher builds the line for the new look", !!lookLine)
    ) {
      serve = lookLine;
      // The list against a box: edges, the corners of both and of a row, and
      // the corner the look gives its own menus' rows.
      const span = (host, box) =>
        json(
          `(function(){var p=${q(PANE)},h=${q(host)},b=h&&h.querySelector(${JSON.stringify(box)});` +
            `if(!p||!b)return null;var pr=p.getBoundingClientRect(),br=b.getBoundingClientRect(),` +
            `hr=h.getBoundingClientRect(),r=p.querySelector(".ccup-hist-row"),cs=getComputedStyle;` +
            `return{pl:pr.left,pr:pr.right,pb:pr.bottom,bl:br.left,br:br.right,bt:br.top,ht:hr.top,` +
            `pc:cs(p).borderTopLeftRadius,bc:cs(b).borderTopLeftRadius,rc:r?cs(r).borderTopLeftRadius:"",` +
            `mc:cs(document.body).getPropertyValue("--corner-radius-medium").trim()}})()`,
        );
      const spans = (g) =>
        !!g && Math.abs(g.pl - g.bl) < 0.6 && Math.abs(g.pr - g.br) < 0.6;
      const edges = (g) => g && `${g.pl}-${g.pr} vs ${g.bl}-${g.br}`;
      const corners = (g) => g && `${g.pc} vs ${g.bc}, rows ${g.rc} vs ${g.mc}`;
      check(
        "look: the transcript and the button mount in the new look",
        !!(await boot("?look=new")) &&
          (await ctx.evaluate("document.body.dataset.look")) === "new",
      );
      await ctx.sleep(300);
      await clickSel(BTN);
      await ctx.sleep(250);
      const lg = await span(WRAP, "fieldset");
      check(
        "look: the list spans the input box, edge to edge",
        spans(lg),
        edges(lg),
      );
      check(
        "look: it takes the input box's corner, its rows the corner of the look's menu rows",
        !!lg && lg.pc === lg.bc && !!lg.mc && lg.rc === lg.mc,
        corners(lg),
      );
      check(
        "look: it clears the look's button row by 6px",
        !!lg && Math.abs(lg.ht - 31 - 6 - lg.pb) < 0.6,
        lg && `${(lg.ht - lg.pb).toFixed(1)}px above the wrapper`,
      );
      await ctx.shot("look");
      check(
        "look: the short session mounts",
        !!(await boot("?look=new&s=short")),
      );
      await ctx.sleep(300);
      await clickSel(BTN);
      await ctx.sleep(250);
      const sh = await span(WRAP, "fieldset");
      check("look: a list of short prompts spans it too", spans(sh), edges(sh));
      await ctx.shot("look-short");
      check(
        "look: the short session mounts again",
        !!(await boot("?look=new&s=short")),
      );
      await ctx.sleep(300);
      await ctx.evaluate(
        `deliver({type:"request",channelId:window.__chan,requestId:"perm2",` +
          `request:{type:"tool_permission_request",toolName:"Bash",` +
          `inputs:{command:"ls -la",description:"List files"},suggestions:[],toolUseId:"toolu_2"}})`,
      );
      check(
        "look: the button rides the card's wrapper",
        !!(await until(
          `!!document.querySelector(".ccup-btn-host ${BTN}[data-show]")`,
        )),
      );
      const lookUnder = await floatRows();
      check(
        "look: one row shows over the card, the card's, the input box's standing down",
        oneRow(lookUnder) && lookUnder.inCard === lookUnder.n,
        JSON.stringify(lookUnder),
      );
      await clickSel(`.ccup-btn-host ${BTN}`);
      await ctx.sleep(250);
      const cd = await span(".ccup-btn-host", CARD);
      check(
        "look: over a card a list of short prompts spans the card",
        spans(cd),
        edges(cd),
      );
      check(
        "look: and takes the card's corner",
        !!cd && cd.pc === cd.bc,
        corners(cd),
      );
      check(
        "look: it clears the row over the card by 6px",
        !!cd && Math.abs(cd.bt - 31 - 6 - cd.pb) < 0.6,
        cd && `${(cd.bt - cd.pb).toFixed(1)}px above the card`,
      );
      await ctx.shot("look-card");
      await key("Escape", "Escape", 27);
      await ctx.sleep(100);
    }

    // Alone: with the jump and scroll lines out, the corner slot.
    serve = variants.alone;
    check("alone: mounts", !!(await boot()));
    await ctx.sleep(300);
    const a = await json(
      `(function(){var b=${q(BTN)}.getBoundingClientRect(),w=${q(WRAP)}.getBoundingClientRect();` +
        `return{gap:w.right-b.right,others:document.querySelectorAll(".ccup-nav-btn,.ccup-scroll-btn").length}})()`,
    );
    check(
      "alone: 5px in from the right edge, no other buttons",
      Math.abs(a.gap - 5) < 0.6 && a.others === 0,
      `${a.gap}px, ${a.others} others`,
    );
    // Empty: nothing to list, so the button dims and a click opens nothing.
    serve = variants.full;
    await ctx.navigate(base + "?s=empty");
    const dimmed = await until(`!!${q(`${BTN}[data-show][data-off]`)}`);
    check("empty: the button dims", !!dimmed);
    if (dimmed) {
      await clickSel(BTN);
      await ctx.sleep(200);
      check("empty: a click opens nothing", !(await isOpen()));
    }
    const err = await ctx.evaluate(
      `document.getElementById("claude-error").textContent`,
    );
    check("the app reported no error", !err, err.slice(0, 200));
  } finally {
    server.close();
  }
  return ok;
}
