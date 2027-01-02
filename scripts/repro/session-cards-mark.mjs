// Scenario for scripts/cdp-driver.mjs: a session card's green and Claude Code's
// own unread mark, which say the same of a finished turn, on the REAL webview
// bundle and the page of session-cards.mjs. The stub host here also keeps the
// marks as Claude Code's extension host does (read in 2.1.358, see HOST): it
// stores them across reloads and takes one back by itself as the view comes
// back in sight, as a session shows and as its CLI names it. Each check reads
// what the host holds (and what it stored, where that can differ) beside what
// the card shows. The checks assert, in each look the build ships, since the
// host takes marks back by rules of its own in each:
//   set       a turn that finishes marks its session unread, in front of you,
//             while you are away, and behind another session
//   back      Claude Code takes the mark back as you return to the window or
//             open the side bar again, and it is set again, the card green all
//             along
//   reload    after a reload the session the view comes up with and one behind
//             it are green, and stay marked though Claude Code takes the mark
//             of the one it shows back, at once or once its CLI has named it,
//             however late
//   asked     a session the host asks for stays green and marked until you do
//             something in it, brought from behind another, on screen already,
//             or asked for before the view has come up, with the one the view
//             then shows first green too
//   opened    one you open by its card or in the Session history dropdown is a
//             ring and unmarked, left again at once or not, also where nothing
//             but the mark told of its turn
//   held      a session that a terminal, another window or an editor tab has
//             open too stays green and marked as you move off it, and turns
//             green and marked as a turn of its ends behind another one, until
//             you open it
//   slow      its card shows no ring ahead of that green though the host takes
//             its time over the mark, and is one for good, the mark gone, where
//             you open it before the host has answered
// and, in the new look alone where a build ships both, which share the
// strip's script:
//   ended     whatever ends the green takes the mark back: a press, a key or
//             the wheel in the chat, and the card pressed
//   typed     so does a turn you start, though you typed its prompt right
//             through the finish, so a reload during it finds no green
//   itself    a turn the CLI starts by itself does not, nor does a reload
//             during that one
//   stopped   a turn you stop leaves no mark, though you moved off before it
//             had stopped and Claude Code marked it unread
//   lost      a mark that someone else takes away leaves the green, on screen
//             and behind, and is set again where that comes right after the
//             strip set it
//   elsewhere a green card outlasts its session's process, and once an editor
//             tab has the session goes by its mark, which that tab sees to, as
//             it does once a terminal has it, whose mark then stays as it is
//   stored    the mark is in what the host stored even where VS Code lost the
//             first word of it
//   undone    another window's write, of which nothing tells the page, undoes
//             what the strip said, at once and once more later, and each time
//             the strip puts it right: a session you opened is a ring still
//             once a turn ends in another one, a turn that finished is green
//             after a reload, and a reload during one you start finds no green
//   left      a session at work that you open and leave again keeps the mark
//             Claude Code gives it as you leave, though the strip took back the
//             one it had
//   cleared   a conversation you clear while it is green stays unmarked, though
//             the next one in its session has finished its turn meanwhile
//   shared    what you do in a session that something else has open too takes
//             its mark back as well: a press, a turn you start and one you stop,
//             and its card pressed where its editor tab is in front already
//   quick     a turn that ends there behind another session marks it for good,
//             though its start took the mark of the one before it back only a
//             moment ago
//   theirs    a mark that the other window takes back stays gone, though the
//             strip set it again just before, as you left the session green
//   waiting   a prompt that waits for a terminal to let go of its session is no
//             finished turn: it leaves a ring and no mark until its turn has run
//   loading   a click while the view still loads is no act in the session it
//             comes up with
//   notice    a session that comes on screen while the window is left, as a
//             click on Claude Code's system notification brings it, stays
//             green, while one whose card you press there is one you opened
//
//   node scripts/cdp-driver.mjs scripts/repro/session-cards-mark.mjs 420 700
//
// The bundle served is the compiled patcher's own output (compile first) for
// the live install, or for $CCUP_BUNDLE (the webview directory), with the time
// a mark is set again for cut from 10 s to BACK_MS, so that a mark that goes
// after it need not be waited for, and the times a mark is said again at, the
// last of them 3.5 s, to AGAIN_MS.
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import {
  CARD,
  GREEN,
  INPUT,
  S,
  TITLES,
  TYPES,
  liveBundleDir,
  loadPatcher,
  page,
} from "./session-cards.mjs";

const BACK_MS = 700;
const AGAIN_MS = [200, 400, 600, 800, 1100];
// When another window's write undoes a mark: ahead of the first of those, and
// of the last.
const UNDO_MS = [60, 950];

// The host's side of the unread marks for a side bar chat, and the webview
// state VS Code keeps, both held in localStorage across reloads. It works in a
// task of its own, as another process does, and in the order it is asked. A
// session's state sent by the page takes its mark back (1) where the CLI has
// named the session, or the host asked for it, and it is new on screen or was
// not known by either before, and (2) in the new look, where it is new on
// screen and its id came from the list. The view shown again takes back the
// mark of a session known that way. Asked for a mark, it reads the stored ones
// again, writes only where that one differs, and tells the page only of a
// change. window.__host holds:
//   marks()      the marked sessions' letters, as the host holds them
//   stored()     as it stored them
//   trail        as they were stored after each write, "-" for none
//   took         how often it took a mark back by itself
//   mark(k, on)  a mark set or taken back by someone else in this window, as in
//                Claude Code's list of sessions
//   undo         how long after the page's next word that changes a mark, in ms,
//                another window writes what was stored before that word, which
//                neither this host nor the page hears of
//   away         the sessions a terminal or another window holds, and
//   tabs         those open in an editor tab that is in front already, for
//                which it takes no mark back, both sent by tell()
//   lag          how long it takes over each thing it is asked, in ms
//   ask(k)       a session asked for, as by a pick in the list in another view
//   show(on)     the view hidden or shown
//   lossy        while true, the word right after one that took a mark back
//                goes missing in what is stored, as VS Code can have it where
//                the two come within a millisecond
//   clearMs      how long the CLI takes over /clear, as with a hook of yours
//                that runs as a session starts, before it names the session
//                anew and ends the turn
// The page's address asks for more of it:
//   ask=B        it asks for B as soon as the page has said anything
//   slow=300     it reads the session list in that many ms
//   ahead=1      it hands the page its state along with itself, as in a folder
//                already trusted, from which the view shows its session ahead
//                of the list (2.1.339 and later)
// The state the page saves goes without Claude Code's note of an open cut
// short, which has it stop reopening a session that two reloads within seconds
// interrupted.
const HOST = `<script>
(function () {
  const read = (k, none) => { try { return JSON.parse(localStorage.getItem(k)) ?? none; } catch { return none; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const letters = (ids) => ids.map((id) => KEY[id] ?? "?").sort().join("");
  const queue = [], turn = new MessageChannel(), next = () => queue.shift()();
  turn.port1.onmessage = next;
  const later = (f) => { queue.push(f); if (host.lag) setTimeout(next, host.lag); else turn.port2.postMessage(0); };
  let marked = new Set(read("stub-marks", [])), shown = {}, asked, visible = true, drops = false;
  const tell = () => window.__push({ type: "session_states_update", sessions: [], activeSessionId: shown.id,
    openSessionIds: host.tabs, unreadSessionKeys: [...marked], liveElsewhereSessions: host.away });
  const store = (ids) => { write("stub-marks", ids); host.trail.push(letters(ids) || "-"); };
  const set = (id, on) => {
    if (on && asked?.id === id) asked.clears = false;
    const held = letters([...marked]);
    marked = new Set(read("stub-marks", []));
    if (marked.has(id) !== on) {
      if (on) marked.add(id); else marked.delete(id);
      if (drops) host.lost++; else store([...marked]);
      drops = host.lossy && !on && !drops;
    } else if (letters([...marked]) === held) return;
    tell();
  };
  const take = (id) => { if (marked.has(id)) host.took++; set(id, false); };
  const state = (r) => {
    if (r.isFarewell || r.panelNoLongerHosts) return tell();
    const id = r.sessionId, ask = asked?.id === id ? asked : undefined;
    const known = r.idConfirmed === true || !!ask, anew = id !== shown.id;
    const listed = document.body.dataset.look === "new" && r.idFromList === true && anew && !ask;
    if (visible && (listed || ((anew || (known && !shown.known)) && (r.idConfirmed === true || ask?.clears)))) take(id);
    shown = { id, known: anew ? known : shown.known || known };
    if (ask) asked = undefined;
    tell();
  };
  const clear = (channelId, uuid) => {
    const was = Object.keys(window.__chan).find((id) => window.__chan[id] === channelId), now = crypto.randomUUID();
    const send = (type, session_id, o) => window.__io(channelId, { type, session_id, uuid: crypto.randomUUID(), ...o });
    send("conversation_reset", was, { trigger: "clear", new_conversation_id: crypto.randomUUID(), user_message_uuid: uuid });
    setTimeout(() => {
      send("system", now, { subtype: "init", model: "claude-fable-5", permissionMode: "default", tools: [], mcp_servers: [],
        slash_commands: [] });
      send("result", now, { subtype: "success", is_error: false, duration_ms: 1, duration_api_ms: 0, num_turns: 0, result: "",
        stop_reason: null, total_cost_usd: 0, usage: USAGE });
    }, host.clearMs);
  };
  const host = window.__host = {
    took: 0, lost: 0, lossy: false, trail: [], undo: [], away: [], tabs: [], lag: 0, clearMs: 0, tell,
    marks: () => letters([...marked]),
    stored: () => letters(read("stub-marks", [])),
    mark: (k, on) => set(S[k], on),
    ask: (k) => { asked = { id: S[k], clears: true }; window.__push({ type: "activate_session", sessionId: S[k] }); },
    show: (on) => {
      visible = on;
      if (on && shown.known) take(shown.id);
      window.__push({ type: "visibility_changed", isVisible: on });
    },
  };
  let first = Q.get("ask");
  if (Q.get("slow")) window.__slowList = +Q.get("slow");
  if (Q.get("ahead")) document.getElementById("root").dataset.initialState = JSON.stringify({
    authStatus: { authMethod: "claude_ai" }, claudeSettings: { effective: {}, errors: [], sources: [] },
    experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false });
  window.__shut = (channelId) => window.dispatchEvent(new MessageEvent("message", { origin: location.origin,
    data: { type: "from-extension", message: { type: "close_channel", channelId } } }));
  const acquire = window.acquireVsCodeApi;
  window.acquireVsCodeApi = () => {
    const api = acquire(), post = api.postMessage;
    return { getState: () => read("stub-page", undefined), setState: (v) => write("stub-page", { ...v, unfinishedOpen: undefined }), postMessage(msg) {
      const r = msg?.type === "request" ? msg.request : undefined;
      const answer = () => post.call(api, msg);
      if (first) { const k = first; first = ""; later(() => host.ask(k)); }
      if (r?.type === "set_session_unread") {
        const ids = read("stub-marks", []);
        if (ids.includes(r.sessionKey) !== r.unread)
          for (const ms of host.undo.splice(0)) setTimeout(() => store(ids), ms);
        return later(() => { set(r.sessionKey, r.unread); answer(); });
      }
      if (host.clearMs && msg?.type === "io_message" && JSON.stringify(msg.message?.message?.content)?.includes('"/clear"'))
        return clear(msg.channelId, msg.message.uuid);
      if (r?.type === "update_session_state") return later(() => { state(r); answer(); });
      answer();
      if (r?.type === "init") later(tell);
    } };
  };
})();
</script>
`;

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const native = readFileSync(join(dir, "index.js"), "utf8");
  const looks = {
    old: [P.sessionCardsWebview(native, "seamless"), "index.css"],
  };
  if (existsSync(join(dir, "newLook.css")))
    looks.new = [P.sessionCardsLookWebview(native, "seamless"), "newLook.css"];
  // Whether the page is told of its window's focus at all, and whether it takes
  // from that its window as left, as it does for the marks.
  const told = native.includes('case"window_state_changed"');
  const follows = native.includes("isWindowLeft=");
  // Whether it marks a session that you leave at work, as it does in the new
  // look from 2.1.339.
  const leaves = native.includes("reportSessionUnread(");
  const chat = native.match(
    /messagesContainer:"(messagesContainer_[-\w]+)"/,
  )?.[1];
  console.log(`live bundle: ${dir}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
  };
  const baked = [
    [/"backMs":\d+/, `"backMs":${BACK_MS}`],
    [/"againMs":\[[\d,]+\]/, `"againMs":${JSON.stringify(AGAIN_MS)}`],
  ];
  const cut = (js) => baked.reduce((s, [re, to]) => s.replace(re, to), js);
  check(
    "the patcher builds the strip into this bundle for every look",
    !!chat &&
      Object.values(looks).every(
        ([js]) => js && baked.every(([re]) => re.test(js)),
      ),
  );
  if (!ok) return false;

  let look = "old";
  const html = page.replace('<script type="module"', (m) => HOST + m);
  const server = createServer((req, res) => {
    const rel = req.url.split("?")[0];
    const send = (type, body) =>
      res
        .writeHead(200, { "content-type": type, "cache-control": "no-store" })
        .end(body);
    if (rel === "/wv/index.js") send(TYPES[".js"], cut(looks[look][0]));
    else if (rel === "/wv/look.css")
      send(TYPES[".css"], readFileSync(join(dir, looks[look][1])));
    else if (rel.startsWith("/wv/")) {
      try {
        send(
          TYPES[extname(rel)] ?? "application/octet-stream",
          readFileSync(join(dir, rel.slice(4))),
        );
      } catch {
        res.writeHead(404).end();
      }
    } else if (rel === "/__bare") send("text/html", "<!doctype html><body>");
    else send("text/html", html);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const until = async (expr, ms = 8000) => {
    for (let t = 0; t < ms; t += 25) {
      const v = await ctx.evaluate(expr);
      if (v) return v;
      await ctx.sleep(25);
    }
    return null;
  };
  const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
  const cardEl = (k) => q(`${CARD}[data-id="${S[k]}"]`);
  const push = (request) =>
    ctx.evaluate(`window.__push(${JSON.stringify(request)});true`);
  const center = async (expr) =>
    JSON.parse(
      await ctx.evaluate(
        `(function(){var e=${expr};if(e.closest(".ccup-cards"))e.scrollIntoView({block:"nearest",inline:"nearest"});` +
          `var r=e.getBoundingClientRect();return JSON.stringify({x:r.x+r.width/2,y:r.y+r.height/2})})()`,
      ),
    );
  const click = async (p) => {
    for (const [type, buttons] of [
      ["mousePressed", 1],
      ["mouseReleased", 0],
    ])
      await ctx.cdp("Input.dispatchMouseEvent", {
        type,
        ...p,
        button: "left",
        clickCount: 1,
        buttons,
      });
  };
  const key = async (k, code, vk, text) => {
    const e = { key: k, code, windowsVirtualKeyCode: vk };
    await ctx.cdp("Input.dispatchKeyEvent", { type: "keyDown", ...e, text });
    await ctx.cdp("Input.dispatchKeyEvent", { type: "keyUp", ...e });
  };
  const enter = () => key("Enter", "Enter", 13, "\r");
  // A blank spot of the transcript, clear of its rows.
  const inChat = () => center(q(`.${chat}`));

  // A session as it stands: its card (* for the one on screen), and a + where
  // the host holds it marked. Two frames on, so what just changed is drawn.
  const at = async (k) => {
    await ctx.sleep(60);
    return ctx.evaluate(
      `(function(){var b=${cardEl(k)};if(!b)return "none";var s=getComputedStyle(b.firstChild),c=s.backgroundColor;` +
        `return (c===${JSON.stringify(GREEN)}?"green":b.hasAttribute("data-working")?"working":c==="rgba(0, 0, 0, 0)"?"ring":"dot")+` +
        `(b.hasAttribute("data-active")?"*":"")+(window.__host.marks().indexOf(${JSON.stringify(k)})<0?"":"+")})()`,
    );
  };
  const stored = () => ctx.evaluate(`window.__host.stored()`);
  const trail = () => ctx.evaluate(`window.__host.trail.join(" ")`);
  const took = () => ctx.evaluate(`window.__host.took`);
  const host = (what) => ctx.evaluate(`window.__host.${what};true`);
  // What else has a session open, by its letter: a terminal, another window
  // (vscode) or an editor tab (tab), idle there.
  const held = async (by) => {
    const of = (tab) =>
      Object.keys(by).filter((k) => (by[k] === "tab") === tab);
    const away = of(false).map((k) => ({
      sessionId: S[k],
      activity: "idle",
      holder: by[k],
      sameProject: true,
    }));
    await host(`tabs=${said(of(true).map((k) => S[k]))}`);
    await host(`away=${said(away)}`);
    await host("tell()");
  };
  // Longer than the wait before what you do in the chat counts, and than a
  // word to the host and back.
  const rested = () => ctx.sleep(540);
  // Until no mark is set or said again any more, which takes up to a second
  // longer in a page out of sight. A check of what else puts a mark right waits
  // for it first, since a word still to come would.
  const allSaid = (hidden = false) =>
    ctx.sleep(Math.max(BACK_MS, ...AGAIN_MS) + (hidden ? 1100 : 100));
  const shows = (k) => until(`${cardEl(k)}?.hasAttribute("data-active")`, 4000);

  // The view as VS Code brings it up after a reload: these sessions marked and
  // this one saved as its last on screen, else as it was when it went.
  const load = async ({ marks, saved = "A", query = "", wait = true } = {}) => {
    await ctx.navigate(`${base}__bare`);
    if (marks !== undefined)
      await ctx.evaluate(
        `localStorage.setItem("stub-marks",${JSON.stringify(JSON.stringify([...marks].map((k) => S[k])))});` +
          `localStorage.setItem("stub-page",JSON.stringify({sessionID:${JSON.stringify(S[saved])},sessionUpdatedAt:Date.now(),sessionMode:"default"}));true`,
      );
    await ctx.cdp("Page.navigate", {
      url: `${base}?boot=new${look === "new" ? "&look=new" : ""}${query}`,
    });
    if (!wait) return;
    if (
      !(await until(
        `!!${q(INPUT)}&&!!window.__ccupSessionCards&&!!${q(`${CARD}[data-active]`)}&&!!${q(`.${chat}`)}`,
      ))
    )
      throw new Error("the chat never came up");
    await ctx.sleep(250);
  };
  const card = async (k) => {
    await click(await center(cardEl(k)));
    if (!(await shows(k))) throw new Error(`${k} never came on screen`);
    await ctx.sleep(120);
  };
  // A turn of the session on screen, and the end of one.
  const start = async (k = "A") => {
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    await ctx.insertText("Go on.");
    await enter();
    if (!(await until(`${cardEl(k)}.hasAttribute("data-working")`, 4000)))
      throw new Error("the turn never started");
    // Work over within 0.3 s is no turn to the card.
    await ctx.sleep(330);
  };
  const end = (k = "A") =>
    ctx.evaluate(`window.__finish(${JSON.stringify(S[k])});true`);
  const done = (k = "A") =>
    until(
      `window.__ccupSessionCards.rows.some(function(r){return r.id===${JSON.stringify(S[k])}&&r.pending==="done"})`,
      3000,
    );
  const finished = async (k = "A") => {
    await start(k);
    await end(k);
    await done(k);
    return at(k);
  };
  // The CLI names a session, in a message it sends before any prompt.
  const name = (k) =>
    ctx.evaluate(
      `window.__io(window.__chan[${JSON.stringify(S[k])}],{type:"system",subtype:"commands_changed",commands:[],` +
        `session_id:${JSON.stringify(S[k])},uuid:crypto.randomUUID()});true`,
    );

  const { windowId } = await ctx.cdp("Browser.getWindowForTarget");
  const bounds = (windowState) =>
    ctx.cdp("Browser.setWindowBounds", { windowId, bounds: { windowState } });
  const focused = (on) =>
    push({
      type: "window_state_changed",
      focused: on,
      active: on,
      isPersonHere: false,
    });
  const leave = async () => {
    await bounds("minimized");
    await until(`document.hidden&&!document.hasFocus()`, 2000);
    await focused(false);
  };
  const back = async (ms = 150) => {
    await bounds("normal");
    await until(`!document.hidden&&document.hasFocus()`, 2000);
    await focused(true);
    await ctx.sleep(ms);
  };
  const said = (o) => JSON.stringify(o);

  const both = async () => {
    const where = `${look} look`;
    // Set: in front of you, behind another session, and while you are away,
    // which Claude Code takes back as you return (from 2.1.333).
    await load({ marks: "" });
    const set = { front: await finished() };
    await card("B");
    await start("B");
    await card("C");
    await end("B");
    await done("B");
    set.behind = await at("B");
    set.left = await at("A");
    await start("C");
    await leave();
    await end("C");
    await done("C");
    await rested();
    set.away = await ctx.evaluate(`window.__host.marks()`);
    const own = await took();
    const words = await ctx.evaluate(`window.__sent.length`);
    await back();
    set.back = await at("C");
    set.stored = await stored();
    check(
      `${where}, set: a turn that finishes marks its session unread, in front of you, behind another and while you are away`,
      set.front === "green*+" &&
        set.behind === "green+" &&
        set.left === "green+" &&
        set.away === "ABC",
      said(set),
    );
    // Back: on the window's return the page itself takes the mark back, and
    // on the side bar's the host does.
    const taken = await ctx.evaluate(
      `window.__sent.slice(${words}).filter(function(m){return m.type==="request:set_session_unread"&&!m.unread}).length`,
    );
    const again = { window: [taken, set.back, set.stored] };
    await name("C");
    await host("show(false)");
    await ctx.sleep(150);
    await host("show(true)");
    await ctx.sleep(150);
    again.sideBar = [(await took()) - own, await at("C"), await stored()];
    check(
      `${where}, back: the mark Claude Code takes back as you return to the window or open the side bar is set again, the card green`,
      (!follows || again.window[0] > 0) &&
        again.window.slice(1).join() === "green*+,ABC" &&
        again.sideBar[0] > 0 &&
        again.sideBar.slice(1).join() === "green*+,ABC",
      said(again),
    );

    // Reload: C comes up again, its CLI naming it only once a mark that goes
    // for no reason would stay gone, then a click, and a reload after it.
    await load({ query: "&ahead=1&slow=200" });
    const boot = [await at("C"), await at("A"), await stored()];
    boot.push(await took());
    await allSaid();
    const quiet = await took();
    await name("C");
    await ctx.sleep(150);
    boot.push((await took()) - quiet, await at("C"), await stored());
    await click(await inChat());
    boot.push(await at("C"));
    await load();
    boot.push(await at("C"), await at("A"), await stored());
    check(
      `${where}, reload: the session the view comes up with and one behind are green after it, though Claude Code takes the mark back, until a click`,
      boot.slice(0, 3).join() === "green*+,green+,ABC" &&
        boot[3] + boot[4] > 0 &&
        boot.slice(5).join() === "green*+,ABC,ring*,ring*,green+,AB",
      said(boot),
    );

    // Asked: from behind, on screen already, and before the view is up.
    const asked = {};
    await host(`ask("A")`);
    await shows("A");
    await ctx.sleep(200);
    asked.behind = [await at("A"), await stored()];
    await rested();
    await click(await inChat());
    asked.behind.push(await at("A"), await stored());
    // The host would take the mark back at the session's next change, here its
    // name's, as nothing has told it yet that this is the one on screen.
    await load({ marks: "AB" });
    await allSaid();
    await host(`ask("A")`);
    await allSaid();
    await push({ type: "session_renamed", sessionId: S.A, title: "Renamed" });
    await ctx.sleep(150);
    asked["on screen"] = [await at("A"), await stored()];
    await load({ marks: "AB", query: "&ask=B&slow=300" });
    await shows("B");
    await ctx.sleep(250);
    asked["at boot"] = [await at("B"), await at("A"), await stored()];
    await rested();
    await click(await inChat());
    asked["at boot"].push(await at("B"), await stored());
    check(
      `${where}, asked: a session the host asks for stays green and marked until a click, from behind, on screen, or before the view is up, the one shown first too`,
      asked.behind.join() === "green*+,AB,ring*,B" &&
        asked["on screen"].join() === "green*+,AB" &&
        asked["at boot"].join() === "green*+,green+,AB,ring*,A",
      said(asked),
    );

    // Opened: by its card and left at once, before Claude Code takes its mark
    // back in the old look, and in the dropdown.
    await load({ marks: "BC" });
    const opened = { before: [await at("B"), await at("C")] };
    await card("B");
    opened.card = [await at("B")];
    await card("D");
    opened.card.push(await at("B"), await stored());
    await push({ type: "side_bar_button", button: "history" });
    const row = `[].filter.call(document.querySelectorAll("body *"),function(e){return !e.childElementCount&&e.textContent===${JSON.stringify(TITLES.C)}&&!e.closest(".ccup-cards")&&e.getBoundingClientRect().width>0})[0]`;
    if (!(await until(`!!${row}`, 600))) {
      const button = `[].filter.call(document.querySelectorAll("button"),function(b){return /history/i.test((b.getAttribute("aria-label")||"")+(b.title||"")+(b.dataset.tip||""))})[0]`;
      await click(await center(button));
      await until(`!!${row}`, 2000);
    }
    await click(await center(row));
    await shows("C");
    opened.history = [await at("C"), await stored()];
    check(
      `${where}, opened: one you open by its card or in Session history is a ring and unmarked, though only its mark told of the turn`,
      opened.before.join() === "green+,green+" &&
        opened.card.join() === "ring*,ring,C" &&
        opened.history.join() === "ring*,",
      said(opened),
    );

    // Held: A, B and C left green with something else holding each, then a
    // turn in each of D, E and F that ends behind A, opened meanwhile. A card
    // whose session is in a tab brings that one to the front, so a tab takes C
    // and F once they are on screen.
    await load({ marks: "" });
    const by = {};
    const holders = ["terminal", "vscode", "tab"];
    const left = {};
    for (const [i, holder] of holders.entries()) {
      const [k, next] = ["AB", "BC", "CD"][i];
      const on = await finished(k);
      by[k] = holder;
      await held(by);
      await card(next);
      left[holder] = [on, await at(k)];
    }
    await allSaid();
    left.later = [await at("A"), await at("B"), await at("C"), await stored()];
    check(
      `${where}, held: a session that a terminal, another window or an editor tab has open too stays green and marked as you move off it`,
      holders.every((h) => left[h].join() === "green*+,green+") &&
        left.later.join() === "green+,green+,green+,ABC",
      said(left),
    );
    for (const [i, holder] of holders.entries()) {
      const [k, next] = ["DE", "EF", "FA"][i];
      await start(k);
      by[k] = holder;
      await held(by);
      await card(next);
    }
    const ended = { A: [await at("A"), await stored()] };
    for (const k of "DEF") await end(k);
    for (const k of "DEF") await done(k);
    for (const k of "DEF") ended[by[k]] = [await at(k)];
    await allSaid();
    for (const k of "DEF") ended[by[k]].push(await at(k));
    ended.stored = await stored();
    check(
      `${where}, held: a turn that ends there behind another session turns its card green and marks it, and one you open is a ring and unmarked`,
      ended.A[0] === "ring*" &&
        !ended.A[1].includes("A") &&
        holders.every((h) => ended[h].join() === "green+,green+") &&
        ended.stored === "BCDEF",
      said(ended),
    );

    // Slow: what the card is painted as from the end of a turn behind another
    // session on, then the card pressed before the host has answered.
    await load({ marks: "" });
    await start();
    await card("B");
    await held({ A: "terminal" });
    await host("lag=300");
    await ctx.evaluate(
      `(function(){var seen=window.__seen=[];(function f(){var b=${cardEl("A")},c=getComputedStyle(b.firstChild).backgroundColor,` +
        `v=c===${said(GREEN)}?"green":b.hasAttribute("data-working")?"working":"ring";if(seen[seen.length-1]!==v)seen.push(v);` +
        `if(seen!==window.__done)requestAnimationFrame(f)})()})();true`,
    );
    await end();
    await done();
    await ctx.sleep(60);
    const slow = [
      await ctx.evaluate(`(window.__done=window.__seen).join(">")`),
    ];
    await card("A");
    await ctx.sleep(600);
    await host("lag=0");
    await allSaid();
    slow.push(await at("A"), await stored());
    check(
      `${where}, slow: no ring comes ahead of that green though the host takes its time, and one you open before it has answered is unmarked`,
      slow.join() === "working>green,ring*,",
      said(slow),
    );
  };

  const script = async () => {
    const where = `${look} look`;
    // Ended: a green card each, in the session on screen.
    await load({ marks: "" });
    const ended = {};
    const acts = {
      press: async () => click(await inChat()),
      key: () => key("ArrowLeft", "ArrowLeft", 37),
      wheel: async () =>
        ctx.cdp("Input.dispatchMouseEvent", {
          type: "mouseWheel",
          ...(await inChat()),
          deltaX: 0,
          deltaY: 30,
        }),
      "its card": async () => click(await center(cardEl("A"))),
    };
    for (const [what, act] of Object.entries(acts)) {
      ended[what] = [await finished()];
      await rested();
      await act();
      ended[what].push(await at("A"));
    }
    check(
      `${where}, ended: a press, a key or the wheel in the chat, or its card, takes the mark back with the green`,
      Object.values(ended).every((r) => r.join() === "green*+,ring*"),
      said(ended),
    );

    // Itself: over a green card, a turn a finished background task starts, and
    // a reload during it.
    const itself = [await finished()];
    await ctx.evaluate(`window.__wake(${JSON.stringify(S.A)});true`);
    await ctx.sleep(400);
    itself.push(await at("A"));
    await load();
    itself.push(await at("A"));
    check(
      `${where}, itself: a turn the CLI starts by itself leaves the mark, and the card is green after a reload during it`,
      itself.join() === "green*+,working*+,green*+",
      said(itself),
    );

    // Typed: keys right through the finish and on into Enter, none of them an
    // act of its own, then a reload while that prompt's turn runs.
    await load({ marks: "" });
    await start();
    const typed = [];
    for (let i = 0; i < 18; i++) {
      await key("a", "KeyA", 65, "a");
      if (i === 3) await end();
      await ctx.sleep(50);
    }
    typed.push(await at("A"));
    await enter();
    await ctx.sleep(400);
    typed.push(await at("A"), await stored());
    await load();
    typed.push(await at("A"));
    check(
      `${where}, typed: a turn you start takes the mark back, though its prompt ran on from the finish, and a reload during it finds no green`,
      typed.join() === "green*+,working*,,ring*",
      said(typed),
    );

    // Stopped: Esc, then off to another session before the CLI is done.
    await start();
    await key("Escape", "Escape", 27);
    await card("B");
    const gone = await at("A");
    await ctx.evaluate(`window.__stop(${JSON.stringify(S.A)},true);true`);
    await ctx.sleep(400);
    const stopped = [gone.replace("+", ""), await at("A"), await stored()];
    check(
      `${where}, stopped: a turn you stop leaves a ring and no mark, though you moved off before it had stopped`,
      stopped.join() === "working,ring,",
      said(stopped),
    );

    // Lost: a mark taken away by someone else, on the session on screen and on
    // the same one behind, once the strip has said it for the last time, and
    // before that, right after it was set again as you moved off.
    const lost = [await finished("B")];
    await allSaid();
    await host(`mark("B",false)`);
    await ctx.sleep(150);
    lost.push(await at("B"));
    await card("C");
    lost.push(await at("B"));
    await host(`mark("B",false)`);
    await allSaid();
    lost.push(await at("B"));
    await host(`mark("B",false)`);
    await ctx.sleep(150);
    lost.push(await at("B"));
    check(
      `${where}, lost: a mark someone else takes away leaves the green, on screen and behind, and is set again as you move off and right after that`,
      lost.join() === "green*+,green*,green+,green+,green",
      said(lost),
    );

    // Elsewhere: a green card this view no longer holds, its process gone, then
    // the session open in an editor tab, where you see to it, and closed there.
    const tab = (ids) =>
      push({
        type: "session_states_update",
        sessions: [],
        activeSessionId: S.C,
        openSessionIds: ids,
        unreadSessionKeys: [],
      });
    await ctx.evaluate(
      `window.__shut(window.__chan[${JSON.stringify(S.B)}]);true`,
    );
    await tab([]);
    const elsewhere = [
      await ctx.evaluate(
        `window.__ccupSessionCards.rows.find(function(r){return r.id===${JSON.stringify(S.B)}}).s.claudeChannelIdSignal.value===undefined`,
      ),
      await at("B"),
    ];
    await tab([S.B]);
    elsewhere.push(await at("B"));
    await tab([]);
    elsewhere.push(await at("B"));
    // And one that a terminal takes as you leave it, its mark just set again.
    elsewhere.push(await finished("C"));
    await card("D");
    await held({ C: "terminal" });
    await allSaid();
    elsewhere.push(await at("C"), await stored());
    await held({});
    await card("C");
    check(
      `${where}, elsewhere: a green card outlasts its session's process and a lost mark, and one opened in an editor tab or a terminal goes by its mark from then on`,
      elsewhere.join() === "true,green,ring,ring,green*+,green+,C",
      said(elsewhere),
    );

    // Stored: the first word lost and the second one kept, each time the mark
    // is set again, as the side bar opens and as you return to the window.
    const lostNow = () => ctx.evaluate(`window.__host.lost`);
    const kept = { front: await finished("C") };
    await name("C");
    await allSaid();
    await ctx.evaluate(`window.__host.lossy=true`);
    let from = await lostNow();
    await host("show(false)");
    await ctx.sleep(100);
    await host("show(true)");
    // Read ahead of the words that wait for a timer.
    await ctx.sleep(AGAIN_MS[0] / 2);
    kept.sideBar = [await stored(), (await lostNow()) - from, await at("C")];
    if (follows) {
      await start("C");
      await leave();
      await end("C");
      await done("C");
      await allSaid(true);
      from = await lostNow();
      await back(AGAIN_MS[0] / 2);
      kept.window = [await stored(), (await lostNow()) - from, await at("C")];
    }
    const { front: first, ...returns } = kept;
    check(
      `${where}, stored: the mark is in what the host stored, though a word right after another can go missing there`,
      first === "green*+" &&
        Object.values(returns).every((r) => r.join() === "C,1,green*+"),
      said(kept),
    );

    // Undone: what the strip said, undone by another window's write, for (1) B,
    // whose turn only its mark told of, opened and left before a turn ends in
    // C, (2) a turn that finishes in A, ahead of a reload, and (3) the next one
    // you start there, ahead of another.
    const clash = () => host(`trail=[];window.__host.undo=${said(UNDO_MS)}`);
    await load({ marks: "B" });
    await clash();
    await card("B");
    await card("C");
    await allSaid();
    const opened = [await trail(), await at("B")];
    await finished("C");
    opened.push(await at("B"), await stored());
    check(
      `${where}, undone: the mark of a session you opened goes again where another window's write put it back, its card a ring still once a turn ends in another`,
      opened.join() === "- B - B -,ring,ring,C",
      said(opened),
    );
    await load({ marks: "" });
    await clash();
    await finished();
    await allSaid();
    const dropped = [await trail()];
    await load();
    dropped.push(await at("A"));
    check(
      `${where}, undone: the mark of a turn that finished is set again where another window's write dropped it, its card green after a reload`,
      dropped.join() === "A - A - A,green*+",
      said(dropped),
    );
    await allSaid();
    await clash();
    await start();
    await allSaid();
    const started = [await trail()];
    await load();
    started.push(await at("A"));
    check(
      `${where}, undone: the mark of a session you start a turn in goes again where another window's write put it back, and a reload during it finds no green`,
      started.join() === "- A - A -,ring*",
      said(started),
    );

    // Left: at work in B, opened and left again before the strip has said for
    // the last time that its mark is gone.
    await load({ marks: "" });
    await card("B");
    await start("B");
    await card("C");
    const left = [await at("B")];
    await card("B");
    left.push(await at("B"));
    await card("C");
    left.push(await at("B"));
    await allSaid();
    left.push(await at("B"), await stored());
    const given = look === "new" && leaves ? "working+" : "working";
    check(
      `${where}, left: a session at work, opened and left again, keeps the mark Claude Code gives it`,
      left.join() ===
        [
          given,
          "working*",
          given,
          given,
          given.includes("+") ? "B" : "",
        ].join(),
      said(left),
    );

    // Cleared: sent right as the chat comes back in sight, where the mark is set
    // again. The turn of /clear is over, and the next conversation with it,
    // before the strip has said either word of the old one's mark for the last
    // time, that it is set and that it is gone. The list has the old one again
    // once it is read.
    await load({ marks: "" });
    const cleared = [await finished()];
    await host(`clearMs=330`);
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    await ctx.insertText("/clear");
    // Out of the menu that opens, whose own Clear session would start another
    // one and send nothing.
    await ctx.sleep(100);
    await key("Escape", "Escape", 27);
    await host("show(false)");
    await host("show(true)");
    await enter();
    await allSaid();
    cleared.push(
      await ctx.evaluate(
        `window.__ccupSessionCards.rows.every(function(r){return r.id!==${JSON.stringify(S.A)}})`,
      ),
      await stored(),
    );
    await push({ type: "session_store_changed" });
    await until(`!!${cardEl("A")}`, 3000);
    cleared.push(await at("A"));
    check(
      `${where}, cleared: a conversation you clear stays unmarked, though the next one in its session has finished its turn`,
      cleared.join() === "green*+,true,?,ring",
      said(cleared),
    );

    // Shared: what ends the green of a session that a terminal has open too, on
    // screen, and stopped once you have moved off it.
    await load({ marks: "" });
    await held({ A: "terminal" });
    const shared = [await finished()];
    await rested();
    await click(await inChat());
    shared.push(await at("A"), await finished());
    await start();
    shared.push(await at("A"));
    await key("Escape", "Escape", 27);
    await card("B");
    await ctx.evaluate(`window.__stop(${JSON.stringify(S.A)},true);true`);
    await allSaid();
    shared.push(await at("A"), await stored());
    await finished("B");
    await held({ A: "terminal", B: "tab" });
    await card("C");
    shared.push(await at("B"));
    await click(await center(cardEl("B")));
    await allSaid();
    shared.push(await at("B"), await stored());
    check(
      `${where}, shared: a press, a turn you start and one you stop take the mark back where a terminal has the session open too, and so does its card where a tab has`,
      shared.join() === "green*+,ring*,green*+,working*,ring,,green+,ring,",
      said(shared),
    );

    // Quick: started over a green card and over behind another session before
    // the strip has said for the last time that the mark is gone.
    await held({ A: "terminal" });
    await card("A");
    const quick = [await finished()];
    await start();
    quick.push(await at("A"));
    await card("B");
    await end();
    await done();
    quick.push(await at("A"));
    await allSaid();
    quick.push(await at("A"), await stored());
    check(
      `${where}, quick: a turn that ends there soon after it took the mark of the one before it back marks the session for good`,
      quick.join() === "green*+,working*,green+,green+,A",
      said(quick),
    );

    // Theirs: what the other window stores as you see to the session there,
    // right after you left it green here, of which nothing tells this one.
    await held({ A: "vscode" });
    await card("A");
    const theirs = [await finished()];
    await card("B");
    theirs.push(await stored());
    await ctx.evaluate(`localStorage.setItem("stub-marks","[]");true`);
    await allSaid();
    theirs.push(await stored());
    check(
      `${where}, theirs: a mark that the other window takes back stays gone, though it was set again as you left the session green`,
      theirs.join() === "green*+,A,",
      said(theirs),
    );

    // Waiting: sent where a terminal has the session open, which Claude Code
    // finds out a while later, then the terminal lets go of it.
    const status = (more) =>
      ctx.evaluate(
        `window.__io(window.__chan[${said(S.A)}],${said({ type: "system", subtype: "status", status: null, session_id: S.A, ...more })});true`,
      );
    await load({ marks: "" });
    await held({ A: "terminal" });
    await start();
    await status({ sessionHeldElsewhere: true, sessionId: S.A });
    await ctx.sleep(400);
    const waiting = [await stored()];
    await card("B");
    await allSaid();
    waiting.push(await at("A"), await stored());
    await held({});
    await status({ launchTiming: {} });
    await ctx.sleep(400);
    waiting.push((await at("A")).replace("+", ""));
    await end();
    await done();
    waiting.push(await at("A"), await stored());
    check(
      `${where}, waiting: a prompt that waits for a terminal to let go of its session leaves a ring and no mark, and its turn marks it once it has ended`,
      waiting.join() === ",ring,,working,green+,A",
      said(waiting),
    );

    // Loading: the click lands while the list is read, with nothing on screen.
    await load({ marks: "A", query: "&slow=700", wait: false });
    await until(`!!window.__ccupSessionCards`, 4000);
    await ctx.sleep(200);
    const early = await ctx.evaluate(`!${q(`${CARD}[data-active]`)}`);
    await click({ x: 200, y: 300 });
    await shows("A");
    await ctx.sleep(300);
    const loading = [await at("A"), await stored()];
    check(
      `${where}, loading: a click while the view loads leaves the session it comes up with green`,
      early && loading.join() === "green*+,A",
      said({ early, loading }),
    );

    // Notice: the click on it switches the session with the window still left.
    if (
      told &&
      (await ctx.evaluate(
        `window.__ccupSessionCards.rows.some(function(r){return typeof r.s.panelPlace?.show==="function"})`,
      ))
    ) {
      await load({ marks: "B" });
      await leave();
      await ctx.evaluate(
        `window.__ccupSessionCards.rows.find(function(r){return r.id===${JSON.stringify(S.B)}}).s.panelPlace.show();true`,
      );
      await ctx.sleep(100);
      await back();
      const notice = [await at("B"), await stored()];
      await rested();
      await click(await inChat());
      notice.push(await at("B"), await stored());
      // A card pressed in a window still left, its focus elsewhere.
      await host(`mark("C",true)`);
      await ctx.evaluate(`document.hasFocus=function(){return false};true`);
      await focused(false);
      await card("C");
      notice.push(await at("C"), await stored());
      await ctx.evaluate(`delete document.hasFocus`);
      await focused(true);
      check(
        `${where}, notice: a session a system notification brings on screen stays green and marked until a click, one whose card you press in a window still left does not`,
        notice.join() === "green*+,B,ring*,,ring*,",
        said(notice),
      );
    }
  };

  try {
    for (look of Object.keys(looks)) {
      await both();
      if (look === "new" || !looks.new) await script();
      const err = await ctx.evaluate(
        `document.getElementById("claude-error").textContent`,
      );
      check(`${look} look: no error surfaced`, !err, err.slice(0, 200));
    }
  } finally {
    await ctx.shot("session-cards-mark");
    server.close();
  }
  return ok;
}
