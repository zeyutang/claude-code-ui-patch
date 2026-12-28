// Scenario for scripts/cdp-driver.mjs: what each session card says of its
// session beside what Claude Code says of the same session, by the dot of its
// row in Session history and by the number on the side bar's icon, on the REAL
// webview bundle and the page of session-cards.mjs. The cards go by Claude
// Code's own rule for a session at work, waiting on you or unread, so each
// check puts sessions in a state, reads Claude Code's word for each and holds
// the cards against it, and a release that changes the rule fails here. The
// stub host relays what the page reports of its sessions and keeps the unread
// marks, as Claude Code's extension host does. The checks assert, with A on
// screen and the others behind it:
//   tasks     a turn that ends with a shell, a monitor, an MCP task or a cloud
//             session still running in the background is over: the session is
//             unread and its card green, while one that leaves an agent or a
//             workflow at work stays at work
//   opened    one of the former is a ring once you have opened it, though its
//             shell runs on
//   woken     and the turn that takes the shell's report puts its card at work
//             again, then green
//   requests  a permission prompt waits on you mid-turn, and so does a message
//             from another session held for your review, which the number
//             counts at once though the row goes on as at work (on screen the
//             card does too), and a sandbox request folded out of sight does
//             once the session rests
//   relayed   a session an editor tab, a terminal or another window holds goes
//             by what is said of it there
//   both      and so does one this view has open as well and at rest, or with
//             a prompt that waits for the terminal to let go of the session
// and with each, that the number on the icon counts the amber cards, or where
// none is amber the green ones, of the sessions no other window or terminal
// holds. Session history draws such a dot in the new look alone, so a build
// that ships no other look has its cards held against the rule as written here.
//
//   node scripts/cdp-driver.mjs scripts/repro/session-cards-state.mjs 420 700
//
// The bundle served is the compiled patcher's own output (compile first) for
// the live install, or for $CCUP_BUNDLE (the webview directory).
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import {
  AMBER,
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

// The host's side. window.__host holds what other surfaces have open, set by
// the checks: tabs, the state of each session an editor tab shows, and away,
// the sessions a terminal or another window holds; tell() sends it all on; and
// number is the last one the page asked for on its icon.
const HOST = `<script>
(function () {
  const states = {}, marks = new Set();
  const host = window.__host = { tabs: {}, away: [], number: null };
  const tell = host.tell = () => window.__push({ type: "session_states_update",
    sessions: Object.entries({ ...states, ...host.tabs }).map(([sessionId, state]) => ({ sessionId, state, title: "" })),
    activeSessionId: S.A, openSessionIds: Object.keys(host.tabs), unreadSessionKeys: [...marks],
    liveElsewhereSessions: host.away });
  const acquire = window.acquireVsCodeApi;
  window.acquireVsCodeApi = () => {
    const api = acquire(), post = api.postMessage;
    return { ...api, postMessage(msg) {
      const r = msg?.type === "request" ? msg.request : undefined;
      if (r?.type === "note_side_bar_chat") host.number = r.badge ?? null;
      post.call(api, msg);
      if (r?.type === "set_session_unread") marks[r.unread ? "add" : "delete"](r.sessionKey);
      else if (r?.type === "update_session_state") states[r.sessionId] = r.state;
      else if (r?.type !== "init") return;
      setTimeout(tell);
    } };
  };
})();
</script>
`;

// What the card shows for Claude Code's word, the name of a row's dot.
const CARD_FOR = {
  waiting: "amber",
  running: "working",
  unread: "green",
  idle: "ring",
};

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const native = readFileSync(join(dir, "index.js"), "utf8");
  const isNew = existsSync(join(dir, "newLook.css"));
  const js = isNew
    ? P.sessionCardsLookWebview(native, "seamless")
    : P.sessionCardsWebview(native, "seamless");
  // What a build has of the rule: a message of another session held for your
  // review (from 2.1.333), a sandbox request that can be folded away (from
  // 2.1.354), and the unread sessions' number on the icon (from 2.1.339).
  const holds = native.includes("heldPeerMessages=");
  const folds = native.includes("noteSandboxAskFolded(");
  const counts = isNew && native.includes("} unread`");
  console.log(`live bundle: ${dir}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
  };
  check("the patcher builds the strip into this bundle", !!js);
  if (!ok) return false;

  const html = page.replace('<script type="module"', (m) => HOST + m);
  const server = createServer((req, res) => {
    const rel = req.url.split("?")[0];
    const send = (type, body) =>
      res
        .writeHead(200, { "content-type": type, "cache-control": "no-store" })
        .end(body);
    if (rel === "/wv/index.js") send(TYPES[".js"], js);
    else if (rel === "/wv/look.css")
      send(
        TYPES[".css"],
        readFileSync(join(dir, isNew ? "newLook.css" : "index.css")),
      );
    else if (rel.startsWith("/wv/")) {
      try {
        send(
          TYPES[extname(rel)] ?? "application/octet-stream",
          readFileSync(join(dir, rel.slice(4))),
        );
      } catch {
        res.writeHead(404).end();
      }
    } else send("text/html", html);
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
  const json = async (expr) =>
    JSON.parse(await ctx.evaluate(`JSON.stringify(${expr})`));
  const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
  const cardEl = (k) => q(`${CARD}[data-id="${S[k]}"]`);
  const id = (k) => JSON.stringify(S[k]);
  // Claude Code's own object for a session.
  const own = (k) =>
    `window.__ccupSessionCards.rows.find(function(r){return r.id===${id(k)}}).s`;

  const load = async () => {
    await ctx.navigate(base + (isNew ? "?look=new" : ""));
    if (
      !(await until(
        `!!${q(INPUT)}&&!!window.__ccupSessionCards&&!!${cardEl("A")}`,
      ))
    )
      throw new Error("the chat never came up");
    await ctx.sleep(300);
  };
  const open = async (k) => {
    await ctx.evaluate(`${cardEl(k)}.click();true`);
    if (!(await until(`${cardEl(k)}.hasAttribute("data-active")`, 4000)))
      throw new Error(`${k} never came on screen`);
    await ctx.sleep(60);
  };
  // A turn in each of these sessions, one after the other, and A on screen
  // again. Work over within 0.3 s is no turn to a card.
  const start = async (ks) => {
    for (const k of ks) {
      await open(k);
      await ctx.evaluate(`${q(INPUT)}.focus()`);
      await ctx.insertText("Go on.");
      for (const type of ["keyDown", "keyUp"])
        await ctx.cdp("Input.dispatchKeyEvent", {
          type,
          key: "Enter",
          code: "Enter",
          windowsVirtualKeyCode: 13,
          ...(type === "keyDown" && { text: "\r" }),
        });
      if (!(await until(`${cardEl(k)}.hasAttribute("data-working")`, 4000)))
        throw new Error(`${k}'s turn never started`);
    }
    await open("A");
    await ctx.sleep(330);
  };
  const finish = (ks) =>
    ctx.evaluate(
      ks.map((k) => `window.__finish(${id(k)})`).join(";") + ";true",
    );
  // A frame the CLI of a session sends.
  const frame = (k, message) =>
    ctx.evaluate(
      `window.__io(window.__chan[${id(k)}],Object.assign(${JSON.stringify({ type: "system", ...message })},` +
        `{session_id:${id(k)},uuid:crypto.randomUUID()}));true`,
    );
  // The background tasks a session has now, by type.
  const tasks = (k, ...types) =>
    frame(k, {
      subtype: "background_tasks_changed",
      tasks: types.map((task_type, i) => ({
        task_id: `${k}_${i}`,
        task_type,
        description: `A ${task_type}`,
      })),
    });
  const host = (what) => ctx.evaluate(`${what};window.__host.tell();true`);

  // Claude Code's word for each session but the one on screen, off the open
  // Session history, a row without a dot being at rest.
  const rows = async () => {
    if (!isNew) return null;
    const row = `[...document.querySelectorAll('[class*="sessionItem_"]')]`;
    if (!(await ctx.evaluate(`${row}.length`))) {
      // By VS Code's title bar, or the view's own button before 2.1.339.
      await ctx.evaluate(
        `window.__push({type:"side_bar_button",button:"history"});true`,
      );
      if (!(await until(`${row}.length>=6`, 600)))
        await ctx.evaluate(
          `[...document.querySelectorAll("button")].find(function(b){return /history/i.test((b.getAttribute("aria-label")||"")+(b.title||"")+(b.dataset.tip||""))})?.click();true`,
        );
      if (!(await until(`${row}.length>=6`, 3000)))
        throw new Error("Session history never opened");
    }
    return json(
      `(function(){var o={};${row}.forEach(function(e){for(var k in TITLES)` +
        `if(k!=="A"&&e.textContent.indexOf(TITLES[k])===0)o[k]=(e.querySelector("[data-status-dot]")||{dataset:{}}).dataset.statusDot||"idle"});return o})()`,
    );
  };
  const cards = () =>
    json(
      `(function(){var o={};window.__ccupSessionCards.rows.forEach(function(r){var k=KEY[r.id];if(!k||k==="A")return;` +
        `var b=document.querySelector(${JSON.stringify(CARD)}+'[data-id="'+r.id+'"]'),c=getComputedStyle(b.firstChild).backgroundColor;` +
        `o[k]=c===${JSON.stringify(GREEN)}?"green":c===${JSON.stringify(AMBER)}?"amber":b.hasAttribute("data-working")?"working":` +
        `c==="rgba(0, 0, 0, 0)"?"ring":"dot"});return o})()`,
    );
  // Every session as wanted, by Claude Code's word: its rows say so, the cards
  // show as much (but where but says otherwise), and the number is that of the
  // cards it stands for, those of the sessions held elsewhere (far) left out,
  // which it does not count. It follows a second behind.
  const holdsTo = async (name, want, { far = [], but = {} } = {}) => {
    const sorted = (o) =>
      JSON.stringify(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
    const shown = Object.fromEntries(
      Object.entries(want).map(([k, v]) => [k, but[k] ?? CARD_FOR[v]]),
    );
    const of = (mark) =>
      Object.entries(shown).filter(([k, v]) => v === mark && !far.includes(k))
        .length;
    const [n, text] = of("amber")
      ? [
          of("amber"),
          `${of("amber")} ${of("amber") > 1 ? "need" : "needs"} input`,
        ]
      : [of("green"), `${of("green")} unread`];
    const number = `(window.__host.number||{value:0}).value===${n}&&(${!n}||window.__host.number.tooltip===${JSON.stringify(text)})`;
    let said, drawn;
    for (let t = 0; t < 2000; t += 50) {
      [said, drawn] = [await rows(), await cards()];
      if (
        (!isNew || sorted(said) === sorted(want)) &&
        sorted(drawn) === sorted(shown)
      )
        break;
      await ctx.sleep(50);
    }
    const counted = !counts || !!(await until(number, 2000));
    check(
      name,
      (!isNew || sorted(said) === sorted(want)) &&
        sorted(drawn) === sorted(shown) &&
        counted,
      JSON.stringify({
        "Claude Code": said,
        cards: drawn,
        number: await json("window.__host.number"),
      }),
    );
  };

  try {
    // Tasks: B left a shell running, C two monitors, D an MCP task and a cloud
    // session, E an agent and F a workflow.
    await load();
    await start(["B", "C", "D", "E", "F"]);
    await tasks("B", "local_bash");
    await tasks("C", "monitor_mcp", "monitor_ws");
    await tasks("D", "mcp_task", "remote_agent");
    await tasks("E", "local_agent");
    await tasks("F", "local_workflow");
    await finish(["B", "C", "D", "E", "F"]);
    await holdsTo(
      "tasks: a turn that leaves a shell, a monitor, an MCP task or a cloud session running is over, its card green, while an agent or a workflow keeps it at work",
      {
        B: "unread",
        C: "unread",
        D: "unread",
        E: "running",
        F: "running",
      },
    );
    await open("B");
    await open("A");
    await holdsTo(
      "opened: once you have opened it, a session whose shell runs on is a ring",
      { B: "idle", C: "unread", D: "unread", E: "running", F: "running" },
    );
    // Woken: the shell ends, and the turn that takes its report follows 100ms
    // on, as it does for the agent and the workflow, whose cards stay at work.
    const seen = `window.__seen`;
    await ctx.evaluate(
      `(function(){var o=${seen}={B:[],E:[]};(function f(){for(var k in o){var b=document.querySelector(${JSON.stringify(CARD)}+'[data-id="'+S[k]+'"]'),` +
        `c=getComputedStyle(b.firstChild).backgroundColor,v=c===${JSON.stringify(GREEN)}?"green":b.hasAttribute("data-working")?"working":"ring";` +
        `if(o[k][o[k].length-1]!==v)o[k].push(v)}requestAnimationFrame(f)})()})();true`,
    );
    for (const k of ["B", "E", "F"]) await tasks(k);
    await ctx.sleep(100);
    await ctx.evaluate(
      ["B", "E", "F"].map((k) => `window.__wake(${id(k)})`).join(";") + ";true",
    );
    await holdsTo(
      "woken: the turn that takes a finished task's report puts its card at work",
      {
        B: "running",
        C: "unread",
        D: "unread",
        E: "running",
        F: "running",
      },
    );
    await ctx.sleep(330);
    await finish(["B", "E", "F"]);
    await holdsTo("woken: and its end turns the card green", {
      B: "unread",
      C: "unread",
      D: "unread",
      E: "unread",
      F: "unread",
    });
    await ctx.sleep(60);
    const went = await json(seen);
    check(
      "woken: nothing else shows in between, for a session at rest or one whose agent had it at work",
      went.B.join() === "ring,working,green" &&
        went.E.join() === "working,green",
      JSON.stringify(went),
    );

    // Requests: C's and D's come mid-turn, D's a message, E's sandbox request
    // waits for the turn to end, and B and F have none. A sandbox request shows
    // at the call it is about, which E's chat drew and then folded away.
    await load();
    await start(["C", "D", "E"]);
    await ctx.evaluate(`window.__permit(${id("C")});true`);
    if (holds)
      await frame("D", {
        subtype: "peer_message_hold",
        state: "held",
        can_deliver: true,
        hold_id: "hold_1",
        preview: { text: "Is it ready?", is_whole: true, total_chars: 12 },
        from: "another session",
      });
    if (folds) {
      const asked = `${own("E")}.permissionRequests.value.find(function(r){return r.isNonBlocking})`;
      await ctx.evaluate(
        `window.dispatchEvent(new MessageEvent("message",{origin:location.origin,data:{type:"from-extension",message:{type:"request",` +
          `channelId:window.__chan[${id("E")}],requestId:"sandbox",request:{type:"tool_permission_request",toolName:"SandboxNetworkAccess",` +
          `inputs:{domain:"example.com"},suggestions:[],toolUseId:"toolu_plugin_toolu_1_0123abcd",nonBlocking:true}}}}));true`,
      );
      if (!(await until(`!!${asked}`, 1000)))
        throw new Error("the sandbox request never came");
      await ctx.evaluate(
        `(function(){var s=${own("E")},undo=s.noteCallDrawn(${asked}.callId);s.noteSandboxAskFolded();undo()})();true`,
      );
    }
    await holdsTo(
      "requests: mid-turn, a permission prompt and a message held for your review wait on you, a folded sandbox request not yet",
      { B: "idle", C: "waiting", D: "running", E: "running", F: "idle" },
      { but: holds ? { D: "amber" } : {} },
    );
    await open("D");
    const front = (await cards()).D;
    await open("A");
    check(
      "requests: on screen, a message held for your review leaves the card at work while the turn runs",
      front === "working",
      front,
    );
    await finish(["D", "E"]);
    await holdsTo(
      "requests: at rest, a message from another session held for your review and a sandbox request folded away wait on you",
      {
        B: "idle",
        C: "waiting",
        D: holds ? "waiting" : "unread",
        E: folds ? "waiting" : "unread",
        F: "idle",
      },
    );

    // Relayed: none of these sessions is this view's.
    await load();
    const elsewhere = (k, holder, activity) => ({
      sessionId: S[k],
      holder,
      activity,
      sameProject: true,
    });
    await host(
      `Object.assign(window.__host,${JSON.stringify({
        tabs: { [S.B]: "running", [S.C]: "waiting_input", [S.D]: "idle" },
        away: [
          elsewhere("E", "terminal", "running"),
          elsewhere("F", "vscode", "waiting"),
        ],
      })})`,
    );
    await holdsTo(
      "relayed: a session held in an editor tab, a terminal or another window goes by what is said of it there",
      { B: "running", C: "waiting", D: "idle", E: "running", F: "waiting" },
      { far: ["E", "F"] },
    );

    // Both: this view has these open too, B, C and D at rest and E with a
    // prompt that waits for the terminal holding the session to let go of it.
    await load();
    await start(["B", "C", "D", "E"]);
    await finish(["B", "C", "D"]);
    await ctx.sleep(400);
    for (const k of ["B", "C", "D"]) await open(k);
    await open("A");
    for (const k of ["D", "E"])
      await frame(k, {
        subtype: "status",
        status: null,
        sessionHeldElsewhere: true,
        sessionId: S[k],
      });
    await host(
      `Object.assign(window.__host,${JSON.stringify({
        tabs: { [S.B]: "running" },
        away: [
          elsewhere("C", "terminal", "running"),
          elsewhere("D", "terminal", "waiting"),
          elsewhere("E", "terminal", "idle"),
        ],
      })})`,
    );
    await holdsTo(
      "both: one this view has open too, at rest or waiting for a terminal to let go of it, goes by what is said of it there",
      { B: "running", C: "running", D: "waiting", E: "idle", F: "idle" },
      { far: ["C", "D", "E"] },
    );

    const err = await ctx.evaluate(
      `document.getElementById("claude-error").textContent`,
    );
    check("no error surfaced", !err, err.slice(0, 200));
  } finally {
    await ctx.shot("session-cards-state");
    server.close();
  }
  return ok;
}
