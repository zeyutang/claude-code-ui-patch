// Scenario for scripts/cdp-driver.mjs: the card of the session on screen once
// its turn finishes, in front of you or while you are away, on the REAL
// webview bundle and the stub host of session-cards.mjs. You leave in the ways
// Claude Code tells apart: for another desktop (the window minimized, so the
// page is hidden, unfocused and paints no frame, and the host reports the
// window's focus gone), for another window with this one still in sight (the
// focus alone gone, a report builds before 2.1.332 do not take), and by hiding
// the view. Real clicks, keys and wheel turns drive the rest. The checks
// assert, in each look the build ships:
//   front     a turn that finishes in front of you turns the card green, its
//             label saying so, with the cursor in the input box or the focus
//             in the editor beside the chat, and it stays green
//   typing    keys typed as the turn finishes leave the green for as long as
//             they run on, and one typed after a pause ends it, the draft's
//             dot back in its place
//   stopped   a turn you stop, or whose permission prompt you refuse, leaves a
//             ring, and the next one that finishes a green dot
//   native    on the bundle without the strip, Claude Code marks a turn that
//             ends while you are away unread and takes the mark back as the
//             window returns (2.1.333 and later), which is what the card must
//             outlast, and marks none that ends in front of you, so the strip
//             sets the mark itself (see session-cards-mark.mjs)
//   away      a turn that finishes while you are away, by any of the ways,
//             turns the card green, and it is green still once you are back
//   lasts     through the pointer crossing the chat, a modifier key by itself,
//             a Cmd or Ctrl chord, the strip scrolled or its cards stepped
//             through, and leaving and coming back again
// and, in the new look alone where a build ships both, which share the
// strip's script:
//   ends      with a press, a key or a turn of the wheel in the chat, with its
//             own card pressed or entered, and with a new turn
//   raise     not with the click that brings the window to the front, whether
//             it lands before or after the focus does
//   coast     nor with a wheel still turning as you arrive, until it has rested
//   others    a card pressed beside it opens that session and leaves this one
//             green, until you open it again
//   draft     green over a draft's dot, the dot back once you scroll
//   request   a request that comes while you are away shows no amber on the
//             card, as ever, and the turn going on to finish turns it green
//   between   a turn that follows the last within moments (a prompt you
//             queued, or a finished background task's) keeps the card at work
//             on every frame in between
//   resumed   the empty turn the CLI opens and closes at once as it resumes a
//             session whose background task a reload cut short leaves the card
//             as it was
//
//   node scripts/cdp-driver.mjs scripts/repro/session-cards-finish.mjs 420 700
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

export async function run(ctx) {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const native = readFileSync(join(dir, "index.js"), "utf8");
  const looks = {
    old: [P.sessionCardsWebview(native, "seamless"), "index.css"],
  };
  if (existsSync(join(dir, "newLook.css")))
    looks.new = [P.sessionCardsLookWebview(native, "seamless"), "newLook.css"];
  // Whether the page is told of its window's focus at all, and whether it
  // follows from that the window being left.
  const told = native.includes('case"window_state_changed"');
  const follows = native.includes("isWindowLeft=");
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
  check(
    "the patcher builds the strip into this bundle for every look",
    !!chat && Object.values(looks).every(([js]) => js),
  );
  if (!ok) return false;

  let look = "old";
  let bare = false; // the bundle without the strip
  const server = createServer((req, res) => {
    const rel = req.url.split("?")[0];
    const send = (type, body) =>
      res
        .writeHead(200, { "content-type": type, "cache-control": "no-store" })
        .end(body);
    if (rel === "/wv/index.js")
      send(TYPES[".js"], bare ? native : looks[look][0]);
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
    } else send("text/html", page);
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
  const mouse = (type, p, more) =>
    ctx.cdp("Input.dispatchMouseEvent", { type, ...p, ...more });
  const click = async (p) => {
    const left = { button: "left", clickCount: 1 };
    await mouse("mousePressed", p, { ...left, buttons: 1 });
    await mouse("mouseReleased", p, { ...left, buttons: 0 });
  };
  const wheel = (p) => mouse("mouseWheel", p, { deltaX: 0, deltaY: 30 });
  const key = async (k, code, vk, more = {}) => {
    const e = { key: k, code, windowsVirtualKeyCode: vk, ...more };
    await ctx.cdp("Input.dispatchKeyEvent", {
      type: more.modifiers ? "rawKeyDown" : "keyDown",
      ...e,
    });
    await ctx.cdp("Input.dispatchKeyEvent", { type: "keyUp", ...e, text: "" });
  };
  // A blank spot of the transcript, clear of its rows.
  const inChat = () => center(q(`.${chat}`));
  // A turn of the wheel made up by a tool, as a wheel smoother sends one: its
  // event may give no time of its own.
  const MADE_UP =
    `window.__wheel=function(bare){var e=new WheelEvent("wheel",{deltaY:3,bubbles:true,cancelable:true});` +
    `if(bare)Object.defineProperty(e,"timeStamp",{value:0});${q(`.${chat}`)}.dispatchEvent(e)};true`;

  // A card as it shows: green, a ring, or the rest by name.
  const mark = async (k = "A") =>
    ctx.evaluate(
      `(function(){var b=${cardEl(k)},s=getComputedStyle(b.firstChild),c=s.backgroundColor;` +
        `return c===${JSON.stringify(GREEN)}?"green":c===${JSON.stringify(AMBER)}?"amber":b.hasAttribute("data-working")?"working":` +
        `c==="rgba(0, 0, 0, 0)"?"ring":c===getComputedStyle(b).color?"dot":c})()`,
    );
  const label = () => ctx.evaluate(`${cardEl("A")}.getAttribute("aria-label")`);
  // Two frames on, so a change made just now is drawn.
  const drawn = () => ctx.sleep(60);
  const after = async (what) => {
    await what();
    await drawn();
    return mark();
  };
  // Longer than the wait before what you do in the chat counts.
  const rested = () => ctx.sleep(530);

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
  const ways = {
    "another desktop": {
      leave: async () => {
        await bounds("minimized");
        await until(`document.hidden&&!document.hasFocus()`, 2000);
        await focused(false);
      },
      back: async () => {
        await bounds("normal");
        await until(`!document.hidden&&document.hasFocus()`, 2000);
        await focused(true);
      },
    },
    "another window": {
      leave: async () => {
        await ctx.evaluate(`document.hasFocus=function(){return false};true`);
        await focused(false);
      },
      back: async () => {
        await ctx.evaluate(`delete document.hasFocus`);
        await focused(true);
      },
    },
    "the view hidden": {
      leave: () => push({ type: "visibility_changed", isVisible: false }),
      back: () => push({ type: "visibility_changed", isVisible: true }),
    },
  };
  const { leave, back } = ways["another desktop"];

  // A turn of the session on screen, and its end.
  const start = async () => {
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    await ctx.insertText("Go on.");
    await key("Enter", "Enter", 13, { text: "\r" });
    if (!(await until(`${cardEl("A")}.hasAttribute("data-working")`, 4000)))
      throw new Error("the turn never started");
    // Work over within 0.3 s is no turn to the card.
    await ctx.sleep(330);
  };
  const end = () =>
    ctx.evaluate(`window.__finish(${JSON.stringify(S.A)});true`);
  // It counts as finished once the session has rested for 0.3 s.
  const finish = async () => {
    await end();
    await until(`!${cardEl("A")}.hasAttribute("data-working")`, 350);
  };
  // The same while you are away, until the strip has it down as finished (a
  // hidden page gets there within a second, though it draws nothing) and what
  // comes right after a finish is past.
  const finishAway = async () => {
    await end();
    await until(
      `window.__ccupSessionCards.rows.some(function(r){return r.active&&r.pending==="done"})`,
      3000,
    );
    await rested();
  };
  // One that finishes in front of you, the card as it shows then.
  const finished = async () => {
    await start();
    return after(finish);
  };
  // One that finishes while you are away, a while before you come back, the
  // card as it shows then.
  const missed = async (way = ways["another desktop"]) => {
    await start();
    await way.leave();
    await finishAway();
    await way.back();
    await drawn();
    return mark();
  };
  // The green ended, for the next check.
  const clear = async () => {
    await rested();
    await click(await inChat());
    await drawn();
  };
  const said = (o) => JSON.stringify(o);

  // What Claude Code says of its own mark, by itself, for a turn that ends in
  // front of you and for one that ends in each way of being away.
  const alone = async () => {
    bare = true;
    await ctx.navigate(base + (look === "new" ? "?look=new" : ""));
    bare = false;
    if (!(await until(`!!${q(INPUT)}&&!!${q(`.${chat}`)}`)))
      throw new Error("the chat never came up");
    await push({
      type: "session_states_update",
      sessions: [],
      activeSessionId: S.A,
      openSessionIds: [],
      unreadSessionKeys: [],
    });
    await ctx.sleep(300);
    const turn = async (leave, back) => {
      await ctx.evaluate(`window.__sent.length=0;${q(INPUT)}.focus()`);
      await ctx.insertText("Go on.");
      await key("Enter", "Enter", 13, { text: "\r" });
      await until(`Object.keys(window.__lives).length===1`, 4000);
      await ctx.sleep(200);
      await leave?.();
      await end();
      await ctx.sleep(200);
      await back?.();
      await ctx.sleep(200);
      return JSON.parse(
        await ctx.evaluate(
          `JSON.stringify(window.__sent.filter(function(m){return m.type==="request:set_session_unread"}).map(function(m){return m.unread}))`,
        ),
      );
    };
    const sent = { "in front of you": await turn() };
    for (const [name, way] of Object.entries(ways))
      sent[name] = await turn(way.leave, way.back);
    check(
      `${look} look, native: Claude Code by itself marks a turn that ends while you are away unread, takes the mark back on your return, and marks none that ends in front of you`,
      Object.entries(sent).every(
        ([name, words]) =>
          words.join() === (name === "in front of you" ? "" : "true,false"),
      ),
      said(sent),
    );
  };

  const pass = async () => {
    const at = `${look} look`;
    await ctx.navigate(base + (look === "new" ? "?look=new" : ""));
    if (
      !(await until(
        `!!${q(INPUT)}&&!!window.__ccupSessionCards&&!!${cardEl("A")}&&!!${q(`.${chat}`)}`,
      ))
    )
      throw new Error("the chat never came up");
    // The host's session feed, without which Claude Code sends no mark.
    await push({
      type: "session_states_update",
      sessions: [],
      activeSessionId: S.A,
      openSessionIds: [],
      unreadSessionKeys: [],
    });
    await ctx.evaluate(MADE_UP);
    await ctx.sleep(300);

    // In front of you, with the cursor in the input box, then with the focus
    // in the editor beside the chat, the window in front all the while.
    const over = async () => (await label()) === `${TITLES.A} — turn finished`;
    const front = { cursor: [await finished(), await over()] };
    front.cursor.push(
      await ctx.evaluate(
        `document.hasFocus()&&document.activeElement===${q(INPUT)}`,
      ),
    );
    await ctx.sleep(600);
    front.cursor.push(await mark());
    await clear();
    await start();
    await ctx.evaluate(
      `document.activeElement.blur();document.hasFocus=function(){return false};true`,
    );
    front.editor = [await after(finish), await over()];
    await rested();
    front.editor.push(
      await mark(),
      await after(async () => click(await inChat())),
    );
    await ctx.evaluate(`delete document.hasFocus`);
    check(
      `${at}, front: a turn that finishes in front of you turns the card green, the cursor in the input box or the focus in the editor, until you press in the chat`,
      front.cursor.join() === "green,true,true,green" &&
        front.editor.join() === "green,true,green,ring",
      said(front),
    );

    // Keys typed right through the finish, for a second past it, then one more
    // after a pause.
    const keeps = await ctx.evaluate(
      `typeof window.__ccupSessionCards.rows.find(function(r){return r.active}).s.composerDraft==="string"`,
    );
    const empty = () =>
      ctx.evaluate(
        `(function(){${q(INPUT)}.focus();document.execCommand("selectAll");document.execCommand("delete")})()`,
      );
    const type = () => key("a", "KeyA", 65, { text: "a" });
    await start();
    const through = [];
    for (let i = 0; i < 20; i++) {
      await type();
      if (i === 3) await end();
      await ctx.sleep(70);
      if (i > 8) through.push(await mark());
    }
    await rested();
    const typed = [await mark(), await after(type)];
    check(
      `${at}, typing: keys typed as the turn finishes leave the green while they run on, one after a pause ends it`,
      through.every((m) => m === "green") &&
        typed.join() === `green,${keeps ? "dot" : "ring"}`,
      said({ through, typed, keeps }),
    );
    await empty();

    // Stopped by you, as Claude replies and with a tool at work or its
    // permission prompt refused, then one that finishes.
    const stops = [];
    for (const tool of [false, true]) {
      await start();
      await key("Escape", "Escape", 27);
      stops.push(
        await after(() =>
          ctx.evaluate(`window.__stop(${JSON.stringify(S.A)},${tool});true`),
        ),
        (await label()) === TITLES.A,
      );
    }
    stops.push(await finished());
    check(
      `${at}, stopped: a turn you stop leaves a ring, the next that finishes a green dot`,
      stops.join() === "ring,true,ring,true,green",
      said(stops),
    );
    await clear();

    const seen = {};
    for (const [name, way] of Object.entries(ways)) {
      if (name === "another window" && !told) continue;
      seen[name] = [await missed(way), await over()];
      await ctx.sleep(400);
      seen[name].push(await mark());
      await clear();
    }
    check(
      `${at}, away: a turn that finishes while you are away leaves the card green once you are back, its label saying so`,
      Object.values(seen).every((r) => r.join() === "green,true,green"),
      said(seen),
    );

    // What does not end it, one after the other on one green card.
    const lasts = { back: await missed() };
    await rested();
    const spot = await inChat();
    lasts.pointer = await after(async () => {
      await mouse("mouseMoved", { x: spot.x - 60, y: spot.y - 40 });
      await mouse("mouseMoved", spot);
    });
    for (const [k, code, vk, modifiers] of [
      ["Meta", "MetaLeft", 91, 4],
      ["Control", "ControlLeft", 17, 2],
      ["Alt", "AltLeft", 18, 1],
      ["Shift", "ShiftLeft", 16, 8],
      ["`", "Backquote", 192, 4],
      ["ArrowRight", "ArrowRight", 39, 2],
    ])
      lasts[`${modifiers}+${k}`] = await after(() =>
        key(k, code, vk, { modifiers }),
      );
    lasts["the strip's wheel"] = await after(async () =>
      wheel(await center(q(".ccup-cards"))),
    );
    lasts["the strip's keys"] = await after(async () => {
      await ctx.evaluate(`${cardEl("A")}.focus()`);
      await key("ArrowRight", "ArrowRight", 39);
      await key("Home", "Home", 36);
      await ctx.evaluate(`${q(INPUT)}.focus()`);
    });
    for (const [name, way] of Object.entries(ways)) {
      await way.leave();
      lasts[`${name} again`] = await after(way.back);
    }
    check(
      `${at}, lasts: the green stays through the pointer, modifier keys, Cmd and Ctrl chords, the strip's own wheel and keys, and leaving again`,
      Object.values(lasts).every((m) => m === "green"),
      said(lasts),
    );
    await rested();

    // The strip's script is the same in both looks, so where a build ships
    // both, the rest runs in the new one alone.
    if (look === "old" && looks.new) return;

    // What ends it, a green card each, the first the one just checked.
    const ends = {};
    const acts = {
      press: async () => click(await inChat()),
      key: async () => {
        await ctx.evaluate(`${q(INPUT)}.focus()`);
        await key("ArrowLeft", "ArrowLeft", 37);
      },
      wheel: async () => wheel(await inChat()),
      "a wheel that gives no time": () => ctx.evaluate(`window.__wheel(true)`),
      "its card": async () => click(await center(cardEl("A"))),
      "its card, by Enter": async () => {
        await ctx.evaluate(`${cardEl("A")}.focus()`);
        await key("Enter", "Enter", 13);
      },
    };
    for (const [name, act] of Object.entries(acts)) {
      if (name !== "press") {
        await finished();
        await rested();
      }
      ends[name] = [await mark(), await after(act)];
    }
    check(
      `${at}, ends: a press, a key or the wheel in the chat, or its own card, ends the green`,
      Object.values(ends).every((r) => r.join() === "green,ring"),
      said(ends),
    );
    const anew = [await finished(), await after(start), await after(finish)];
    check(
      `${at}, ends: so does a new turn, which finishes green in its own time`,
      anew.join() === "green,working,green",
      said(anew),
    );

    // The click that raises the window: before the focus lands, and right
    // after; a later one counts.
    const raise = {};
    if (told) {
      const other = ways["another window"];
      await start();
      await other.leave();
      await finishAway();
      raise.sight = await mark();
      raise.before = await after(async () => click(await inChat()));
      await other.back();
      raise.after = await after(async () => click(await inChat()));
    } else {
      raise.back = await missed();
      raise.after = await after(async () => click(await inChat()));
    }
    const raised = Object.values(raise).every((m) => m === "green");
    await rested();
    raise.later = await after(async () => click(await inChat()));
    check(
      `${at}, raise: the click that brings the window to the front leaves the green, a later one ends it`,
      raised && raise.later === "ring",
      said(raise),
    );

    // A wheel smoothed into a stream of steps, every other one with no time on
    // it, on as the window comes back and for 900ms more; the next turn of it,
    // once it has rested, counts.
    await start();
    await leave();
    await finishAway();
    await bounds("normal");
    await until(`!document.hidden&&document.hasFocus()`, 2000);
    await ctx.evaluate(
      `(function(){var n=0,t=setInterval(function(){n++;window.__wheel(n%2===1)},16);` +
        `setTimeout(function(){clearInterval(t);window.__coasted=n},1000);window.__coasted=0})();true`,
    );
    await ctx.sleep(80);
    await focused(true);
    const steps = await until(`window.__coasted`, 3000);
    await drawn();
    const coast = [await mark()];
    await rested();
    coast.push(await after(async () => wheel(await inChat())));
    check(
      `${at}, coast: a wheel still turning as you arrive leaves the green, the next turn of it ends it`,
      steps > 20 && coast.join() === "green,ring",
      said({ steps, coast }),
    );

    // Off to another session before touching this one.
    const other = [await finished()];
    await rested();
    await click(await center(cardEl("B")));
    await until(`${cardEl("B")}.hasAttribute("data-active")`);
    await ctx.sleep(300);
    other.push(await mark("A"), await mark("B"));
    await click(await inChat());
    await drawn();
    other.push(await mark("A"));
    await click(await center(cardEl("A")));
    await until(`${cardEl("A")}.hasAttribute("data-active")`);
    await ctx.sleep(300);
    other.push(await mark("A"));
    check(
      `${at}, others: a card pressed beside it opens that session and leaves this one green until you open it again`,
      other.join() === "green,green,ring,green,ring",
      said(other),
    );

    // A draft typed while the turn runs, then left there with it.
    await start();
    await ctx.evaluate(`${q(INPUT)}.focus()`);
    await ctx.insertText("And then");
    await leave();
    await finishAway();
    await back();
    await drawn();
    const draft = [await mark()];
    await rested();
    draft.push(await after(async () => wheel(await inChat())));
    check(
      `${at}, draft: green over the draft's dot, which is back once you scroll`,
      draft.join() === `green,${keeps ? "dot" : "ring"}`,
      said({ draft, keeps }),
    );
    await empty();

    // A request that comes while you are away, taken back once you are here,
    // the turn going on.
    await start();
    await leave();
    const rid = await ctx.evaluate(`window.__permit(${JSON.stringify(S.A)})`);
    await ctx.sleep(100);
    await back();
    await ctx.sleep(200);
    const request = [await mark()];
    await ctx.evaluate(`window.__unpermit(${JSON.stringify(rid)});true`);
    await ctx.sleep(200);
    request.push(await mark(), await after(finish));
    check(
      `${at}, request: one that comes while you are away shows no amber on screen, the turn going on to finish green`,
      request.join() === "dot,working,green",
      said(request),
    );

    // A turn that follows 100ms after the last, as a prompt you queued or a
    // finished background task has it: what the card shows on every frame
    // painted from the first one's end to a while into the second, and once
    // that ends.
    await start();
    await ctx.evaluate(
      `(function(){var seen=window.__seen=[];(function f(){var b=${cardEl("A")},c=getComputedStyle(b.firstChild).backgroundColor,` +
        `v=c===${JSON.stringify(GREEN)}?"green":b.hasAttribute("data-working")?"working":"ring";if(seen[seen.length-1]!==v)seen.push(v);` +
        `if(seen!==window.__done)requestAnimationFrame(f)})();` +
        `window.__finish(${JSON.stringify(S.A)});setTimeout(function(){window.__wake(${JSON.stringify(S.A)})},100)})();true`,
    );
    await ctx.sleep(700);
    const between = [
      (await ctx.evaluate(`(window.__done=window.__seen).join(">")`)) ?? "",
      await after(finish),
    ];
    check(
      `${at}, between: a turn that follows within moments keeps the card at work, no green in between, and ends green`,
      between.join() === "working,green",
      said(between),
    );
    await clear();

    // What the CLI sends on resuming a session whose background task a reload
    // cut short, over a card at rest and over one whose turn finished.
    const resume = async () => {
      await ctx.evaluate(`window.__resumed(${JSON.stringify(S.A)});true`);
      await ctx.sleep(400);
      return mark();
    };
    const resumed = [await mark(), await resume(), await finished()];
    resumed.push(await resume());
    check(
      `${at}, resumed: the empty turn a session resumes with leaves the card as it was, a ring or green`,
      resumed.join() === "ring,ring,green,green",
      said(resumed),
    );
    await clear();
  };

  try {
    for (look of Object.keys(looks)) {
      if (follows) await alone();
      await pass();
    }
    const err = await ctx.evaluate(
      `document.getElementById("claude-error").textContent`,
    );
    check("no error surfaced", !err, err.slice(0, 200));
  } finally {
    await ctx.shot("session-cards-finish");
    server.close();
  }
  return ok;
}
