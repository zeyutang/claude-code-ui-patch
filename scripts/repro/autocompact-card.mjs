// Scenario for scripts/cdp-driver.mjs: the autocompact card ("Autocompact
// now defaults to 400k tokens", Claude Code 2.1.334 on) and its always-on
// dismissal (autoCardDismiss, family adis, on the banner store). The REAL
// webview bundle boots against a stub host with two sessions, and the stub
// raises the card the way the CLI does: a live assistant frame makes the
// session read its context usage, whose autoWindowAnnouncement the stub
// fills. Each mode runs:
//   native   the stock bundle, which has to reproduce the complaint: the card
//            comes back in the other session after a close or a choice, an
//            open card in another session stays up, and a size the settings
//            already set changes nothing; since 2.1.336 Claude Code keeps a
//            closed or answered card away itself (the view notes the moment
//            with note_lower_auto_card and the host pushes lowerAutoCard in
//            its state), which the stub host does as well, so there only the
//            saved size is the complaint
//   patched  the bundle with every banner point, against a stub host that
//            answers the report as the patched host does
// and the patched mode runs once more in the new look (2.1.333 on), as an
// editor tab, where the look keeps its header's Session history button (from
// 2.1.339 its sidebar moves that button to VS Code's title bar), and adds
// a reloaded view, which takes the card's
// dismissal from stamped messages, every spelling of an explicit setting, a
// setting for another model, under which the card still shows, and a host
// still running its pre-patch code, which answers the report with an error
// the store must swallow. The host half (the workspace state the route writes
// and the record reads back) is checked by banner-dismiss.mjs.
//
//   node scripts/cdp-driver.mjs scripts/repro/autocompact-card.mjs 600 700
//
// The patched bundle is the compiled patcher's own output (bannerDismissWebview,
// out/, so compile first) for the live install, newest under
// ~/.vscode/extensions, or for $CCUP_BUNDLE (a webview directory), so the
// scenario runs exactly what an apply writes and doubles as the drift canary.
// A build before 2.1.334 has no card, and the scenario says so and stops.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

// The compiled patcher. It reads vscode only inside functions, so an empty
// stand-in is enough to load the module.
function loadPatcher() {
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? {} : load(request, ...rest);
  try {
    return require(join(ROOT, "out", "patcher.js"));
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

const A = "aaaaaaaa-1111-4111-8111-111111111111";
const B = "bbbbbbbb-2222-4222-8222-222222222222";
const TITLE = { [A]: "Alpha task", [B]: "Beta task" };
const WEB_FRAG_RE =
  /\/\*ccup:(?:udis|sdis|cdis|wdis|adis):[-\w]+\*\/[\s\S]*?\/\*ccup:(?:udis|sdis|cdis|wdis|adis)End\*\//g;
const STORE_LINE_RE = /\n?\/\*ccup:bannerStore\*\/[^\n]*/;
const REQ = "ccup_banner_dismiss";
const STAMP = "ccupBanners";
const KEY = "autocompact:*";
const MODEL_ID = "claude-opus-5-5";
const CARD_TEXT = "Autocompact now defaults";

// The announcement as the CLI words it on 2.1.334, for a model with no saved
// size, and the same with the size the user's settings save (the user's
// case: every model at 1M).
const ANNOUNCEMENT = {
  title: "Autocompact now defaults to 400k tokens",
  body: "Auto will now compact near 400k tokens instead of 1M. Quality should stay the same for most tasks at lower usage and cost, especially on long sessions. You can change your model's compaction threshold at any time with /autocompact.",
  autoTokens: 400000,
  hasSavedSize: false,
  modelName: "Opus 5.5",
  keepLabel: "Keep 1M",
  setting: "auto",
  offerDecision: "none",
};
const SAVED = {
  ...ANNOUNCEMENT,
  hasSavedSize: true,
  savedTokens: 1000000,
  setting: "saved_full",
};

// The stub host: the init state the chat needs to mount, two sessions on disk
// with empty transcripts, the model the CLI reports, and per query: whether
// the announcement names a saved size (?saved=1), the look (?look=new, with
// the look's stylesheet), the view's effective
// settings (?eff=<json>), the stamp every message but a streamed one carries
// (?stamp=), and whether it answers the dismissal report as the patched host
// does or as a pre-patch one (?host=old). It records each launch's channel
// under the session it resumes, the reports, and the commands the view sends.
const page = (q) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/wv/${q.get("look") === "new" ? "newLook.css" : "index.css"}">
<style>
:root{--vscode-editor-font-family:monospace;--vscode-editor-font-size:12px;
--vscode-chat-font-size:13px;--vscode-font-family:system-ui;--vscode-font-size:13px;
--vscode-foreground:#cccccc;--vscode-sideBar-background:#181818;color-scheme:dark}
body{background:var(--vscode-sideBar-background);color:var(--vscode-foreground)}
</style></head><body class="vscode-dark"${q.get("look") === "new" ? ' data-look="new"' : ""}>
<pre id="claude-error"></pre>
<div id="root" data-initial-auth-status='{"authMethod":"claude_ai"}' data-initial-session="${A}"></div>
<script>
window.IS_SIDEBAR = ${q.get("look") !== "new"}; window.IS_FULL_EDITOR = ${q.get("look") === "new"}; window.IS_SESSION_LIST_ONLY = false;
window.__chans = {}; window.__reports = []; window.__errors = []; window.__sent = []; window.__reqs = [];
window.__notes = []; window.__lac = undefined;
window.addEventListener("error", (e) => window.__errors.push(String(e.message)));
window.addEventListener("unhandledrejection", (e) => window.__errors.push(String(e.reason)));
const HOST = ${JSON.stringify(q.get("host") || "patched")};
window.__stamp = ${q.get("stamp") || "null"};
const ANN = ${JSON.stringify(q.get("saved") === "1" ? SAVED : ANNOUNCEMENT)};
const MODEL = { value: "default", label: "Default", resolvedModel: ${JSON.stringify(MODEL_ID)},
  supportsAutoMode: true, supportsFastMode: false, supportedEffortLevels: [] };
window.__STATE = { sweptStaleChannels: false, authStatus: { authMethod: "claude_ai" },
  claudeSettings: { effective: ${q.get("eff") || "{}"}, sources: [], errors: [] },
  experimentGates: {}, useCtrlEnterToSend: false, speechToTextEnabled: false };
window.__CONFIG = { experimentGates: {}, models: [MODEL], unavailable_models: [] };
const NOW = Date.now();
const SESSIONS = ${JSON.stringify([
  [A, TITLE[A], 2],
  [B, TITLE[B], 30],
])}.map(([id, t, age]) => ({ id, summary: t, customTitle: t,
  lastModified: NOW - age * 60e3, lastActivity: NOW - age * 60e3, archived: false,
  fileSize: 2048, gitBranch: "develop", isCurrentWorkspace: true }));
const deliver = window.deliver = (message) => {
  const streamed = message.type === "io_message" && message.message?.type !== "rate_limit_event";
  if (window.__stamp && !streamed) message = { ...message, ${STAMP}: window.__stamp };
  window.dispatchEvent(new MessageEvent("message", { data: { type: "from-extension", message }, origin: location.origin }));
};
const respond = (requestId, response) => deliver({ type: "response", requestId, response });
window.acquireVsCodeApi = () => ({
  getState() { return undefined; },
  setState() {},
  postMessage(msg) {
    if (msg && msg.type === "launch_claude") window.__chans[msg.resume] = msg.channelId;
    if (msg && msg.type === "io_message") window.__sent.push(JSON.stringify(msg.message));
    if (!msg || msg.type !== "request") return;
    const r = msg.request;
    window.__reqs.push(r.type);
    let resp = {};
    switch (r.type) {
      case "init":
        resp = { type: "init_response", state: window.__STATE };
        break;
      case "get_claude_state":
        resp = { type: "get_claude_state_response", config: window.__CONFIG };
        break;
      case "list_sessions_request":
        resp = { type: "list_sessions_response",
          sessions: SESSIONS.map((s) => ({ ...s })), folderKey: "k" };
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
        resp = { type: "get_session_response", messages: [], sessionDiffs: [] };
        break;
      case "get_applied_settings":
        resp = { type: "get_applied_settings_response",
          applied: { model: ${JSON.stringify(MODEL_ID)}, effort: null, ultracodeRequested: false } };
        break;
      case "get_context_usage":
        resp = { type: "get_context_usage_response", usage: { model: ${JSON.stringify(MODEL_ID)},
          autoCompactThreshold: 950000, rawMaxTokens: 1000000, autoWindowAnnouncement: ANN } };
        break;
      case "note_lower_auto_card": {
        // As Claude Code's host does since 2.1.336: a close kept for good, a
        // showing counted, spent from the third, and every view told when
        // what it reads changes.
        window.__notes.push(r.moment);
        if (window.__lac !== "closed")
          window.__lac = r.moment === "closed" ? "closed"
            : (typeof window.__lac === "number" ? window.__lac : 0) + 1;
        const lac = window.__lac === "closed" ? "closed"
          : typeof window.__lac === "number" && window.__lac >= 3 ? "spent" : undefined;
        if (lac !== window.__STATE.lowerAutoCard) {
          window.__STATE = { ...window.__STATE, lowerAutoCard: lac };
          setTimeout(() => deliver({ type: "request", channelId: "", requestId: "u" + msg.requestId,
            request: { type: "update_state", state: window.__STATE, config: window.__CONFIG } }));
        }
        resp = { type: "note_lower_auto_card_response" };
        break;
      }
      case "${REQ}":
        window.__reports.push(JSON.stringify({ key: r.key, keep: r.keep }));
        resp = HOST === "old" ? { type: "error", error: "Unknown request type." }
          : { type: "${REQ}_response" };
        break;
    }
    respond(msg.requestId, resp);
  },
});
// The status frame the CLI sends as a host connects, which makes the session
// read its applied settings and so learn its model.
window.connect = (id) => deliver({ type: "io_message", channelId: window.__chans[id],
  done: false, message: { type: "system", subtype: "status", status: null,
    connectSnapshot: true, uuid: crypto.randomUUID(), session_id: id } });
// One finished reply on a session's channel, as the CLI streams it: the
// assistant frame carries the usage that makes the session read its context
// usage, and the result ends the turn.
window.reply = (id) => {
  const channelId = window.__chans[id];
  const uuid = crypto.randomUUID();
  deliver({ type: "io_message", channelId, done: false, message: { type: "assistant", uuid,
    session_id: id, parent_tool_use_id: null, message: { id: "msg_" + uuid.slice(0, 8),
      type: "message", role: "assistant", model: ${JSON.stringify(MODEL_ID)},
      content: [{ type: "text", text: "Done." }], stop_reason: "end_turn",
      usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0 } } } });
  deliver({ type: "io_message", channelId, done: false, message: { type: "result",
    subtype: "success", is_error: false, uuid: crypto.randomUUID(), session_id: id,
    duration_ms: 10, duration_api_ms: 10, num_turns: 1, result: "Done.",
    total_cost_usd: 0, usage: { input_tokens: 10, output_tokens: 5 } } });
};
</script>
<script type="module" src="/wv/index.js?mode=${q.get("mode")}"></script>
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
  const web = readFileSync(join(dir, "index.js"), "utf8");
  console.log(`bundle: ${dir}`);
  if (!web.includes('"lower_auto_window_card_closed"')) {
    console.log("this build has no autocompact card (before 2.1.334)");
    return true;
  }
  const bundles = {
    native: web.replace(WEB_FRAG_RE, "").replace(STORE_LINE_RE, ""),
    patched: P.bannerDismissWebview(web),
  };
  // Whether Claude Code keeps a closed or answered card away itself (2.1.336
  // on), which the stub host then does as its host does.
  const nativeClose = web.includes('"note_lower_auto_card"');
  console.log(
    nativeClose
      ? "this build keeps a closed or answered card away itself"
      : "this build brings a closed card back",
  );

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
      "the patcher writes every banner point",
      !!bundles.patched && /\/\*ccup:adis:hold\*\//.test(bundles.patched),
    )
  )
    return false;

  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/wv/index.js") {
      res
        .writeHead(200, {
          "content-type": TYPES[".js"],
          "cache-control": "no-store",
        })
        .end(bundles[url.searchParams.get("mode")]);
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
        .end(page(url.searchParams));
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  const J = JSON.stringify;
  const ev = (expr) => ctx.evaluate(expr);
  const until = async (expr, ms = 6000) => {
    for (let t = 0; t < ms; t += 50) {
      const v = await ev(expr);
      if (v) return v;
      await ctx.sleep(50);
    }
    return null;
  };
  // The history dialog, renamed "Session history" in 2.1.334.
  const DLG = `[role=dialog]:is([aria-label="Past conversations"],[aria-label="Session history"])`;
  const TITLE_EXPR = `document.querySelector('[class*="titleText_"]')?.getAttribute("title")`;
  const CARD = `[...document.querySelectorAll('[class*="banner_"]')].find((b) => b.textContent.includes(${J(CARD_TEXT)}))`;
  const boot = async (tag, q) => {
    await ctx.navigate(`${base}?${q}`);
    const mounted = await until(
      `!!document.querySelector('[aria-label="Session history"]')`,
    );
    const chan = await until(`window.__chans[${J(A)}]`);
    const err = await ev(`document.getElementById("claude-error").textContent`);
    return check(
      `${tag}: chat mounted on ${TITLE[A]}`,
      !!mounted && !!chan,
      err || undefined,
    );
  };
  const open = async (id) => {
    await ev(
      `document.querySelector('[aria-label="Session history"]').click()`,
    );
    await until(`!!document.querySelector('${DLG}')`);
    await ev(`(() => {
      const row = [...document.querySelectorAll('${DLG} button[id]')]
        .find((b) => b.textContent.includes(${J(TITLE[id])}));
      if (row) row.click();
    })()`);
    const titled = await until(`${TITLE_EXPR} === ${J(TITLE[id])}`);
    const chan = await until(`window.__chans[${J(id)}]`);
    return !!titled && !!chan;
  };
  // A reply in a session, which raises the card where the session admits it,
  // once the session knows its model (each connect asks once more).
  const reply = async (id) => {
    const asked = await ev(
      `window.__reqs.filter((t) => t === "get_applied_settings").length`,
    );
    await ev(`connect(${J(id)})`);
    await until(
      `window.__reqs.filter((t) => t === "get_applied_settings").length > ${asked}`,
      3000,
    );
    await ctx.sleep(100);
    await ev(`reply(${J(id)})`);
  };
  const shows = async () => !!(await until(`!!${CARD}`, 3000));
  const away = async () => {
    await ctx.sleep(500);
    return !(await ev(`!!${CARD}`));
  };
  const close = () =>
    ev(`(() => {
      const b = ${CARD}?.querySelector('button[aria-label="Close"]');
      if (b) b.click();
      return !!b;
    })()`);
  const press = (label) =>
    ev(`(() => {
      const b = [...(${CARD}?.querySelectorAll("button") ?? [])]
        .find((x) => x.textContent.trim() === ${J(label)});
      if (b) b.click();
      return !!b;
    })()`);
  const reports = () => ev("window.__reports");
  const sent = () => ev("window.__sent");
  const KEPT = J([J({ key: KEY, keep: true })]);

  try {
    const looks = existsSync(join(dir, "newLook.css"))
      ? ["old", "new"]
      : ["old"];
    const runs = [["native", "old"], ...looks.map((look) => ["patched", look])];
    for (const [mode, look] of runs) {
      const PATCHED = mode === "patched";
      // Whether a closed or answered card stays away in the other session.
      const keepsAway = PATCHED || nativeClose;
      const itself = PATCHED ? "" : ", as Claude Code keeps it away itself";
      const q = `mode=${mode}&look=${look}`;
      const name = look === "new" ? `${mode} new look` : mode;

      // A close, then the other session.
      let tag = `${name} close`;
      if (!(await boot(tag, q))) return false;
      await reply(A);
      if (
        !check(`${tag}: a reply in ${TITLE[A]} raises the card`, await shows())
      )
        continue;
      if (PATCHED) await ctx.shot(`autocompact-card-${look}`);
      check(`${tag}: Close closes it`, (await close()) && (await away()));
      check(
        `${tag}: the close reports ${PATCHED ? "the card, kept for the workspace," : "nothing"} to the host`,
        J(await reports()) === (PATCHED ? KEPT : "[]"),
        J(await reports()),
      );
      if (nativeClose)
        check(
          `${tag}: the view notes the close to its host, as Claude Code does since 2.1.336`,
          (await ev("window.__notes")).includes("closed"),
          J(await ev("window.__notes")),
        );
      if (!check(`${tag}: ${TITLE[B]} opens`, await open(B))) continue;
      await reply(B);
      if (keepsAway)
        check(
          `${tag}: a reply in ${TITLE[B]} raises nothing${itself}`,
          await away(),
        );
      else
        check(
          `${tag}: a reply in ${TITLE[B]} raises it again (the complaint)`,
          await shows(),
        );

      // A choice, then the other session.
      tag = `${name} choice`;
      if (!(await boot(tag, q))) return false;
      await reply(A);
      check(`${tag}: the card shows in ${TITLE[A]}`, await shows());
      check(`${tag}: Keep 1M can be pressed`, await press("Keep 1M"));
      const sentKeep = await until(
        `window.__sent.some((m) => m.includes("/autocompact keep all"))`,
        4000,
      );
      check(
        `${tag}: the choice still goes to the CLI as /autocompact keep all`,
        !!sentKeep,
        J(await sent()),
      );
      check(
        `${tag}: the choice reports ${PATCHED ? "the card, kept for the workspace," : "nothing"} to the host`,
        J(await reports()) === (PATCHED ? KEPT : "[]"),
        J(await reports()),
      );
      check(`${tag}: the card goes once the choice is sent`, await away());
      if (!check(`${tag}: ${TITLE[B]} opens`, await open(B))) continue;
      await reply(B);
      if (keepsAway)
        check(
          `${tag}: a reply in ${TITLE[B]} raises nothing${itself}`,
          await away(),
        );
      else
        check(
          `${tag}: a reply in ${TITLE[B]} raises it again (the complaint)`,
          await shows(),
        );

      // Two cards up, one closed.
      tag = `${name} two cards`;
      if (!(await boot(tag, q))) return false;
      await reply(A);
      check(`${tag}: the card shows in ${TITLE[A]}`, await shows());
      if (!check(`${tag}: ${TITLE[B]} opens`, await open(B))) continue;
      await reply(B);
      check(`${tag}: the card shows in ${TITLE[B]}`, await shows());
      check(
        `${tag}: Close in ${TITLE[B]} closes it`,
        (await close()) && (await away()),
      );
      if (!check(`${tag}: back to ${TITLE[A]}`, await open(A))) continue;
      if (keepsAway)
        check(`${tag}: ${TITLE[A]}'s card is gone too${itself}`, await away());
      else
        check(
          `${tag}: ${TITLE[A]}'s card is still up (the complaint)`,
          await shows(),
        );
      // The old look marks the transcript while a card is up (it hides the
      // stuck prompt header in a short view), and the mark goes with the card.
      if (look === "old")
        check(
          `${tag}: the transcript's under-card mark is ${keepsAway ? "gone" : "still there"}`,
          (await ev(`!!document.querySelector("[data-under-auto-card]")`)) ===
            !keepsAway,
        );

      // A size the settings already save for the model.
      tag = `${name} saved size`;
      if (!(await boot(tag, `${q}&saved=1`))) return false;
      await reply(A);
      if (PATCHED) check(`${tag}: a reply raises nothing`, await away());
      else
        check(`${tag}: a reply raises the card (the complaint)`, await shows());
    }

    // The settings that set the window, spelled every way, and one that does
    // not.
    const EXPLICIT = [
      ["the model's own key", { [MODEL_ID]: "auto" }],
      ["its [1m] spelling", { [`${MODEL_ID}[1m]`]: "auto" }],
      ["its dated spelling", { [`${MODEL_ID}-20261101`]: "auto" }],
      ["its Bedrock spelling", { [`us.anthropic.${MODEL_ID}-v1:0`]: "auto" }],
      ["its Vertex spelling", { [`${MODEL_ID}@20261101`]: "auto" }],
    ];
    for (const [name, per] of EXPLICIT) {
      const eff = {
        modelSettings: Object.fromEntries(
          Object.entries(per).map(([k, v]) => [k, { autoCompactWindow: v }]),
        ),
      };
      const tag = `patched setting under ${name}`;
      if (!(await boot(tag, `mode=patched&eff=${encodeURIComponent(J(eff))}`)))
        return false;
      await reply(A);
      check(`${tag}: a reply raises nothing`, await away());
    }
    let tag = "patched top-level setting";
    if (
      !(await boot(
        tag,
        `mode=patched&eff=${encodeURIComponent(J({ autoCompactWindow: "auto" }))}`,
      ))
    )
      return false;
    await reply(A);
    check(`${tag}: a reply raises nothing`, await away());
    tag = "patched setting for another model";
    const other = {
      modelSettings: { "claude-sonnet-5-5": { autoCompactWindow: 1000000 } },
    };
    if (!(await boot(tag, `mode=patched&eff=${encodeURIComponent(J(other))}`)))
      return false;
    await reply(A);
    check(`${tag}: a reply still raises the card`, await shows());

    // A reloaded view takes the card's dismissal from the host's stamp.
    tag = "patched reload";
    const stamp = encodeURIComponent(J({ u: 0, k: [KEY] }));
    if (!(await boot(`${tag} stamped`, `mode=patched&stamp=${stamp}`)))
      return false;
    await reply(A);
    check(`${tag}: stamped, a reply raises nothing`, await away());

    // A host still on its pre-patch code answers the report with an error.
    tag = "patched, pre-patch host";
    if (!(await boot(tag, "mode=patched&host=old"))) return false;
    await reply(A);
    check(`${tag}: the card shows`, await shows());
    check(`${tag}: Close closes it`, (await close()) && (await away()));
    await ctx.sleep(300);
    const errors = await ev("window.__errors");
    check(
      `${tag}: the refused report raises no page error`,
      J(await reports()) === KEPT && errors.length === 0,
      J(errors),
    );
    if (check(`${tag}: ${TITLE[B]} opens`, await open(B))) {
      await reply(B);
      check(
        `${tag}: the view still keeps it away in ${TITLE[B]}`,
        await away(),
      );
    }
  } finally {
    server.close();
  }
  return ok;
}
