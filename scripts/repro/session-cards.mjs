// Scenario for scripts/cdp-driver.mjs: the session cards, on the REAL webview
// bundle booted as the sidebar against a stub host that lists six local
// sessions (plus an archived and a Web one) and runs a turn for every prompt
// sent until the scenario ends it. Real clicks and keys drive it, and the
// checks assert:
//   mount     the strip is the session body's last child, across the view's
//             whole width on its bottom edge, the input box 8px above it,
//             its cards an attachment card's height (24px at the stub's 13px
//             chat font) in the editor tab's 13px text over the 1px scroll
//             line, the band of cards spanning the strip end to end with no
//             button beside it, the first card at its left end
//   height    a card is as tall as Claude Code's own attachment card in the
//             input box, at the stub's chat font size and a larger one
//   order     cards run from the session of your last message: the booted
//             one by its newest prompt (not by the later activity the list
//             reports for it), the others by the list's activity time, no
//             Web session, and a prompt you send moves its session first, as
//             does a session reported leaving idle in an editor tab or in a
//             terminal, while a model change's echo, a slash command, and an
//             interruption marker landing in a session leave it in place
//   active    the session on screen is marked, shows neither a request nor an
//             unread mark that comes while it is there, and its text takes the
//             input box's color
//   pending   the host's feed: awaiting input in a tab, and Claude Code's
//             unread mark, each mark the card, its reason in the label read
//             out to assistive tech
//   tip       the hover tip is the full title alone, where the card cuts it
//   circle    each card leads with a circle: a ring in the card's color while
//             the session is idle, solid amber (Claude Code's warning accent)
//             under a title breathing in the circle's time, though only down
//             to .55, while a prompt or question waits on you, solid green
//             while a turn that ended is unseen
//   at work   a turn running here (on screen or behind it) or reported from
//             an editor tab or a terminal fills the circle in the orange of
//             Claude Code's context gauge (the used arc of the pie beside the
//             input box's menu, as the bundle draws it) and breathes it on
//             its opacity alone, with the timing and keyframe offsets the live
//             stylesheet gives the native running label ("Thinking…") but down
//             to .4, a dot's depth, every breathing circle in step, a card
//             that moves or remounts included; one waiting on you holds still
//             (solid amber, or in the card's color on screen), a finished one
//             turns green, though a shell of its still runs in the background,
//             in both looks, while an agent there keeps it breathing until it
//             is gone, and after a reload every card is a ring; the shell's
//             card is the orange mark standing still once you have seen to the
//             turn, though not for the watch on an artifact the session
//             published, and a session a terminal holds has a hollow mark
//             (session-cards-state.mjs holds the cards against Claude Code's
//             own word for each of these)
//   seamless  the card on screen is the chat's own background, joined to
//             the chat above with no edge, its bottom corners rounded and the
//             strip curving into it at the top, on the screen's pixels, and
//             at the strip's right end it reaches the view's edge
//   line      under the cards, across the strip's whole width, a 1px scroll
//             line in the chat's background takes a scrollbar's part, on the
//             screen's pixels: a mark in Claude Code's clay (the working
//             circle's orange) as wide a share of it as the cards in view are
//             of all of them and as far along it as the scroll is along the
//             strip, one card's scroll moving it one card's share, reaching
//             the line's end at the strip's, and no mark once every card fits
//   edges     the band's ends are square, at rest and mid-scroll alike, its
//             corners left to the view's own, and the card on screen just
//             out of view reaches no shoulder into the end card
//   click     a session open in an editor tab asks the host to focus that
//             tab, any other opens here, the strip staying the same element
//             and the input box staying put, and a card clicked in a
//             scrolled strip leaves the strip where it was
//   held      a turn that ends in a session this view holds while another
//             is on screen turns its circle green until you open it, a grey
//             ring once you move on, and a permission request arriving there
//             turns it amber, its title breathing in step (what a turn that
//             finishes on screen shows is session-cards-finish.mjs's, and what
//             it does to Claude Code's unread mark session-cards-mark.mjs's,
//             both on this page)
//   keys      the strip is one tab stop, arrows move between its cards
//             (Home and End reaching the first and the last), and Enter opens
//             a card
//   press     a press within the view keeps focus where it was
//   relist    a session the feed reports that the list has not read asks
//             for a read, and its card then shows, while a Web session the
//             feed reports asks for none
//   unlisted  a session an editor tab starts, reported before the list can
//             take it (its transcript holding no prompt yet), gets its card
//             from the read 2s on, first; so does one a terminal of this
//             project holds, while another project's asks for nothing; one
//             the list never takes asks for a read and one more 2s on for
//             each state it shows, then no more; and one reported while a
//             read is in flight gets a read of its own after that one
//   reload    the time of a sent prompt survives a reload
//   shared    with two windows' sidebars on the one store, a prompt sent in
//             the first keeps its time through a later write by the second,
//             which read the store before that prompt, and the first window,
//             reloaded on a new session, shows that session's card first
//   shares    at rest only whole cards show, one more for every 300px of the
//             strip's width, each an equal share of it, the next card
//             starting at the edge, at every width from 900px to 250px, and a
//             scrolled strip that changes width keeps its first card in view
//             on the new boundary
//   titles    each label carries its whole title, the browser cutting a long
//             one with an ellipsis
//   scroll    the strip holds every non-archived session, scrolls sideways
//             under the wheel, and brings the card on screen into view when
//             it changes
//   wheel     the glide on to a card boundary sets off as soon as the wheel
//             eases off: a smoothed notch rests on the next card within
//             100ms of its last step, creeping no further, a lone step
//             glides on within 125ms, and a second notch right after the
//             first scrolls on to the card after
//   slide     cards that change places slide there from where they showed:
//             a card moving first goes over every card it crosses, all the
//             way, the ones in its way making room, and a new session's card
//             arrives first once the session starts, sliding in from just
//             before the card that was first and pushing the others right,
//             side by side
//   blank     a new session that Claude Code names before any prompt gets no
//             card, nor does a model change's echo in it, until its first
//             prompt brings the card in first
//   draft     a new session you move off with a message left unsent gets an
//             Untitled card, first, none while you type; back on it the same
//             card shows the draft in the box, emptied and left it goes, and
//             sent from it the same card stays
//   drafts    sessions you leave with a message unsent in the input box come
//             first, each behind the ones left before it, a still dot in the
//             card's grey for their circle; the card on screen stays where it
//             is while you type, its dot in its own color; amber over the dot
//             while a request waits on you, a breath while its turn runs,
//             green once that turn ends unseen, each keeping the draft's
//             place, which a prompt sent from it gives up, as does leaving it
//             with the box emptied
//   answers   allowing a permission prompt moves its session first behind
//             the drafts, and so does a session an editor tab holds going
//             from waiting on you to work, while a prompt taken back, or a
//             tab's session going idle from a wait, moves nothing
//   settle    an idle strip mutates nothing
//   look      the strip follows VS Code's layout density: at the default
//             density the scroll line on the view's bottom edge and the cards
//             on it, no blue line, and the strip end to end under the rounded
//             clip VS Code puts on the webview there (emulated), the card on
//             screen at the strip's end rounding off on the clip's own curve,
//             reaching behind the scroll line so no sliver of the strip shows
//             between, and when compact the blue line along the bottom of the
//             card on screen, above the scroll line (both built here, as the
//             patcher would from window.density.layout); the card on screen
//             first sits at the strip's left end
//   spring    a scroll of yours springs back to where the strip rested once
//             you leave it alone: never while the pointer is on it, coming
//             back on it holding it again, the wait counted from when the
//             pointer leaves, a cursor hidden by typing counting as gone, the
//             arrow keys' scroll waiting for the focus to leave, and a card
//             pressed (or the card on screen coming into view) making where
//             it shows the new rest
//   outside   with the view in a frame of a page whose editor holds the
//             focus, a card pressed brings the focus into the view and to
//             the input box of the session it opens here, the card on
//             screen to its own, while a session open in an editor tab is
//             left to that tab; within the view a press still leaves the
//             focus to Claude Code (the input box of the session it opens,
//             or a text box of the view's own that holds it)
//   selection the session a card opens shows the editor's selection as it
//             stands (lines, or a caret's file by name), as the session on
//             screen does, rather than the one it last had or none; one
//             dismissed in a session stays dismissed there through switches,
//             with nothing in the editor no session shows one, and a card's
//             switch asks the host for nothing a pick in the Session history
//             dropdown does not
//   editor    an editor tab (IS_SIDEBAR false) gets no strip
//   empty     with no session to show the strip stays hidden and the input
//             box keeps its native 16px
//   look      in the new look (newLook.css, Claude Code 2.1.333 and later),
//             the strip spans the view end to end with no button, the scroll
//             line and its mark under it as in the old look, its cards
//             as tall as a row of the look's own Session history dropdown,
//             their titles in the look's secondary text size, as their tips,
//             one more whole card in view for every 300px as ever, the input
//             box 8px above the strip, and the cards' corners, the card on
//             screen's shoulders included, take the radius VS Code gives the
//             secondary side bar's card, else its large radius, else 8px,
//             rather than the input box's; and the marks are the look's own,
//             in place of the working dot the three dots of its working line
//             ("Percolating…"), running the same wave as that line's canvas
//             draws, step for step at its pace, though with Reduce motion on
//             too, around the amber dot the halo of a running call's dot in
//             the transcript, for a shell left running the still dots of the
//             pill that counts it, and for a session at work in a terminal the
//             ring of dots of its row, turning, no title moving with its
//             card's state
//
//   node scripts/cdp-driver.mjs scripts/repro/session-cards.mjs 420 700
//
// The bundle served is the compiled patcher's own output for the live install
// (sessionCardsWebview, out/, so compile first), so the scenario runs exactly
// what an apply writes and doubles as the drift canary. The live bundle is
// found under ~/.vscode/extensions (newest Claude Code install) or via
// $CCUP_BUNDLE (the webview directory).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The compiled patcher. It reads vscode only inside functions, so an empty
// stand-in is enough to load the module.
export function loadPatcher() {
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

export function liveBundleDir() {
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
// A boots the view; its last prompt is two and a half hours old though the
// list reports activity ten minutes ago. B and E have titles past the
// 40-character cap. G is a session no list read has seen yet, Z an archived
// one, W a Web session (whose id, as a Web session's, is no UUID). H, T, K, O
// and I are reported before any read has them (see unlisted): H started in
// an editor tab, T held by a terminal of this project and O by one of
// another, K a session the list never takes, and I one reported while a read
// is in flight.
export const S = {
  A: id("1"),
  B: id("2"),
  C: id("3"),
  D: id("4"),
  E: id("5"),
  F: id("6"),
  G: id("7"),
  Z: id("8"),
  W: "session_01" + "9".repeat(22),
  H: id("a"),
  T: id("b"),
  K: id("c"),
  O: id("d"),
  I: id("e"),
};
export const TITLES = {
  A: "Cards below the composer",
  B: "Fix the regex toggle in the find bar and its whole word rule",
  C: "Bookmark notes",
  D: "KaTeX bump",
  E: "Anchor audit for the 2.1.312 release with a bisect table",
  F: "Release notes",
  G: "Started in a tab",
  Z: "An archived session",
  W: "A Web session",
  H: "Started from a suggested task",
  T: "Started in a terminal",
  K: "Never listed",
  O: "Another project's",
  I: "Reported mid-read",
};
// Minutes ago: the list's activity time, and each transcript's last prompt.
const ACTIVITY = {
  A: 10,
  B: 30,
  C: 120,
  D: 180,
  E: 240,
  F: 360,
  G: 1,
  Z: 5,
  H: 0.5,
  T: 0.4,
  I: 0.3,
};
const PROMPT = {
  A: 150,
  B: 70,
  C: 130,
  D: 190,
  E: 250,
  F: 370,
  G: 2,
  Z: 6,
  H: 0.5,
  T: 0.4,
  I: 0.3,
};

export const page = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/look.css">
<style>
:root{--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-chat-font-family:system-ui;
--vscode-font-family:system-ui;--vscode-font-size:13px;--vscode-foreground:#cccccc;
--vscode-descriptionForeground:#9d9d9d;--vscode-sideBar-background:#181818;
--vscode-editor-background:#1f1f1f;--vscode-input-background:#313131;--vscode-input-border:#3c3c3c;
--vscode-input-foreground:#cccccc;--vscode-focusBorder:#0078d4;
--vscode-list-activeSelectionBackground:#04395e;--vscode-list-activeSelectionForeground:#ffffff;
--vscode-list-hoverBackground:#2a2d2e;--vscode-widget-border:#313131;--vscode-menu-background:#1f1f1f;
--vscode-toolbar-hoverBackground:#5a5d5e50;--vscode-icon-foreground:#cccccc;
--vscode-tab-activeBackground:#1f1f1f;--vscode-tab-inactiveBackground:#181818;
--vscode-tab-activeForeground:#ffffff;--vscode-tab-inactiveForeground:#9d9d9d;
--vscode-tab-border:#2b2b2b;--vscode-tab-activeBorderTop:#0078d4;--vscode-tab-hoverBackground:#1f1f1f;
--vscode-modernEditorTab-activeBackground:#37373d;--vscode-modernEditorTab-activeForeground:#cccccc;
--vscode-modernEditorTab-hoverBackground:#2a2d2e;--vscode-editorGroupHeader-connectedTabsBackground:#2b2b2b;
color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark">
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}'></div>
<script>
const Q = new URLSearchParams(location.search);
if (Q.get("look") === "new") document.body.dataset.look = "new";
window.IS_SIDEBAR = Q.get("editor") !== "1"; window.IS_FULL_EDITOR = Q.get("editor") === "1";
window.IS_SESSION_LIST_ONLY = false;
const S = ${JSON.stringify(S)}, TITLES = ${JSON.stringify(TITLES)};
const ACTIVITY = ${JSON.stringify(ACTIVITY)}, PROMPT = ${JSON.stringify(PROMPT)};
const EMPTY = Q.get("s") === "none", NOW = Date.now(), ago = (m) => NOW - m * 60e3;
// A boots on screen, or with ?boot=new a new session does, as a view whose
// saved session went stale boots.
if (!EMPTY && Q.get("boot") !== "new") document.getElementById("root").dataset.initialSession = S.A;
const KEY = Object.fromEntries(Object.entries(S).map(([k, v]) => [v, k]));
const entry = (k) => ({ id: S[k], summary: TITLES[k], customTitle: TITLES[k],
  lastModified: ago(ACTIVITY[k]), lastActivity: ago(ACTIVITY[k]), archived: k === "Z",
  fileSize: 4096, gitBranch: "develop", isCurrentWorkspace: true });
window.__listed = ["A", "B", "C", "D", "E", "F", "Z"];
const USAGE = { input_tokens: 1, output_tokens: 1 };
const msgs = (sid) => { const k = KEY[sid]; if (!k) return []; return [
  { type: "user", uuid: "a" + sid.slice(1), session_id: sid, parent_tool_use_id: null,
    timestamp: new Date(ago(PROMPT[k])).toISOString(), origin: { kind: "human" },
    message: { role: "user", content: [{ type: "text", text: "A prompt in " + TITLES[k] }] } },
  { type: "assistant", uuid: "b" + sid.slice(1), session_id: sid, parent_tool_use_id: null,
    timestamp: new Date(ago(ACTIVITY[k])).toISOString(),
    message: { id: "msg_" + k, type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text: "A reply in " + TITLES[k] + "." }], stop_reason: "end_turn",
      usage: USAGE } } ]; };
// Each card's slide as the strip starts it, held at its start while __hold
// is set, for the scenario to read.
window.__flights = []; window.__hold = false;
const animate0 = Element.prototype.animate;
Element.prototype.animate = function (frames, opts) {
  const a = animate0.call(this, frames, opts);
  if (this.classList && this.classList.contains("ccup-card")) {
    window.__flights.push({ id: this.dataset.id, a, frames });
    if (window.__hold) a.pause();
  }
  return a;
};
// The dots Claude Code's working line draws on a canvas, as it draws them:
// each one's center and radius, in the drawing's own units, its color, and
// when.
window.__arcs = [];
const arc0 = CanvasRenderingContext2D.prototype.arc;
CanvasRenderingContext2D.prototype.arc = function (x, y, r, ...rest) {
  window.__arcs.push({ x, r, ink: this.fillStyle, t: performance.now() });
  return arc0.call(this, x, y, r, ...rest);
};
// Sessions started here (a launch that resumes none gets a fresh id, which
// the CLI reports on the first prompt), listed from then on. While __early
// is a list, such a launch is named at once instead, by a system message
// the CLI sends before any prompt (as it does for some accounts, an org's
// command list landing after its startup), and listed from its first prompt.
window.__minted = []; window.__extra = []; window.__early = null;
// A list read answered __slowList ms late, as of when it was asked, and
// __then run once 150ms after the next read is answered (as the CLI writes
// a new session's prompt to its transcript a moment after creating it).
window.__slowList = 0; window.__then = null;
const deliver = (message) => window.dispatchEvent(
  new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
window.__push = (request) =>
  deliver({ type: "request", channelId: "", requestId: "p" + Math.random(), request });
const io = (channelId, message) => deliver({ type: "io_message", channelId, message, done: false });
window.__io = io;
// What the page posted, each session's channel, each running turn, and the
// requests the host answers as unknown.
window.__sent = []; window.__chan = {}; window.__lives = {}; window.__unknown = [];
const LIVE = "Working on it.";
const live = (msg) => {
  const ch = msg.channelId, m = msg.message;
  let sid = Object.keys(window.__chan).find((s) => window.__chan[s] === ch);
  if (!sid) {
    sid = crypto.randomUUID();
    window.__chan[sid] = ch; window.__minted.push(sid);
  }
  if (!KEY[sid] && !window.__extra.some((e) => e.id === sid))
    window.__extra.push({ id: sid, summary: "A new session", customTitle: "A new session",
      lastModified: Date.now(), lastActivity: Date.now(), archived: false, fileSize: 4096,
      gitBranch: "develop", isCurrentWorkspace: true });
  window.__lives[ch] = { sid };
  setTimeout(() => {
    io(ch, { type: "system", subtype: "init", session_id: sid, model: "claude-fable-5",
      permissionMode: "default", tools: [], mcp_servers: [], slash_commands: [], uuid: crypto.randomUUID() });
    io(ch, { ...m, session_id: sid, isReplay: true });
    io(ch, { type: "stream_event", session_id: sid, parent_tool_use_id: null, uuid: crypto.randomUUID(),
      event: { type: "message_start", message: { id: "msg_live", type: "message", role: "assistant",
        model: "claude-fable-5", content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } } });
  }, 30);
};
// The turn a prompt started ends, as the CLI ends one.
window.__finish = (sid) => {
  const ch = window.__chan[sid], L = window.__lives[ch];
  if (!L) return false;
  delete window.__lives[ch];
  io(ch, { type: "assistant", uuid: crypto.randomUUID(), session_id: sid, parent_tool_use_id: null,
    message: { id: "msg_live", type: "message", role: "assistant", model: "claude-fable-5",
      content: [{ type: "text", text: LIVE }], stop_reason: "end_turn", usage: USAGE } });
  io(ch, { type: "result", subtype: "success", is_error: false, duration_ms: 10, duration_api_ms: 10,
    num_turns: 1, result: LIVE, session_id: sid, total_cost_usd: 0,
    usage: { input_tokens: 1, output_tokens: 1 }, uuid: crypto.randomUUID() });
  return true;
};
// The same turn stopped by you, as the CLI ends one: what Claude had said, a
// row that says you interrupted it (while a tool ran, or not), then the result.
window.__stop = (sid, tool) => {
  const ch = window.__chan[sid], L = window.__lives[ch];
  if (!L) return false;
  delete window.__lives[ch];
  const row = (type, o) => io(ch, { type, uuid: crypto.randomUUID(), session_id: sid, parent_tool_use_id: null, ...o });
  row("assistant", { message: { id: "msg_live", type: "message", role: "assistant", model: "claude-fable-5",
    content: [{ type: "text", text: LIVE }], stop_reason: null, usage: USAGE } });
  row("user", { message: { role: "user", content: [{ type: "text",
    text: "[Request interrupted by user" + (tool ? " for tool use" : "") + "]" }] } });
  io(ch, { type: "result", subtype: "error_during_execution", is_error: true, duration_ms: 10, duration_api_ms: 10,
    num_turns: 2, stop_reason: null, terminal_reason: tool ? "aborted_tools" : "aborted_streaming", session_id: sid,
    total_cost_usd: 0, usage: { input_tokens: 1, output_tokens: 1 }, errors: [], uuid: crypto.randomUUID() });
  return true;
};
// A turn the CLI starts by itself, as a background task that finished has it
// do, which __finish ends as any other.
window.__wake = (sid) => {
  const ch = window.__chan[sid];
  window.__lives[ch] = { sid };
  io(ch, { type: "system", subtype: "init", session_id: sid, model: "claude-fable-5",
    permissionMode: "default", tools: [], mcp_servers: [], slash_commands: [], uuid: crypto.randomUUID() });
};
// What the CLI sends as it resumes a session whose background task a reload
// cut short: the task's end, and a turn it opens and closes at once.
window.__resumed = (sid) => {
  const ch = window.__chan[sid], sys = (subtype, o) =>
    io(ch, { type: "system", subtype, session_id: sid, uuid: crypto.randomUUID(), ...o });
  sys("task_notification", { task_id: "bash_9", tool_use_id: "toolu_9", status: "stopped",
    reason: "unfinished_at_resume", output_file: "",
    summary: "Background shell command didn't finish before the previous session ended" });
  sys("init", { model: "claude-fable-5", permissionMode: "default", tools: [], mcp_servers: [], slash_commands: [] });
  io(ch, { type: "result", subtype: "success", is_error: false, duration_ms: 0, duration_api_ms: 0, num_turns: 0,
    stop_reason: null, origin: { kind: "task-notification" }, session_id: sid, total_cost_usd: 0, usage: USAGE,
    permission_denials: [], uuid: crypto.randomUUID() });
};
// A permission prompt, and its withdrawal as the host cancels one.
window.__permit = (sid) => { const requestId = "q" + Math.random();
  deliver({ type: "request", channelId: window.__chan[sid], requestId,
    request: { type: "tool_permission_request", toolName: "Bash", inputs: { command: "ls", description: "List" },
      suggestions: [], toolUseId: "toolu_" + Math.random().toString(36).slice(2) } });
  return requestId; };
window.__unpermit = (requestId) => deliver({ type: "cancel_request", targetRequestId: requestId });
const MODEL = { value: "default", label: "Default", resolvedModel: "claude-fable-5",
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "launch_claude" && msg.resume) window.__chan[msg.resume] = msg.channelId;
    if (msg && msg.type === "launch_claude" && !msg.resume && window.__early) {
      const sid = crypto.randomUUID(), ch = msg.channelId;
      window.__chan[sid] = ch; window.__early.push(sid);
      setTimeout(() => io(ch, { type: "system", subtype: "commands_changed", commands: [],
        session_id: sid, uuid: crypto.randomUUID() }), 30);
    }
    if (msg && msg.type !== "request") window.__sent.push({ type: msg.type, channelId: msg.channelId, resume: msg.resume });
    if (msg && msg.type === "io_message" && msg.message && msg.message.type === "user") live(msg);
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    window.__sent.push({ type: "request:" + r.type, sessionId: r.sessionId, entryPoint: r.entryPoint,
      message: r.message, unread: r.unread });
    let resp = {};
    // A request a host still running its pre-patch code would not know.
    if (window.__unknown.includes(r.type)) resp = { type: "error", error: "Unknown request type." };
    else switch (r.type) {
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
          sessions: EMPTY ? [] : [...window.__listed.map(entry), ...window.__extra], folderKey: "k" };
        break;
      case "list_remote_sessions":
        resp = { type: "list_remote_sessions_response", sessions: [{ id: S.W, summary: TITLES.W,
          lastModified: NOW, status: "idle" }] };
        break;
      case "get_session_groups":
        resp = { type: "get_session_groups_response", groups: [] };
        break;
      case "engine_ui_state":
        resp = { available: false };
        setTimeout(() => deliver({ type: "request", channelId: msg.channelId,
          requestId: "s" + msg.requestId, request: { type: "engine_surface_state", available: false } }));
        break;
      case "get_session_request":
        resp = { type: "get_session_response", messages: msgs(r.sessionId), sessionDiffs: [] };
        break;
    }
    const answer = () => deliver({ type: "response", requestId: msg.requestId, response: resp });
    if (r.type !== "list_sessions_request") return answer();
    if (window.__slowList) setTimeout(answer, window.__slowList);
    else answer();
    const then = window.__then;
    window.__then = null;
    if (then) setTimeout(then, 150);
  },
});
</script>
<script type="module" src="/wv/index.js"></script>
</body></html>`;

// The page around the view, as VS Code's workbench frames each webview, with
// an editor's text box (off to the side) to hold the focus outside the view.
// The frame shares the page's origin so the scenario can read into it, and
// focus crosses frames alike in and out of process.
const outer = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#1f1f1f">
<textarea id="editor" style="position:fixed;left:-400px;top:0;width:200px;height:40px"></textarea>
<iframe id="view" src="/" style="position:fixed;left:0;top:0;width:100%;height:100%;border:0"></iframe>
</body></html>`;

// The sidebars of two windows at once, one above the other: VS Code gives
// the view one origin in every window, so the two share one localStorage,
// emptied here before either boots.
const two = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#1f1f1f">
<script>
localStorage.removeItem("ccup-session-cards");
[["one", "0"], ["two", "50%"]].forEach(function (p) {
  var f = document.createElement("iframe");
  f.id = p[0]; f.src = "/";
  f.style.cssText = "position:fixed;left:0;top:" + p[1] + ";width:100%;height:50%;border:0";
  document.body.appendChild(f);
});
</script>
</body></html>`;

// The store emptied by a page that runs no view, so no strip writes it back
// before the next boot.
const fresh = `<!doctype html><html><head><meta charset="utf-8"></head><body>
<script>localStorage.removeItem("ccup-session-cards");</script>
</body></html>`;

export const TYPES = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
};

const BAR = ".ccup-cards";
const LIST = ".ccup-cards-scroll";
export const CARD = ".ccup-card";
// The header's own New session button (the old look's; 2.1.339 moved the new
// look's to VS Code's title bar).
const HEAD_NEW = 'button[aria-label="New session"]';
export const INPUT = '[aria-label="Message input"]';
// The circle's colors as computed: amber (Claude Code's warning accent) for a
// session waiting on you, orange (its context gauge's used arc) for one at
// work, green (the transcript's dot for a tool call that succeeded) for a turn
// that ended unseen; and the names of the breathing keyframes, a circle's and
// a title's.
export const AMBER = "rgb(229, 165, 75)";
const RUN = "rgb(198, 97, 63)";
export const GREEN = "rgb(116, 201, 145)";
const BREATH = "ccup-card-breathe";
const TITLE_BREATH = "ccup-card-breathe-title";

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const native = readFileSync(join(dir, "index.js"), "utf8");
  // Both looks, as the patcher builds them for each layout density; the stub
  // server hands out the one /__look/<name> last picked.
  const serve = {
    line: P.sessionCardsWebview(native, "line"),
    seamless: P.sessionCardsWebview(native, "seamless"),
  };
  // The new look's, where the build ships the look, its sheet served for it.
  const hasLook = existsSync(join(dir, "newLook.css"));
  const lookJs = hasLook ? P.sessionCardsLookWebview(native, "line") : null;
  // Claude Code's attachment card (an image or file above the input box's
  // text), whose height the cards take.
  const PILL = native.match(
    /pill:"(pill_[-\w]+)",icon:"icon_[-\w]+",thumbIcon:"thumbIcon_[-\w]+"/,
  )?.[1];
  // The variable Claude Code's context gauge (the pie beside the input box's
  // menu) strokes its used arc with, whose color a working card's circle
  // takes.
  const PIE_VAR = native.match(
    /stroke:"var\((--[\w-]+)\)",strokeWidth:"1\.5",strokeLinecap:"round"\}\)\]\}\)\}var [\w$]+=\{usage:"usage_[-\w]+",pie:"pie_[-\w]+"\}/,
  )?.[1];
  let look = "line";
  const cls = (key) =>
    native.match(new RegExp(`${key}:"(${key}_[-\\w]+)"`))?.[1];
  const BODY = `.${cls("sessionBody")}`;
  const chat = cls("messagesContainer")?.slice("messagesContainer_".length);
  const BOX = `.inputContainer_${chat}`;
  const TITLE = `.${cls("titleTextInner")}`;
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
      "the patcher builds the strip into this bundle for every look",
      Object.values(serve).every(Boolean),
    )
  )
    return false;

  const server = createServer((req, res) => {
    const rel = req.url.split("?")[0];
    if (rel.startsWith("/__look/")) {
      look = rel.slice("/__look/".length);
      res.writeHead(204).end();
    } else if (rel === "/wv/index.js") {
      res
        .writeHead(200, {
          "content-type": TYPES[".js"],
          "cache-control": "no-store",
        })
        .end(look === "newLook" ? lookJs : serve[look]);
    } else if (rel === "/wv/look.css") {
      res
        .writeHead(200, {
          "content-type": TYPES[".css"],
          "cache-control": "no-store",
        })
        .end(
          readFileSync(
            join(dir, look === "newLook" ? "newLook.css" : "index.css"),
          ),
        );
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
    } else
      res
        .writeHead(200, { "content-type": "text/html" })
        .end(
          rel === "/__outer"
            ? outer
            : rel === "/__two"
              ? two
              : rel === "/__fresh"
                ? fresh
                : page,
        );
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const until = async (expr, ms = 8000) => {
    for (let t = 0; t < ms; t += 50) {
      const v = await ctx.evaluate(expr);
      if (v) return v;
      await ctx.sleep(50);
    }
    return null;
  };
  const json = async (expr) =>
    JSON.parse(await ctx.evaluate(`JSON.stringify(${expr})`));
  const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
  const box = (expr) =>
    json(
      `(function(){var e=${expr};if(!e)return null;var r=e.getBoundingClientRect();` +
        `return{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}})()`,
    );
  const cardEl = (k) => `${q(`${CARD}[data-id="${S[k]}"]`)}`;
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
  // A card into the strip's view, as you would scroll to it, then a click.
  const showCard = (k) =>
    ctx.evaluate(
      `(function(){var b=${q(LIST)},e=${cardEl(k)};if(!b||!e)return;var a=e.offsetLeft-8,z=e.offsetLeft+e.offsetWidth+8;` +
        `if(a<b.scrollLeft)b.scrollLeft=Math.max(0,a);else if(z>b.scrollLeft+b.clientWidth)b.scrollLeft=z-b.clientWidth})()`,
    );
  const clickCard = async (k) => {
    await showCard(k);
    await ctx.sleep(50);
    await click(center(await box(cardEl(k))));
  };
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
  // The cards as shown: session letter, then * for the one on screen, ! for a
  // solid amber circle (waiting on you), ^ for a hollow one (waiting on you in
  // a terminal or another window) and + for a solid green one (a turn that
  // ended unseen).
  const LETTER = Object.fromEntries(Object.entries(S).map(([k, v]) => [v, k]));
  const strip = async () =>
    (
      await json(
        `[].map.call(document.querySelectorAll(${JSON.stringify(CARD)}),function(b){var s=getComputedStyle(b.firstChild),c=s.backgroundColor;` +
          `return[b.dataset.id,b.hasAttribute("data-active"),c===${JSON.stringify(AMBER)}?"!":c===${JSON.stringify(GREEN)}?"+":` +
          `s.borderTopColor===${JSON.stringify(AMBER)}?"^":""]})`,
      )
    )
      .map(([i, a, p]) => `${LETTER[i] ?? "?"}${a ? "*" : ""}${p}`)
      .join(" ");
  // Each card's letter, then its circle: - a ring, + filled and still, ~
  // filled and breathing, ? hollow and breathing (at work in a terminal or
  // another window).
  const fills = async () =>
    (
      await json(
        `[].map.call(document.querySelectorAll(${JSON.stringify(CARD)}),function(b){var s=getComputedStyle(b.firstChild);` +
          `return[b.dataset.id,s.backgroundColor!=="rgba(0, 0, 0, 0)",s.animationName===${JSON.stringify(BREATH)}]})`,
      )
    )
      .map(
        ([i, w, br]) =>
          `${LETTER[i] ?? "?"}${w ? (br ? "~" : "+") : br ? "?" : "-"}`,
      )
      .join(" ");
  // A card's breath: its keyframes' name, timing and properties, and where
  // its cycle starts and stands.
  const breath = (k) =>
    json(
      `(function(){var d=${cardEl(k)}.firstChild,s=getComputedStyle(d),a=d.getAnimations()[0];` +
        `var kf=a?a.effect.getKeyframes():[],props={};kf.forEach(function(f){Object.keys(f).forEach(function(p){` +
        `if(["offset","computedOffset","easing","composite"].indexOf(p)<0)props[p]=1})});` +
        `return{name:s.animationName,dur:s.animationDuration,count:s.animationIterationCount,ease:s.animationTimingFunction,` +
        `props:Object.keys(props),values:kf.map(function(f){return[f.offset,f.opacity]}),start:a?a.startTime:null,` +
        `t:a?a.currentTime:null,now:document.timeline.currentTime}})()`,
    );
  const shownTitle = () => ctx.evaluate(`${q(TITLE)}?.textContent ?? null`);
  const sent = () => json("window.__sent");
  // The list reads asked for from a point on, by entry point.
  const reads = async (from) =>
    (await sent())
      .slice(from)
      .filter((m) => m.type === "request:list_sessions_request")
      .map((m) => m.entryPoint);
  const send = async (text) => {
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    await ctx.insertText(text);
    await key("Enter", "Enter", 13);
  };
  const boot = async (query = "") => {
    await ctx.navigate(base + query);
    return until(
      `!!${q(INPUT)}&&!!window.__ccupSessionCards&&document.querySelectorAll(${JSON.stringify(CARD)}).length>=4`,
    );
  };
  // The cards' scroller as laid out: its width, whether it scrolls, the label
  // font and the card chrome around a label (padding, circle, gap), and each
  // card's width, whole title and label text.
  const layout = () =>
    json(
      `(function(){var b=${q(LIST)},cs=[].slice.call(b.querySelectorAll(${JSON.stringify(CARD)})),` +
        `W=b.getBoundingClientRect().width;` +
        `var byId={};window.__ccupSessionCards.rows.forEach(function(r){byId[r.id]=r.title});` +
        `var l0=cs[0].lastChild,s=getComputedStyle(l0);` +
        `var br=b.getBoundingClientRect();` +
        `return{W:W,vis:W,sl:b.scrollLeft,scroll:b.scrollWidth>b.clientWidth+1,size:s.fontSize,` +
        `font:s.fontStyle+" "+s.fontWeight+" "+s.fontSize+" "+s.fontFamily,` +
        `chrome:cs[0].getBoundingClientRect().width-l0.getBoundingClientRect().width,` +
        `cards:cs.map(function(c){var r=c.getBoundingClientRect(),p=parseFloat(getComputedStyle(c.lastChild).paddingRight);return{w:r.width-p,pad:p,` +
        `l:r.left-br.left+b.scrollLeft,r:r.right-br.left+b.scrollLeft,title:byId[c.dataset.id],text:c.lastChild.textContent,` +
        `cut:c.lastChild.scrollWidth>c.lastChild.clientWidth+0.5,te:getComputedStyle(c.lastChild).textOverflow}})}})()`,
    );
  // The share rule: K whole cards in view, one more for every 300px of the
  // strip's width, each an equal share of it; at any scroll the
  // cards rest on a card boundary and the card after the last whole one
  // starts at the edge. Every label carries its whole title, the browser
  // cutting it.
  const CARD_MAX = 300;
  const sharesOk = (L) => {
    const K = Math.max(1, Math.ceil(L.vis / CARD_MAX));
    const per = L.vis / K;
    const first = Math.round(L.sl / per);
    const next = L.cards[first + K];
    const ok =
      L.cards.every((c) => Math.abs(c.r - c.l - per) < 0.6) &&
      Math.abs(L.sl - first * per) < 0.6 &&
      (!next || Math.abs(next.l - (L.sl + L.vis)) < 0.6) &&
      L.cards.every((c) => c.text === c.title);
    return { ok, K, per: +per.toFixed(2), first, n: L.cards.length };
  };
  // The band's own corner radii, top left, bottom left, top right, bottom
  // right.
  const bandCorners = () =>
    json(
      `(function(){var s=getComputedStyle(${q(LIST)});return[s.borderTopLeftRadius,s.borderBottomLeftRadius,` +
        `s.borderTopRightRadius,s.borderBottomRightRadius].join(" ")})()`,
    );
  const SQUARE = "0px 0px 0px 0px";
  // Where each card shows, from the scroller's left edge, a slide's
  // transform included, and the cards' order.
  const spots = () =>
    json(
      `(function(){var L=${q(LIST)}.getBoundingClientRect(),o={};[].forEach.call(document.querySelectorAll(${JSON.stringify(CARD)}),` +
        `function(b){o[b.dataset.id]=b.getBoundingClientRect().left-L.left});return o})()`,
    );
  const ids = () =>
    json(
      `[].map.call(document.querySelectorAll(${JSON.stringify(CARD)}),function(b){return b.dataset.id})`,
    );
  // The slides the strip starts from here on are held at their start; then
  // each card's place there, whether it goes over the others (its flag,
  // stacking and fill) and its first frame, and once they land, each card's
  // place and whether any still goes over the others.
  const holdSlides = () =>
    ctx.evaluate(`window.__hold=true;window.__flights.length=0;true`);
  const landSlides = async () => {
    const start = await json(
      `(function(){var L=${q(LIST)}.getBoundingClientRect();return window.__flights.map(function(f){` +
        `var b=document.querySelector(${JSON.stringify(CARD)}+'[data-id="'+f.id+'"]'),s=getComputedStyle(b);` +
        `return{id:f.id,x:b.getBoundingClientRect().left-L.left,over:b.hasAttribute("data-flying"),z:s.zIndex,` +
        `bg:s.backgroundColor,from:f.frames[0].transform||"opacity "+f.frames[0].opacity}})})()`,
    );
    await ctx.evaluate(
      `window.__flights.forEach(function(f){f.a.finish()});window.__hold=false;true`,
    );
    await ctx.sleep(50);
    return {
      start,
      end: await spots(),
      over: await ctx.evaluate(`!!document.querySelector("[data-flying]")`),
    };
  };
  // Whether a card stayed out of view on one side the whole way, from x0 to
  // x1 in a scroller W wide, cards w wide.
  const offSide = (x0, x1, w, W) =>
    Math.max(x0, x1) + w <= 0.5 || Math.min(x0, x1) >= W - 0.5;
  // A wheel played in the page at exact intervals (each a step of the given
  // deltas, synthetic events reaching the strip's listener as real ones do),
  // from the strip's start, and the scroller's offset at every frame.
  const wheelRun = async (deltas, gap) =>
    (
      await ctx.cdp("Runtime.evaluate", {
        awaitPromise: true,
        returnByValue: true,
        expression:
          `new Promise(function(done){var L=${q(LIST)},D=${JSON.stringify(deltas)},rec=[],wh=[],i=0,stop=0;L.scrollLeft=0;` +
          `setTimeout(function(){(function f(t){rec.push([t,L.scrollLeft]);if(!stop)requestAnimationFrame(f)})(performance.now());` +
          `(function tick(){L.dispatchEvent(new WheelEvent("wheel",{deltaY:D[i],deltaMode:0,bubbles:true,cancelable:true}));` +
          `wh.push([performance.now(),L.scrollLeft]);i++;if(i<D.length)setTimeout(tick,${gap});` +
          `else setTimeout(function(){stop=1;done({rec:rec,wh:wh})},900)})()},300)})`,
      })
    ).result.value;
  // A run's last step (when, and the offset it left), where the strip came
  // to rest and how long after that step, the first frame after it that
  // moved, and the furthest it went.
  const wheelSum = (r) => {
    const [last, atLast] = r.wh[r.wh.length - 1];
    const end = r.rec[r.rec.length - 1][1];
    let i = r.rec.length - 1;
    while (i > 0 && Math.abs(r.rec[i - 1][1] - end) < 0.01) i--;
    const moved = r.rec.find(
      ([t, v]) => t > last && Math.abs(v - atLast) > 0.01,
    );
    return {
      atLast: +atLast.toFixed(1),
      end: +end.toFixed(1),
      rest: Math.round(r.rec[i][0] - last),
      glide: moved ? Math.round(moved[0] - last) : null,
      max: +Math.max(...r.rec.map(([, v]) => v)).toFixed(1),
    };
  };
  // A notch of a smoothed wheel: n steps easing out, total px in all.
  const notch = (total, n) => {
    const w = Array.from({ length: n }, (_, i) => (1 - i / n) ** 2);
    const s = w.reduce((a, b) => a + b, 0);
    return w.map((x) => (x * total) / s);
  };

  try {
    // Mount and geometry.
    check("boot: the sidebar shows the strip", !!(await boot()));
    await ctx.sleep(300);
    const g = await json(
      `(function(){var b=${q(BAR)},f=${q(BOX)} && ${q(BOX)}.querySelector("fieldset"),c=b.querySelectorAll(${JSON.stringify(CARD)});` +
        `var rb=b.getBoundingClientRect(),rf=f.getBoundingClientRect(),c0=c[0].getBoundingClientRect();` +
        `var L=${q(LIST)},rl=L.getBoundingClientRect();` +
        `return{last:b.parentNode.matches(${JSON.stringify(BODY)})&&!b.nextSibling,h:rb.height,ch:c0.height,top:c0.top-rb.top,gap:rb.top-rf.bottom,` +
        `edge:innerHeight-rb.bottom,left:rb.left,right:innerWidth-rb.right,first:c0.left-rl.left+L.scrollLeft,` +
        `band:[rl.left-rb.left,rb.right-rl.right,rl.height],only:b.children.length===1&&L.parentNode===b,buttons:b.querySelectorAll("button:not(.ccup-card)").length,` +
        `size:getComputedStyle(c[0].lastChild).fontSize,marked:b.parentNode.hasAttribute("data-ccup-cards"),n:c.length}})()`,
    );
    check(
      "mount: last child of the session body, marked on it",
      g.last && g.marked,
      JSON.stringify(g),
    );
    check(
      "mount: across the whole width on the bottom edge, the input box 8px above",
      Math.abs(g.left) < 0.6 &&
        Math.abs(g.right) < 0.6 &&
        Math.abs(g.edge) < 0.6 &&
        Math.abs(g.gap - 8) < 0.6,
    );
    check(
      "mount: cards an attachment card's height at the stub's 13px chat font, in the editor tab's text size, over the 1px scroll line",
      g.ch === 24 && Math.abs(g.top) < 0.6 && g.h === 25 && g.size === "13px",
    );
    check(
      "mount: the band of cards spans the strip end to end, no button beside it, the first card at its left end",
      g.only &&
        g.buttons === 0 &&
        Math.abs(g.band[0]) < 0.6 &&
        Math.abs(g.band[1]) < 0.6 &&
        g.band[2] === 25 &&
        Math.abs(g.first) < 0.6,
      JSON.stringify(g),
    );
    // Height: a card is as tall as Claude Code's own attachment card, a probe
    // of its class measured beside the strip, at the stub's chat font size
    // and at the user's larger one.
    const tall = async (px) => {
      await ctx.evaluate(
        px
          ? `document.documentElement.style.setProperty("--vscode-chat-font-size","${px}px")`
          : `document.documentElement.style.removeProperty("--vscode-chat-font-size")`,
      );
      await ctx.sleep(100);
      return json(
        `(function(){var p=document.createElement("div");p.className=${JSON.stringify(PILL)};document.body.appendChild(p);` +
          `var ph=p.getBoundingClientRect().height;p.remove();var b=${q(BAR)}.getBoundingClientRect(),c=${q(CARD)}.getBoundingClientRect();` +
          `return{pill:ph,card:c.height,bar:b.height,gap:b.top-${q(BOX)}.querySelector("fieldset").getBoundingClientRect().bottom}})()`,
      );
    };
    const t13 = await tall(0);
    const t15 = await tall(15.25);
    await tall(0);
    check(
      "height: a card is as tall as Claude Code's attachment card at either chat font size, the strip that and its scroll line",
      !!PILL &&
        t13.pill === 24 &&
        t13.card === t13.pill &&
        t13.bar === 25 &&
        Math.abs(t15.pill - 26.25) < 0.01 &&
        t15.card === t15.pill &&
        Math.abs(t15.bar - (t15.pill + 1)) < 0.01 &&
        Math.abs(t15.gap - 8) < 0.6,
      JSON.stringify({ PILL, t13, t15 }),
    );
    const L0 = await layout();
    const sh0 = sharesOk(L0);
    check(
      "shares: at 420px two whole cards in view, each half the strip, the next starting at its edge",
      sh0.ok && sh0.K === 2,
      JSON.stringify(sh0),
    );
    check(
      "titles: each label carries its whole title, the browser cutting a long one with an ellipsis",
      L0.cards.every((x) => x.text === x.title && x.te === "ellipsis") &&
        L0.cards.some((x) => x.cut) &&
        L0.cards.some((x) => !x.cut),
      JSON.stringify(L0.cards.map((x) => [x.text, x.cut])),
    );

    // Order: A by its prompt 150 minutes ago, the rest by activity; no Web.
    const s0 = await strip();
    check(
      "order: by your last message, the booted session by its prompt",
      s0 === "B C A* D E F",
      s0,
    );
    check("active: the session on screen is marked", s0.includes("A*"));
    const wide = await json(
      `(function(){var s=window.__ccupSessionCards.rows.map(function(r){return r.id});return s})()`,
    );
    check(
      "order: the full model places A by its prompt, no archived or Web session",
      wide.map((i) => LETTER[i]).join(" ") === "B C A D E F",
      wide.map((i) => LETTER[i]).join(" "),
    );

    // At boot nothing runs, so every circle is a ring, the one on screen's
    // included.
    const w0 = await fills();
    check(
      "at work: at boot no session runs, so every circle is a ring",
      w0 === "B- C- A- D- E- F-",
      w0,
    );

    // Pending from the host's feed: B awaits input in a tab, D and A unread.
    // E runs in a surface the feed reports, first seen running there, so it
    // keeps its place. A feed before it says nothing is unread, so A's mark
    // comes while A is on screen, and not as the view comes up, where it tells
    // of a finished turn (see session-cards-mark.mjs).
    await ctx.evaluate(
      `window.__push({type:"session_states_update",sessions:[],activeSessionId:"${S.A}",openSessionIds:[],unreadSessionKeys:[]})`,
    );
    await ctx.evaluate(
      `window.__push({type:"session_states_update",sessions:[{sessionId:"${S.A}",state:"idle",title:"x"},` +
        `{sessionId:"${S.B}",state:"waiting_input",title:"${TITLES.B}"},{sessionId:"${S.E}",state:"running",title:"${TITLES.E}"}],` +
        `activeSessionId:"${S.A}",openSessionIds:["${S.B}","${S.C}"],unreadSessionKeys:["${S.D}","${S.A}"]})`,
    );
    await ctx.sleep(200);
    const s1 = await strip();
    check(
      "pending: awaiting input marks the card amber and unread green, never the session on screen",
      s1 === "B! C A* D+ E F",
      s1,
    );
    const re = await json(
      `(function(){var b=${cardEl("E")},d=b.firstChild,s=getComputedStyle(d),c=getComputedStyle(b);` +
        `return{bg:s.backgroundColor,edge:s.borderTopColor,w:s.width,mask:s.maskImage,ink:c.color,aria:b.getAttribute("aria-label")}})()`,
    );
    // A card's edge: how wide, its color, what it encloses, and the label.
    const edge = (k) =>
      json(
        `(function(){var b=${cardEl(k)},s=getComputedStyle(b.firstChild);` +
          `return[s.borderTopWidth,s.borderTopColor,s.backgroundColor,b.getAttribute("aria-label").split(" \u2014 ")[1]||""]})()`,
      );
    // A color as the live stylesheet resolves a variable, on a probe.
    const resolve = (v) =>
      ctx.evaluate(
        `(function(){var d=document.createElement("span");d.style.color="var(${v})";` +
          `document.body.appendChild(d);var c=getComputedStyle(d).color;d.remove();return c})()`,
      );
    const pie = PIE_VAR ? await resolve(PIE_VAR) : null;
    const warn = await resolve("--app-warning-accent");
    check(
      "circle: a plain dot in the orange of Claude Code's context gauge while the session is at work, its label saying so",
      !!pie &&
        re.bg === pie &&
        re.edge === pie &&
        pie === RUN &&
        re.w === "8px" &&
        re.mask === "none" &&
        re.ink === "rgb(157, 157, 157)" &&
        re.aria === `${TITLES.E} — running`,
      JSON.stringify({ re, PIE_VAR, pie }),
    );
    // Circles: C idle, A on screen and idle, B waiting on you mid-turn, D
    // unread.
    const ring = (k) =>
      json(
        `(function(){var b=${cardEl(k)},d=b.firstChild,s=getComputedStyle(d),c=getComputedStyle(b);` +
          `return{w:s.width,bg:s.backgroundColor,edge:s.borderTopColor,halo:s.boxShadow,ink:c.color,first:d.className}})()`,
      );
    const [rc, ra, rb, rd] = [
      await ring("C"),
      await ring("A"),
      await ring("B"),
      await ring("D"),
    ];
    check(
      "circle: a hollow ring in the card's grey while the session is not at work",
      rc.first === "ccup-card-dot" &&
        rc.w === "8px" &&
        rc.bg === "rgba(0, 0, 0, 0)" &&
        rc.edge === rc.ink &&
        rc.ink === "rgb(157, 157, 157)",
      JSON.stringify(rc),
    );
    // The input box's text color, which the stub sets apart from both the
    // other cards' grey and the editor tab's white.
    const composer = await ctx.evaluate(
      `(function(){var d=document.createElement("span");d.style.color="var(--app-input-foreground)";` +
        `document.body.appendChild(d);var c=getComputedStyle(d).color;d.remove();return c})()`,
    );
    check(
      "active: the session on screen in the input box's text color, a ring in it while idle",
      ra.bg === "rgba(0, 0, 0, 0)" &&
        ra.edge === ra.ink &&
        ra.ink === composer &&
        ra.ink === "rgb(204, 204, 204)" &&
        ra.ink !== rc.ink,
      JSON.stringify({ ra, composer }),
    );
    // A card's title as it breathes, or not: its animation's name, timing
    // and opacity keyframes, and where its cycle starts.
    const title = (k) =>
      json(
        `(function(){var l=${cardEl(k)}.lastChild,s=getComputedStyle(l),a=l.getAnimations()[0];` +
          `return{name:s.animationName,dur:s.animationDuration,ease:s.animationTimingFunction,start:a?a.startTime:null,` +
          `values:a?a.effect.getKeyframes().map(function(f){return[f.offset,f.opacity]}):[]}})()`,
      );
    const [tb, tc, td, te] = [
      await title("B"),
      await title("C"),
      await title("D"),
      await title("E"),
    ];
    const [db, de] = [await breath("B"), await breath("E")];
    check(
      "circle: solid amber, Claude Code's warning accent, still, under a title breathing in the circle's time down to .55 while a turn waits on you",
      rb.bg === warn &&
        rb.edge === warn &&
        rb.halo === "none" &&
        warn === AMBER &&
        db.name === "none" &&
        tb.name === TITLE_BREATH &&
        tb.dur === de.dur &&
        tb.ease === de.ease &&
        JSON.stringify(tb.values) === '[[0,"1"],[0.5,"0.55"],[1,"1"]]' &&
        tb.start === 0 &&
        [tc, td, te].every((t) => t.name === "none"),
      JSON.stringify({
        rb,
        warn,
        db: db.name,
        tb,
        others: [tc.name, td.name, te.name],
      }),
    );
    check(
      "circle: solid green for a finished turn unseen",
      rd.bg === GREEN && rd.edge === GREEN,
      JSON.stringify(rd),
    );
    // The breath: E works with nothing asked of you, so its circle breathes
    // on its opacity alone, counted from the document's start, in the time
    // the native running label of a Focus view fold row ("Thinking…") takes:
    // its timing and keyframe offsets are read off a probe carrying that
    // label's class, so a native retune fails here. The dot dips deeper than
    // the label, to .4. Idle, waiting, and finished circles hold still.
    const bE = await breath("E");
    const label = await json(
      `(function(){var p=document.createElement("label");p.className=${JSON.stringify(cls("runningLabel"))};` +
        `document.body.appendChild(p);var s=getComputedStyle(p),a=p.getAnimations()[0],kf=a?a.effect.getKeyframes():[];` +
        `var r={dur:s.animationDuration,count:s.animationIterationCount,ease:s.animationTimingFunction,` +
        `values:kf.map(function(f){return[f.offset,f.opacity]})};p.remove();return r})()`,
    );
    const offsets = (v) => JSON.stringify(v.map((x) => x[0]));
    check(
      "breath: a working session's circle breathes in the native Thinking label's time, down to .4, on its opacity alone, from the document's start",
      bE.name === BREATH &&
        bE.dur === label.dur &&
        bE.count === label.count &&
        bE.ease === label.ease &&
        offsets(bE.values) === offsets(label.values) &&
        JSON.stringify(bE.values) === '[[0,"1"],[0.5,"0.4"],[1,"1"]]' &&
        bE.props.join() === "opacity" &&
        bE.start === 0,
      JSON.stringify({ circle: bE, label }),
    );
    const still = [];
    for (const k of ["A", "B", "C", "D"]) still.push((await breath(k)).name);
    check(
      "breath: idle, waiting and finished circles hold still",
      still.every((n) => n === "none"),
      still.join(),
    );
    // Seamless, on the screen's pixels: around the card on screen (A) and in
    // the strip beside it.
    const colorsAt = async (pts) => {
      const shot = await ctx.cdp("Page.captureScreenshot", { format: "png" });
      const r = await ctx.cdp("Runtime.evaluate", {
        awaitPromise: true,
        returnByValue: true,
        expression:
          `new Promise(function(res){var im=new Image();im.onload=function(){var c=document.createElement("canvas");` +
          `c.width=im.width;c.height=im.height;var g=c.getContext("2d");g.drawImage(im,0,0);var k=im.width/innerWidth;` +
          `res(${JSON.stringify(pts)}.map(function(p){var d=g.getImageData(Math.floor(p[0]*k),Math.floor(p[1]*k),1,1).data;` +
          `return "rgb("+d[0]+", "+d[1]+", "+d[2]+")"}))};im.src="data:image/png;base64,${shot.data}"})`,
      });
      return r.result.value;
    };
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 5,
      y: 5,
    });
    await ctx.sleep(150);
    const a = await box(cardEl("A"));
    const cIdle = await box(cardEl("C"));
    // A, brought into view at boot, ends at the strip's right end, which is
    // the view's: C and A in view, the band square at both of its ends.
    const lb = await box(q(LIST));
    const vw = await ctx.evaluate("innerWidth");
    const ends0 = await bandCorners();
    // The cards' corners and shoulders take the input box's 8px radius; C,
    // first in view, keeps all its corners.
    const radii = await json(
      `(function(){var r=function(e,k){return getComputedStyle(e)[k]};var A=${cardEl("A")},C=${cardEl("C")};` +
        `return{token:getComputedStyle(A).getPropertyValue("--corner-radius-large").trim(),active:r(A,"borderBottomLeftRadius"),` +
        `activeTop:r(A,"borderTopLeftRadius"),shoulder:getComputedStyle(A,"::before").width,idle:r(C,"borderTopRightRadius"),` +
        `idleEdge:r(C,"borderTopLeftRadius")+" "+r(C,"borderBottomLeftRadius")}})()`,
    );
    const [above, joined, shoulder, beside, cornerOut, cornerIn, foot, bandTL] =
      await colorsAt([
        [a.x + a.w / 2, a.y - 3],
        [a.x + a.w / 2, a.y + 0.5],
        [a.x - 1, a.y + 0.5],
        [a.x - 1, a.y + 6.5],
        [a.x + 0.5, a.b - 0.5],
        [a.x + 8, a.b - 1.5],
        [cIdle.x + cIdle.w / 2, cIdle.b + 0.5],
        [lb.x + 0.5, lb.y + 0.5],
      ]);
    const CHAT = "rgb(24, 24, 24)";
    const STRIP = "rgb(43, 43, 43)";
    // Above the card, in the gap below the input box, lies the foot of Claude
    // Code's own fade over the transcript (messageGradient, a gradient to the
    // chat's color). Once the transcript scroller sits on a compositing layer
    // of its own, as the wheel reversal fix's overscroll-behavior puts it
    // (will-change does the same), the fade is drawn on a layer of its own
    // too, and its dithering leaves the chat's color a level off there (23 to
    // 25 where it reads a flat 24 without that rule), which no eye can tell.
    // So that pixel only has to be the chat's color within 2 levels, which
    // the strip's 43 or the input box's border is not.
    const nearChat = (c) => {
      const want = CHAT.match(/\d+/g).map(Number);
      const got = (c.match(/\d+/g) || []).map(Number);
      return (
        got.length === 3 && got.every((v, i) => Math.abs(v - want[i]) <= 2)
      );
    };
    check(
      "seamless: the card on screen is the chat's background, joined to the chat above",
      nearChat(above) && joined === CHAT,
      JSON.stringify({ above, joined }),
    );
    // Below the cards the strip gives way to the scroll line (its base or
    // its mark, checked below).
    check(
      "seamless: the strip curves into it at the top, its bottom corners are rounded, the scroll line below the cards",
      shoulder === CHAT &&
        beside === STRIP &&
        cornerOut === STRIP &&
        cornerIn === CHAT &&
        (foot === CHAT || foot === RUN),
      JSON.stringify({ shoulder, beside, cornerOut, cornerIn, foot }),
    );
    // The side bar's own radius, which the new look's cards take, leaves
    // these at the input box's.
    const oldKeeps = await ctx.evaluate(
      `(function(){var s=document.documentElement.style;s.setProperty("--vscode-secondarySideBar-cornerRadius","5px");` +
        `var r=getComputedStyle(${cardEl("A")}).borderBottomLeftRadius;s.removeProperty("--vscode-secondarySideBar-cornerRadius");return r})()`,
    );
    check(
      "seamless: the cards' corners and shoulders match the input box's 8px, whatever radius VS Code gives the side bar",
      radii.token === "8px" &&
        radii.active === "8px" &&
        radii.activeTop === "0px" &&
        radii.shoulder === "8px" &&
        radii.idle === "8px" &&
        radii.idleEdge === "8px 8px" &&
        oldKeeps === "8px",
      JSON.stringify({ radii, oldKeeps }),
    );
    check(
      "edges: the band's ends are square, the strip itself in its corner",
      ends0 === SQUARE && bandTL === STRIP,
      JSON.stringify({ ends0, bandTL }),
    );
    check(
      "seamless: at the strip's right end the card on screen reaches the view's edge",
      Math.abs(a.r - lb.r) < 0.6 &&
        Math.abs(lb.r - vw) < 0.6 &&
        Math.abs(lb.x) < 0.6,
      JSON.stringify({ ar: a.r, lb, vw }),
    );

    // Line: under the cards, the band's last pixel row is the scroll line,
    // in the chat's background, with a mark in Claude Code's clay (the
    // working circle's orange) over the part of the strip in view, as a
    // scrollbar's thumb: as wide a share of the line as the cards in view
    // are of all of them, as far along it as the scroll is along the strip.
    // Read on the screen's pixels: just inside each end of the mark, just
    // outside each where the line goes on, and in the cards' row above the
    // mark's middle, which is no part of it.
    const markSpan = () =>
      json(
        `(function(){var L=${q(LIST)},b=L.getBoundingClientRect(),B=${q(BAR)}.getBoundingClientRect();` +
          `var all=L.scrollWidth,seen=L.clientWidth,k=all>seen+0.5?seen/all:0,at=L.scrollLeft/all;` +
          `return{x:b.left,w:b.width,y:B.bottom-0.5,k:k,l:b.left+at*b.width,r:b.left+(at+k)*b.width,` +
          `n:L.children.length,per:parseFloat(L.style.getPropertyValue("--ccup-card-w"))}})()`,
      );
    const lineAt = async () => {
      const m = await markSpan();
      const [inL, inR, outL, outR, row] = await colorsAt([
        [m.l + 1.5, m.y],
        [m.r - 1.5, m.y],
        [m.l - 1.5, m.y],
        [m.r + 1.5, m.y],
        [(m.l + m.r) / 2, m.y - 1],
      ]);
      return {
        m,
        inL,
        inR,
        outL: m.l - 1.5 > m.x + 0.5 ? outL : null,
        outR: m.r + 1.5 < m.x + m.w - 0.5 ? outR : null,
        row,
      };
    };
    const lineOk = (c) =>
      c.m.k > 0 &&
      c.inL === RUN &&
      c.inR === RUN &&
      (c.outL === null || c.outL === CHAT) &&
      (c.outR === null || c.outR === CHAT) &&
      c.row !== RUN;
    const scrollTo = async (expr) => {
      await ctx.evaluate(
        `(function(){var L=${q(LIST)};L.scrollLeft=${expr};return true})()`,
      );
      await ctx.sleep(150);
    };
    const lineS0 = await ctx.evaluate(`${q(LIST)}.scrollLeft`);
    const lnBoot = await lineAt();
    await scrollTo("0");
    const lnStart = await lineAt();
    await scrollTo(`parseFloat(L.style.getPropertyValue("--ccup-card-w"))`);
    const lnNext = await lineAt();
    await scrollTo("L.scrollWidth");
    const lnEnd = await lineAt();
    await scrollTo(String(lineS0));
    // In view, K whole cards of n, each per wide: the mark is K/n of the
    // line, starting at its left end at the strip's start, a card's scroll
    // moving it 1/n of the line, and at the strip's end it ends at the
    // line's.
    const K = Math.round(lnStart.m.w / lnStart.m.per);
    const nearPx = (v, want) => Math.abs(v - want) < 0.6;
    check(
      "line: under the cards a 1px line in the chat's background, a clay mark on it over the part of the strip in view",
      lineOk(lnBoot) && lineOk(lnStart) && lineOk(lnNext) && lineOk(lnEnd),
      JSON.stringify({ lnBoot, lnStart }),
    );
    check(
      "line: the mark is the share of cards in view, follows the scroll a card's share per card, and ends at the line's end at the strip's",
      K === 2 &&
        nearPx(lnStart.m.l, lnStart.m.x) &&
        nearPx(lnStart.m.r - lnStart.m.l, (lnStart.m.w * K) / lnStart.m.n) &&
        nearPx(lnNext.m.l - lnStart.m.l, lnStart.m.w / lnStart.m.n) &&
        nearPx(lnEnd.m.r, lnEnd.m.x + lnEnd.m.w) &&
        nearPx(
          lnBoot.m.l,
          lnBoot.m.x + (lineS0 / lnBoot.m.per) * (lnBoot.m.w / lnBoot.m.n),
        ),
      JSON.stringify({
        K,
        lineS0,
        start: lnStart.m,
        next: lnNext.m,
        end: lnEnd.m,
      }),
    );
    // A view wide enough for every card (one more in view for every 300px)
    // leaves the line with no mark at all.
    await ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width: 1900,
      height: 700,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await ctx.sleep(300);
    const lineWide = await markSpan();
    const lineWideRow = await colorsAt(
      [0.02, 0.25, 0.5, 0.75, 0.98].map((f) => [
        lineWide.x + f * lineWide.w,
        lineWide.y,
      ]),
    );
    await ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width: 420,
      height: 700,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await ctx.sleep(300);
    await scrollTo(String(lineS0));
    check(
      "line: with every card in view, the line shows no mark",
      lineWide.k === 0 && lineWideRow.every((c) => c === CHAT),
      JSON.stringify({ lineWide, lineWideRow }),
    );
    // The tip is the full title, above the card, though the card's own label
    // cuts it; the label read out to assistive tech names the reason too.
    await showCard("B");
    await ctx.sleep(50);
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      ...center(await box(cardEl("B"))),
    });
    const tip = await until(
      `(function(){var t=[].find.call(document.querySelectorAll(".ccup-hover-tip"),function(e){return e.style.display==="block"});` +
        `return t&&t.textContent})()`,
      1500,
    );
    const tipBox = await box(
      `[].find.call(document.querySelectorAll(".ccup-hover-tip"),function(e){return e.style.display==="block"})`,
    );
    const bBox = await box(cardEl("B"));
    const bLabel = await json(
      `(function(){var b=${cardEl("B")},l=b.lastChild;return{text:l.textContent,cut:l.scrollWidth>l.clientWidth+0.5,aria:b.getAttribute("aria-label")}})()`,
    );
    check(
      "tip: the full title alone, above the card, where the card's label cuts it",
      tip === TITLES.B &&
        bLabel.text === TITLES.B &&
        bLabel.cut &&
        !!tipBox &&
        tipBox.b <= bBox.y,
      JSON.stringify({ tip, label: bLabel.text, cut: bLabel.cut }),
    );
    check(
      "pending: the label read out to assistive tech still names the reason",
      bLabel.aria === `${TITLES.B} — awaiting input (open in a tab)`,
      bLabel.aria,
    );
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 5,
      y: 5,
    });
    await ctx.sleep(100);
    const tipGone = await ctx.evaluate(
      `![].some.call(document.querySelectorAll(".ccup-hover-tip"),function(e){return e.style.display==="block"})`,
    );
    check("pending: the tip goes when the pointer leaves", tipGone);
    // The host clears the unread mark of the session a visible view shows,
    // as it would here for A.
    await ctx.evaluate(
      `window.__push({type:"session_states_update",sessions:[{sessionId:"${S.A}",state:"idle",title:"x"},` +
        `{sessionId:"${S.B}",state:"waiting_input",title:"${TITLES.B}"}],activeSessionId:"${S.A}",` +
        `openSessionIds:["${S.B}","${S.C}"],unreadSessionKeys:["${S.D}"]})`,
    );
    await ctx.sleep(100);

    // Edges, here with B and C in view, the card on screen out of it.
    const away = async () => {
      await ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: 5,
        y: 5,
      });
      await ctx.sleep(150);
    };
    const lb1 = await box(q(LIST));
    const [bandTopR] = await colorsAt([[lb1.r - 3, lb1.y + 3]]);
    // A sits just past the right end, so its left shoulder would reach into
    // C's corner there; out of view, it draws none.
    const awayA = await ctx.evaluate(
      `${cardEl("A")}.hasAttribute("data-away")&&getComputedStyle(${cardEl("A")},"::before").display==="none"`,
    );
    check(
      "edges: the card on screen, just out of view, reaches no shoulder into the end card",
      awayA && bandTopR === STRIP,
      JSON.stringify({ awayA, bandTopR }),
    );
    // Hovered, B (at the left end) and C (at the right) keep the corners
    // every card has, the strip showing in their outer ones as in their
    // inner ones.
    const hoverEdge = async (k, outer, inner) => {
      const b = await box(cardEl(k));
      await ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        ...center(b),
      });
      await ctx.sleep(100);
      const [ref, top, bottom, in1] = await colorsAt([
        [outer(b) + (outer(b) < b.x + 1 ? 3 : -3), b.y + b.h / 2],
        [outer(b), b.y + 0.5],
        [outer(b), b.b - 0.5],
        [inner(b), b.y + 0.5],
      ]);
      await away();
      return { ref, top, bottom, in1 };
    };
    const edgeB = await hoverEdge(
      "B",
      (b) => b.x + 0.5,
      (b) => b.r - 0.5,
    );
    const edgeC = await hoverEdge(
      "C",
      (b) => b.r - 0.5,
      (b) => b.x + 0.5,
    );
    check(
      "edges: a hovered card at either end keeps its rounded corners, the strip in its outer ones",
      [edgeB, edgeC].every(
        (e) =>
          e.ref !== STRIP &&
          e.ref !== CHAT &&
          e.top === STRIP &&
          e.bottom === STRIP &&
          e.in1 === STRIP,
      ),
      JSON.stringify({ edgeB, edgeC }),
    );
    // Mid-scroll, half a card in, both ends cut through a card (C on the
    // left, D on the right, A whole between them), and the band stays square
    // there, as at rest.
    const midAt = async (sl) => {
      await ctx.evaluate(`${q(LIST)}.scrollLeft=${sl}`);
      await ctx.sleep(150);
      const L = await box(q(LIST));
      const [tl, tr] = await colorsAt([
        [L.x + 0.5, L.y + 0.5],
        [L.r - 0.5, L.y + 0.5],
      ]);
      return { ends: await bandCorners(), tl, tr };
    };
    const perMid = await ctx.evaluate(
      `parseFloat(${q(LIST)}.style.getPropertyValue("--ccup-card-w"))`,
    );
    const mid = await midAt(perMid * 1.5);
    const atRest = await midAt(0);
    check(
      "edges: mid-scroll as at rest the band's ends stay square, the strip in their corners",
      mid.ends === SQUARE &&
        atRest.ends === SQUARE &&
        [mid.tl, mid.tr, atRest.tl, atRest.tr].every((c) => c === STRIP),
      JSON.stringify({ perMid, mid, atRest }),
    );
    // A new session, from the header's own button (the strip has none).
    const newSession = () =>
      ctx.evaluate(
        `(function(){var b=${q(HEAD_NEW)};if(b)b.click();return!!b})()`,
      );
    const backToA = async () => {
      await clickCard("A");
      await until(
        `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES.A)}`,
      );
      await ctx.sleep(200);
    };

    // A new session's card arrives once the session starts (its first
    // prompt sent), first and on screen: it slides in from just before the
    // card that was first, pushing the others right, side by side, each
    // from where it showed (here with the strip scrolled two cards in, so
    // the reveal of the new card rides the same slide). Its turn ends
    // there, then A is back on screen.
    await newSession();
    await until(
      `!window.__ccupSessionCards.rows.some(function(r){return r.active})&&!!${q(INPUT)}`,
    );
    await ctx.sleep(300);
    await ctx.evaluate(
      `${q(LIST)}.scrollLeft=2*parseFloat(${q(LIST)}.style.getPropertyValue("--ccup-card-w"))`,
    );
    await ctx.sleep(100);
    const pre3 = await spots();
    const order3 = await ids();
    const W3 = (await box(q(LIST))).w;
    await holdSlides();
    await send("Start something new.");
    const born = await until(
      `window.__minted.length===1&&!!document.querySelector(${JSON.stringify(CARD)}+'[data-id="'+window.__minted[0]+'"]')`,
      5000,
    );
    const N = await ctx.evaluate(`window.__minted[0]`);
    LETTER[N] = "N";
    await until(
      `window.__flights.some(function(f){return f.id===window.__minted[0]})`,
      3000,
    );
    const push = await landSlides();
    const after3 = await ids();
    const s3n = await strip();
    const per3 = await ctx.evaluate(
      `parseFloat(${q(LIST)}.style.getPropertyValue("--ccup-card-w"))`,
    );
    const pN = push.start.find((f) => f.id === N);
    const pOld = push.start.filter((f) => f.id !== N);
    const dx3 = pOld.map((f) => push.end[f.id] - f.x);
    check(
      "slide: a new session's card arrives first and on screen once it starts, sliding in from just before the card that was first",
      !!born &&
        after3[0] === N &&
        s3n.startsWith("N*") &&
        !!pN &&
        pN.from.startsWith("translateX(") &&
        Math.abs(pN.x - (pre3[order3[0]] - per3)) < 1 &&
        Math.abs(push.end[N]) < 1,
      JSON.stringify({ s3n, pN, pre: pre3[order3[0]], per3, end: push.end[N] }),
    );
    check(
      "slide: it pushes the others right, side by side with it, each from where it showed, the rest staying put",
      pOld.length > 0 &&
        pOld.every((f) => Math.abs(f.x - pre3[f.id]) < 1 && !f.over) &&
        dx3.every((d) => d > 0 && Math.abs(d - dx3[0]) < 1) &&
        Math.abs(push.end[N] - pN.x - dx3[0]) < 1 &&
        order3
          .filter((i) => !push.start.some((f) => f.id === i))
          .every((i) => offSide(pre3[i], push.end[i], per3, W3)) &&
        !push.over,
      JSON.stringify({ pOld, dx3, end: push.end }),
    );
    await ctx.evaluate(`window.__finish(window.__minted[0])`);
    await ctx.sleep(500);
    await backToA();

    // A press keeps focus: the input box keeps it through a click on the
    // card of the session on screen, which does nothing else.
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    await clickCard("A");
    await ctx.sleep(150);
    check(
      "press: focus stays in the input box",
      await ctx.evaluate(`document.activeElement===${q(INPUT)}`),
    );

    // Click: C is open in a tab, so the host focuses that tab, which is the
    // native guard keeping a session in one place: the sidebar asks for
    // nothing of C, starts nothing for it, and keeps A on screen. From the
    // keyboard too.
    const tabbed = async (go) => {
      const mark = (await sent()).length;
      await go();
      await ctx.sleep(300);
      const after = (await sent()).slice(mark);
      return {
        focus: after.filter((m) => m.type === "request:open_in_editor"),
        here: after.filter(
          (m) =>
            (m.type === "request:get_session_request" && m.sessionId === S.C) ||
            (m.type === "launch_claude" && m.resume === S.C),
        ),
        stays:
          (await shownTitle()) === TITLES.A &&
          (await strip()).includes("A*") &&
          !(await strip()).includes("C*"),
      };
    };
    const byClick = await tabbed(() => clickCard("C"));
    check(
      "click: a session open in a tab gets that tab focused, never a second copy here",
      byClick.focus.length === 1 &&
        byClick.focus[0].sessionId === S.C &&
        byClick.here.length === 0 &&
        byClick.stays,
      JSON.stringify(byClick),
    );
    const byKey = await tabbed(async () => {
      await showCard("C");
      await ctx.evaluate(`${cardEl("C")}.focus()`);
      await key("Enter", "Enter", 13);
    });
    check(
      "keys: Enter on a session open in a tab focuses that tab too",
      byKey.focus.length === 1 &&
        byKey.focus[0].sessionId === S.C &&
        byKey.here.length === 0 &&
        byKey.stays,
      JSON.stringify(byKey),
    );
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    let mark = 0;

    // Other surfaces: C, open in a tab, is reported idle and then running
    // there (the turn a message starts), and so is F, which a terminal holds.
    // Each moves first and breathes while it runs, and F waiting on you in
    // the terminal turns solid amber, still, until it is idle again.
    const feed = (sessions, live) =>
      ctx.evaluate(
        `window.__push({type:"session_states_update",sessions:${JSON.stringify(sessions)},activeSessionId:"${S.A}",` +
          `openSessionIds:["${S.B}","${S.C}"],unreadSessionKeys:["${S.D}"],liveElsewhereSessions:${JSON.stringify(live)}})`,
      );
    const tabC = (state) => [{ sessionId: S.C, state, title: TITLES.C }];
    const termF = (activity) => [
      { sessionId: S.F, holder: "terminal", activity, sameProject: true },
    ];
    const step = async (sessions, live) => {
      await feed(sessions, live);
      await ctx.sleep(150);
      return { order: await strip(), fill: await fills() };
    };
    const o0 = await step(tabC("idle"), []);
    const o1 = await step(tabC("running"), []);
    await step(tabC("idle"), termF("idle"));
    // F moves first with the strip back at its start: its card jumps across
    // from the far end while the reveal of the card on screen (A, pushed a
    // place along) shifts the others left, and F goes over every card it
    // crosses, all the way, the others under it.
    await ctx.evaluate(`${q(LIST)}.scrollLeft=0`);
    await ctx.sleep(100);
    await holdSlides();
    await feed(tabC("idle"), termF("running"));
    await until(
      `window.__flights.some(function(f){return f.id===${JSON.stringify(S.F)}})`,
      3000,
    );
    const crossF = await json(
      `(function(){var L=${q(LIST)}.getBoundingClientRect(),F=${cardEl("F")},all=[].slice.call(document.querySelectorAll(${JSON.stringify(CARD)})),` +
        `seen=0,top=0;for(var t=0;t<=220;t+=5){window.__flights.forEach(function(f){f.a.currentTime=t});` +
        `var r=F.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;if(x<L.left+4||x>L.right-4)continue;` +
        `if(!all.some(function(b){var q=b.getBoundingClientRect();return b!==F&&x>q.left&&x<q.right}))continue;` +
        `seen++;var e=document.elementFromPoint(x,y);if(e&&e.closest(${JSON.stringify(CARD)})===F)top++}` +
        `window.__flights.forEach(function(f){f.a.currentTime=0});return{seen:seen,top:top}})()`,
    );
    const slidF = await landSlides();
    await ctx.sleep(150);
    const o2 = {
      order: await strip(),
      fill: await fills(),
      edge: await edge("F"),
    };
    check(
      "slide: a card moving first goes over every card it crosses, all the way, while a reveal shifts the others",
      crossF.seen > 3 &&
        crossF.top === crossF.seen &&
        slidF.start.some((f) => f.id === S.F && f.over) &&
        slidF.start.filter((f) => f.id !== S.F).every((f) => !f.over) &&
        slidF.start.some((f) => f.id !== S.F && slidF.end[f.id] < f.x),
      JSON.stringify({ crossF, slidF: slidF.start }),
    );
    const o3 = {
      ...(await step(tabC("idle"), termF("waiting"))),
      edge: await edge("F"),
    };
    const o4 = await step(tabC("idle"), termF("idle"));
    check(
      "order: a session reported leaving idle in an editor tab moves first, breathing while it runs",
      !o0.order.startsWith("C") &&
        o1.order.startsWith("C ") &&
        o1.fill.includes("C~"),
      JSON.stringify({ o0, o1 }),
    );
    check(
      "order: so does one a terminal holds, a hollow circle breathing while it runs there",
      o2.order.startsWith("F C ") &&
        o2.fill.includes("F?") &&
        o2.fill.includes("C-") &&
        o2.edge.join() === `2px,${RUN},rgba(0, 0, 0, 0),running in a terminal`,
      JSON.stringify(o2),
    );
    check(
      "at work: waiting on you in a terminal holds the circle still in hollow amber, an idle ring again once idle",
      o3.order.startsWith("F^ ") &&
        o3.fill.includes("F-") &&
        o3.edge.join() ===
          `2px,${AMBER},rgba(0, 0, 0, 0),awaiting input in a terminal` &&
        o4.order.startsWith("F ") &&
        o4.fill.includes("F-"),
      JSON.stringify({ o3, o4 }),
    );

    // Send a prompt in A: its turn starts, A moves first, and its circle
    // breathes while the turn runs. A jumps there: it slides from where it
    // showed, over the cards in its way, which make room, every card that
    // moves starting where it showed (the strip scrolled to A here, so its
    // reveal rides the same slides), and none still goes over the others
    // once they land.
    const pre2 = await spots();
    const order2 = await ids();
    const W2 = (await box(q(LIST))).w;
    const per2 = await ctx.evaluate(
      `parseFloat(${q(LIST)}.style.getPropertyValue("--ccup-card-w"))`,
    );
    await holdSlides();
    await send("Keep going.");
    const going = await until(`Object.keys(window.__lives).length===1`);
    await until(
      `window.__flights.some(function(f){return f.id===${JSON.stringify(S.A)}})`,
      3000,
    );
    const jump = await landSlides();
    const jA = jump.start.find((f) => f.id === S.A);
    const passed = jump.start.filter((f) => f.id !== S.A);
    check(
      "slide: a card moving first jumps there from where it showed, over the cards in its way",
      order2.indexOf(S.A) > 0 &&
        !!jA &&
        Math.abs(jA.x - pre2[S.A]) < 1 &&
        jA.over &&
        jA.z === "1" &&
        jA.bg !== "rgba(0, 0, 0, 0)" &&
        Math.abs(jump.end[S.A]) < 1,
      JSON.stringify({ order2, jA, pre: pre2[S.A], end: jump.end[S.A] }),
    );
    check(
      "slide: the cards it passes make room, each from where it showed, the rest staying put, none over the others once landed",
      passed.length > 0 &&
        passed.every(
          (f) =>
            Math.abs(f.x - pre2[f.id]) < 1 && !f.over && jump.end[f.id] > f.x,
        ) &&
        order2
          .filter((i) => !jump.start.some((f) => f.id === i))
          .every(
            (i) =>
              Math.abs(jump.end[i] - pre2[i]) < 1 ||
              offSide(pre2[i], jump.end[i], per2, W2),
          ) &&
        !jump.over,
      JSON.stringify({ passed, pre2, end: jump.end }),
    );
    await ctx.sleep(200);
    const s2 = await strip();
    const w2 = await fills();
    check(
      "order: a prompt you send moves its session first",
      !!going && s2.startsWith("A*"),
      s2,
    );
    check(
      "at work: the session on screen breathes while its turn runs",
      w2.startsWith("A~"),
      w2,
    );
    // In step: E reported running again (seen running before, so it keeps
    // its place) breathes beside A, whose card just moved first, a move that
    // starts its animation over; both breaths count from the document's
    // start.
    await feed(
      [...tabC("idle"), { sessionId: S.E, state: "running", title: TITLES.E }],
      termF("idle"),
    );
    await ctx.sleep(150);
    const [stepA, stepE] = [await breath("A"), await breath("E")];
    const wStep = await fills();
    check(
      "breath: every breathing circle keeps one beat, a card just moved first included",
      stepA.name === BREATH &&
        stepE.name === BREATH &&
        stepA.start === 0 &&
        stepE.start === 0 &&
        wStep.includes("E~"),
      JSON.stringify({
        wStep,
        A: [stepA.start, stepA.t],
        E: [stepE.start, stepE.t],
      }),
    );
    // On screen, a prompt waiting on you holds A's circle still, filled in
    // its own color (never amber there, its title still), its label saying
    // what it waits for; once the host withdraws the prompt, A breathes again
    // in step, in the context gauge's orange as the others do.
    const rid = await ctx.evaluate(`window.__permit(${JSON.stringify(S.A)})`);
    await ctx.sleep(300);
    const holdA = await json(
      `(function(){var b=${cardEl("A")},s=getComputedStyle(b.firstChild);` +
        `return{name:s.animationName,bg:s.backgroundColor,ink:getComputedStyle(b).color,aria:b.getAttribute("aria-label"),` +
        `title:getComputedStyle(b.lastChild).animationName}})()`,
    );
    const sHold = await strip();
    await ctx.evaluate(`window.__unpermit(${JSON.stringify(rid)})`);
    await ctx.sleep(300);
    const backA = await breath("A");
    const backBg = await ctx.evaluate(
      `getComputedStyle(${cardEl("A")}.firstChild).backgroundColor`,
    );
    check(
      "breath: the session on screen holds still while a prompt waits on you, filled in its own color, then breathes on in step, orange",
      holdA.name === "none" &&
        holdA.bg === holdA.ink &&
        holdA.bg !== AMBER &&
        holdA.title === "none" &&
        holdA.aria.endsWith("awaiting input") &&
        /(^| )A\*( |$)/.test(sHold) &&
        backA.name === BREATH &&
        backA.start === 0 &&
        backBg === RUN,
      JSON.stringify({
        holdA,
        sHold,
        backA: [backA.name, backA.start],
        backBg,
      }),
    );
    await feed(tabC("idle"), termF("idle"));
    await ctx.sleep(150);
    const stored = await json(
      `(function(){try{return JSON.parse(localStorage.getItem("ccup-session-cards")).sent}catch(e){return null}})()`,
    );
    await ctx.sleep(1100);
    const stored2 = await json(
      `(function(){try{return JSON.parse(localStorage.getItem("ccup-session-cards")).sent}catch(e){return null}})()`,
    );
    check(
      "order: the time is stored",
      !!stored2 && stored2[S.A] > Date.now() - 60e3,
      JSON.stringify({ stored, stored2 }),
    );

    // Click E: it opens here, the strip stays the same element, the input
    // box stays put. A keeps running in the background.
    const bar0 = await ctx.evaluate(`window.__bar0=${q(BAR)},true`);
    const top0 = (await box(`${q(BOX)}.querySelector("fieldset")`)).y;
    // E sits past the cards' right edge here, the last card: the wheel over
    // the strip, a vertical one as a mouse sends, scrolls it sideways into
    // view (each tick moves 20px at this scale).
    const pastEdge = () =>
      json(
        `(function(){var b=${q(LIST)}.getBoundingClientRect(),e=${cardEl("E")}.getBoundingClientRect();return e.right>b.right+0.5})()`,
      );
    const sc0 = await ctx.evaluate(`${q(LIST)}.scrollLeft`);
    const hidden0 = await pastEdge();
    const bb = await box(q(LIST));
    for (let i = 0; i < 60 && (await pastEdge()); i++) {
      await ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseWheel",
        x: bb.x + bb.w / 2,
        y: bb.y + bb.h / 2,
        deltaX: 0,
        deltaY: 40,
      });
      await ctx.sleep(60);
    }
    // Once the wheel stops, the strip glides on to the next card boundary.
    await ctx.sleep(700);
    const sc1 = await ctx.evaluate(`${q(LIST)}.scrollLeft`);
    const per1 = await ctx.evaluate(
      `parseFloat(${q(LIST)}.style.getPropertyValue("--ccup-card-w"))`,
    );
    const aligned = Math.abs(sc1 - Math.round(sc1 / per1) * per1) < 1;
    const chatTop = await ctx.evaluate(
      `document.querySelector(".${cls("messagesContainer")}").scrollTop`,
    );
    check(
      "scroll: the wheel over the strip scrolls it sideways to a card past its edge, coming to rest on a card boundary",
      hidden0 && sc1 > sc0 && aligned && !(await pastEdge()) && chatTop === 0,
      JSON.stringify({ hidden0, sc0, sc1, per1, aligned, chatTop }),
    );
    // The glide to the boundary sets off as soon as the wheel eases off: a
    // notch of a smoothed wheel (a third of a card in 30 steps easing out,
    // 8ms apart) brings the strip to rest on the next card within 100ms of
    // its last step, the steps it let go moving it no further; a lone step
    // glides on within 125ms; and a second notch right after the first
    // scrolls on to the card after.
    const wNotch = wheelSum(await wheelRun(notch(per1 / 3, 30), 8));
    const wLone = wheelSum(await wheelRun([20], 8));
    const wTwo = wheelSum(
      await wheelRun([...notch(per1 * 0.6, 30), ...notch(per1 * 0.6, 30)], 8),
    );
    check(
      "wheel: a smoothed notch rests on the next card within 100ms of its last step, creeping no further",
      Math.abs(wNotch.end - per1) < 1 &&
        wNotch.rest <= 100 &&
        wNotch.max <= wNotch.end + 0.5,
      JSON.stringify({ per1, wNotch }),
    );
    check(
      "wheel: a lone step glides on to the next card within 125ms",
      Math.abs(wLone.end - per1) < 1 &&
        wLone.glide !== null &&
        wLone.glide <= 125,
      JSON.stringify(wLone),
    );
    check(
      "wheel: a second notch right after the first scrolls on to the card after",
      Math.abs(wTwo.end - 2 * per1) < 1 && wTwo.max <= wTwo.end + 0.5,
      JSON.stringify(wTwo),
    );
    const top1 = (await box(`${q(BOX)}.querySelector("fieldset")`)).y;
    mark = (await sent()).length;
    await ctx.evaluate(
      `window.__breathA=${cardEl("A")}.firstChild.getAnimations()[0]||null,true`,
    );
    await clickCard("E");
    const switched = await until(
      `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES.E)}`,
    );
    await ctx.sleep(300);
    const top2 = (await box(`${q(BOX)}.querySelector("fieldset")`)).y;
    const asked = (await sent())
      .slice(mark)
      .some(
        (m) => m.type === "request:get_session_request" && m.sessionId === S.E,
      );
    const s3 = await strip();
    check(
      "click: any other session opens here",
      !!switched && asked && s3.includes("E*"),
      s3,
    );
    check(
      "click: the strip stays the same element and the input box stays put",
      bar0 &&
        (await ctx.evaluate(
          `window.__bar0===${q(BAR)}&&window.__bar0.isConnected`,
        )) &&
        Math.abs(top2 - top1) < 0.6,
      JSON.stringify({ top0, top1, top2 }),
    );
    // The switch remounts the chat and the strip moves back below it, which
    // starts its animations over; A, still running behind E, keeps the beat.
    const behind = await breath("A");
    const restarted = await ctx.evaluate(
      `window.__breathA!==${cardEl("A")}.firstChild.getAnimations()[0]`,
    );
    check(
      "breath: a session running behind the one on screen breathes on, in step after the chat remounts",
      behind.name === BREATH && behind.start === 0,
      JSON.stringify({ restarted, start: behind.start, t: behind.t }),
    );

    // Order: rows that are not your messages land in E, on screen and behind
    // A in order: a model change's echo (the picker's, unstamped), a slash
    // command as typed and as the CLI echoes it (both stamped as yours), and
    // an interruption marker. Each reaches E's messages with its time, and E
    // keeps its place.
    const before5 = await strip();
    const echo = [
      { c: "<local-command-stdout>Set model to Sonnet</local-command-stdout>" },
      { c: [{ type: "text", text: "/model sonnet" }], human: true },
      {
        c: [
          {
            type: "text",
            text: "<command-name>/effort</command-name>\n<command-message>effort</command-message>\n<command-args>high</command-args>",
          },
        ],
        human: true,
      },
      { c: [{ type: "text", text: "[Request interrupted by user]" }] },
    ].map((r, i) => ({
      type: "user",
      uuid: `f000000${i}-0000-4000-8000-000000000000`,
      session_id: S.E,
      parent_tool_use_id: null,
      timestamp: new Date().toISOString(),
      isReplay: true,
      message: { role: "user", content: r.c },
      ...(r.human ? { origin: { kind: "human" } } : {}),
    }));
    await ctx.evaluate(
      `${JSON.stringify(echo)}.forEach(function(m){window.__io(window.__chan[${JSON.stringify(S.E)}],m)})`,
    );
    await ctx.sleep(300);
    const landed = await json(
      `(function(){var r=window.__ccupSessionCards.rows.find(function(x){return x.id===${JSON.stringify(S.E)}});` +
        `return r.s.messages.value.filter(function(m){return/^f000000/.test(m.uuid||"")}).map(function(m){return typeof m.createdAt})})()`,
    );
    const after5 = await strip();
    check(
      "order: a model change's echo, a slash command, and an interruption marker leave the session in place",
      landed.length === 4 &&
        landed.every((t) => t === "number") &&
        after5 === before5 &&
        !after5.startsWith("E"),
      JSON.stringify({ landed, before5, after5 }),
    );

    // Held: A's turn ends while E is on screen.
    const s4 = await strip();
    const w4 = await fills();
    await ctx.evaluate(`window.__finish(${JSON.stringify(S.A)})`);
    await ctx.sleep(500);
    const s5 = await strip();
    const w5 = await fills();
    check(
      "held: a turn ending in the background turns its circle solid green",
      !/A[!+]/.test(s4) && s5.includes("A+"),
      `${s4} -> ${s5}`,
    );
    check(
      "at work: a held session breathes while its turn runs behind the one on screen, still once it ends",
      w4.includes("A~") && w5.includes("A+"),
      `${w4} -> ${w5}`,
    );
    await clickCard("A");
    await until(
      `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES.A)}`,
    );
    await ctx.sleep(300);
    const s6 = await strip();
    const w6 = await fills();
    check(
      "held: opening it clears the green, a ring again",
      s6.includes("A*") && !/A\*[!+]/.test(s6) && w6.includes("A-"),
      `${s6} / ${w6}`,
    );

    // Held: once you move on, A's ring is the others' grey; then a
    // permission request arrives in A while E is on screen.
    await clickCard("E");
    await until(
      `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES.E)}`,
    );
    await ctx.sleep(200);
    const left = await ring("A");
    check(
      "held: once you move on, its circle is the others' hollow grey ring",
      left.bg === "rgba(0, 0, 0, 0)" &&
        left.edge === "rgb(157, 157, 157)" &&
        left.ink === "rgb(157, 157, 157)",
      JSON.stringify(left),
    );
    await ctx.evaluate(`window.__permit(${JSON.stringify(S.A)})`);
    await ctx.sleep(300);
    const s7 = await strip();
    const why = await ctx.evaluate(`${cardEl("A")}.getAttribute("aria-label")`);
    const t7 = await title("A");
    check(
      "held: a permission request in the background turns its circle solid amber, its title breathing in step",
      s7.includes("A!") &&
        why.endsWith("awaiting input") &&
        t7.name === TITLE_BREATH &&
        t7.start === 0,
      JSON.stringify({ s7, why, t7 }),
    );

    // Keys: one tab stop; arrows move, Home and End reaching the first and
    // the last card; Enter opens.
    const ITEMS = JSON.stringify(CARD);
    const stops = await ctx.evaluate(
      `[].filter.call(document.querySelectorAll(${ITEMS}),function(b){return b.tabIndex===0}).length`,
    );
    await ctx.evaluate(
      `[].find.call(document.querySelectorAll(${ITEMS}),function(b){return b.tabIndex===0}).focus()`,
    );
    const focused = () =>
      ctx.evaluate(
        `(function(){var e=document.activeElement;return e.dataset.id||"?"})()`,
      );
    const f0 = await focused();
    await key("ArrowLeft", "ArrowLeft", 37);
    const f1 = await focused();
    await key("End", "End", 35);
    const f2 = await focused();
    await key("ArrowLeft", "ArrowLeft", 37);
    const f3 = await focused();
    await key("Home", "Home", 36);
    const f4 = await focused();
    await key("ArrowRight", "ArrowRight", 39);
    const f5 = await focused();
    const order = await json(
      `[].map.call(document.querySelectorAll(${JSON.stringify(CARD)}),function(b){return b.dataset.id})`,
    );
    check(
      "keys: one tab stop, on the session on screen, arrows move, Home and End reach the first and the last card",
      stops === 1 &&
        f0 === S.E &&
        f1 === order[Math.max(0, order.indexOf(S.E) - 1)] &&
        f2 === order[order.length - 1] &&
        f3 === order[order.length - 2] &&
        f4 === order[0] &&
        f5 === order[1],
      JSON.stringify({
        stops,
        f: [f0, f1, f2, f3, f4, f5].map((i) => LETTER[i] ?? i),
      }),
    );
    await key("ArrowLeft", "ArrowLeft", 37);
    await key("Enter", "Enter", 13);
    const keyed = await until(
      `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES[LETTER[order[0]]])}`,
      3000,
    );
    check("keys: Enter opens the focused card's session", !!keyed);

    // A card clicked in the left slot of a scrolled strip leaves the strip
    // where it was: the chat its session remounts moves the strip back below
    // it, which starts the scroller over, and the reveal from there would
    // show the card in the right slot instead (a card here that opens here,
    // not one open in a tab, with a card after it). The switch Enter made
    // settles first, so its own remount does not put back the offset the
    // strip had before this scroll (once seen on 2.1.300 and .286).
    await ctx.sleep(300);
    const perK = await ctx.evaluate(
      `parseFloat(${q(LIST)}.style.getPropertyValue("--ccup-card-w"))`,
    );
    const orderK = await ids();
    const slotK = orderK.findIndex(
      (i, n) =>
        n >= 1 &&
        n <= orderK.length - 2 &&
        i !== S.B &&
        i !== S.C &&
        !orderK.slice(0, 1).includes(i),
    );
    const pickK = orderK[slotK];
    await ctx.evaluate(`${q(LIST)}.scrollLeft=${slotK * perK}`);
    await ctx.sleep(150);
    const slBefore = await ctx.evaluate(`${q(LIST)}.scrollLeft`);
    await click(center(await box(q(`${CARD}[data-id="${pickK}"]`))));
    const pickedK = await until(
      `!!${q(`${CARD}[data-id="${pickK}"][data-active]`)}`,
      3000,
    );
    await ctx.sleep(300);
    const slAfter = await ctx.evaluate(`${q(LIST)}.scrollLeft`);
    check(
      "click: a card clicked in a scrolled strip leaves the strip where it was",
      !!pickedK && slBefore > 0 && Math.abs(slAfter - slBefore) < 0.6,
      JSON.stringify({ slot: slotK, slBefore, slAfter }),
    );

    // Relist: G shows up in the feed before any list read has it, and the
    // first read takes it; then a Web session a tab shows, idle and then
    // running, asks for no read at all, its id being no local session's.
    mark = (await sent()).length;
    await ctx.evaluate(
      `window.__listed.push("G");window.__push({type:"session_states_update",sessions:[{sessionId:"${S.G}",state:"running",title:"${TITLES.G}"}],` +
        `activeSessionId:"${S.G}",openSessionIds:["${S.G}"],unreadSessionKeys:[]})`,
    );
    const g1 = await until(`!!${cardEl("G")}`, 3000);
    await ctx.evaluate(
      `window.__push({type:"session_states_update",sessions:[{sessionId:"${S.G}",state:"idle",title:"${TITLES.G}"},{sessionId:"${S.W}",state:"idle",title:"w"}],` +
        `activeSessionId:"${S.G}",openSessionIds:["${S.G}"],unreadSessionKeys:[]})`,
    );
    await ctx.sleep(2500);
    await ctx.evaluate(
      `window.__push({type:"session_states_update",sessions:[{sessionId:"${S.W}",state:"running",title:"w"}],` +
        `activeSessionId:"${S.W}",openSessionIds:["${S.G}"],unreadSessionKeys:[]})`,
    );
    await ctx.sleep(2500);
    const relists = await reads(mark);
    check(
      "relist: a session the feed reports that the list has not read asks for a read, and its card shows",
      !!g1 && relists[0] === "state_sync",
      JSON.stringify(relists),
    );
    check(
      "relist: a Web session the feed reports asks for no read and gets no card",
      relists.length === 1 && !(await ctx.evaluate(`!!${cardEl("W")}`)),
      JSON.stringify(relists),
    );

    // Settle: nothing changes, so nothing is written.
    const quiet = await json(
      `new Promise(function(){})&&(function(){window.__muts=0;new MutationObserver(function(r){window.__muts+=r.length})` +
        `.observe(${q(BAR)},{subtree:true,childList:true,attributes:true,characterData:true});return true})()`,
    );
    await ctx.sleep(1500);
    check(
      "settle: an idle strip mutates nothing",
      quiet && (await ctx.evaluate("window.__muts")) === 0,
      await ctx.evaluate("window.__muts"),
    );

    // A scrolled strip that gets wider keeps its first card in view, on the
    // new boundary: one card in at 420px, then 640px.
    await ctx.evaluate(
      `${q(LIST)}.scrollLeft=parseFloat(${q(LIST)}.style.getPropertyValue("--ccup-card-w"))`,
    );
    await ctx.sleep(150);
    const before0 = sharesOk(await layout());
    await ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width: 640,
      height: 700,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await ctx.sleep(250);
    const after0 = sharesOk(await layout());
    check(
      "shares: a scrolled strip that changes width keeps its first card in view, on the new boundary",
      before0.ok &&
        before0.first === 1 &&
        after0.ok &&
        after0.first === 1 &&
        after0.per !== before0.per,
      JSON.stringify({ before0, after0 }),
    );

    // Widths from a wide sidebar down to a narrow one (eight sessions by now,
    // the one started here included): the share rule holds at each. It ends
    // at 250px, where the scroll checks below run.
    const steps = {};
    const bad = [];
    for (let width = 900; width >= 250; width -= 10) {
      await ctx.cdp("Emulation.setDeviceMetricsOverride", {
        width,
        height: 700,
        deviceScaleFactor: 2,
        mobile: false,
      });
      await ctx.sleep(120);
      await ctx.evaluate(`${q(LIST)}.scrollLeft=0`);
      await ctx.sleep(60);
      const sh = sharesOk(await layout());
      steps[sh.K] = (steps[sh.K] || 0) + 1;
      if (!sh.ok) bad.push({ width, ...sh });
    }
    check(
      "shares: at every width from 900px to 250px whole cards only, one more for every 300px, the next at the edge",
      !bad.length && Object.keys(steps).length >= 3,
      JSON.stringify({ steps, bad: bad.slice(0, 4) }),
    );
    // Every non-archived session is a card, the archived one never, and the
    // card on screen comes into view when it changes.
    const all = await strip();
    check(
      "scroll: the strip holds every non-archived local session",
      all.split(" ").length === 8 &&
        !all.includes("Z") &&
        !all.includes("W") &&
        (await ctx.evaluate(`${q(LIST)}.scrollWidth>${q(LIST)}.clientWidth`)),
      all,
    );
    const lastId = await ctx.evaluate(
      `[].slice.call(document.querySelectorAll(${JSON.stringify(CARD)})).pop().dataset.id`,
    );
    await ctx.evaluate(`${q(LIST)}.scrollLeft=0`);
    await ctx.evaluate(
      `(function(){var t=[].slice.call(document.querySelectorAll(${ITEMS})).find(function(b){return b.tabIndex===0});t.focus()})()`,
    );
    // End reaches the last card.
    await key("End", "End", 35);
    await key("Enter", "Enter", 13);
    await until(
      `!!${q(LIST)}.querySelector('[data-id="${lastId}"][data-active]')`,
      3000,
    );
    await ctx.evaluate(`${q(LIST)}.scrollLeft=0`);
    await ctx.sleep(100);
    const inView = async () =>
      json(
        `(function(){var b=${q(LIST)}.getBoundingClientRect(),e=${q(LIST)}.querySelector('[data-active]').getBoundingClientRect();return e.left>=b.left-0.5&&e.right<=b.right+0.5})()`,
      );
    const before = await inView();
    // A new render (the next feed report) brings it back only if it moved or
    // changed, so the strip stays where it was put.
    await ctx.evaluate(
      `window.__push({type:"session_states_update",sessions:[],activeSessionId:"",openSessionIds:[],unreadSessionKeys:[]})`,
    );
    await ctx.sleep(200);
    const stays = !(await inView());
    // Opening another card from the far end brings the new one into view.
    await ctx.evaluate(`${q(LIST)}.scrollLeft=${q(LIST)}.scrollWidth`);
    await ctx.sleep(100);
    const firstId = await ctx.evaluate(
      `document.querySelector(${JSON.stringify(CARD)}).dataset.id`,
    );
    await ctx.evaluate(
      `(function(){var t=[].slice.call(document.querySelectorAll(${ITEMS})).find(function(b){return b.tabIndex===0});t.focus()})()`,
    );
    // Home reaches the first card.
    await key("Home", "Home", 36);
    await key("Enter", "Enter", 13);
    await until(
      `!!${q(LIST)}.querySelector('[data-id="${firstId}"][data-active]')`,
      3000,
    );
    await ctx.sleep(200);
    check(
      "scroll: the card on screen comes into view when it changes, a render leaving the strip where it was otherwise",
      before === false && stays && (await inView()),
      JSON.stringify({ before, stays }),
    );
    await ctx.cdp("Emulation.setDeviceMetricsOverride", {
      width: 420,
      height: 700,
      deviceScaleFactor: 2,
      mobile: false,
    });

    // Spring: a scroll of yours springs back to where the strip rested (here
    // its start, the first card on screen) once you leave the strip alone
    // for 2s: the pointer off it, the focus outside it. The pointer on it
    // holds it, coming back before the wait ends holds it again, and leaving
    // starts the wait over; a cursor hidden by typing counts as gone; a card
    // pressed makes where it shows the new rest.
    const SPRING_MS = 2000;
    await ctx.sleep(300);
    const LB = await box(q(LIST));
    const sl = () => ctx.evaluate(`${q(LIST)}.scrollLeft`);
    const near = (a, b) => Math.abs(a - b) < 1;
    const onStrip = () =>
      ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: LB.x + LB.w / 2,
        y: LB.y + LB.h / 2,
      });
    const offStrip = () =>
      ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: LB.x + LB.w / 2,
        y: LB.y - 120,
      });
    // A turn of the wheel over the strip, a vertical one as a mouse sends,
    // and the glide on to a card boundary that follows it.
    const wheelOn = async () => {
      await onStrip();
      for (let i = 0; i < 12; i++) {
        await ctx.cdp("Input.dispatchMouseEvent", {
          type: "mouseWheel",
          x: LB.x + LB.w / 2,
          y: LB.y + LB.h / 2,
          deltaX: 0,
          deltaY: 40,
        });
        await ctx.sleep(30);
      }
      await ctx.sleep(600);
      return sl();
    };
    const home0 = await sl();
    const sp1 = await wheelOn();
    await ctx.sleep(SPRING_MS + 700);
    const sp2 = await sl();
    check(
      "spring: a scroll of yours stays while the pointer is on the strip",
      sp1 > home0 + 1 && near(sp2, sp1),
      JSON.stringify({ home0, sp1, sp2 }),
    );
    await offStrip();
    await ctx.sleep(SPRING_MS - 600);
    const sp3 = await sl();
    await ctx.sleep(1300);
    const sp4 = await sl();
    check(
      "spring: 2s after the pointer leaves, and not before, it springs back to where the strip rested",
      near(sp3, sp1) && near(sp4, home0),
      JSON.stringify({ home0, sp1, sp3, sp4 }),
    );
    // Back on the strip before the wait ends, and off it again.
    const sp5 = await wheelOn();
    await offStrip();
    await ctx.sleep(1000);
    await onStrip();
    await ctx.sleep(SPRING_MS + 200);
    const sp6 = await sl();
    await offStrip();
    await ctx.sleep(SPRING_MS + 700);
    const sp7 = await sl();
    check(
      "spring: back on the strip before the wait ends holds it again, leaving starting the wait over",
      sp5 > home0 + 1 && near(sp6, sp5) && near(sp7, home0),
      JSON.stringify({ home0, sp5, sp6, sp7 }),
    );
    // A cursor hidden by typing (macOS hides it until the mouse moves, and
    // the always-on hidden cursor watch leaves it hovering nothing) counts as
    // gone, though it rests on the strip. The typing goes to a text box of
    // the page's own, since the session on screen may hold a prompt in place
    // of its input box, and a key adding no text is enough.
    if (native.includes("/*ccup:hiddenCursor*/")) {
      const sp8 = await wheelOn();
      await ctx.evaluate(
        `(function(){var i=document.createElement("input");i.id="ccup-probe-type";` +
          `i.style.cssText="position:fixed;left:4px;top:4px;width:80px";document.body.appendChild(i);i.focus();return true})()`,
      );
      await key("ArrowRight", "ArrowRight", 39);
      const hid = await ctx.evaluate(
        `${q(BAR)}.hasAttribute("data-ccup-nohover")`,
      );
      await ctx.sleep(SPRING_MS + 700);
      const sp9 = await sl();
      await ctx.evaluate(`document.getElementById("ccup-probe-type").remove()`);
      await offStrip();
      await ctx.sleep(100);
      check(
        "spring: a cursor hidden by typing counts as gone, the strip springing back under it",
        sp8 > home0 + 1 && hid && near(sp9, home0),
        JSON.stringify({ home0, sp8, hid, sp9 }),
      );
    }
    // The arrow keys move the focus along the cards and scroll the strip:
    // it waits while the focus is on it, and springs back once it leaves
    // (here by a blur, as a click elsewhere takes it). The page counts as
    // focused here, so the focus leaving the strip is reported as it is in
    // VS Code.
    await ctx.cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
    await ctx.evaluate(
      `[].find.call(document.querySelectorAll(${JSON.stringify(CARD)}),function(b){return b.tabIndex===0}).focus()`,
    );
    for (let i = 0; i < 3; i++) await key("ArrowRight", "ArrowRight", 39);
    await ctx.sleep(200);
    const sp10 = await sl();
    await ctx.sleep(SPRING_MS + 700);
    const sp11 = await sl();
    await ctx.evaluate(`document.activeElement.blur()`);
    await ctx.sleep(SPRING_MS + 700);
    const sp12 = await sl();
    await ctx.cdp("Emulation.setFocusEmulationEnabled", { enabled: false });
    check(
      "spring: the arrow keys' scroll waits while the focus is on the strip, springing back once it leaves",
      sp10 > home0 + 1 && near(sp11, sp10) && near(sp12, home0),
      JSON.stringify({ home0, sp10, sp11, sp12 }),
    );
    // A card pressed after a scroll: where it shows is the strip's rest now,
    // so nothing springs back once the pointer leaves.
    const sp13 = await wheelOn();
    const pressed = await ctx.evaluate(
      `(function(){var L=${q(LIST)},r=L.getBoundingClientRect();return[].map.call(L.children,function(b){return b}).filter(function(b){` +
        `var x=b.getBoundingClientRect();return x.left>=r.left-0.5&&x.right<=r.right+0.5&&!b.hasAttribute("data-active")})[0].dataset.id})()`,
    );
    await click(center(await box(q(`${CARD}[data-id="${pressed}"]`))));
    await ctx.sleep(400);
    await offStrip();
    await ctx.sleep(SPRING_MS + 700);
    const sp14 = await sl();
    check(
      "spring: a card pressed after a scroll makes where it shows the strip's rest, nothing springing back",
      sp13 > home0 + 1 && near(sp14, sp13),
      JSON.stringify({
        home0,
        sp13,
        pressed: LETTER[pressed] ?? pressed,
        sp14,
      }),
    );
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 5,
      y: 5,
    });

    // Blank: a new session that Claude Code names before any prompt (the
    // view takes a session's id from the first system message the CLI sends
    // it, here one the stub sends at launch) holds no conversation yet, so it
    // gets no card, nor does a model change's echo landing in it; its first
    // prompt brings its card in, first and on screen, sliding in. Last before
    // the reload, which forgets the session again.
    await ctx.evaluate(`window.__early=[];true`);
    await newSession();
    const named = await until(
      `window.__early.length===1&&window.__sent.some(function(m){return m.type==="request:update_session_state"&&m.sessionId===window.__early[0]})`,
      5000,
    );
    const M = await ctx.evaluate(`window.__early[0]`);
    LETTER[M] = "M";
    await ctx.sleep(300);
    const blank = () =>
      json(
        `({card:!!document.querySelector(${JSON.stringify(`${CARD}[data-id="${M}"]`)}),` +
          `rows:window.__ccupSessionCards.rows.filter(function(r){return r.id===${JSON.stringify(M)}||r.active}).length})`,
      );
    const b1 = await blank();
    const sb1 = await strip();
    check(
      "blank: a new session named before any prompt gets no card",
      !!named && !b1.card && b1.rows === 0 && !sb1.includes("*"),
      JSON.stringify({ named: !!named, ...b1, strip: sb1 }),
    );
    const modelEcho = {
      type: "user",
      uuid: "f1000000-0000-4000-8000-000000000000",
      session_id: M,
      parent_tool_use_id: null,
      timestamp: new Date().toISOString(),
      isReplay: true,
      message: {
        role: "user",
        content:
          "<local-command-stdout>Set model to Sonnet</local-command-stdout>",
      },
    };
    await ctx.evaluate(
      `window.__io(window.__chan[${JSON.stringify(M)}],${JSON.stringify(modelEcho)});true`,
    );
    await ctx.sleep(300);
    const b2 = await blank();
    check(
      "blank: a model change's echo landing in it adds no card",
      !b2.card && b2.rows === 0,
      JSON.stringify(b2),
    );
    await ctx.evaluate(`window.__flights.length=0;true`);
    await send("Begin the session named early.");
    const begun = await until(
      `!!document.querySelector(${JSON.stringify(`${CARD}[data-id="${M}"]`)})`,
      5000,
    );
    await ctx.sleep(400);
    const sb3 = await strip();
    const mb3 = await json(
      `(function(){var r=window.__ccupSessionCards.rows.find(function(x){return x.id===${JSON.stringify(M)}}),` +
        `f=window.__flights.find(function(x){return x.id===${JSON.stringify(M)}});` +
        `return{echo:r?r.s.messages.value.filter(function(m){return m.uuid===${JSON.stringify(modelEcho.uuid)}}).length:-1,` +
        `slid:!!f&&String(f.frames[0].transform||"").indexOf("translateX(")===0}})()`,
    );
    check(
      "blank: its first prompt brings its card in, first and on screen, sliding in (the echo had landed in it)",
      !!begun && sb3.startsWith("M*") && mb3.slid && mb3.echo === 1,
      JSON.stringify({ strip: sb3, ...mb3 }),
    );
    await ctx.evaluate(
      `window.__early=null;window.__finish(${JSON.stringify(M)})`,
    );
    await ctx.sleep(500);

    // Draft: a new session you move off with a message left unsent in its
    // input box keeps it (Claude Code 2.1.300 and later keep one per
    // session) and gets an "Untitled" card for it, first (placed by when the
    // session was created), keyed on its own since its id comes and goes
    // with its process; none shows while you type in it. Back on it, the
    // same card is on screen and the box holds the draft. Emptied and left,
    // the card goes. Sent from it, the same card stays, the session now a
    // conversation. A build keeping no draft shows no card.
    const DRAFT = `${CARD}[data-id^="new-"]`;
    const keepsDrafts = native.includes('composerDraft=""');
    const draftCards = () =>
      json(
        `[].map.call(document.querySelectorAll(${JSON.stringify(DRAFT)}),function(b){` +
          `return{id:b.dataset.id,active:b.hasAttribute("data-active"),first:b===b.parentNode.firstElementChild,` +
          `title:b.lastChild.textContent,pending:b.getAttribute("data-pending")}})`,
      );
    const startDraft = async (text) => {
      await newSession();
      await until(
        `!window.__ccupSessionCards.rows.some(function(r){return r.active})&&!!${q(INPUT)}`,
      );
      await ctx.sleep(300);
      await ctx.evaluate(`${q(INPUT)}.focus()`);
      await ctx.insertText(text);
      await ctx.sleep(200);
    };
    const leaveForA = async () => {
      await clickCard("A");
      await until(
        `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES.A)}`,
      );
      await ctx.sleep(400);
    };
    // The draft card, held for the checks that follow it, and a click on it
    // once the strip shows it (the card on screen's reveal can leave the
    // first card out of view).
    const holdDraft = () =>
      ctx.evaluate(
        `!!(window.__draft=document.querySelector(${JSON.stringify(DRAFT)}))`,
      );
    const openDraft = async () => {
      await ctx.evaluate(
        `(function(){var b=${q(LIST)},e=window.__draft;b.scrollLeft=Math.max(0,e.offsetLeft-8)})()`,
      );
      await ctx.sleep(50);
      await click(center(await box("window.__draft")));
      return until(
        `window.__draft.isConnected&&window.__draft.hasAttribute("data-active")&&!!${q(INPUT)}`,
        3000,
      );
    };
    const boxText = () => ctx.evaluate(`${q(INPUT)}&&${q(INPUT)}.textContent`);
    if (keepsDrafts) {
      // Named before any prompt here, as on the accounts that showed the
      // stray card, until the draft has gone again.
      const TEXT = "A draft left for later";
      await ctx.evaluate(`window.__early=[];true`);
      await startDraft(TEXT);
      const named0 = await until(
        `window.__early.length===1&&window.__sent.some(function(m){return m.type==="request:update_session_state"&&m.sessionId===window.__early[0]})`,
        3000,
      );
      const d0 = await draftCards();
      const on0 = await ctx.evaluate(
        `window.__ccupSessionCards.rows.some(function(r){return r.active})`,
      );
      check(
        "draft: no card shows while you type in a new session, named or not",
        !!named0 && d0.length === 0 && !on0 && (await boxText()) === TEXT,
        JSON.stringify({ named0: !!named0, d0, on0 }),
      );
      await leaveForA();
      const d1 = await draftCards();
      check(
        "draft: moved off with a draft, a new session gets an Untitled card, first",
        d1.length === 1 &&
          !d1[0].active &&
          d1[0].first &&
          d1[0].title === "Untitled" &&
          !d1[0].pending,
        JSON.stringify({ d1, strip: await strip() }),
      );
      if (await holdDraft()) {
        const back = await openDraft();
        const text1 = await boxText();
        check(
          "draft: back on it, the same card is on screen and the box holds the draft",
          !!back && text1 === TEXT,
          JSON.stringify({ d: await draftCards(), text1 }),
        );
        await ctx.evaluate(
          `${q(INPUT)}.focus();document.execCommand("selectAll");true`,
        );
        await key("Backspace", "Backspace", 8);
        await ctx.sleep(200);
        const text2 = await boxText();
        await leaveForA();
        const d2 = await draftCards();
        check(
          "draft: emptied and left, its card goes",
          text2 === "" && d2.length === 0,
          JSON.stringify({ text2, d2 }),
        );
      }
      await ctx.evaluate(`window.__early=null;true`);
      await startDraft("Another draft, sent this time");
      await leaveForA();
      if (await holdDraft()) {
        await openDraft();
        await ctx.sleep(300);
        const m0 = await ctx.evaluate(`window.__minted.length`);
        await ctx.evaluate(`${q(INPUT)}.focus()`);
        await key("Enter", "Enter", 13);
        const sentOn = await until(`window.__minted.length===${m0 + 1}`, 5000);
        await ctx.sleep(400);
        const kept = await json(
          `({same:window.__draft.isConnected&&window.__draft.hasAttribute("data-active"),` +
            `first:window.__draft===window.__draft.parentNode.firstElementChild})`,
        );
        await ctx.evaluate(
          `window.__finish(window.__minted[window.__minted.length-1])`,
        );
        await ctx.sleep(500);
        await leaveForA();
        const stays = await ctx.evaluate(`window.__draft.isConnected`);
        check(
          "draft: sent from it, the same card stays, the session now a conversation",
          !!sentOn && kept.same && kept.first && stays,
          JSON.stringify({ sentOn: !!sentOn, kept, stays }),
        );
      } else check("draft: a second draft gets its card too", false);
    } else {
      await startDraft("A draft this build does not keep");
      await leaveForA();
      const d9 = await draftCards();
      check(
        "draft: a build that keeps no draft per session shows no draft card",
        d9.length === 0,
        JSON.stringify(d9),
      );
    }

    // Reload: A's sent time keeps it ahead of its transcript's old prompt,
    // and nothing reads as at work, since a reload ends every turn the view
    // ran.
    await boot();
    await ctx.sleep(400);
    const s8 = await strip();
    const w8 = await fills();
    check(
      "reload: the stored time of a sent prompt keeps its place",
      s8.startsWith("A*"),
      s8,
    );
    check(
      "at work: after a reload every circle is a still ring",
      !/[+~?]/.test(w8),
      w8,
    );

    // Look: the line form (compact density, or no modern UI) draws the tab's
    // blue accent along the bottom edge of the card on screen, inset by its
    // rounded corners (A's right one here, its left at the strip's end, as
    // checked next), and the seamless form (default density) draws none.
    // Both keep the card in the chat's background.
    const paint = (k) =>
      json(
        `(function(){var s=getComputedStyle(${cardEl(k)});` +
          `return{bg:s.backgroundColor,img:s.backgroundImage,size:s.backgroundSize,pos:s.backgroundPosition}})()`,
      );
    const line = await paint("A");
    const [lineMid, lineCorner] = await (async () => {
      const b = await box(cardEl("A"));
      return colorsAt([
        [b.x + b.w / 2, b.b - 0.5],
        [b.r - 2, b.b - 0.5],
      ]);
    })();
    check(
      "look: compact puts the blue line along the bottom of the card on screen",
      line.bg === "rgb(24, 24, 24)" &&
        line.img.includes("rgb(0, 120, 212)") &&
        lineMid === "rgb(0, 120, 212)" &&
        lineCorner !== "rgb(0, 120, 212)",
      JSON.stringify({ line, lineMid, lineCorner }),
    );
    // A, first since the send, sits at the strip's left end, the view's own:
    // its top corner joins the chat above, and its bottom one rounds off
    // over the strip there, as every card's does, with no clip in this look
    // to round the view's corner.
    const lead = await json(
      `(function(){var b=${cardEl("A")},r=b.getBoundingClientRect();return{first:b===b.parentNode.firstElementChild,` +
        `corner:getComputedStyle(b).borderBottomLeftRadius,x:r.left}})()`,
    );
    const [leadTop, leadCorner, leadLine] = await (async () => {
      const b = await box(cardEl("A"));
      return colorsAt([
        [b.x + 0.5, b.y + 0.5],
        [b.x + 0.1, b.b - 2.5],
        [b.x + 0.5, b.b - 0.5],
      ]);
    })();
    check(
      "look: the card on screen first sits at the strip's left end, the view's, joining the chat at its top corner",
      lead.first &&
        Math.abs(lead.x) < 0.6 &&
        lead.corner === "8px" &&
        leadTop === CHAT &&
        leadCorner === STRIP &&
        leadLine === STRIP,
      JSON.stringify({ lead, leadTop, leadCorner, leadLine }),
    );
    await ctx.shot("session-cards-line");
    await fetch(base + "__look/seamless");
    await boot();
    await ctx.sleep(400);
    const plain = await paint("A");
    const rest = await paint("B");
    const [plainMid] = await (async () => {
      const b = await box(cardEl("A"));
      return colorsAt([[b.x + b.w / 2, b.b - 0.5]]);
    })();
    const seat = await json(
      `(function(){var b=${q(BAR)}.getBoundingClientRect(),c=${cardEl("A")}.getBoundingClientRect();return{h:b.height,ch:c.height,edge:innerHeight-c.bottom}})()`,
    );
    check(
      "look: default keeps the card on screen seamless, with no blue line",
      plain.bg === "rgb(24, 24, 24)" &&
        plain.img === "none" &&
        plainMid === "rgb(24, 24, 24)" &&
        rest.bg === "rgba(0, 0, 0, 0)",
      JSON.stringify({ plain, plainMid, rest }),
    );
    const seamLine = await lineAt();
    check(
      "look: default puts the scroll line on the view's bottom edge, the cards on it",
      seat.h === 25 &&
        seat.ch === 24 &&
        Math.abs(seat.edge - 1) < 0.6 &&
        lineOk(seamLine),
      JSON.stringify({ seat, seamLine }),
    );
    // There VS Code clips the webview to its 8px radius, and the strip runs
    // end to end under that clip, its own ends square: the clip rounds the
    // view's corners, and the card on screen at the left end (A) rounds off
    // on the clip's own curve, so no sliver of the strip shows between the
    // two, the card's color just inside the curve and the clip just outside
    // it. The card's box ends at the scroll line, 1px above the clip's foot,
    // so it reaches the foot behind the line: in the crescent between its
    // own corner and one 1px lower, which the strip would show otherwise,
    // the chat's color. The clip is emulated by a box over the whole view
    // with those corners, its shadow painting what falls outside them in a
    // color nothing else uses, and the view's own corner shows that it took.
    const ends = await json(
      `(function(){var b=${q(BAR)}.getBoundingClientRect(),a=${cardEl("A")}.getBoundingClientRect();` +
        `return{left:b.left,right:innerWidth-b.right,w:innerWidth,h:innerHeight,ax:a.left,ab:a.bottom}})()`,
    );
    const ends1 = await bandCorners();
    const CLIPPED = "rgb(255, 0, 255)";
    await ctx.evaluate(
      `(function(){var d=document.createElement("div");d.id="ccup-clip";` +
        `d.style.cssText="position:fixed;inset:0;border-radius:8px;box-shadow:0 0 0 64px #f0f;pointer-events:none;z-index:2147483647";` +
        `document.body.appendChild(d)})()`,
    );
    // Points on the corner's diagonal, 7 and 9.5px out from the center the
    // clip's 8px curve and the card's share; a device pixel (4.5 to 5 across,
    // 1.5 to 1 above the foot) wholly inside the clip and wholly outside the
    // card's own corner, in the crescent; and, three quarters along, the
    // strip just above the scroll line and the line itself.
    const diag = (d) => [8 - d / Math.SQRT2, ends.h - 8 + d / Math.SQRT2];
    const [viewCorner, clipIn, clipOut, crescent, bandFoot, lineFoot] =
      await colorsAt([
        [ends.w - 0.5, ends.h - 0.5],
        diag(7),
        diag(9.5),
        [4.75, ends.h - 1.25],
        [ends.w * 0.75, ends.h - 1.5],
        [ends.w * 0.75, ends.h - 0.5],
      ]);
    await ctx.shot("session-cards-seamless-clip");
    await ctx.evaluate(`document.getElementById("ccup-clip").remove()`);
    check(
      "look: default runs the strip end to end under VS Code's rounded clip, its own ends square, down to the scroll line",
      Math.abs(ends.left) < 0.6 &&
        Math.abs(ends.right) < 0.6 &&
        ends1 === SQUARE &&
        viewCorner === CLIPPED &&
        bandFoot === STRIP &&
        (lineFoot === CHAT || lineFoot === RUN),
      JSON.stringify({ ends, ends1, viewCorner, bandFoot, lineFoot }),
    );
    check(
      "look: the card on screen at the strip's end rounds off on the clip's own curve, reaching behind the scroll line, no sliver of the strip between",
      Math.abs(ends.ax) < 0.6 &&
        Math.abs(ends.ab - (ends.h - 1)) < 0.6 &&
        clipIn === CHAT &&
        clipOut === CLIPPED &&
        crescent === CHAT,
      JSON.stringify({ ax: ends.ax, ab: ends.ab, clipIn, clipOut, crescent }),
    );
    await ctx.shot("session-cards-seamless");
    await fetch(base + "__look/line");

    // Outside: the view framed by the page around it, an editor there
    // holding the focus. A card pressed from the editor brings the focus into
    // the view and to the input box of the session it opens here, and the
    // card on screen to its own; a session open in an editor tab is left to
    // that tab (which the host focuses), the view taking nothing. Within the view a press leaves the focus to Claude Code
    // as before: into the input box of the session it opens, unless a text
    // box of the view's own holds it. The headless page counts as focused
    // from here on, so the frame's document.hasFocus() follows where the
    // focus really sits.
    await ctx.cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
    await ctx.navigate(base + "__outer");
    const V = `document.getElementById("view").contentWindow`;
    const vx = (expr) => ctx.evaluate(`${V}.eval(${JSON.stringify(expr)})`);
    const vjson = async (expr) =>
      JSON.parse(await vx(`JSON.stringify(${expr})`));
    const vuntil = (expr, ms) =>
      until(
        `(function(){try{return ${V}.eval(${JSON.stringify(expr)})}catch(e){return false}})()`,
        ms,
      );
    const vbox = (expr) =>
      vjson(
        `(function(){var e=${expr};if(!e)return null;var r=e.getBoundingClientRect();` +
          `return{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}})()`,
      );
    // The frame sits at the page's origin, so its points are the page's.
    const vClickCard = async (k) => {
      await vx(
        `(function(){var b=${q(LIST)},e=${cardEl(k)};if(!b||!e)return;var a=e.offsetLeft-8,z=e.offsetLeft+e.offsetWidth+8;` +
          `if(a<b.scrollLeft)b.scrollLeft=Math.max(0,a);else if(z>b.scrollLeft+b.clientWidth)b.scrollLeft=z-b.clientWidth})()`,
      );
      await ctx.sleep(50);
      await click(center(await vbox(cardEl(k))));
    };
    const showing = (k) =>
      vuntil(
        `!!${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES[k])}`,
      );
    const toEditor = async () => {
      await ctx.evaluate(`document.getElementById("editor").focus()`);
      await ctx.sleep(100);
    };
    // Where the focus is: the page's own (the editor, or the view's frame),
    // and in the view whether it has the focus, on what, and whether that is
    // the input box, with the session on screen and whether it has a card.
    const where = async () => ({
      page: await ctx.evaluate(
        `document.activeElement&&document.activeElement.id`,
      ),
      ...(await vjson(
        `(function(){var a=document.activeElement;return{has:document.hasFocus(),input:a===${q(INPUT)},` +
          `on:a&&(a.id||a.getAttribute("aria-label")||a.tagName),title:${q(TITLE)}&&${q(TITLE)}.textContent,` +
          `card:window.__ccupSessionCards.rows.some(function(r){return r.active})}})()`,
      )),
    });
    const framed = await vuntil(
      `!!${q(INPUT)}&&!!window.__ccupSessionCards&&document.querySelectorAll(${JSON.stringify(CARD)}).length>=4`,
    );
    await vx(
      `window.__push({type:"session_states_update",sessions:[],activeSessionId:"${S.A}",` +
        `openSessionIds:["${S.C}"],unreadSessionKeys:[]});true`,
    );
    await ctx.sleep(200);
    await toEditor();
    const out0 = await where();
    check(
      "outside: the editor holds the focus, the view none",
      !!framed && out0.page === "editor" && !out0.has,
      JSON.stringify(out0),
    );
    await vClickCard("B");
    await showing("B");
    await ctx.sleep(400);
    const out1 = await where();
    check(
      "outside: a card pressed from the editor opens its session here, the focus in its input box",
      out1.title === TITLES.B && out1.page === "view" && out1.has && out1.input,
      JSON.stringify(out1),
    );
    await toEditor();
    let vmark = (await vjson("window.__sent")).length;
    await vClickCard("B");
    await ctx.sleep(400);
    const out2 = await where();
    const sent2 = (await vjson("window.__sent")).slice(vmark);
    check(
      "outside: the card on screen, pressed from the editor, takes the focus to its input box",
      out2.title === TITLES.B &&
        out2.page === "view" &&
        out2.has &&
        out2.input &&
        !sent2.some(
          (m) =>
            m.type === "launch_claude" ||
            m.type === "request:get_session_request",
        ),
      JSON.stringify({ out2, sent2 }),
    );
    // Left long enough for any retry of a focus request to show.
    await toEditor();
    vmark = (await vjson("window.__sent")).length;
    await vClickCard("C");
    await ctx.sleep(1800);
    const out3 = await where();
    const sent3 = (await vjson("window.__sent")).slice(vmark);
    check(
      "outside: a session open in an editor tab is left to that tab, the view taking no focus",
      out3.page === "editor" &&
        !out3.has &&
        out3.title === TITLES.B &&
        sent3.filter(
          (m) => m.type === "request:open_in_editor" && m.sessionId === S.C,
        ).length === 1,
      JSON.stringify({ out3, sent3 }),
    );
    // Within the view: from the input box, the session a card opens takes
    // the focus into its own, as Claude Code leaves it.
    await vx(`${q(INPUT)}.focus();true`);
    await vClickCard("D");
    await showing("D");
    await ctx.sleep(400);
    const in1 = await where();
    check(
      "inside: a card pressed within the view leaves the focus to Claude Code, in the input box of the session it opens",
      in1.title === TITLES.D && in1.page === "view" && in1.has && in1.input,
      JSON.stringify(in1),
    );
    // A text box of the view's own, outside the chat, keeps the focus.
    await vx(
      `(function(){var i=document.createElement("input");i.id="ccup-probe-box";` +
        `i.style.cssText="position:fixed;left:4px;top:4px;width:80px";document.body.appendChild(i);i.focus();return true})()`,
    );
    await vClickCard("E");
    await showing("E");
    await ctx.sleep(400);
    const in2 = await where();
    await vx(`document.getElementById("ccup-probe-box").remove();true`);
    check(
      "inside: a text box of the view's own keeps the focus through a press",
      in2.title === TITLES.E &&
        in2.page === "view" &&
        in2.has &&
        in2.on === "ccup-probe-box",
      JSON.stringify(in2),
    );

    // Shared: the sidebars of two windows on the one store, each storing A's
    // transcript time as it boots. A prompt sent in A in the first is
    // stored; the second, which read the store before that prompt, then
    // opens D and stores its time, and A's time from the first survives
    // that write. The first window, reloaded on a new session (as a window
    // whose saved session went stale boots, A then held nowhere), shows A's
    // card first, ahead of the others' activity times.
    await ctx.navigate(base + "__two");
    const fwin = (f) =>
      `document.getElementById(${JSON.stringify(f)}).contentWindow`;
    const fx = (f, expr) =>
      ctx.evaluate(`${fwin(f)}.eval(${JSON.stringify(expr)})`);
    const fjson = async (f, expr) =>
      JSON.parse(await fx(f, `JSON.stringify(${expr})`));
    const funtil = (f, expr, ms) =>
      until(
        `(function(){try{return ${fwin(f)}.eval(${JSON.stringify(expr)})}catch(e){return false}})()`,
        ms,
      );
    const STORE = `(function(){try{return JSON.parse(localStorage.getItem("ccup-session-cards")).sent||{}}catch(e){return{}}})()`;
    const viewUp = `!!${q(INPUT)}&&!!window.__ccupSessionCards&&document.querySelectorAll(${JSON.stringify(CARD)}).length>=4`;
    const pair =
      !!(await funtil("one", viewUp)) && !!(await funtil("two", viewUp));
    // Both boot writes land before the prompt.
    await ctx.sleep(1300);
    const t0 = Date.now();
    await fx("one", `${q(INPUT)}.focus()`);
    await ctx.insertText("A prompt in the first window");
    await key("Enter", "Enter", 13);
    const firstA = await until(`${STORE}[${JSON.stringify(S.A)}]>=${t0}`, 4000);
    // The second window opens D with a click on its card, in the lower frame.
    await fx(
      "two",
      `(function(){var b=${q(LIST)},e=${cardEl("D")};if(!b||!e)return;var a=e.offsetLeft-8,z=e.offsetLeft+e.offsetWidth+8;` +
        `if(a<b.scrollLeft)b.scrollLeft=Math.max(0,a);else if(z>b.scrollLeft+b.clientWidth)b.scrollLeft=z-b.clientWidth})()`,
    );
    await ctx.sleep(50);
    const lower = await ctx.evaluate(
      `document.getElementById("two").getBoundingClientRect().top`,
    );
    const dBox = await fjson(
      "two",
      `(function(){var r=${cardEl("D")}.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}})()`,
    );
    await click({ x: dBox.x + dBox.w / 2, y: lower + dBox.y + dBox.h / 2 });
    const openedD = await funtil(
      "two",
      `!!${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES.D)}`,
    );
    const wroteD = await until(
      `typeof ${STORE}[${JSON.stringify(S.D)}]==="number"`,
      4000,
    );
    const shared = await json(STORE);
    check(
      "shared: a later write by a window that read the store before a prompt keeps that prompt's time",
      pair && !!firstA && !!openedD && !!wroteD && shared[S.A] >= t0,
      JSON.stringify({
        pair,
        firstA: !!firstA,
        openedD: !!openedD,
        wroteD: !!wroteD,
        aSinceSend: shared[S.A] - t0,
      }),
    );
    await fx("one", `window.__gone=true;location.replace("/?boot=new");true`);
    const reloaded = await funtil("one", `!window.__gone&&${viewUp}`);
    await ctx.sleep(400);
    const order1 = (
      await fjson(
        "one",
        `[].map.call(document.querySelectorAll(${JSON.stringify(CARD)}),function(b){return[b.dataset.id,b.hasAttribute("data-active")]})`,
      )
    )
      .map(([i, a]) => `${LETTER[i] ?? "?"}${a ? "*" : ""}`)
      .join(" ");
    check(
      "shared: the first window, reloaded on a new session, shows the card of the session it last sent to first",
      !!reloaded && order1.startsWith("A ") && !order1.includes("*"),
      order1,
    );

    // Drafts and answers, on a view booted afresh on an empty store (A on
    // screen, the rest by the list's activity): a session left with a
    // message unsent takes a place at the front, the next one behind it,
    // while the card on screen stays where it is as you type; an answer
    // moves its session first behind the drafts.
    await ctx.navigate(base + "__fresh");
    const freshUp =
      !!(await boot()) &&
      !!(await until(
        `document.querySelectorAll(${JSON.stringify(CARD)}).length===6`,
      ));
    await ctx.sleep(400);
    const go = async (k) => {
      await clickCard(k);
      await until(
        `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES[k])}`,
      );
      await ctx.sleep(300);
    };
    const typeIn = async (text) => {
      await ctx.evaluate(`${q(INPUT)}.focus()`);
      await ctx.insertText(text);
      await ctx.sleep(300);
    };
    const aria = (k) => ctx.evaluate(`${cardEl(k)}.getAttribute("aria-label")`);
    // What a build that keeps no draft per session (before 2.1.300) shows
    // instead: the box's text goes as you move off, so no card moves for
    // it and none takes the dot, while an answer still moves its session
    // first.
    const X = keepsDrafts
      ? {
          fill1: "B- C- A+ D- E- F-",
          order2: "A B C* D E F",
          fill2: "A+ B- C- D- E- F-",
          order3: "A B C* D E F",
          order4: "A C B D* E F",
          an0: "A C B D* E F",
          an1: "A C D* B E F",
          an2: "A C D* B E! F!",
          an3: "A C E D* B F",
        }
      : {
          fill1: "B- C- A- D- E- F-",
          order2: "B C* A D E F",
          fill2: "B- C- A- D- E- F-",
          order3: "B C* A D E F",
          order4: "B C A D* E F",
          an0: "B C A D* E F",
          an1: "D* B C A E F",
          an2: "D* B C A E! F!",
          an3: "E D* B C A F",
        };
    const dq0 = await strip();
    await typeIn("Draft in A");
    const dq1 = {
      order: await strip(),
      fill: await fills(),
      a: await ring("A"),
    };
    await go("C");
    const dq2 = {
      order: await strip(),
      fill: await fills(),
      a: await ring("A"),
      why: await aria("A"),
    };
    await typeIn("Draft in C");
    const dq3 = await strip();
    await go("D");
    const dq4 = await strip();
    if (keepsDrafts) {
      check(
        "drafts: typing in the session on screen moves no card, its circle a still dot in its own color",
        freshUp &&
          dq0 === "B C A* D E F" &&
          dq1.order === dq0 &&
          dq1.fill === X.fill1 &&
          dq1.a.bg === composer &&
          dq1.a.ink === composer,
        JSON.stringify({ dq0, dq1 }),
      );
      check(
        "drafts: left with a draft, a session moves first, a still dot in the card's grey, its label saying so",
        dq2.order === X.order2 &&
          dq2.fill === X.fill2 &&
          dq2.a.bg === "rgb(157, 157, 157)" &&
          dq2.a.ink === "rgb(157, 157, 157)" &&
          dq2.why === `${TITLES.A} ${String.fromCharCode(8212)} draft`,
        JSON.stringify(dq2),
      );
      check(
        "drafts: a later draft queues behind the earlier one, the card on screen staying put as you type",
        dq3 === X.order3 && dq4 === X.order4,
        `${dq3} -> ${dq4}`,
      );
    } else
      check(
        "drafts: a build that keeps no draft per session moves no card for a box's text and shows no draft's dot",
        freshUp &&
          dq0 === "B C A* D E F" &&
          dq1.order === dq0 &&
          dq1.fill === X.fill1 &&
          dq2.order === X.order2 &&
          dq2.fill === X.fill2 &&
          dq2.why === TITLES.A &&
          dq3 === X.order3 &&
          dq4 === X.order4,
        JSON.stringify({ dq0, dq1, dq2, dq3, dq4 }),
      );
    // Answers in D, on screen: a prompt taken back moves nothing, and one you
    // allow (its Yes pressed once Claude Code arms it) moves D first behind
    // the drafts.
    const ridD = await ctx.evaluate(`window.__permit(${JSON.stringify(S.D)})`);
    await ctx.sleep(300);
    await ctx.evaluate(`window.__unpermit(${JSON.stringify(ridD)})`);
    await ctx.sleep(300);
    const an0 = await strip();
    const YES = `[].find.call(document.querySelectorAll("button"),function(b){return /(^|\\s)Yes$/.test(b.textContent.trim())&&!b.disabled&&b.offsetParent!==null})`;
    await ctx.evaluate(`window.__permit(${JSON.stringify(S.D)})`);
    const armed = await until(`!!(${YES})`, 5000);
    if (armed) await click(center(await box(YES)));
    await ctx.sleep(300);
    const an1 = { order: await strip(), left: await ctx.evaluate(`!(${YES})`) };
    check(
      "answers: allowing a permission prompt moves its session first behind the drafts, a prompt taken back does not",
      an0 === X.an0 && !!armed && an1.left && an1.order === X.an1,
      JSON.stringify({ an0, armed: !!armed, an1 }),
    );
    // E and F in editor tabs, both waiting on you; then E works on (your
    // answer there) and F goes idle (its turn stopped).
    const tabsEF = (e, f) =>
      ctx.evaluate(
        `window.__push({type:"session_states_update",sessions:[{sessionId:"${S.E}",state:"${e}",title:"${TITLES.E}"},` +
          `{sessionId:"${S.F}",state:"${f}",title:"${TITLES.F}"}],activeSessionId:"${S.D}",` +
          `openSessionIds:["${S.E}","${S.F}"],unreadSessionKeys:[],liveElsewhereSessions:[]})`,
      );
    await tabsEF("waiting_input", "waiting_input");
    await ctx.sleep(200);
    const an2 = await strip();
    await tabsEF("running", "idle");
    await ctx.sleep(200);
    const an3 = { order: await strip(), fill: await fills() };
    check(
      "answers: a session in an editor tab going from waiting on you to work moves first behind the drafts, one going idle does not",
      an2 === X.an2 &&
        an3.order === X.an3 &&
        an3.fill.includes("E~") &&
        an3.fill.includes("F-"),
      JSON.stringify({ an2, an3 }),
    );
    if (keepsDrafts) {
      // A request waiting on you in A, a draft behind the one on screen: amber
      // over the draft's dot, which is back once the host takes it back.
      const ridA = await ctx.evaluate(
        `window.__permit(${JSON.stringify(S.A)})`,
      );
      await ctx.sleep(300);
      const dq5 = { order: await strip(), why: await aria("A") };
      await ctx.evaluate(`window.__unpermit(${JSON.stringify(ridA)})`);
      await ctx.sleep(300);
      const dq6 = {
        order: await strip(),
        fill: await fills(),
        why: await aria("A"),
      };
      check(
        "drafts: a request waiting on you shows amber over the draft's dot, the dot back once it is taken back, the place kept",
        dq5.order === "A! C E D* B F" &&
          dq5.why.endsWith("awaiting input") &&
          dq6.order === "A C E D* B F" &&
          dq6.fill.startsWith("A+ ") &&
          dq6.why.endsWith("draft"),
        JSON.stringify({ dq5, dq6 }),
      );
      // Back in A, its draft in the box and its card where it was; sent, the
      // draft gives up its place, A first behind the draft left (C).
      await go("A");
      const dq7 = { order: await strip(), text: await boxText() };
      await ctx.evaluate(`${q(INPUT)}.focus()`);
      await key("Enter", "Enter", 13);
      const ranA = await until(
        `Object.keys(window.__lives).some(function(c){return window.__lives[c].sid===${JSON.stringify(S.A)}})`,
        5000,
      );
      await ctx.sleep(300);
      const dq8 = await strip();
      check(
        "drafts: back on a draft its card stays put; sent, the draft gives up its place, its session first behind the drafts left",
        dq7.order === "A* C E D B F" &&
          dq7.text === "Draft in A" &&
          !!ranA &&
          dq8 === "C A* E D B F",
        JSON.stringify({ dq7, ranA: !!ranA, dq8 }),
      );
      // A new draft in A while its turn runs, left for B: it queues behind C,
      // breathing; its turn ends unseen, green; back in A, a still dot in its
      // own color, the place kept throughout.
      await typeIn("Second draft in A");
      const dq9 = await strip();
      await go("B");
      const dq10 = { order: await strip(), fill: await fills() };
      await ctx.evaluate(`window.__finish(${JSON.stringify(S.A)})`);
      await ctx.sleep(500);
      const dq11 = await strip();
      await go("A");
      const dq12 = {
        order: await strip(),
        fill: await fills(),
        a: await ring("A"),
        text: await boxText(),
      };
      check(
        "drafts: a draft whose turn runs breathes, turns green once the turn ends unseen, and keeps its place throughout",
        dq9 === "C A* E D B F" &&
          dq10.order === "C A E D B* F" &&
          dq10.fill.includes("A~") &&
          dq11 === "C A+ E D B* F",
        JSON.stringify({ dq9, dq10, dq11 }),
      );
      check(
        "drafts: back on it, a still dot in its own color, the draft in the box, the card where it was",
        dq12.order === "C A* E D B F" &&
          dq12.fill.includes("A+") &&
          dq12.a.bg === composer &&
          dq12.text === "Second draft in A",
        JSON.stringify(dq12),
      );
      // C emptied while on screen keeps its card where it is, its circle a
      // ring; left, it gives up its place, back among the rest by its last
      // prompt.
      await go("C");
      await ctx.evaluate(
        `${q(INPUT)}.focus();document.execCommand("selectAll");true`,
      );
      await key("Backspace", "Backspace", 8);
      await ctx.sleep(300);
      const dq13 = {
        order: await strip(),
        fill: await fills(),
        text: await boxText(),
      };
      await go("B");
      const dq14 = await strip();
      check(
        "drafts: emptied, a draft's card stays put while on screen; left, it gives up its place, back among the rest by its last message",
        dq13.text === "" &&
          dq13.order === "C* A E D B F" &&
          dq13.fill.startsWith("C- ") &&
          dq14 === "A E D B* C F",
        JSON.stringify({ dq13, dq14 }),
      );
    }

    // Background: a turn that ends while an agent of its still runs in the
    // background keeps its card breathing orange, never green, until the CLI
    // lists the agent no more; then the turn that ended unseen turns it green.
    // A shell left running beside it keeps nothing back, before or after.
    await ctx.navigate(base + "__fresh");
    const bgUp = !!(await boot());
    await ctx.sleep(400);
    const tasksA = (list) =>
      ctx.evaluate(
        `window.__io(window.__chan[${JSON.stringify(S.A)}],{type:"system",subtype:"background_tasks_changed",` +
          `tasks:${JSON.stringify(list)},session_id:${JSON.stringify(S.A)},uuid:crypto.randomUUID()});true`,
      );
    const AGENT = {
      task_id: "agent_1",
      task_type: "local_agent",
      description: "Review the tests",
    };
    const SHELL = {
      task_id: "bash_1",
      task_type: "local_bash",
      description: "npm test",
    };
    await send("Run the tests in the background.");
    const bgRan = await until(
      `Object.keys(window.__lives).some(function(c){return window.__lives[c].sid===${JSON.stringify(S.A)}})`,
      5000,
    );
    await ctx.sleep(300);
    await tasksA([AGENT, SHELL]);
    await ctx.sleep(200);
    await go("C");
    await ctx.evaluate(`window.__finish(${JSON.stringify(S.A)})`);
    await ctx.sleep(500);
    const bg1 = {
      strip: await strip(),
      fill: await fills(),
      why: await aria("A"),
      busy: await ctx.evaluate(
        `window.__ccupSessionCards.rows.find(function(r){return r.id===${JSON.stringify(S.A)}}).s.busy.value`,
      ),
      bg: await ctx.evaluate(
        `getComputedStyle(${cardEl("A")}.firstChild).backgroundColor`,
      ),
    };
    await tasksA([SHELL]);
    await ctx.sleep(500);
    const bg2 = { strip: await strip(), fill: await fills() };
    check(
      "at work: a turn that ends while a background agent of its runs keeps the card breathing orange, not green, until the agent is gone, though a shell runs on",
      bgUp &&
        !!bgRan &&
        bg1.busy === false &&
        bg1.fill.includes("A~") &&
        !bg1.strip.includes("A+") &&
        bg1.bg === RUN &&
        bg1.why.endsWith("running") &&
        bg2.strip.includes("A+") &&
        bg2.fill.includes("A+"),
      JSON.stringify({ bgRan: !!bgRan, bg1, bg2 }),
    );

    // Shell: a turn that ends with a shell of its still running, and with the
    // watch for comments that publishing an artifact starts, which lasts as
    // long as the session's process, is over. Its card turns green unseen, is
    // an orange dot standing still on screen and then behind another session,
    // and a ring once the shell has ended, though the watch runs on: the CLI
    // marks it ambient, no activity. A view that drops that mark (before
    // 2.1.333, and in the old look before 2.1.341) takes the watch for a
    // monitor; one that keeps it, by whatever name, has a true in its entry.
    const WATCH = {
      task_id: "watch_1",
      task_type: "monitor_ws",
      description: "Live updates for an artifact",
      ambient: true,
    };
    const watchA = async () => ({
      ...(await json(
        `(function(){var s=window.__ccupSessionCards.rows.find(function(r){return r.id===${JSON.stringify(S.A)}}).s,` +
          `t=s.backgroundTasks?[...s.backgroundTasks.value.values()]:[];` +
          `return{busy:s.busy.value,agents:s.backgroundTaskIds.value.size,tasks:t.map(function(x){return x.taskType}),` +
          `told:t.every(function(x){return x.taskId!=="watch_1"||Object.values(x).includes(true)}),` +
          `bg:getComputedStyle(${cardEl("A")}.firstChild).backgroundColor,` +
          `works:${cardEl("A")}.hasAttribute("data-working")}})()`,
      )),
      why: await aria("A"),
    });
    await go("A");
    await send("Publish the page and run the tests.");
    const amRan = await until(
      `Object.keys(window.__lives).some(function(c){return window.__lives[c].sid===${JSON.stringify(S.A)}})`,
      5000,
    );
    await ctx.sleep(300);
    await tasksA([WATCH, SHELL]);
    await go("C");
    await ctx.evaluate(`window.__finish(${JSON.stringify(S.A)})`);
    await ctx.sleep(500);
    const am1 = { ...(await watchA()), strip: await strip() };
    await go("A");
    const am2 = { ...(await watchA()), fill: await fills() };
    await go("C");
    const am3 = { ...(await watchA()), fill: await fills() };
    await tasksA([WATCH]);
    await ctx.sleep(500);
    const am4 = { ...(await watchA()), fill: await fills() };
    check(
      "at work: a turn that ends with a shell and the watch on an artifact running turns the card green, then a still orange dot on screen and behind, and a ring once the shell is gone",
      !!amRan &&
        [am1, am2, am3].every(
          (v) =>
            v.busy === false &&
            v.agents === 0 &&
            v.tasks.join() === "monitor_ws,local_bash" &&
            !v.works,
        ) &&
        am1.strip.includes("A+") &&
        am1.why === `${TITLES.A} — turn finished, a task still running` &&
        [am2, am3, ...(am4.told ? [] : [am4])].every(
          (v) =>
            v.fill.includes("A+") &&
            v.bg === RUN &&
            v.why === `${TITLES.A} — a task still running`,
        ) &&
        (!am4.told || (am4.fill.includes("A-") && am4.why === TITLES.A)),
      JSON.stringify({ amRan: !!amRan, am1, am2, am3, am4 }),
    );

    // Unlisted: sessions the host reports before the list can take them. A
    // session an editor tab starts (as the Start session button of a
    // suggested task does) is reported once the CLI names it, when its
    // transcript holds no prompt yet, so the first read leaves it out and
    // the prompt reaches the file a moment later (150ms here); the read 2s
    // on takes it. The same goes for a session a terminal of this project
    // holds, while one of another project asks for nothing. One the list
    // never takes asks for a read and one more 2s on for each state it
    // shows, and no more. And a read in flight as a session is reported,
    // which began before the session could be listed, is followed at once
    // by one of its own rather than joined.
    await ctx.navigate(base + "__fresh");
    const ulUp = !!(await boot());
    await ctx.sleep(400);
    const report = (sessions, away = []) =>
      ctx.evaluate(
        `window.__push(${JSON.stringify({
          type: "session_states_update",
          sessions,
          activeSessionId: sessions[0]?.sessionId ?? "",
          openSessionIds: sessions.map((x) => x.sessionId),
          unreadSessionKeys: [],
          liveElsewhereSessions: away,
        })});true`,
      );
    let ul = (await sent()).length;
    await ctx.evaluate(
      `window.__then=function(){window.__listed.push("H")};true`,
    );
    await report([{ sessionId: S.H, state: "running", title: TITLES.H }]);
    const hEarly = await until(`!!${cardEl("H")}`, 1000);
    const hCard = await until(`!!${cardEl("H")}`, 4000);
    const hUl = { reads: await reads(ul), strip: await strip() };
    check(
      "unlisted: a session an editor tab starts, reported before the list can take it, gets its card from the read 2s on, first",
      ulUp &&
        !hEarly &&
        !!hCard &&
        hUl.reads.join() === "state_sync,state_sync_retry" &&
        hUl.strip.startsWith("H "),
      JSON.stringify({ hEarly: !!hEarly, hCard: !!hCard, ...hUl }),
    );
    ul = (await sent()).length;
    await ctx.evaluate(
      `window.__then=function(){window.__listed.push("T")};true`,
    );
    await report(
      [],
      [
        {
          sessionId: S.T,
          holder: "terminal",
          activity: "running",
          sameProject: true,
        },
        {
          sessionId: S.O,
          holder: "terminal",
          activity: "running",
          sameProject: false,
        },
      ],
    );
    const tCard = await until(`!!${cardEl("T")}`, 4000);
    await ctx.sleep(2500);
    const tUl = {
      reads: await reads(ul),
      other: await ctx.evaluate(`!!${cardEl("O")}`),
    };
    check(
      "unlisted: a session a terminal of this project holds gets its card the same way, while another project's asks for nothing",
      !!tCard &&
        tUl.reads.join() === "state_sync,state_sync_retry" &&
        !tUl.other,
      JSON.stringify({ tCard: !!tCard, ...tUl }),
    );
    ul = (await sent()).length;
    await report([{ sessionId: S.K, state: "idle", title: TITLES.K }]);
    await ctx.sleep(4500);
    const kIdle = await reads(ul);
    await report([{ sessionId: S.K, state: "running", title: TITLES.K }]);
    await ctx.sleep(3000);
    const kRun = (await reads(ul)).slice(kIdle.length);
    check(
      "unlisted: a session the list never takes asks for a read and one more 2s on for each state it shows, then no more",
      kIdle.join() === "state_sync,state_sync_retry" &&
        kRun.join() === "state_sync,state_sync_retry" &&
        !(await ctx.evaluate(`!!${cardEl("K")}`)),
      JSON.stringify({ kIdle, kRun }),
    );
    // Claude Code's own read as the store changes, answered late here, holds
    // the list as it stood before I could be listed.
    ul = (await sent()).length;
    await ctx.evaluate(
      `window.__slowList=600;window.__push({type:"session_store_changed"});true`,
    );
    const inFlight = await until(
      `window.__sent.slice(${ul}).some(function(m){return m.type==="request:list_sessions_request"})`,
      2000,
    );
    await ctx.evaluate(`window.__slowList=0;window.__listed.push("I");true`);
    await report([{ sessionId: S.I, state: "running", title: TITLES.I }]);
    const iCard = await until(`!!${cardEl("I")}`, 1500);
    const iReads = await reads(ul);
    check(
      "unlisted: a session reported while a read is in flight gets a read of its own after that one, its card coming at once",
      !!inFlight && !!iCard && iReads.join() === "store_sync,state_sync",
      JSON.stringify({ inFlight: !!inFlight, iCard: !!iCard, iReads }),
    );

    // Selection: the editor's selection goes along to the session a card
    // opens, as it stands, rather than the one that session last had or
    // none, as the session on screen shows it (Claude Code hands each change
    // to that session alone, and natively a pick in the Session history
    // dropdown shows the session's last one, which the always-on
    // selectionFollows point changes, see selection-follows.mjs). A
    // selection dismissed in a session stays dismissed there, a caret shows
    // its file by name, and with nothing in the editor no session shows one.
    // A card's switch asks the host for nothing a pick in the dropdown does
    // not, since the selection comes from the view's own copy.
    const CHIP = '[title^="Showing Claude your current file selection"]';
    const chip = () =>
      ctx.evaluate(
        `(function(){var e=${q(CHIP)};return e?e.textContent:null})()`,
      );
    const select = (sel) =>
      ctx.evaluate(
        `window.__push(${JSON.stringify({ type: "selection_changed", ...(sel && { selection: sel }) })});true`,
      );
    const FILE = "/work/src/app.ts";
    const lines = (a, b) => ({
      filePath: FILE,
      sourceUri: `file://${FILE}`,
      startLine: a,
      endLine: b,
      startColumn: 0,
      endColumn: 4,
      selectedText: Array.from(
        { length: b - a + 1 },
        (_, i) => `line ${a + i}`,
      ).join("\n"),
    });
    const caret = (a) => ({
      filePath: FILE,
      sourceUri: `file://${FILE}`,
      startLine: a,
      endLine: a,
    });
    // What the page posts from a moment on: each message's type, a request
    // by its own.
    const postedFrom = async (n) => (await sent()).slice(n).map((m) => m.type);
    // A pick in the dropdown first, from A with lines selected to B.
    // The history dialog, renamed "Session history" in 2.1.334.
    const DLG =
      '[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])';
    await ctx.navigate(base + "__fresh");
    const histUp = !!(await boot());
    await ctx.sleep(400);
    await select(lines(10, 14));
    await until(`!!${q(CHIP)}`, 3000);
    await ctx.evaluate(`${q('[aria-label="Session history"]')}.click()`);
    const dialog = await until(`!!${q(DLG)}`);
    const h0 = (await sent()).length;
    const picked = await ctx.evaluate(
      `(function(){var r=[].find.call(document.querySelectorAll(${JSON.stringify(`${DLG} button[id]`)}),function(b){` +
        `return b.textContent.indexOf(${JSON.stringify(TITLES.B)})>=0});if(r)r.click();return!!r})()`,
    );
    await until(
      `${q(TITLE)}&&${q(TITLE)}.textContent===${JSON.stringify(TITLES.B)}`,
    );
    await ctx.sleep(600);
    const viaList = { posted: await postedFrom(h0), chip: await chip() };
    // The same switch by card.
    await ctx.navigate(base + "__fresh");
    const selUp = !!(await boot());
    await ctx.sleep(400);
    await select(lines(10, 14));
    const sel0 = await until(`${q(CHIP)}&&${q(CHIP)}.textContent`, 3000);
    const c0 = (await sent()).length;
    await go("B");
    await ctx.sleep(300);
    const viaCard = { posted: await postedFrom(c0), chip: await chip() };
    check(
      "selection: the session a card opens shows the editor's selection as it stands",
      selUp &&
        sel0 === "5 lines selected" &&
        viaCard.chip === "5 lines selected",
      JSON.stringify({ sel0, card: viaCard.chip, list: viaList.chip }),
    );
    // A new selection in B, then back to A, which last had the first one.
    await select(lines(20, 22));
    await ctx.sleep(200);
    const sel1 = await chip();
    await go("A");
    const sel2 = await chip();
    check(
      "selection: back on a session, the selection as it stands, not the one it last had",
      sel1 === "3 lines selected" && sel2 === "3 lines selected",
      JSON.stringify({ sel1, sel2 }),
    );
    // Dismissed in A: C shows it, A again shows none, and a new selection
    // shows in A.
    const REMOVE = `(${q(CHIP)}&&${q(CHIP)}.parentElement.querySelector('[aria-label="Remove from message"]'))`;
    const removable = !!(await ctx.evaluate(`!!${REMOVE}`));
    if (removable) await click(center(await box(REMOVE)));
    await ctx.sleep(200);
    const sel3 = await chip();
    await go("C");
    const sel4 = await chip();
    await go("A");
    const sel5 = await chip();
    await select(lines(10, 14));
    await ctx.sleep(200);
    const sel6 = await chip();
    check(
      "selection: one dismissed in a session stays dismissed there through switches, the others showing it, until the selection changes",
      removable &&
        sel3 === null &&
        sel4 === "3 lines selected" &&
        sel5 === null &&
        sel6 === "5 lines selected",
      JSON.stringify({ removable, sel3, sel4, sel5, sel6 }),
    );
    // A caret, then nothing in the editor.
    await select(caret(7));
    await ctx.sleep(200);
    const sel7 = await chip();
    await go("D");
    const sel8 = await chip();
    await select(undefined);
    await ctx.sleep(200);
    const sel9 = await chip();
    await go("B");
    const sel10 = await chip();
    check(
      "selection: a caret shows its file by name in the session a card opens, and with nothing in the editor no session shows one",
      sel7 === "app.ts" && sel8 === "app.ts" && sel9 === null && sel10 === null,
      JSON.stringify({ sel7, sel8, sel9, sel10 }),
    );
    const extra = viaCard.posted.filter((t) => !viaList.posted.includes(t));
    check(
      "selection: a card's switch asks the host for nothing a pick in the Session history dropdown does not",
      histUp &&
        !!dialog &&
        picked &&
        viaList.posted.length > 0 &&
        extra.length === 0 &&
        !viaCard.posted.includes("request:get_current_selection"),
      JSON.stringify({ card: viaCard.posted, list: viaList.posted }),
    );

    // Editor tab: no strip at all.
    await ctx.navigate(base + "?editor=1");
    const tab = await until(`!!${q(INPUT)}`);
    await ctx.sleep(600);
    check(
      "editor: an editor tab gets no strip",
      !!tab && (await ctx.evaluate(`!window.__ccupSessionCards&&!${q(BAR)}`)),
    );

    // Empty: nothing to show, so no strip and the native gap.
    await ctx.navigate(base + "?s=none");
    await until(`!!${q(INPUT)}`);
    await ctx.sleep(800);
    const empty = await json(
      `(function(){var b=${q(BAR)},f=${q(BOX)};return{hidden:!b||b.hidden,marked:!!document.querySelector("[data-ccup-cards]"),bottom:f&&getComputedStyle(f).bottom}})()`,
    );
    check(
      "empty: the strip stays hidden and the input box keeps its 16px",
      empty.hidden && !empty.marked && empty.bottom === "16px",
      JSON.stringify(empty),
    );

    const err = await ctx.evaluate(
      `document.getElementById("claude-error").textContent`,
    );
    check("no error surfaced", !err, err.slice(0, 200));

    // The new look: the strip end to end with no button, and the cards'
    // corners on the radius VS Code gives the secondary side bar's card.
    if (
      hasLook &&
      check("look: the patcher builds the strip in the new look", !!lookJs)
    ) {
      await fetch(base + "__look/newLook");
      const lookUp = !!(await boot("?look=new"));
      await ctx.sleep(400);
      const geo = await json(
        `(function(){var b=${q(BAR)},r=b.getBoundingClientRect(),L=${q(LIST)}.getBoundingClientRect();` +
          `return{look:document.body.dataset.look,left:r.left,right:innerWidth-r.right,band:[L.left-r.left,r.right-L.right],` +
          `buttons:b.querySelectorAll("button:not(.ccup-card)").length}})()`,
      );
      check(
        "look: the strip spans the view end to end, no button beside the cards",
        lookUp &&
          geo.look === "new" &&
          Math.abs(geo.left) < 0.6 &&
          Math.abs(geo.right) < 0.6 &&
          Math.abs(geo.band[0]) < 0.6 &&
          Math.abs(geo.band[1]) < 0.6 &&
          geo.buttons === 0,
        JSON.stringify(geo),
      );
      // The scroll line under the cards as in the old look: the chat's
      // background, and the clay mark over the part of the strip in view,
      // one card's scroll moving it one card's share.
      const lookLine = await lineAt();
      const lookS0 = await ctx.evaluate(`${q(LIST)}.scrollLeft`);
      await scrollTo(
        `Math.min(L.scrollWidth-L.clientWidth,${lookS0}+parseFloat(L.style.getPropertyValue("--ccup-card-w")))`,
      );
      const lookLine1 = await lineAt();
      await scrollTo(String(lookS0));
      // A strip already at its end stays there, and its mark with it.
      const lookMoved = lookLine1.m.l - lookLine.m.l;
      const lookAtEnd =
        Math.abs(lookLine.m.r - (lookLine.m.x + lookLine.m.w)) < 0.6;
      check(
        "look: the scroll line and its clay mark run under the cards in the new look too",
        lineOk(lookLine) &&
          lineOk(lookLine1) &&
          Math.abs(lookMoved - (lookAtEnd ? 0 : lookLine.m.w / lookLine.m.n)) <
            0.6,
        JSON.stringify({ lookLine, lookLine1 }),
      );
      // A step up for reading: each card as tall as a row of the look's own
      // Session history dropdown (the chat's font size and 15px more, 28px
      // at the least), its title in the look's secondary text size (as its
      // tip, the look's own, takes it), at the stub's 13px chat font and the
      // user's 15.25px; the band that and its groove here (the compact
      // form); and still one more whole card in view for every 300px.
      const lookSize = async (px) => {
        await ctx.evaluate(
          px
            ? `document.documentElement.style.setProperty("--vscode-chat-font-size","${px}px")`
            : `document.documentElement.style.removeProperty("--vscode-chat-font-size")`,
        );
        await ctx.sleep(150);
        return json(
          `(function(){var c=${q(CARD)},l=c.lastChild,b=${q(LIST)}.getBoundingClientRect(),p=document.createElement("span");` +
            `p.style.fontSize="var(--app-font-size-secondary)";document.body.appendChild(p);var sec=getComputedStyle(p).fontSize;p.remove();` +
            `return{h:c.getBoundingClientRect().height,band:b.height,text:getComputedStyle(l).fontSize,sec:sec}})()`,
        );
      };
      const z13 = await lookSize(0);
      const z15 = await lookSize(15.25);
      await showCard("B");
      await ctx.sleep(50);
      await ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        ...center(await box(cardEl("B"))),
      });
      const tipSize = await until(
        `(function(){var t=[].find.call(document.querySelectorAll(".ccup-hover-tip"),function(e){return e.style.display==="block"});` +
          `return t&&getComputedStyle(t).fontSize})()`,
        1500,
      );
      await ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: 5,
        y: 5,
      });
      await lookSize(0);
      check(
        "look: cards as tall as the look's own session rows, titles in its secondary text size, as their tips",
        z13.h === 28 &&
          z13.band === 29 &&
          z13.text === "12px" &&
          z13.text === z13.sec &&
          Math.abs(z15.h - 30.25) < 0.01 &&
          Math.abs(z15.band - 31.25) < 0.01 &&
          z15.text === z15.sec &&
          Math.abs(parseFloat(z15.text) - (15.25 * 12) / 13) < 0.01 &&
          tipSize === z15.text,
        JSON.stringify({ z13, z15, tipSize }),
      );
      const shL = sharesOk(await layout());
      check(
        "look: at 420px still two whole cards in view, each half the strip",
        shL.ok && shL.K === 2,
        JSON.stringify(shL),
      );
      // The input box 8px above the strip, clear, the look's own room below
      // the box set to that.
      const gapL = await json(
        `(function(){var b=${q(BAR)}.getBoundingClientRect(),c=${q(BOX)},f=c.querySelector("fieldset");` +
          `return{gap:b.top-c.getBoundingClientRect().bottom,box:f?b.top-f.getBoundingClientRect().bottom:null,` +
          `below:getComputedStyle(c).getPropertyValue("--below-box").trim()}})()`,
      );
      check(
        "look: the input box sits 8px above the strip, the look's own room below the box the same",
        Math.abs(gapL.gap - 8) < 0.6 &&
          (gapL.box === null || Math.abs(gapL.box - 8) < 0.6) &&
          gapL.below === "8px",
        JSON.stringify(gapL),
      );
      // The card on screen's bottom corner and shoulder, an idle card's
      // corner, and the card on screen's square top, with VS Code's radii
      // set on the view as VS Code sets them: the secondary side bar's and
      // its large one, the large one alone, or neither. Claude Code's own
      // large radius, the input box's, is set apart throughout, which the
      // cards no longer take.
      const radiusWith = async (vars) => {
        const all = { "--corner-radius-large": "11px", ...vars };
        await ctx.evaluate(
          `(function(){var s=document.documentElement.style;` +
            Object.entries(all)
              .map(
                ([k, v]) =>
                  `s.setProperty(${JSON.stringify(k)},${JSON.stringify(v)});`,
              )
              .join("") +
            `return true})()`,
        );
        await ctx.sleep(100);
        const r = await ctx.evaluate(
          `(function(){var A=${cardEl("A")},C=document.querySelector(${JSON.stringify(`${CARD}:not([data-active])`)});` +
            `return[getComputedStyle(A).borderBottomLeftRadius,getComputedStyle(A,"::before").width,` +
            `getComputedStyle(C).borderTopLeftRadius,getComputedStyle(A).borderTopLeftRadius].join(" ")})()`,
        );
        await ctx.evaluate(
          `(function(){var s=document.documentElement.style;` +
            Object.keys(all)
              .map((k) => `s.removeProperty(${JSON.stringify(k)});`)
              .join("") +
            `return true})()`,
        );
        return r;
      };
      const rBar = await radiusWith({
        "--vscode-secondarySideBar-cornerRadius": "5px",
        "--vscode-cornerRadius-large": "6px",
      });
      const rLarge = await radiusWith({ "--vscode-cornerRadius-large": "6px" });
      const rNone = await radiusWith({});
      check(
        "look: the cards' corners and shoulders take the secondary side bar's radius, else VS Code's large one, else 8px, never the input box's",
        rBar === "5px 5px 5px 0px" &&
          rLarge === "6px 6px 6px 0px" &&
          rNone === "8px 8px 8px 0px",
        JSON.stringify({ rBar, rLarge, rNone }),
      );
      // The marks, B waiting on you, E at work, D finished unseen, C idle,
      // beside Claude Code's own on probes: a running session's dot as a row
      // of its Session history has it, for its color, and the dot of a running
      // call in the transcript, which has a halo from 2.1.339.
      await ctx.evaluate(
        `window.__push({type:"session_states_update",sessions:[{sessionId:"${S.B}",state:"waiting_input",title:"${TITLES.B}"},` +
          `{sessionId:"${S.E}",state:"running",title:"${TITLES.E}"}],activeSessionId:"${S.A}",openSessionIds:["${S.B}"],unreadSessionKeys:["${S.D}"]})`,
      );
      await ctx.sleep(200);
      const sheet = readFileSync(join(dir, "newLook.css"), "utf8");
      const CALL = sheet.match(
        /\.(timelineMessage_[-\w]+)\.(dotProgress_[-\w]+):before\{[^}]*box-shadow:0 0 0 /,
      );
      const ROW = native.match(
        /statusDot:"(statusDot_[-\w]+)",statusDotRunning:"(statusDotRunning_[-\w]+)"/,
      );
      const m = await json(
        `(function(){var look=function(e,p){var s=getComputedStyle(e,p);return{bg:s.backgroundColor,mask:s.maskImage,halo:s.boxShadow}};` +
          `var card=function(b){var d=b.firstChild.getBoundingClientRect(),x=b.getBoundingClientRect().x;` +
          `return Object.assign(look(b.firstChild),{w:d.width,mid:d.x+d.width/2-x,title:b.lastChild.getBoundingClientRect().x-x})};` +
          `var probe=function(c,state,p){var e=document.createElement("span");e.className=c;if(state)e.dataset.statusDot=state;` +
          `document.body.appendChild(e);var v=look(e,p);e.remove();return v};` +
          `return{A:card(${cardEl("A")}),B:card(${cardEl("B")}),C:card(${cardEl("C")}),D:card(${cardEl("D")}),E:card(${cardEl("E")}),` +
          `row:probe(${JSON.stringify(ROW?.slice(1).join(" ") ?? "")},"running"),` +
          `call:${CALL ? `probe(${JSON.stringify(CALL.slice(1).join(" "))},"","::before")` : "null"}}})()`,
      );
      // The wave of a card at work: the film of its steps behind the mark, and
      // the animation that moves it on a step at a time, read as the centers
      // and radii of each step's dots.
      const film = (k) =>
        json(
          `(function(){var d=${cardEl(k)}.firstChild,s=getComputedStyle(d,"::before"),a=d.getAnimations({subtree:true});` +
            `return{bg:s.backgroundColor,w:s.width,path:s.clipPath,name:s.animationName,dur:s.animationDuration,ease:s.animationTimingFunction,` +
            `count:s.animationIterationCount,runs:a.length,start:a[0]?a[0].startTime:null,` +
            `moves:a[0]?a[0].effect.getKeyframes().map(function(f){return[f.offset,f.transform]}):[]}})()`,
        );
      const { path, ...run } = await film("E");
      const drawn = [...path.matchAll(/M ?([\d.]+)[ ,]6 ?[Aa] ?([\d.]+)/g)].map(
        ([, left, r]) => ({ x: +left + +r, r: +r }),
      );
      const steps = [];
      for (let i = 0; i < drawn.length; i += 3)
        steps.push(
          drawn.slice(i, i + 3).map(({ x, r }) => ({ x: x - 4 * i, r })),
        );
      check(
        "look: a session at work shows three dots in the look's working color, a film of ten steps passing a step at a time, from the document's start",
        steps.length === 10 &&
          steps.every((s) =>
            s.every(({ x }, i) => Math.abs(x - (2 + 4 * i)) < 0.01),
          ) &&
          run.bg === m.row.bg &&
          run.w === `${steps.length * m.E.w}px` &&
          run.name === BREATH &&
          run.ease === `steps(${steps.length})` &&
          run.count === "infinite" &&
          JSON.stringify(run.moves) ===
            '[[0,"none"],[1,"translateX(-100%)"]]' &&
          run.runs === 1 &&
          run.start === 0 &&
          m.E.bg === "rgba(0, 0, 0, 0)" &&
          m.E.halo === "none",
        JSON.stringify({ run, steps, E: m.E, row: m.row }),
      );
      check(
        "look: the three dots are half again as wide as the circle, in its place, and every title sits where an idle card's does",
        m.C.w === 8 &&
          m.E.w === 12 &&
          [m.A, m.B, m.D, m.E].every(
            (v) =>
              Math.abs(v.mid - m.C.mid) < 0.01 &&
              Math.abs(v.title - m.C.title) < 0.01,
          ),
        JSON.stringify(m),
      );
      // A halo's color, its share of it, and its shape.
      const halo = (v) => {
        const [, r, g, b, a, shape] =
          v.match(
            /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\) (.+)$/,
          ) ?? [];
        const rgb = [r, g, b].map((x) => Math.round(x * 255)).join(", ");
        return { color: `rgb(${rgb})`, share: +a, shape };
      };
      const [hB, hCall] = [halo(m.B.halo), m.call && halo(m.call.halo)];
      check(
        "look: the amber dot wears a running call's halo, in amber, and no other card's mark has one",
        m.B.bg === AMBER &&
          m.B.w === 8 &&
          hB.color === AMBER &&
          hB.share === (hCall?.share ?? 0.35) &&
          hB.shape === (hCall?.shape ?? "0px 0px 0px 2.5px") &&
          m.D.bg === GREEN &&
          [m.A, m.C, m.D].every((v) => v.halo === "none" && v.mask === "none"),
        JSON.stringify({ B: m.B, call: m.call, hB, hCall }),
      );
      // On the screen's pixels, the wave held at its first step and at its
      // sixth: three dots with the strip between them, the left one large and
      // the right one small, then the other way round; and the halo between
      // the amber and the strip.
      await showCard("E");
      const eDot = await box(`${cardEl("E")}.firstChild`);
      const dotsAt = async (step) => {
        await ctx.evaluate(
          `${cardEl("E")}.firstChild.getAnimations({subtree:true}).forEach(function(a){a.pause();` +
            `a.currentTime=${step + 0.5}*a.effect.getTiming().duration/${steps.length}}),true`,
        );
        await ctx.sleep(100);
        return colorsAt(
          [0.7, 2, 4.2, 6, 7.8, 10, 11.2].map((x) => [
            eDot.x + x,
            eDot.y + eDot.h / 2,
          ]),
        );
      };
      const dotsPx = [await dotsAt(0), await dotsAt(5)];
      await showCard("B");
      await ctx.sleep(100);
      const bDot = await box(`${cardEl("B")}.firstChild`);
      const haloPx = await colorsAt(
        [-3.5, -1.25, 4].map((x) => [bDot.x + x, bDot.y + bDot.h / 2]),
      );
      const nums = (v) => v.match(/[\d.]+/g).map(Number);
      const near = (v, want) =>
        nums(v).every((n, i) => Math.abs(n - want[i]) <= 2);
      const rgb = (v) => {
        const c = nums(v).slice(0, 3);
        return v.startsWith("color(") ? c.map((x) => x * 255) : c;
      };
      const workRgb = rgb(run.bg);
      const over = nums(AMBER).map(
        (x, i) => nums(STRIP)[i] + (x - nums(STRIP)[i]) * hB.share,
      );
      check(
        "look: on the screen, three dots with the strip between them, the left one shrinking as the right one swells, and a ring of the amber over the strip around the dot",
        dotsPx
          .map((px) =>
            px
              .map((c) => (near(c, workRgb) ? "o" : c === STRIP ? "." : "?"))
              .join(""),
          )
          .join() === "oo.o.o.,.o.o.oo" &&
          haloPx[0] === STRIP &&
          near(haloPx[1], over) &&
          haloPx[2] === AMBER,
        JSON.stringify({ dotsPx, workRgb, haloPx, over }),
      );
      await ctx.shot("session-cards-look");
      // Held elsewhere: E at work in a terminal and B waiting on you in
      // another window, beside the ring of dots E's row in Session history has
      // for it (from its rule, in builds that draw one).
      const inTab = (sessions, live) =>
        ctx.evaluate(
          `window.__push({type:"session_states_update",sessions:${JSON.stringify(sessions)},activeSessionId:"${S.A}",` +
            `openSessionIds:${JSON.stringify(sessions.map((x) => x.sessionId))},unreadSessionKeys:["${S.D}"],liveElsewhereSessions:${JSON.stringify(live)}});true`,
        );
      await inTab(
        [],
        [
          { sessionId: S.E, holder: "terminal", activity: "running" },
          { sessionId: S.B, holder: "vscode", activity: "waiting" },
        ],
      );
      await ctx.sleep(200);
      const { path: ringPath, ...turning } = await film("E");
      const ringDots = [
        ...ringPath.matchAll(/M ?([\d.]+)[ ,]([\d.]+) ?[Aa] ?([\d.]+)/g),
      ].map(([, left, y, r]) => ({ x: +left + +r - 6, y: +y - 6, r: +r }));
      const RING = sheet.match(
        /circle cx='6' cy='6' r='([\d.]+)' fill='none' stroke='black' stroke-width='([\d.]+)'[^/]*pathLength='(\d+)'/,
      );
      const [ringR, ringW, ringN] = RING?.slice(1).map(Number) ?? [4, 2.4, 6];
      const angles = ringDots
        .map(({ x, y }) => (Math.atan2(y, x) * 180) / Math.PI)
        .sort((a, b) => a - b);
      const far = await json(
        `(function(){var o={};["B","C","E"].forEach(function(k){var b=document.querySelector(${JSON.stringify(CARD)}+'[data-id="'+S[k]+'"]'),` +
          `d=b.firstChild,s=getComputedStyle(d),r=d.getBoundingClientRect(),x=b.getBoundingClientRect().x;` +
          `o[k]={w:r.width,mid:r.x+r.width/2-x,title:b.lastChild.getBoundingClientRect().x-x,bg:s.backgroundColor,` +
          `edge:s.borderTopWidth+" "+s.borderTopColor,halo:s.boxShadow,name:getComputedStyle(b.lastChild).animationName}});return o})()`,
      );
      check(
        "look: a session at work in a terminal shows its row's ring of dots, turning by one dot in the time of the wave, in step with it",
        ringDots.length === ringN &&
          ringDots.every(
            ({ x, y, r }) =>
              Math.abs(Math.hypot(x, y) - ringR) < 0.02 &&
              Math.abs(r - ringW / 2) < 0.01,
          ) &&
          angles.every(
            (a, i) => !i || Math.abs(a - angles[i - 1] - 360 / ringN) < 0.5,
          ) &&
          turning.bg === m.row.bg &&
          turning.w === `${far.E.w}px` &&
          turning.dur === run.dur &&
          turning.ease === "linear" &&
          turning.count === "infinite" &&
          turning.start === 0 &&
          turning.runs === 1 &&
          JSON.stringify(turning.moves) ===
            `[[0,"none"],[1,"rotate(${360 / ringN}deg)"]]`,
        JSON.stringify({ turning, ringDots, RING: RING?.slice(1) }),
      );
      check(
        "look: one waiting on you in another window has a hollow amber circle with no halo, its title breathing, no title moving",
        far.B.bg === "rgba(0, 0, 0, 0)" &&
          far.B.edge === `2px ${AMBER}` &&
          far.B.halo === "none" &&
          far.B.name === TITLE_BREATH &&
          far.B.w === 8 &&
          far.E.w === 12 &&
          ["B", "E"].every(
            (k) =>
              Math.abs(far[k].mid - far.C.mid) < 0.01 &&
              Math.abs(far[k].title - far.C.title) < 0.01,
          ),
        JSON.stringify(far),
      );
      await inTab(
        [
          { sessionId: S.B, state: "waiting_input", title: "" },
          { sessionId: S.E, state: "running", title: "" },
        ],
        [],
      );
      await ctx.sleep(200);
      // A turn run here puts the card on screen at work beside the other one,
      // in step with it, Reduce motion on, which the cards' motion ignores.
      const motion = (value) =>
        ctx.cdp("Emulation.setEmulatedMedia", {
          features: [{ name: "prefers-reduced-motion", value }],
        });
      await motion("reduce");
      await send("Keep going.");
      await until(`${cardEl("A")}.hasAttribute("data-working")`);
      const both = [await film("A"), await film("E")];
      check(
        "look: every card at work runs the one wave, in step, Reduce motion or not",
        both.every((b) => b.path === path && b.runs === 1 && b.start === 0),
        JSON.stringify(both.map((b) => [b.runs, b.start, b.path === path])),
      );
      // That turn brings up Claude Code's own working line, which holds still
      // under Reduce motion. Without it, the line's canvas draws the same dots
      // in the same color, one step after another, as long apart as a card's,
      // so a native retune fails here. Builds before 2.1.337 lead the line
      // with a spark, which has no dots.
      if (!native.includes('"✻"')) {
        await ctx.evaluate("window.__arcs.length=0,true");
        await motion("no-preference");
        await until(`window.__arcs.length>=${3 * (steps.length + 2)}`, 5000);
        const arcs = await json("window.__arcs");
        const draws = [];
        for (let i = 0; i + 2 < arcs.length; i += 3)
          draws.push(arcs.slice(i, i + 3));
        const order = draws.map((d) =>
          steps.findIndex((s) =>
            s.every(
              (v, i) =>
                Math.abs(v.x - d[i].x) < 0.01 && Math.abs(v.r - d[i].r) < 0.01,
            ),
          ),
        );
        const gaps = draws.slice(1).map((d, i) => d[0].t - draws[i][0].t);
        const pace = gaps.sort((a, b) => a - b)[gaps.length >> 1];
        const inks = [...new Set(arcs.map((a) => a.ink))];
        check(
          "look: the wave is the working line's own, the same dots in the same steps, color and pace",
          new Set(order).size === steps.length &&
            order.every(
              (s, i) =>
                s >= 0 &&
                (!i || s === 0 || s === (order[i - 1] + 1) % steps.length),
            ) &&
            Math.abs(pace - (1000 * parseFloat(run.dur)) / steps.length) < 10 &&
            inks.length === 1 &&
            near(
              inks[0].replace(/\w\w/g, (h) => ` ${parseInt(h, 16)}`),
              workRgb,
            ),
          JSON.stringify({ order, pace, dur: run.dur, inks, workRgb }),
        );
      }
      // The turn over with a shell and the watch on an artifact still running
      // (see Shell), the card on screen has the look's still dots, green until
      // you press in the chat and then in the working color, as the pill above
      // it has them, while the other card keeps its moving ones. Work over
      // within 0.3 s would be no turn to the card.
      await ctx.sleep(330);
      await tasksA([WATCH, SHELL]);
      await ctx.evaluate(`window.__finish(${JSON.stringify(S.A)})`);
      await until(`!${cardEl("A")}.hasAttribute("data-working")`, 1000);
      const still = async () => {
        const at = await box(`${cardEl("A")}.firstChild`);
        return {
          ...(await watchA()),
          w: at.w,
          mask: await ctx.evaluate(
            `getComputedStyle(${cardEl("A")}.firstChild).maskImage`,
          ),
          moves: await ctx.evaluate(
            `${cardEl("A")}.firstChild.getAnimations({subtree:true}).length`,
          ),
          px: await colorsAt(
            [1.3, 3.1, 6, 8.9, 10.7].map((x) => [at.x + x, at.y + at.h / 2]),
          ),
          other: await ctx.evaluate(
            `${cardEl("E")}.hasAttribute("data-working")`,
          ),
        };
      };
      const inks = (px, ink) =>
        px.map((c) => (near(c, ink) ? "o" : ".")).join("");
      // Before 2.1.337 the look's own mark is a spark, which the cards never
      // were.
      const DOTS = sheet.includes("--app-working-dots-mask:");
      const amL = [await still()];
      await ctx.sleep(530);
      const chatBox = await box(q(`.messagesContainer_${chat}`));
      await click({ x: chatBox.x + chatBox.w / 2, y: chatBox.y + 60 });
      await until(`!${cardEl("A")}.hasAttribute("data-pending")`, 1000);
      await ctx.sleep(100);
      amL.push(await still());
      check(
        "look: a turn that ends with a shell running leaves the look's three dots standing still, green until you press in the chat, then in its working color",
        amL.every(
          (v) =>
            v.busy === false &&
            v.tasks.join() === "monitor_ws,local_bash" &&
            !v.works &&
            v.w === 12 &&
            v.moves === 0 &&
            (!DOTS || v.mask === m.row.mask) &&
            v.other,
        ) &&
          amL[0].bg === GREEN &&
          inks(amL[0].px, nums(GREEN)) === "o.o.o" &&
          amL[0].why === `${TITLES.A} — turn finished, a task still running` &&
          amL[1].bg === m.row.bg &&
          inks(amL[1].px, workRgb) === "o.o.o" &&
          amL[1].why === `${TITLES.A} — a task still running`,
        JSON.stringify({ amL, row: m.row }),
      );
      await fetch(base + "__look/line");
    }
  } finally {
    await ctx.shot("session-cards");
    server.close();
  }
  return ok;
}
