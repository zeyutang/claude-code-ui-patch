// The README's figures (see render.mjs), the configuration panel's and the
// gallery's: what each one stages, and what it shows of it. The gallery's
// share one mock conversation, a small HTTP client gaining retries with
// backoff, and a figure's function gets the stage's driver and returns its
// panels, top down.
//
// Some entries of the README's tree have no figure: what they change is a
// motion, a moment, or a setting sent to the CLI, which a still cannot show
// (wheel reversal, hidden cursor, session open landing, reload during a turn,
// effortSyncFix), it depends on a VS Code setting most leave alone (editor
// scrollbars), or Claude Code does it itself by now (untitled session stays,
// session view on return).
import { META, TABBAR, TAB_ICON } from "./stage.mjs";

const NOW = Date.parse("2026-12-17T10:24:00");
const W = 460; // a side bar's width, in CSS px, for every panel

// --- The mock conversation ---

const hex = (n, width) => n.toString(16).padStart(width, "0");
const id = (n) => `${hex(n, 8)}-0000-4000-8000-${hex(n, 12)}`;
const [A, B, C, D] = [1, 2, 3, 4].map(id);

// Builds a session's messages as the host sends them, the last one `age`
// minutes old.
function chat(sid, age = 2) {
  const messages = [];
  const add = (type, message, more) => {
    messages.push({
      type,
      uuid: `${sid.slice(0, 8)}-0000-4000-9000-${hex(messages.length + 1, 12)}`,
      session_id: sid,
      parent_tool_use_id: null,
      message: { role: type, ...message },
      ...more,
    });
    return it;
  };
  const it = {
    // What you sent.
    user: (text, more) =>
      add(
        "user",
        { content: [{ type: "text", text }] },
        { origin: { kind: "human" }, ...more },
      ),
    claude: (...content) =>
      add("assistant", {
        id: `msg_${hex(messages.length, 6)}`,
        type: "message",
        model: "claude-opus-5-5",
        content,
        stop_reason: "end_turn",
        usage: USAGE,
      }),
    say: (text) => it.claude({ type: "text", text }),
    // A tool call and what came back, `denied` by a rule or not.
    tool: (name, input, content, { failed, denied } = {}) => {
      const t = `toolu_${hex(messages.length, 6)}`;
      it.claude({ type: "tool_use", id: t, name, input });
      const result = {
        type: "tool_result",
        tool_use_id: t,
        content,
        is_error: !!(failed || denied),
      };
      const meta = {
        id: t,
        permission_decision: {
          decision: "reject",
          reason_type: "rule",
          source: "config",
        },
      };
      return add(
        "user",
        { content: [result] },
        denied && { tool_result_meta: [meta] },
      );
    },
    done: () =>
      messages.map((m, i) => ({
        ...m,
        timestamp: new Date(
          NOW - (age * 60 + (messages.length - i) * 20) * 1000,
        ).toISOString(),
      })),
  };
  return it;
}
// A reply's usage, which keeps the prompt cache warm for an hour.
const USAGE = {
  input_tokens: 4,
  output_tokens: 900,
  cache_read_input_tokens: 61000,
  cache_creation_input_tokens: 2600,
  cache_creation: { ephemeral_1h_input_tokens: 2600 },
};

const ASK =
  "Add retries to `request()` in @src/client.ts, with exponential backoff.";
const BACKOFF = `\`\`\`ts
export function backoff(attempt: number) {
  const cap = 250 * 2 ** attempt;
  return Math.random() * cap; // full jitter
}
\`\`\``;
const ANSWERS = `Only the ones that may pass on a second try:

| Answer | Retry |
| --- | --- |
| network error | yes |
| \`429\`, \`5xx\` | yes |
| any other \`4xx\` | no |`;

const edited = (file) => `The file ${file} has been updated.`;
const story = () =>
  chat(A)
    .user(ASK)
    .say("I'll read the client first.")
    .tool(
      "Read",
      { file_path: "/work/src/client.ts" },
      "     1\texport async function request(url, init) {\n     2\t  return fetch(url, init);\n     3\t}",
    )
    .tool(
      "Edit",
      {
        file_path: "/work/src/client.ts",
        old_string: "  return fetch(url, init);",
        new_string: "  return retry(() => fetch(url, init));",
      },
      edited("/work/src/client.ts"),
    )
    .tool(
      "Bash",
      { command: "npm test", description: "Run the tests" },
      "12 passing",
    )
    .say(
      `\`request()\` now retries a failed call, waiting a little longer before each retry:\n\n${BACKOFF}`,
    )
    .user("Which answers does it retry?")
    .say(ANSWERS)
    .user("Make the number of retries an option, and keep 3 as the default.")
    .tool(
      "Edit",
      {
        file_path: "/work/src/client.ts",
        old_string: "retry(() =>",
        new_string: "retry(options, () =>",
      },
      edited("/work/src/client.ts"),
    )
    .say(
      "`request()` takes `maxRetries` now, 3 unless a caller sets it. A value of 0 turns every retry off.",
    )
    .user("The upload test fails now. Can you see why?")
    .tool(
      "Bash",
      { command: "npm test -- upload", description: "Run the upload tests" },
      "Exit code 1\nFAIL test/upload.test.ts\n  expected 1 request, got 4",
      { failed: true },
    )
    .tool(
      "Bash",
      { command: "git push --force", description: "Push the branch" },
      "Permission to use Bash with command git push --force has been denied.",
      { denied: true },
    )
    .tool(
      "Bash",
      { command: "npm run lint", description: "Lint the project" },
      "Exit code 2\nupload.test.ts 4:3  'retries' is never used",
      { failed: true },
    )
    .tool(
      "Bash",
      { command: "npm test", description: "Run every test" },
      "18 passing",
    )
    .say(
      "The test counts the requests of a dropped upload, and each retry adds one. It now passes `maxRetries: 0`, so it counts a single request again.",
    )
    .user("Good. Add a line to the changelog.")
    .tool(
      "Edit",
      {
        file_path: "/work/CHANGELOG.md",
        old_string: "## 2.4.0",
        new_string: "## 2.4.0\n\n- Retry failed requests",
      },
      edited("/work/CHANGELOG.md"),
    )
    .say(
      "Added under 2.4.0: **Failed requests retry with backoff**, up to `maxRetries` times.",
    )
    .done();

// A scene of one session, or of several, the first on screen.
const TITLE = "Retry with backoff";
const scene = (messages, css = "", more = {}) => ({
  form: "patched",
  now: NOW,
  initial: A,
  sessions: [{ id: A, title: TITLE, age: 2 }],
  transcripts: { [A]: messages },
  css,
  ...more,
});
const several = (first, others) => ({
  sessions: [{ id: A, title: TITLE, age: 2 }, ...others],
  transcripts: Object.fromEntries([
    [A, first],
    ...others.map((s) => [
      s.id,
      chat(s.id, s.age)
        .user(s.prompt ?? s.title)
        .say(s.reply ?? "Done.")
        .done(),
    ]),
  ]),
});

// --- Helpers ---

const INPUT = '[aria-label="Message input"]';
const BOX = `js:document.querySelector('${INPUT}').closest("fieldset")`;
const CARD = '[class*="permissionRequestContainer_"]';
const SCROLLER = `document.querySelector('[class*="messagesContainer_"]')`;
const reply = (i) =>
  `[...document.querySelectorAll('[data-testid="assistant-message"]')].at(${i})`;
const prompt = (i) =>
  `[...document.querySelectorAll("[data-bubble]")].at(${i})`;
const button = (text) =>
  `[...document.querySelectorAll("button,a")].find(b=>b.textContent.trim().startsWith(${JSON.stringify(text)}))`;
const row = (title) =>
  `[...document.querySelectorAll("[role=dialog] button[id]")].find(b=>b.textContent.includes(${JSON.stringify(title)}))`;

// Styles that keep out of a figure what it is not about.
const NO_BUTTONS =
  ".ccup-hist-btn,.ccup-nav-btn,.ccup-scroll-btn{visibility:hidden!important}";
const NO_CARDS = ".ccup-cards{visibility:hidden!important}";
const NO_RAW = ".ccup-rawmd-act{visibility:hidden!important}";
const NO_MASCOT = '[class*="perch_"],[data-perch]{visibility:hidden!important}';
const BARE = NO_BUTTONS + NO_CARDS + NO_RAW + NO_MASCOT;

const label = (name, what) =>
  `<b>${name}</b>${what ? ` <span>${what}</span>` : ""}`;
const keys = (...names) => names.map((n) => `<kbd>${n}</kbd>`).join(" ");
const around = (b, by = 4) => ({
  x: b.x - by,
  y: b.y - by,
  w: b.w + 2 * by,
  h: b.h + 2 * by,
});
// A panel's clip, the full width, from `above` a box to `below` it.
const band = (b, above = 14, below = 14) => ({
  x: 0,
  y: b.y - above,
  w: W,
  h: b.h + above + below,
});

// One scene in both forms: `act` drives it and returns the panel's clip, with
// its marks. The labels say what each form does.
async function both(k, what, height, act, [native, patched] = []) {
  const panels = [];
  for (const form of ["native", "patched"]) {
    await k.boot({ ...what, form }, W, height);
    const { clip, ...more } = await act(form);
    panels.push(
      await k.clip(clip, {
        label:
          form === "native"
            ? label("Claude Code", native)
            : label("With this patch", patched),
        on: form === "patched",
        ...more,
      }),
    );
  }
  return panels;
}

const showMore = async (k) => {
  await k.click(`js:${button("Show more")}`);
  await k.move({ x: 5, y: 5 });
  await k.sleep(400);
};
const openHistory = async (k, title) => {
  await k.ev(`__host.push({type:"side_bar_button",button:"history"})`);
  await k.until(row(title), "the Session history");
  await k.sleep(400);
};
const blur = (k) => k.ev("document.activeElement.blur()");

// --- A small VS Code window, for what happens beside the chat ---

const hue = (color, text) => `<i style="color:${color}">${text}</i>`;
const [CONTROL, WORD, CALL, NUMBER] = [
  "#C586C0",
  "#569cd6",
  "#DCDCAA",
  "#b5cea8",
];
const CLIENT = `${hue(CONTROL, "export async")} ${hue(WORD, "function")}
${hue(CALL, "request")}(url, init) {
  ${hue(CONTROL, "return")} ${hue(CALL, "retry")}(() =>
    ${hue(CALL, "fetch")}(url, init));
}`;
const RETRY = `${hue(CONTROL, "export async")} ${hue(WORD, "function")} ${hue(CALL, "retry")}(send) {
  ${hue(CONTROL, "for")} (${hue(WORD, "let")} n = ${hue(NUMBER, "0")}; ; n++) {
    ${hue(WORD, "const")} answer = ${hue(CONTROL, "await")} ${hue(CALL, "send")}();
    ${hue(CONTROL, "if")} (${hue(CALL, "done")}(answer, n))
      ${hue(CONTROL, "return")} answer;
    ${hue(CONTROL, "await")} ${hue(CALL, "sleep")}(${hue(CALL, "backoff")}(n));
  }
}`;
const NOTES = `${hue(WORD, "# Retries")}\n\nUp to 3, with\nbackoff.`;

// An editor group: its tabs, as [name, classes], over the active file's text.
const group = (tabs, text) =>
  `<div class="group"><div class="tabs">${tabs.map(([name, is]) => `<span class="${is}">${name}</span>`).join("")}</div><pre>${text}</pre></div>`;
const vscode = (...parts) => `<div class="window">${parts.join("")}</div>`;
const WINDOW = { x: 0, y: 0, w: W, h: 200 };
// The chat as that window's side bar shows it, at half its size.
const SIDE = { x: 0, y: 0, w: 320, h: 400 };
const side = (src) => `<div class="side"><img src="${src}"></div>`;

// The configuration panel on a look's tab, in its editor tab.
async function panel(k, tab) {
  const page = await k.panel(tab, 1100);
  return {
    panels: [
      {
        ...page,
        h: page.h + 35,
        draw: (place) =>
          TABBAR(TAB_ICON) +
          `<img src="${place(page)}" width="${page.w}" height="${page.h}">`,
      },
    ],
  };
}

// --- The figures ---

export const FIGURES = {
  // The configuration panel

  "panel-new-look": (k) => panel(k, "new"),
  "panel-old-look": (k) => panel(k, "old"),

  // Chat Panel and Tab

  "reply-type": async (k) => {
    const t = chat(A)
      .user(ASK)
      .say(
        `\`request()\` now retries a failed call up to \`maxRetries\` times, waiting a little longer before each one. The wait is drawn at random below a ceiling that **doubles with every attempt**, so a crowd of clients does not come back all at once.\n\n${BACKOFF}`,
      )
      .done();
    const panels = await both(
      k,
      scene(t, BARE),
      900,
      async () => {
        const from = await k.box(`js:${reply(0)}`);
        const code = await k.box(`js:${reply(0)}.querySelector("pre")`);
        return {
          clip: {
            x: 0,
            y: from.y - 10,
            w: W,
            h: code.y + code.h - from.y + 20,
          },
        };
      },
      ["the chat's font at 1em", "Times at 1.14em, code at 0.92em"],
    );
    return { panels };
  },

  "sent-markdown": async (k) => {
    const t = chat(A)
      .user(
        "Add retries to `request()`, with **full jitter**, for:\n- network errors\n- `429` and `5xx` answers\n\nThen:\n1. cover it with tests\n2. write the changelog entry\n> Keep the public API *as it is*.",
      )
      .say("On it.")
      .done();
    const panels = await both(
      k,
      scene(t, BARE),
      900,
      async () => {
        await showMore(k);
        return { clip: band(await k.box(`js:${prompt(0)}`)) };
      },
      ["draws the code", "bold, italic, lists and quotes too"],
    );
    return { panels };
  },

  // Behavior

  "find-bar": async (k) => {
    await k.boot(scene(story(), BARE), W, 700);
    await k.key("f", META);
    await k.until(
      `document.querySelector(".ccup-find-bar[data-open]")`,
      "the find bar",
    );
    await k.type("retry");
    await k.sleep(700);
    for (let i = 0; i < 4; i++) {
      await k.key("Enter");
      await k.sleep(250);
    }
    const pointer = await k.hover(
      '.ccup-find-bar button[aria-label="Previous Match Block"]',
    );
    await k.sleep(900);
    const table = await k.box("table");
    const clip = { x: 0, y: 0, w: W, h: table.y + table.h + 16 };
    return { panels: [await k.clip(clip, { pointer })] };
  },

  "find-folded": async (k) => {
    await k.boot(scene(story(), BARE), W, 700);
    await k.key("f", META);
    await k.until(
      `document.querySelector(".ccup-find-bar[data-open]")`,
      "the find bar",
    );
    const option = `js:[...document.querySelectorAll(".ccup-find-opt")].at(-1)`;
    await k.click(option);
    await k.ev(`document.querySelector(".ccup-find-bar input").focus()`);
    await k.type("got 4");
    await k.sleep(1500);
    await k.key("Enter");
    await k.sleep(900);
    const pointer = await k.hover(option);
    await k.sleep(900);
    const call = await k.box(
      `js:[...document.querySelectorAll("[data-in-fold]")].find(e=>e.textContent.includes("got 4"))`,
    );
    return {
      panels: [
        await k.clip({ x: 0, y: 0, w: W, h: call.y + call.h }, { pointer }),
      ],
    };
  },

  buttons: async (k) => {
    await k.boot(scene(story(), NO_CARDS + NO_RAW), W, 620);
    await blur(k);
    await k.ev(`${prompt(1)}.scrollIntoView({block:"center"})`);
    await k.sleep(700);
    const first = await k.box(".ccup-hist-btn");
    const last = await k.box(".ccup-scroll-btn");
    const box = await k.box(BOX);
    const all = { ...first, w: last.x + last.w - first.x };
    return {
      panels: [await k.clip(band(box, 230, 12), { marks: [around(all, 3.5)] })],
      note: "From the left: your messages, previous, next, latest",
    };
  },

  "prompt-history": async (k) => {
    const t = chat(A);
    for (const ask of [
      "Add retries to `request()` in @src/client.ts, with exponential backoff and full jitter.",
      "Retry 429 and 5xx answers only.",
      "Make the number of retries an option, and keep 3 as the default.",
      "The upload test fails now, since it counts requests. Can you see why?",
      "Good. Add a line to the changelog,\nthen commit it.",
    ])
      t.user(ask).say("Done.");
    await k.boot(scene(t.done(), NO_CARDS + NO_RAW), W, 700);
    await k.click(".ccup-hist-btn");
    await k.sleep(500);
    const pointer = await k.hover(
      `js:document.querySelectorAll(".ccup-hist-row")[2]`,
      0.72,
      0.6,
    );
    await k.sleep(300);
    const list = await k.box(".ccup-hist-pane");
    const box = await k.box(BOX);
    const all = { ...list, h: box.y + box.h - list.y };
    return { panels: [await k.clip(band(all, 10, 12), { pointer })] };
  },

  "raw-markdown": async (k) => {
    const t = chat(A)
      .user("Which answers does it retry?")
      .say(
        `${ANSWERS.replace("may pass", "**may pass**")}\n\nAttempt $k$ waits up to $250 \\cdot 2^k$ ms.`,
      )
      .done();
    await k.boot(scene(t, NO_BUTTONS + NO_CARDS), W, 900);
    const shot = async (more) => {
      const pointer = await k.hover(".ccup-rawmd-act");
      await k.sleep(800);
      const clip = band(await k.box(`js:${reply(0)}`), 12, 44);
      return k.clip(clip, { ...more, pointer });
    };
    const rendered = await shot({ label: label("The reply") });
    await k.click(".ccup-rawmd-act");
    await k.sleep(1500); // past the hold that keeps the button under the pointer
    return {
      panels: [
        rendered,
        await shot({ label: label("Its Markdown"), on: true }),
      ],
    };
  },

  "status-chips": async (k) => {
    await k.boot(scene(story(), BARE), W, 900);
    const fold = `[...document.querySelectorAll('[data-testid="focus-fold-row"]')].find(r=>r.querySelector(".ccup-fold-chips"))`;
    await k.ev(`${fold}.scrollIntoView({block:"center"})`);
    await k.sleep(400);
    const closed = await k.clip(band(await k.box(`js:${fold}`), 16, 16), {
      label: label("A group of tool calls"),
    });
    const pointer = await k.click(
      `js:${fold}.querySelector(".ccup-fold-chips button")`,
    );
    await k.sleep(700);
    const from = await k.box(`js:${fold}`);
    const to = await k.box(
      `js:[...document.querySelectorAll('[data-testid="focus-fold-end-row"]')].at(-1)`,
    );
    const open = await k.clip(
      band({ ...from, h: to.y + to.h - from.y }, 16, 12),
      { pointer, label: label("Show Failed", "pressed"), on: true },
    );
    return { panels: [closed, open] };
  },

  "session-cards": async (k) => {
    const others = [
      { id: B, title: "Flaky upload test", age: 9 },
      { id: C, title: "Docs for the options", age: 24 },
      { id: D, title: "Release notes 2.4", age: 70 },
      { id: id(5), title: "Response cache types", age: 180 },
      { id: id(6), title: "Drop Node 18", age: 400 },
    ];
    await k.boot(
      scene([], NO_BUTTONS + NO_MASCOT, several(story(), others)),
      W,
      620,
    );
    await blur(k);
    const states = {
      type: "session_states_update",
      sessions: [
        { sessionId: B, state: "running", title: "" },
        { sessionId: C, state: "waiting_input", title: "" },
      ],
      activeSessionId: A,
      openSessionIds: [B, C],
      unreadSessionKeys: [D],
    };
    await k.ev(`__host.push(${JSON.stringify(states)})`);
    // The session on screen has left a command running, which the pill under
    // its input box counts.
    const tasks = {
      type: "system",
      subtype: "background_tasks_changed",
      tasks: [
        { task_id: "b1", task_type: "local_bash", description: "npm test" },
      ],
    };
    await k.ev(`__host.io("${A}",${JSON.stringify(tasks)})`);
    await k.sleep(600);
    const box = await k.box(BOX);
    const view = { x: 0, y: box.y - 12, w: W, h: 620 - box.y + 12 };
    const rest = await k.clip(view, { label: label("At rest") });
    const pointer = { x: W * 0.9, y: 602 };
    await k.move(pointer);
    await k.ev(`document.querySelector(".ccup-cards-scroll").scrollLeft=${W}`);
    await k.sleep(600);
    const on = await k.clip(view, {
      label: label("Scrolled on"),
      on: true,
      pointer,
    });
    // What the marks say, each one styled as the card that shows it, with what
    // a working one draws its dots on (its ::before) inside.
    const mark = async (state, text) => {
      const styles = await k.ev(
        `[null,"::before"].map(p=>{const s=getComputedStyle(document.querySelector(".ccup-card[${state}] .ccup-card-dot"),p);return ["display","overflow","width","height","margin","border-radius","background-color","box-shadow","clip-path","mask"].map(q=>q+":"+s.getPropertyValue(q)).join(";").replaceAll('"',"&quot;")})`,
      );
      return `<span><i style="${styles[0]}"><b style="${styles[1]}"></b></i>${text}</span>`;
    };
    return {
      panels: [rest, on],
      note:
        (await mark("data-working", "at work")) +
        (await mark("data-pending=input", "waiting on you")) +
        (await mark("data-pending=done", "finished")) +
        (await mark("data-task", "command still running")),
    };
  },

  "suggested-task": async (k) => {
    const title = "Fix the flaky upload test";
    const task =
      "Fix test/upload.test.ts, which waits on a fixed 50 ms timer and fails about one run in ten. Wait for the request instead.";
    const t = chat(A)
      .user("The upload test fails now. Can you see why?")
      .claude({
        type: "text",
        text: "It counted each retry, which is fixed. It is also flaky:",
      })
      .tool(
        "mcp__claude-vscode__suggestSession",
        { title, prompt: task },
        "The user sees the suggestion. You are not told whether they start it.",
      )
      .done();
    const H = 440;
    await k.boot(scene(t, NO_BUTTONS + NO_RAW + NO_MASCOT, { fresh: B }), W, H);
    const start = `js:${button("Start session")}`;
    const pointer = await k.hover(start, 0.75, 0.6);
    await k.sleep(500);
    const before = await k.clip(
      { x: 0, y: 0, w: W, h: H },
      { pointer, label: label("A task Claude suggests") },
    );
    await k.click(start);
    await k.until(`__host.chan["${B}"]`, "the task's session");
    await k.sleep(400);
    // The CLI takes the prompt, the host lists the session, the turn begins.
    await k.ev(`(() => {
      const asked = __host.sent.filter((m) => m.type === "io_message" && m.message?.type === "user").at(-1);
      __host.io("${B}", { type: "system", subtype: "init", permissionMode: "default", tools: [], mcp_servers: [],
        slash_commands: [], apiKeySource: "none", cwd: "/work", model: "claude-opus-5-5" });
      __host.io("${B}", { ...asked.message, isReplay: true });
      __host.list.unshift(__host.entry({ id: "${B}", title: ${JSON.stringify(title)}, age: 0 }));
      __host.push({ type: "session_store_changed" });
      __host.io("${B}", { type: "stream_event", event: { type: "message_start", message: { id: "msg_live",
        type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null,
        usage: { input_tokens: 1, output_tokens: 1 } } } });
    })()`);
    await k.move({ x: 5, y: 250 });
    await k.sleep(1600);
    const after = await k.clip(
      { x: 0, y: 0, w: W, h: H },
      { label: label("With this patch", "it starts right here"), on: true },
    );
    return { panels: [before, after], row: true };
  },

  "input-lines": async (k) => {
    const draft = `Write the changelog entry for 2.4.0.
Say what \`request()\` retries now,
and what it leaves alone.

Give the new option a line of its own:
\`maxRetries\`, 3 by default, 0 for none.

Then say how long a retry waits,
and that an \`AbortSignal\` ends the wait.

Keep the tone of the 2.3.0 entry.
Link the pull request at the end.
Leave out the internals, such as the jitter.`;
    const panels = await both(
      k,
      scene(story(), BARE),
      620,
      async () => {
        await k.click(INPUT);
        await k.type(draft);
        await k.sleep(400);
        return { clip: band(await k.box(BOX)) };
      },
      ["scrolls past its own cap", "grows to the lines you set"],
    );
    return { panels };
  },

  "recall-keys": async (k) => {
    await k.boot(scene(story(), BARE), W, 620);
    await k.click(INPUT);
    await k.type("Then tag the release,\nand push the tag.");
    await k.key("ArrowUp");
    await k.key("Home");
    await k.sleep(300);
    const moved = await k.clip(band(await k.box(BOX), 14, 12), {
      label: `${keys("Up", "Down")} <span>only move the cursor</span>`,
    });
    await k.key("ArrowUp", META);
    await k.sleep(400);
    const recalled = await k.clip(band(await k.box(BOX), 14, 12), {
      label: `${keys("Cmd/Ctrl", "Up")} <span>brings back your last message</span>`,
    });
    return { panels: [moved, recalled] };
  },

  "ctrl-enter": async (k) => {
    const questions = [
      {
        question: "Which answers should it retry?",
        header: "Retry on",
        multiSelect: false,
        options: [
          {
            label: "429 and 5xx",
            description: "The ones that may pass on a second try",
          },
          {
            label: "Network errors only",
            description: "Leave every answer to the caller",
          },
        ],
      },
    ];
    await k.boot(scene(story(), BARE), W, 760);
    await k.ev(
      `__host.ask("${A}","AskUserQuestion",${JSON.stringify({ questions })})`,
    );
    const options = `[...document.querySelectorAll('${CARD} [role="radio"]')]`;
    await k.until(`${options}.length>=3`, "the question");
    await k.sleep(1200); // past the card's arming
    await k.click(`js:${options}.at(-1)`);
    await k.type("429 and 5xx, and:\nhonor the Retry-After header");
    await k.sleep(400);
    return {
      panels: [
        await k.clip(band(await k.box(CARD), 14, 5), {
          label: `${keys("Enter")} <span>new line</span>  ${keys("Cmd/Ctrl", "Enter")} <span>submit</span>`,
        }),
      ],
    };
  },

  "plan-comment": async (k) => {
    await k.plan(
      "<h1>Retry failed requests</h1><p>Wrap <code>fetch</code> in a loop that waits a little longer before each try.</p><ol><li>Add <code>src/retry.ts</code> with the loop and its backoff.</li><li>Take <code>maxRetries</code> as an option.</li><li>Cover both with tests.</li></ol>",
      W,
      560,
    );
    const item = await k.ev(
      `(()=>{const g=document.createRange();g.selectNodeContents(document.querySelectorAll("#content li")[1]);const r=g.getBoundingClientRect();return{l:r.left+1,r:r.right-1,y:r.top+r.height/2}})()`,
    );
    await k.drag({ x: item.l, y: item.y }, { x: item.r, y: item.y });
    await k.click("#comment-btn");
    await k.type("Keep 3 as the default.\nAnd let 0 turn the retries off.");
    const popup = await k.box("#comment-input");
    return {
      panels: [
        await k.clip(
          { x: 0, y: 0, w: W, h: popup.y + popup.h + 18 },
          {
            label: `${keys("Enter")} <span>new line</span>  ${keys("Cmd/Ctrl", "Enter")} <span>send</span>`,
          },
        ),
      ],
    };
  },

  "cache-time": async (k) => {
    await k.boot(scene(story(), NO_CARDS + NO_RAW), W, 620);
    await blur(k);
    await k.ev(`${prompt(-1)}.scrollIntoView({block:"start"})`);
    await k.sleep(500);
    const clock = await k.box("[data-cache-window]");
    return {
      panels: [
        await k.clip(band(await k.box(BOX), 160, 12), {
          marks: [around(clock, 4)],
          label: label("Claude Code 2.1.347+", "shows this itself"),
        }),
      ],
    };
  },

  // Always Applied

  "session-delete": async (k) => {
    const last = "Spike: HTTP/2 push";
    const others = [
      { id: B, title: "Flaky upload test", age: 34 },
      { id: C, title: "Docs for the options", age: 95 },
      { id: D, title: "Release notes 2.4", age: 260 },
      { id: id(5), title: last, age: 1500 },
    ];
    await k.boot(
      scene([], BARE, several(chat(A).user(ASK).say("Done.").done(), others)),
      W,
      560,
    );
    await openHistory(k, last);
    await k.hover(`js:${row(last)}`, 0.4); // draws the row's buttons
    await k.sleep(300);
    const trash = `js:${row(last)}.querySelector(':is([title="Delete session"],[data-tip="Delete session"])')`;
    let pointer = await k.hover(trash);
    await k.sleep(900);
    const list = await k.box("[role=dialog]");
    const asks = await k.clip(
      { x: 0, y: 0, w: W, h: list.y + list.h + 40 },
      { pointer, label: label("A trash button on every row") },
    );
    pointer = await k.click(trash);
    await k.sleep(400);
    const armed = await k.clip(band(await k.box(`js:${row(last)}`), 33, 14), {
      pointer,
      label: label("One press asks", "a second deletes"),
      on: true,
    });
    return { panels: [asks, armed] };
  },

  "card-text": async (k) => {
    const command = "npm login --scope=@acme";
    const questions = [
      {
        question: `Run ${command} in a terminal first. Which tag should I publish under?`,
        header: "Tag",
        multiSelect: false,
        options: [
          { label: "next", description: "Only for those who ask for it" },
          { label: "latest", description: "For every new install" },
        ],
      },
    ];
    const panels = await both(
      k,
      scene(story(), BARE),
      760,
      async () => {
        await k.ev(
          `__host.ask("${A}","AskUserQuestion",${JSON.stringify({ questions })})`,
        );
        await k.until(
          `document.querySelectorAll('${CARD} [role="radio"]').length>=2`,
          "the question",
        );
        await k.sleep(1200);
        const [from, to] = await k.ev(`(() => {
          const walk = document.createTreeWalker(document.querySelector('${CARD}'), 4);
          while (walk.nextNode()) {
            const at = walk.currentNode.data.indexOf("${command}");
            if (at < 0) continue;
            const g = document.createRange();
            g.setStart(walk.currentNode, at);
            g.setEnd(walk.currentNode, at + ${command.length});
            const r = g.getBoundingClientRect(), y = r.top + r.height / 2;
            return [{ x: r.left + 1, y }, { x: r.right, y }];
          }
        })()`);
        await k.drag(from, to);
        const card = await k.box(CARD);
        return { clip: band({ ...card, h: 172 }, 14, 0), pointer: to };
      },
      ["a drag selects nothing", "it selects the text"],
    );
    return { panels };
  },

  "math-spans": async (k) => {
    const t = chat(A)
      .user("How long does each retry wait?")
      .say(
        "Attempt $0$ goes out at once. For a later attempt $k$, draw $u$ from $(0, 1]$ and wait $u \\cdot d_k$ ms, with\n\n$$d_k = \\min(8000,\\; 250 \\cdot 2^{k-1}).$$\n\nOver the retries $[n]$ the waits add up, and $d_n$'s cap is never passed.",
      )
      .done();
    const panels = await both(
      k,
      scene(t, BARE),
      900,
      async () => ({
        clip: band(await k.box(`js:${reply(0)}`), 12, -18),
      }),
      ["leaves some math raw", "typesets it too"],
    );
    return { panels };
  },

  heredoc: async (k) => {
    const t = chat(A)
      .user("Commit it.")
      .say(
        "```bash\ngit commit -F- <<'EOF'\nRetry failed requests with backoff\n\n* the caller's signal ends the wait\n* retry 429 and 5xx, in that order\nEOF\ngit log --oneline -1\n```",
      )
      .done();
    const panels = await both(
      k,
      scene(t, BARE),
      900,
      async () => ({
        clip: band(await k.box(`js:${reply(0)}.querySelector("pre")`), 12, 12),
      }),
      ["reads the text as shell", "reads it as text"],
    );
    return { panels };
  },

  "compacted-history": async (k) => {
    const before = chat(A)
      .user(ASK)
      .say("`request()` retries a failed call now, up to 3 times.")
      .user("Which answers does it retry?")
      .say("Network errors, `429` and `5xx`.");
    const cut = before.done().length;
    // The compaction's summary as the host sends it, with the trigger and the
    // size the patch adds to it.
    const all = before
      .user(
        "This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.\n\nSummary:\n- retries with backoff in src/client.ts",
        {
          origin: undefined,
          is_meta: true,
          isCompactSummary: true,
          ccupCompact: { trigger: "auto", preTokens: 967000 },
        },
      )
      .user("Good. Add a line to the changelog.")
      .say("Added under 2.4.0.")
      .done();
    const sent = {
      native: all.slice(cut).map(({ ccupCompact, ...m }) => m),
      patched: all.map((m, i) => (i < cut ? { ...m, ccupEarlier: true } : m)),
    };
    const panels = [];
    for (const form of ["native", "patched"]) {
      await k.boot({ ...scene(sent[form], BARE), form }, W, 900);
      const end = await k.box(`js:${reply(-1)}`);
      panels.push(
        await k.clip(
          { x: 0, y: 0, w: W, h: end.y + end.h + 6 },
          {
            label:
              form === "native"
                ? label(
                    "Claude Code",
                    "keeps the earlier turns behind a button",
                  )
                : label("With this patch", "shows them right away"),
            on: form === "patched",
          },
        ),
      );
    }
    return { panels };
  },

  "expanded-prompt": async (k) => {
    const t = chat(A)
      .user(
        "Add retries to `request()` in @src/client.ts.\nRetry network errors, 429 and 5xx answers.\nWait up to 250 ms, then twice as long each time.\nNever wait longer than 8 seconds.\nStop at once when the caller aborts.\nTake `maxRetries` as an option, 3 by default.\nCover each of these with a test.",
      )
      .say(
        `\`request()\` retries now. The wait doubles with every attempt, up to 8 seconds, and an abort ends it.\n\n${BACKOFF}`,
      )
      .done();
    await k.boot(scene(t, BARE), W, 620);
    const code = await k.box(`js:${reply(0)}.querySelector("pre")`);
    const view = { x: 0, y: 46, w: W, h: code.y + code.h + 12 - 46 };
    const pointer = await k.hover(`js:${button("Show more")}`, 0.6, 0.6);
    const folded = await k.clip(view, {
      pointer,
      label: label("A long prompt, folded"),
    });
    await showMore(k);
    const open = await k.clip(view, {
      label: label("Open", "over the reply, which stays put"),
      on: true,
    });
    return { panels: [folded, open] };
  },

  "copy-button": async (k) => {
    const t = chat(A)
      .user("Show me the whole loop.")
      .say(
        `Attempt $k$ waits up to $250 \\cdot 2^k$ ms:

\`\`\`ts
export async function retry(options, send) {
  const { maxRetries = 3 } = options;
  for (let n = 0; ; n++) {
    try {
      const answer = await send();
      if (!again(answer.status)) return answer;
      if (n === maxRetries) return answer;
    } catch (error) {
      if (n === maxRetries) throw error;
    }
    await sleep(backoff(n), options.signal);
  }
}

const again = (status) =>
  status === 429 || status >= 500;
\`\`\`

The loop ends on the first good answer.`,
      )
      .done();
    const block = `${reply(0)}.querySelector("pre")`;
    const panels = await both(
      k,
      scene(t, BARE),
      480,
      async (form) => {
        await k.ev(
          `${SCROLLER}.scrollTop+=${block}.getBoundingClientRect().top-40`,
        );
        await k.sleep(400);
        await k.hover(`js:${block}`, 0.6, 0.55);
        await k.sleep(400);
        const copy = await k.box(
          `js:${block}.parentElement.querySelector("button")`,
        );
        return {
          clip: { x: 0, y: 46, w: W, h: 250 },
          ...(form === "patched" && { marks: [around(copy, 3)] }),
        };
      },
      ["scrolls the copy button away", "keeps it in view"],
    );
    return { panels };
  },

  "agent-map": async (k) => {
    const HOUR = 3600e3;
    const agent = "areview00001";
    const description = "Review src/retry.ts";
    const t = chat(A)
      .user("Have an agent look over the change.")
      .say("One is on it.")
      .done();
    const io = (message) =>
      k.ev(`__host.io("${A}",${JSON.stringify(message)})`);
    const calls = (tool, name, input) =>
      io({
        type: "assistant",
        message: {
          id: `msg_${tool}`,
          type: "message",
          role: "assistant",
          model: "claude-opus-5-5",
          content: [{ type: "tool_use", id: tool, name, input }],
          stop_reason: "tool_use",
          usage: USAGE,
        },
      });
    const returns = (tool, text) =>
      io({
        type: "user",
        message: {
          role: "user",
          content: [
            {
              type: "tool_result",
              tool_use_id: tool,
              content: [{ type: "text", text }],
            },
          ],
        },
      });
    const starts = (tool) =>
      io({
        type: "system",
        subtype: "task_started",
        task_id: agent,
        tool_use_id: tool,
        description,
        task_type: "local_agent",
        is_backgrounded: true,
        prompt: "Look it over.",
        subagent_type: "general-purpose",
      });
    const map = `[...document.querySelectorAll('[role="dialog"]')].find(d=>/^Agent map/.test(d.textContent))`;
    const panels = await both(
      k,
      scene(t, BARE),
      620,
      async () => {
        // An agent runs for a minute, and five hours on a message wakes it.
        await calls("toolu_spawn", "Agent", {
          description,
          prompt: "Look it over.",
          subagent_type: "general-purpose",
          run_in_background: true,
        });
        await returns(
          "toolu_spawn",
          `Async agent launched successfully. (This tool result is internal metadata.)\nagentId: ${agent} (internal)`,
        );
        await starts("toolu_spawn");
        await io({
          type: "system",
          subtype: "task_notification",
          task_id: agent,
          tool_use_id: "toolu_spawn",
          status: "completed",
          summary: `Agent "${description}" finished`,
          output_file: `/tmp/${agent}.output`,
          usage: { total_tokens: 21000, tool_uses: 9, duration_ms: 65000 },
        });
        await k.ev(`__later=${5 * HOUR}`);
        await calls("toolu_wake", "SendMessage", {
          to: agent,
          message: "Read the tests too.",
        });
        await returns(
          "toolu_wake",
          JSON.stringify({
            success: true,
            message: `Resuming agent ${agent.slice(0, 7)}`,
          }),
        );
        await starts("toolu_wake");
        await k.ev(`__later=${5 * HOUR + 42e3}`);
        const pill = "button[data-agents-dot]";
        await k.until(`document.querySelector("${pill}")`, "the agents pill");
        await k.click(pill);
        await k.until(map, "the Agent map");
        await k.move({ x: 5, y: 600 });
        await k.sleep(1300);
        return { clip: band(await k.box(`js:${map}`)) };
      },
      ["times it from its first start", "times it from its resume"],
    );
    return { panels };
  },

  "side-bar-close": async (k) => {
    const t = chat(A)
      .user("Add retries to `request()`.")
      .say("`request()` retries a failed call now, up to 3 times.")
      .done();
    await k.boot(scene(t, BARE), SIDE.w, SIDE.h);
    const shown = await k.clip(SIDE);
    const press = (name, what) =>
      `${keys("Cmd/Ctrl", "W")} ${label(name, what)}`;
    return {
      panels: [
        {
          ...WINDOW,
          label: press("Claude Code", "closes a tab"),
          draw: (place) =>
            vscode(
              group(
                [
                  ["client.ts", "active"],
                  ["retry.ts", "gone"],
                ],
                CLIENT,
              ),
              side(place(shown)),
            ),
        },
        {
          ...WINDOW,
          label: press("With this patch", "hides the side bar"),
          on: true,
          draw: () =>
            vscode(
              group(
                [
                  ["client.ts", ""],
                  ["retry.ts", "active"],
                ],
                RETRY,
              ),
              '<div class="side gone"></div>',
            ),
        },
      ],
    };
  },

  "file-link": async (k) => {
    const t = chat(A)
      .user("Where does it retry?")
      .say("In `request()`, in [src/client.ts](src/client.ts).")
      .done();
    await k.boot(scene(t, BARE), SIDE.w, SIDE.h);
    const shown = await k.clip(SIDE);
    const link = await k.box(`js:${reply(0)}.querySelector("a")`);
    const pointer = {
      x: W - SIDE.w / 2 + (link.x + link.w * 0.6) / 2,
      y: (link.y + link.h * 0.6) / 2,
    };
    return {
      panels: [
        {
          ...WINDOW,
          pointer,
          label: label("Claude Code", "opens the file a second time"),
          draw: (place) =>
            vscode(
              group(
                [
                  ["api.md", ""],
                  ["client.ts", "active marked"],
                ],
                CLIENT,
              ),
              group([["client.ts", "active"]], CLIENT),
              side(place(shown)),
            ),
        },
        {
          ...WINDOW,
          pointer,
          label: label("With this patch", "goes to the tab it is open in"),
          on: true,
          draw: (place) =>
            vscode(
              group([["api.md", "active"]], NOTES),
              group([["client.ts", "active marked"]], CLIENT),
              side(place(shown)),
            ),
        },
      ],
    };
  },

  banner: async (k) => {
    const other = { id: B, title: "Flaky upload test", age: 34 };
    const limit = (sid) =>
      k.ev(
        `__host.io("${sid}",${JSON.stringify({
          type: "rate_limit_event",
          rate_limit_info: {
            status: "allowed_warning",
            rateLimitType: "seven_day",
            utilization: 0.88,
            resetsAt: NOW / 1000 + 3 * 86400,
          },
        })})`,
      );
    const banner = `[...document.querySelectorAll('[class*="inputWrapper_"] [class*="banner_"]')].find(b=>b.textContent.includes("88%"))`;
    const panels = await both(
      k,
      scene([], BARE, several(story(), [other])),
      560,
      async () => {
        await limit(A);
        await k.until(banner, "the usage banner");
        await k.sleep(300);
        await k.click(`js:${banner}.querySelector('[aria-label^="Dismiss"]')`);
        await openHistory(k, other.title);
        await k.click(`js:${row(other.title)}`);
        await k.until(`__host.chan["${B}"]`, "the other session");
        await k.sleep(500);
        await limit(B);
        await k.sleep(700);
        await k.move({ x: 5, y: 200 });
        const back = await k.ev(`!!${banner}`);
        return { clip: band(await k.box(BOX), back ? 78 : 14) };
      },
      ["dismissed, back in the next session", "stays dismissed"],
    );
    return { panels };
  },

  "selection-switch": async (k) => {
    const other = { id: B, title: "Flaky upload test", age: 34 };
    const select = (file, from, to) => {
      const selection = {
        filePath: `/work/${file}`,
        sourceUri: `file:///work/${file}`,
        startLine: from,
        endLine: to,
        startColumn: 0,
        endColumn: 4,
        selectedText: Array.from(
          { length: to - from + 1 },
          (_, i) => `line ${from + i}`,
        ).join("\n"),
      };
      return k.ev(
        `__host.push(${JSON.stringify({ type: "selection_changed", selection })})`,
      );
    };
    const go = async (title) => {
      await openHistory(k, title);
      await k.click(`js:${row(title)}`);
      await k.sleep(700);
    };
    const panels = await both(
      k,
      scene([], BARE, several(story(), [other])),
      560,
      async () => {
        await select("src/client.ts", 4, 9);
        await go(other.title);
        await select("test/upload.test.ts", 10, 33);
        await go(TITLE);
        await blur(k);
        await k.move({ x: 5, y: 300 });
        return {
          clip: band(await k.box(BOX), 14, 12),
          marks: [around(await k.box('[class*="selectionChip_"]'), 4)],
        };
      },
      ["the lines the session last had", "the lines selected now"],
    );
    return { panels };
  },

  "bookmark-notes": async (k) => {
    const t = story();
    const said = t.filter(
      (m) =>
        m.type === "assistant" && m.message.content.some((b) => b.text != null),
    );
    const mark = (i, age, ccupNote) => ({
      uuid: said[i].uuid,
      addedAt: NOW - age * 60e3,
      writtenAt: NOW - (age + 1) * 60e3,
      ccupNote,
    });
    const bookmarks = {
      [A]: [
        mark(1, 64, "the backoff formula"),
        mark(2, 41, "what gets retried"),
        mark(4, 12),
      ],
    };
    await k.boot(scene(t, BARE, { bookmarks }), W, 760);
    await k.click('[aria-label="Bookmarks"]');
    const item = `[...document.querySelectorAll("li:has(.ccup-bnote-btn)")]`;
    await k.until(`${item}.length>=3`, "the bookmarks");
    await k.sleep(500);
    await k.hover(`js:${item}.at(-1)`, 0.4);
    await k.click(`js:${item}.at(-1).querySelector(".ccup-bnote-btn")`);
    await k.type("why the upload test broke");
    await k.sleep(300);
    const box = await k.box(BOX);
    const last = await k.box(`js:${item}.at(-1)`);
    return {
      panels: [
        await k.clip(band({ ...box, h: last.y + last.h - box.y }, 14, 8)),
      ],
    };
  },

  "selection-colors": async (k) => {
    const t = chat(A)
      .user("Which answers does it retry?")
      .say(
        "Only the ones that may pass on a second try: network errors, and the answers `429` and `5xx`. Any other answer goes back to the caller as it came.",
      )
      .done();
    // A theme that selects in amber, since Dark Modern's selection is close to
    // the chat's own.
    const amber =
      ":root{--vscode-editor-selectionBackground:#7a5a12!important}";
    const panels = await both(
      k,
      scene(t, BARE + amber),
      620,
      async () => {
        const p = await k.box(`js:${reply(0)}.querySelector("p")`);
        await k.drag(
          { x: p.x + 108, y: p.y + 12 },
          { x: p.x + 300, y: p.y + 62 },
        );
        return { clip: band(p, 14, 1) };
      },
      ["selects in a color of its own", "in your editor's selection color"],
    );
    return { panels };
  },
};
