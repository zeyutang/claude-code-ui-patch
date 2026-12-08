// Plain Node scenario (no browser): session delete's host half, run as the
// REAL delete_session handler of Claude Code's extension host. The host
// bundle as an apply writes it is loaded whole with a stand-in vscode, and
// each request goes through processRequest on an instance of the bundle's own
// comms class, wired by its own webview provider, so the handler runs with
// the comms' own channel close, run and rest tests and closed-process window,
// and finds the transcripts written for the run through the bundle's own
// session store. Each Claude process is a stand-in child that exits once its
// input ends.
//   free         a session nothing holds goes to the trash, its transcript
//                and the folder beside it, and every view hears that the
//                store changed
//   away         a session whose process a tab kept running out of view, at
//                rest (archiving the session a tab shows leaves one), is
//                deleted: its channel closes, the tab is told, and the
//                process has exited before anything moves; the same for one
//                the sidebar kept
//   shown        a session a tab shows, a tab a reload has not revived yet
//                remembers, or the sidebar shows is refused as open, and its
//                process runs on
//   running      a process out of view at work on a reply, on a background
//                task or for Remote Control, or a launch still under way, is
//                refused as running and left alone
//   elsewhere    another window's hold refuses before any process ends
//   closing      a process closed a moment ago, by a live view or by one
//                already gone, is waited for, then the session is deleted,
//                while the record of a close a minute ago holds nothing
//   midway      a tab that comes to show the session before its process
//                ends keeps it
//   slow         a process still running 10 s after its close refuses as
//                still shutting down, and nothing moves
//   old          a build without mayRestartNow (through 2.1.300) refuses a
//                process out of view as open, as before, and on such a build
//                the away cases expect that refusal
//   unconfirmed  a request from a webview loaded before the in-place confirm
//                gets the reload notice
//
//   node scripts/repro/session-delete-host.mjs
//
// (Handed to scripts/cdp-driver.mjs it runs the same checks and leaves the
// driver's browser unused.)
//
// The bundle is the compiled patcher's own output for the live install
// (sessionDeleteHostBundle, out/, so compile first), so the scenario runs
// exactly what an apply writes and doubles as the drift canary for the
// handler: a handler that still lands and no longer ends a process left out
// of view fails here, where the anchor audit only sees its markers. The live
// install is found under ~/.vscode/extensions (newest Claude Code install) or
// via $CCUP_BUNDLE (the webview directory, with extension.js beside it).
// Nothing outside the temp dir is written: the handler runs in a child
// process whose HOME and CLAUDE_CONFIG_DIR point into it.
import { execFileSync, spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const SELF = fileURLToPath(import.meta.url);

// The handler's notices, word for word.
const OPEN = (t) =>
  `'${t}' is still open in this window. Close it first, then delete it.`;
const RUNNING = (t) =>
  `'${t}' is still running in this window, out of view. Open it from the list to see what it is doing, and delete it once it is done.`;
const SHUTTING = (t) => `'${t}' is still shutting down. Try again in a moment.`;
const ELSEWHERE = (t) =>
  `'${t}' is open elsewhere (another window or a terminal). Close it there, then delete it.`;
const RELOAD = "Reload the window to finish updating session delete.";

// ---------------------------------------------------------------------------
// The child: load the host bundle and run every case against it.
//   node session-delete-host.mjs --run <bundle.js> <classes.json> <tmp>
// ---------------------------------------------------------------------------
if (process.argv[2] === "--run") {
  const [file, classesJson, tmp] = process.argv.slice(3);
  const classes = JSON.parse(classesJson);
  const ws = path.join(tmp, "ws");
  const trash = path.join(tmp, "trash");
  const projects = path.join(
    process.env.CLAUDE_CONFIG_DIR,
    "projects",
    ws.replace(/[^a-zA-Z0-9]/g, "-"),
  );
  mkdirSync(trash, { recursive: true });
  mkdirSync(projects, { recursive: true });
  const src = readFileSync(file, "utf8");

  // Every member the bundle reads off its vscode aliases, each a permissive
  // stand-in: esbuild's interop copies own property names only, so a bare
  // Proxy would not do.
  const aliases = new Set();
  for (const m of src.matchAll(
    /([\w$]+)=[\w$]+\(require\("vscode"\)(?:,1)?\)/g,
  ))
    aliases.add(m[1]);
  for (const m of src.matchAll(/([\w$]+)=require\("vscode"\)/g))
    aliases.add(m[1]);
  const members = new Set(["window", "workspace", "Uri"]);
  for (const a of aliases) {
    const re = new RegExp(
      `(?<![\\w$.])${a.replace(/\$/g, "\\$")}\\.([A-Za-z_$][\\w$]*)`,
      "g",
    );
    for (const m of src.matchAll(re)) members.add(m[1]);
  }
  const permissive = () => {
    const f = function () {};
    return new Proxy(f, {
      get: (t, k) => {
        if (k === Symbol.toPrimitive) return () => "";
        if (k === "then" || k === Symbol.iterator) return undefined;
        if (!(k in t)) t[k] = permissive();
        return t[k];
      },
      apply: () => permissive(),
      construct: () => permissive(),
    });
  };
  const vscode = {};
  for (const k of members) vscode[k] = permissive();
  vscode.EventEmitter = class {
    constructor() {
      this.listeners = new Set();
      this.event = (l) => (
        this.listeners.add(l),
        { dispose: () => this.listeners.delete(l) }
      );
    }
    fire(v) {
      for (const l of this.listeners) l(v);
    }
    dispose() {}
  };
  vscode.Disposable = class {
    constructor(f) {
      this.f = f;
    }
    dispose() {
      this.f?.();
    }
    static from() {
      return new vscode.Disposable();
    }
  };

  // What the handler shows and moves, in order.
  const events = [];
  let modalPick;
  vscode.window.showWarningMessage = async (message, opts) => {
    events.push({ kind: opts?.modal ? "modal" : "warn", message });
    return opts?.modal ? modalPick : undefined;
  };
  vscode.window.showErrorMessage = async (message) => {
    events.push({ kind: "error", message });
  };
  vscode.workspace.fs.delete = async (uri, opts) => {
    events.push({ kind: "delete", path: uri.fsPath, at: Date.now() });
    if (opts?.useTrash)
      renameSync(
        uri.fsPath,
        path.join(trash, `${events.length}-${path.basename(uri.fsPath)}`),
      );
    else rmSync(uri.fsPath, { recursive: true, force: true });
  };
  vscode.Uri.file = (p) => ({ scheme: "file", fsPath: p, path: p });

  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? vscode : load(request, ...rest);
  const loaded = `${file}.loaded.js`;
  writeFileSync(
    loaded,
    `${src}\n;module.exports.__ccup={comms:${classes.comms},provider:${classes.provider}};\n`,
  );
  const { comms: Comms, provider: Provider } = require(loaded).__ccup;
  // Builds through 2.1.300 have no rest test, so there the handler cannot
  // end a process and refuses it as open, as before.
  const rests = typeof Comms.prototype.mayRestartNow === "function";

  const hostLog = [];
  const kids = [];
  // A stand-in Claude process: it exits once its input ends, after `exitMs`,
  // or never.
  const claude = (exitMs = 50, never = false) => {
    const child = spawn(
      process.execPath,
      [
        "-e",
        never
          ? "process.stdin.resume();process.stdin.on('end',()=>{});setInterval(()=>{},1e6)"
          : `process.stdin.resume();process.stdin.on('end',()=>setTimeout(()=>process.exit(0),${exitMs}))`,
      ],
      { stdio: ["pipe", "ignore", "ignore"] },
    );
    const proc = { child, pid: child.pid, exitedAt: undefined };
    child.on("exit", () => {
      proc.exitedAt = Date.now();
    });
    kids.push(proc);
    return proc;
  };
  const alive = (proc) => proc.exitedAt === undefined;

  // A window: the provider with its views' comms, the registry's answer
  // about other windows, and the views already gone that may still hold a
  // session.
  const world = () => {
    const elsewhere = new Set();
    const retired = new Set();
    const w = { elsewhere, retired, onRegistryAsk: undefined };
    const prov = Object.create(Provider.prototype);
    Object.assign(prov, {
      sessionPanels: new Map(),
      rememberedTabSessions: [],
      allComms: new Set(),
      sidebarComms: undefined,
      sidebarChatShows: undefined,
      remoteTeleports: new Map(),
      liveRegistry: {
        recompute() {},
        heldByAnotherProcess: (s) => {
          w.onRegistryAsk?.(s);
          return elsewhere.has(s);
        },
        heldOrServedElsewhere: () => false,
      },
      closedSurfaces: {
        holdSession: async (s) => retired.has(s),
        closedMidTurnProcessRuns: async () => false,
        forgetProcess() {},
      },
      hostResources: { take() {} },
      staleInstall: { take() {} },
    });
    w.prov = prov;
    // A view's comms, as the provider wires every chat view and the list.
    w.view = (label) => {
      const c = Object.create(Comms.prototype);
      Object.assign(c, {
        label,
        cwd: ws,
        logger: {
          log() {},
          info() {},
          debug() {},
          warn: (m) => hostLog.push(`${label}: ${m}`),
          error: (m) => hostLog.push(`${label}: ${m}`),
        },
        sent: [],
        send(m) {
          this.sent.push({ ...m, at: Date.now() });
        },
        channels: new Map(),
        pendingChannels: new Map(),
        closedProcesses: new Map(),
        claudeProcesses: new Map(),
        initializedChannelIds: [],
        unstartedSessionIds: new Set(),
        voiceCallLines: new Map(),
        toldPageOfClose: false,
        shutDown: false,
        midTurnProcessEndWaitMs: 1000,
        closeErrors: [],
        isConfined: () => false,
      });
      // Its own close, spied on for what it throws.
      c.closeChannel = function (...args) {
        return Comms.prototype.closeChannel.apply(this, args).catch((e) => {
          this.closeErrors.push(String(e?.stack ?? e));
          throw e;
        });
      };
      prov.wireLiveRegistry(c);
      prov.allComms.add(c);
      return c;
    };
    return w;
  };

  // A channel on `sid` in view `c`, run by a stand-in process.
  let channelNo = 0;
  const channel = (c, sid, opts = {}) => {
    const {
      atRest = true,
      tasks = 0,
      remote = "disconnected",
      proc = claude(),
    } = opts;
    const cid = `channel-${++channelNo}`;
    c.channels.set(cid, {
      sessionId: sid,
      atRest,
      turnOver: atRest || tasks > 0,
      runningBackgroundTasks: tasks,
      remoteControlState: { status: remote },
      openUserPromptSubmitHooks: new Set(),
      restartEndsTasksFor: undefined,
      tasksHoldRestart: false,
      outstandingSendUuids: [],
      queuedCommandUuids: new Set(),
      turnsCompleted: 1,
      cliViaProcessWrapper: false,
      query: {
        return: async () => {},
        interrupt: async () => {},
        shutDownForHostClosing: async () => {},
      },
      in: {
        ended: false,
        done() {
          this.ended = true;
          proc.child.stdin.end();
        },
      },
      pid: Promise.resolve(proc.pid),
    });
    return { cid, proc };
  };

  // A session's transcript and the folder beside it.
  let sessionNo = 0;
  const session = () => {
    const sid = `${String(++sessionNo).padStart(8, "0")}-0000-4000-8000-000000000000`;
    const at = Date.parse("2026-12-01T10:00:00.000Z");
    const rec = (type, uuid, parentUuid, message, n) => ({
      parentUuid,
      isSidechain: false,
      type,
      uuid,
      timestamp: new Date(at + n * 1000).toISOString(),
      cwd: ws,
      sessionId: sid,
      version: "2.1.337",
      message,
    });
    const u1 = `${sid.slice(0, 8)}-1111-4111-8111-111111111111`;
    const a1 = `${sid.slice(0, 8)}-2222-4222-8222-222222222222`;
    const lines = [
      rec("user", u1, null, { role: "user", content: "Hello." }, 1),
      rec(
        "assistant",
        a1,
        u1,
        {
          id: `msg_${sessionNo}`,
          type: "message",
          role: "assistant",
          model: "claude-fable-5",
          content: [{ type: "text", text: "Hello there." }],
          stop_reason: "end_turn",
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        },
        2,
      ),
    ];
    const transcript = path.join(projects, `${sid}.jsonl`);
    writeFileSync(
      transcript,
      `${lines.map((l) => JSON.stringify(l)).join("\n")}\n`,
    );
    const folder = path.join(projects, sid);
    mkdirSync(path.join(folder, "subagents"), { recursive: true });
    writeFileSync(path.join(folder, "subagents", "agent-1.jsonl"), "{}\n");
    return { sid, title: `Session ${sessionNo}`, transcript, folder };
  };
  const intact = (s) => existsSync(s.transcript) && existsSync(s.folder);
  const gone = (s) => !existsSync(s.transcript) && !existsSync(s.folder);

  // One delete request from view `c`, as the button sends it.
  let requestNo = 0;
  const ask = async (c, s, extra = {}) => {
    const from = events.length;
    const t0 = Date.now();
    let res;
    try {
      res = await c.processRequest(
        {
          requestId: `request-${++requestNo}`,
          request: {
            type: "delete_session",
            sessionId: s.sid,
            title: s.title,
            confirmed: true,
            ...extra,
          },
        },
        new AbortController().signal,
      );
    } catch (e) {
      res = { error: String(e?.stack ?? e) };
    }
    const mine = events.slice(from);
    return {
      res,
      ms: Date.now() - t0,
      t0,
      warned: mine.filter((e) => e.kind !== "delete").map((e) => e.message),
      deletes: mine.filter((e) => e.kind === "delete"),
    };
  };
  const closesOf = (c, cid) =>
    c.sent.filter((m) => m.type === "close_channel" && m.channelId === cid);
  const storeNotices = (c) =>
    c.sent.filter((m) => m.request?.type === "session_store_changed").length;

  const results = [];
  const check = (name, ok, detail) =>
    results.push({ name, ok: !!ok, detail: ok ? undefined : detail });
  const say = (r) =>
    JSON.stringify({ res: r.res, warned: r.warned, ms: r.ms }).slice(0, 400);

  // free
  {
    const w = world();
    const panel = w.view("panel");
    const list = w.view("list");
    const s = session();
    const r = await ask(panel, s);
    check(
      "free: a session nothing holds goes to the trash, transcript and folder",
      r.res?.deleted === true &&
        r.warned.length === 0 &&
        gone(s) &&
        r.deletes.map((d) => d.path).join("|") ===
          `${s.transcript}|${s.folder}`,
      say(r),
    );
    check(
      "free: every view hears that the store changed",
      storeNotices(panel) === 1 && storeNotices(list) === 1,
      `${storeNotices(panel)} ${storeNotices(list)}`,
    );
  }

  // away, from the tab that kept it (the archive case) and from the sidebar
  for (const where of ["tab", "sidebar"]) {
    const w = world();
    const panel = w.view("panel");
    const sidebar = w.view("sidebar");
    w.prov.sidebarComms = sidebar;
    const other = session();
    w.prov.sessionPanels.set(other.sid, {});
    w.prov.sidebarChatShows = () => undefined;
    const s = session();
    const holder = where === "tab" ? panel : sidebar;
    const { cid, proc } = channel(holder, s.sid);
    const r = await ask(panel, s);
    if (rests) {
      check(
        `away (${where}): the session is deleted without a word`,
        r.res?.deleted === true && r.warned.length === 0 && gone(s),
        say(r),
      );
      check(
        `away (${where}): its channel closes and its view is told`,
        !holder.channels.has(cid) &&
          closesOf(holder, cid).length === 1 &&
          !closesOf(holder, cid)[0].error &&
          holder.closeErrors.length === 0,
        JSON.stringify({
          open: holder.channels.has(cid),
          sent: holder.sent.length,
          errors: holder.closeErrors,
        }),
      );
      check(
        `away (${where}): its process has exited before anything moves`,
        proc.exitedAt !== undefined &&
          r.deletes.length > 0 &&
          proc.exitedAt <= r.deletes[0].at &&
          closesOf(holder, cid)[0]?.at <= proc.exitedAt,
        JSON.stringify({
          exited: proc.exitedAt,
          firstDelete: r.deletes[0]?.at,
        }),
      );
      check(
        `away (${where}): every view hears that the store changed`,
        storeNotices(panel) === 1 && storeNotices(sidebar) === 1,
      );
    } else {
      check(
        `away (${where}), no rest test: refused as open, the process left running`,
        r.res?.deleted === false &&
          r.warned.join("|") === OPEN(s.title) &&
          intact(s) &&
          holder.channels.has(cid) &&
          alive(proc),
        say(r),
      );
    }
  }

  // shown: a tab, a tab not revived yet, the sidebar
  for (const how of ["tab", "remembered", "sidebar"]) {
    const w = world();
    const panel = w.view("panel");
    const sidebar = w.view("sidebar");
    w.prov.sidebarComms = sidebar;
    const s = session();
    const holder = how === "sidebar" ? sidebar : panel;
    const { cid, proc } = channel(holder, s.sid);
    if (how === "tab") w.prov.sessionPanels.set(s.sid, {});
    else if (how === "remembered")
      w.prov.rememberedTabSessions.push({ sessionId: s.sid, title: s.title });
    else w.prov.sidebarChatShows = () => s.sid;
    const r = await ask(w.view("list"), s);
    check(
      `shown (${how}): refused as open, its process running on`,
      r.res?.deleted === false &&
        r.warned.join("|") === OPEN(s.title) &&
        intact(s) &&
        holder.channels.has(cid) &&
        closesOf(holder, cid).length === 0 &&
        alive(proc),
      say(r),
    );
  }
  // A tab not revived yet holds a session even with no process at all.
  {
    const w = world();
    const s = session();
    w.prov.rememberedTabSessions.push({ sessionId: s.sid, title: s.title });
    const r = await ask(w.view("panel"), s);
    check(
      "shown (remembered, no process): refused as open",
      r.res?.deleted === false &&
        r.warned.join("|") === OPEN(s.title) &&
        intact(s),
      say(r),
    );
  }

  // running: a reply, a background task, Remote Control, a launch
  for (const what of ["reply", "task", "remote", "launch"]) {
    const w = world();
    const panel = w.view("panel");
    const s = session();
    let cid;
    let proc;
    if (what === "launch")
      panel.pendingChannels.set("pending-1", {
        sessionId: s.sid,
        in: { done() {} },
      });
    else
      ({ cid, proc } = channel(panel, s.sid, {
        atRest: what === "remote",
        tasks: what === "task" ? 1 : 0,
        remote: what === "remote" ? "connected" : "disconnected",
      }));
    const r = await ask(panel, s);
    const expect = rests ? RUNNING(s.title) : OPEN(s.title);
    check(
      `running (${what}): refused as ${rests ? "running" : "open"}, left alone`,
      r.res?.deleted === false &&
        r.warned.join("|") === expect &&
        intact(s) &&
        (what === "launch"
          ? panel.pendingChannels.has("pending-1")
          : panel.channels.has(cid) &&
            closesOf(panel, cid).length === 0 &&
            alive(proc)),
      say(r),
    );
  }

  // elsewhere: another window holds it, and this one kept a process at rest
  {
    const w = world();
    const panel = w.view("panel");
    const s = session();
    const { cid, proc } = channel(panel, s.sid);
    w.elsewhere.add(s.sid);
    const r = await ask(panel, s);
    check(
      "elsewhere: refused before any process ends",
      r.res?.deleted === false &&
        r.warned.join("|") === (rests ? ELSEWHERE(s.title) : OPEN(s.title)) &&
        intact(s) &&
        panel.channels.has(cid) &&
        closesOf(panel, cid).length === 0 &&
        alive(proc),
      say(r),
    );
  }

  // closing: a process this view closed a moment ago, and one of a view
  // already gone
  {
    const w = world();
    const panel = w.view("panel");
    const s = session();
    const proc = claude(1500);
    panel.closedProcesses.set(proc.pid, {
      sessionId: s.sid,
      token: undefined,
      closedAt: panel.monotonicNow(),
      started: true,
      midTurn: false,
    });
    proc.child.stdin.end();
    const r = await ask(panel, s);
    check(
      "closing (this view): waited for, then deleted",
      r.res?.deleted === true &&
        r.warned.length === 0 &&
        gone(s) &&
        proc.exitedAt !== undefined &&
        proc.exitedAt <= r.deletes[0]?.at &&
        r.ms >= 1000,
      say(r),
    );
  }
  {
    const w = world();
    const s = session();
    w.retired.add(s.sid);
    setTimeout(() => w.retired.delete(s.sid), 1200);
    const r = await ask(w.view("panel"), s);
    check(
      "closing (a view already gone): waited for, then deleted",
      r.res?.deleted === true &&
        r.warned.length === 0 &&
        gone(s) &&
        r.ms >= 1000,
      say(r),
    );
  }
  // A record of a close a minute ago whose pid now runs something else (this
  // process stands in for it) holds nothing.
  {
    const w = world();
    const panel = w.view("panel");
    const s = session();
    panel.closedProcesses.set(process.pid, {
      sessionId: s.sid,
      token: undefined,
      closedAt: panel.monotonicNow() - 60000,
      started: true,
      midTurn: false,
    });
    const r = await ask(panel, s);
    check(
      "closing (a stale record): deleted at once",
      r.res?.deleted === true &&
        r.warned.length === 0 &&
        gone(s) &&
        r.ms < 1000,
      say(r),
    );
  }

  // midway: a tab comes to show the session after the first look, before
  // its process ends
  if (rests) {
    const w = world();
    const panel = w.view("panel");
    const s = session();
    const { cid, proc } = channel(panel, s.sid);
    let asks = 0;
    w.onRegistryAsk = () => {
      if (++asks === 2) w.prov.sessionPanels.set(s.sid, {});
    };
    const r = await ask(panel, s);
    check(
      "midway: the tab keeps the session and its process",
      r.res?.deleted === false &&
        r.warned.join("|") === OPEN(s.title) &&
        intact(s) &&
        panel.channels.has(cid) &&
        closesOf(panel, cid).length === 0 &&
        alive(proc),
      say(r),
    );
  }

  // slow: the process outlives its close by more than 10 s
  if (rests) {
    const w = world();
    const panel = w.view("panel");
    const s = session();
    const { cid, proc } = channel(panel, s.sid, { proc: claude(0, true) });
    const r = await ask(panel, s);
    check(
      "slow: refused as still shutting down after 10 s, nothing moved",
      r.res?.deleted === false &&
        r.warned.join("|") === SHUTTING(s.title) &&
        intact(s) &&
        r.deletes.length === 0 &&
        closesOf(panel, cid).length === 1 &&
        alive(proc) &&
        r.ms >= 10000 &&
        r.ms < 13000,
      say(r),
    );
  }

  // old: a build without the rest test
  {
    const w = world();
    const panel = w.view("panel");
    panel.mayRestartNow = undefined;
    const s = session();
    const { cid, proc } = channel(panel, s.sid);
    const r = await ask(panel, s);
    check(
      "old: without mayRestartNow a process out of view refuses as open",
      r.res?.deleted === false &&
        r.warned.join("|") === OPEN(s.title) &&
        intact(s) &&
        panel.channels.has(cid) &&
        alive(proc),
      say(r),
    );
  }

  // unconfirmed
  {
    const w = world();
    const s = session();
    const r = await ask(w.view("panel"), s, { confirmed: undefined });
    check(
      "unconfirmed: the reload notice, nothing moved",
      r.res?.deleted === false &&
        r.warned.join("|") === RELOAD &&
        intact(s) &&
        r.deletes.length === 0,
      say(r),
    );
  }

  check(
    "the host reported nothing",
    hostLog.length === 0,
    hostLog.slice(0, 3).join(" | "),
  );

  for (const k of kids) if (alive(k)) k.child.kill("SIGKILL");
  process.stdout.write(
    `\n@@SDEL@@${JSON.stringify({ rests, results })}\n`,
    () => process.exit(0),
  );
  await new Promise(() => {});
}

// ---------------------------------------------------------------------------
// The parent.
// ---------------------------------------------------------------------------

// The compiled patcher. It reads vscode only inside functions, so an empty
// stand-in is enough to load the module.
function loadPatcher() {
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? {} : load(request, ...rest);
  try {
    return require(
      path.join(
        path.dirname(path.dirname(path.dirname(SELF))),
        "out",
        "patcher.js",
      ),
    );
  } finally {
    Module._load = load;
  }
}

function liveBundleDir() {
  if (process.env.CCUP_BUNDLE) return process.env.CCUP_BUNDLE;
  const root = path.join(homedir(), ".vscode", "extensions");
  const dirs = readdirSync(root)
    .filter((d) => d.startsWith("anthropic.claude-code-"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!dirs.length) throw new Error(`no Claude Code install under ${root}`);
  return path.join(root, dirs[dirs.length - 1], "webview");
}

// The whole run: true when every check passes. scripts/cdp-driver.mjs calls
// it too when handed this file, with a browser the run does not use.
export async function run() {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const host = readFileSync(path.join(dir, "..", "extension.js"), "utf8");
  const web = readFileSync(path.join(dir, "index.js"), "utf8");
  const patched = P.sessionDeleteHostBundle(host, web);
  const classes = P.sessionDeleteHostClasses(host);
  console.log(`live bundle: ${dir}`);

  let passed = 0;
  let total = 0;
  const check = (name, cond, detail) => {
    total++;
    if (cond) passed++;
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    return cond;
  };

  const tmp = realpathSync(mkdtempSync(path.join(tmpdir(), "ccup-sdel-host-")));
  try {
    if (
      !check(
        "the patcher builds the host half",
        !!patched && !!classes && patched.includes("ccupShownHere"),
      )
    )
      throw new Error("no host half to run");
    mkdirSync(path.join(tmp, "ws"), { recursive: true });
    mkdirSync(path.join(tmp, "home"), { recursive: true });
    const file = path.join(tmp, "extension.js");
    writeFileSync(file, patched);
    const stdout = execFileSync(
      process.execPath,
      [SELF, "--run", file, JSON.stringify(classes), tmp],
      {
        env: {
          PATH: process.env.PATH,
          HOME: path.join(tmp, "home"),
          CLAUDE_CONFIG_DIR: path.join(tmp, "config"),
        },
        maxBuffer: 64 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 120000,
      },
    ).toString();
    const at = stdout.lastIndexOf("@@SDEL@@");
    if (at < 0) throw new Error(`no result\n${stdout.slice(-2000)}`);
    const { rests, results } = JSON.parse(stdout.slice(at + 8));
    console.log(
      rests
        ? "this build has the rest test: a process at rest out of view ends"
        : "this build has no rest test: a process out of view refuses as open",
    );
    for (const r of results) check(r.name, r.ok, r.detail);
  } catch (e) {
    check("the run completes", false, String(e?.message ?? e).slice(0, 600));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`${passed}/${total} checks passed`);
  return passed === total;
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF)
  process.exit((await run()) ? 0 : 1);
