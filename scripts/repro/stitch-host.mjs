// Plain Node scenario (no browser): the compacted history's host half, run as the REAL session read of Claude
// Code's extension host. The whole host bundle is loaded with a stand-in
// vscode, and its own getSession reads transcripts written for the run into a
// temp config dir, through its own store, reader and frame builder. Each read
// is made twice, by the bundle with the stitch's fragments stripped and by
// the bundle as an apply writes it, and the checks compare the two:
//   stitched  the frames the view is handed end with the frames the loader
//             returns, as they were and in their order, and ahead of them sit
//             the earlier epochs, each exactly what the loader builds from the
//             transcript as it stood before that compaction (read back from a
//             copy of the transcript cut there), without the frames a later
//             epoch carries; every earlier frame is marked, no other is, each
//             summary carries its boundary's trigger and token count, and no
//             frame comes twice
//   kept      a record a compaction preserved shows once, after that
//             compaction's summary, where the loader puts it
//   stamped   the read's own stamp of the frames it hands the view (their
//             narration hints) takes the earlier epochs too, as it does the
//             frames the loader returns (Claude Code 2.1.336 moved the stamp
//             onto a list merged by a call of its own)
//   changes   the same read with file changes asked for (Claude Code 2.1.333
//             on, where they come back as a new list) is stitched the same
//   refresh   a read for a diff refresh comes back untouched (through
//             2.1.333: 2.1.334 refreshes a session's diffs without one)
//   plain     a conversation with no compaction comes back untouched
//   echo      with nothing preserved, a /compact echo right after its summary
//             sits ahead of it
//   large     a transcript past 5 MiB, whose end alone Claude Code 2.1.345
//             parses where that holds the conversation since its last
//             compaction, is stitched the same, and on such a build the
//             host half without its whole read would leave its first epoch
//             out (so the run reaches that read)
//
//   node scripts/repro/stitch-host.mjs
//
// (Handed to scripts/cdp-driver.mjs it runs the same checks and leaves the
// driver's browser unused.)
//
// The patched bundle is the compiled patcher's own output for the live
// install (compactStitchHost, out/, so compile first), so the scenario runs
// exactly what an apply writes and doubles as the drift canary: a host half
// that still lands and no longer stitches fails here, where the anchor audit
// only sees its markers. The live install is found under
// ~/.vscode/extensions (newest Claude Code install) or via $CCUP_BUNDLE (the
// webview directory, with extension.js beside it). Nothing outside the temp
// dir is read or written: the reads run in child processes whose HOME and
// CLAUDE_CONFIG_DIR point into it.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const SELF = fileURLToPath(import.meta.url);

// ---------------------------------------------------------------------------
// The child: load one host bundle and answer the reads asked of it.
//   node stitch-host.mjs --read <bundle.js> <class> <cwd> <reads.json>
// ---------------------------------------------------------------------------
if (process.argv[2] === "--read") {
  const [file, className, cwd, readsFile] = process.argv.slice(3);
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
  const members = new Set();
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
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? vscode : load(request, ...rest);
  const loaded = `${file}.loaded.js`;
  writeFileSync(loaded, `${src}\n;module.exports.__ccup=${className};\n`);
  const base = require(loaded).__ccup;
  const warned = [];
  const self = Object.create(base.prototype);
  Object.assign(self, {
    cwd,
    logger: {
      warn: (m) => warned.push(String(m)),
      error: (m) => warned.push(String(m)),
      log() {},
      info() {},
      debug() {},
    },
    isSessionLiveInOtherSurface: () => false,
    stampReplayedNarrationHints: true,
    // The experiment gates the host keeps (a plain object read from its
    // stored state), with the one the read consults on: from Claude Code
    // 2.1.349 a transcript open reads the session's quick replies behind it.
    experimentGates: { tengu_vscode_quick_replies: true },
    telemetryGate: () => undefined,
    emitDirectEvent() {},
    isOnBranch: async () => false,
    updateSkippedBranch: async () => {},
  });
  // The uuids of each list a read hands its frame stamp, where the bundle
  // stamps frames.
  const stamped = [];
  const stamp = base.prototype.stampReplayedFrames;
  if (typeof stamp === "function")
    self.stampReplayedFrames = function (list) {
      stamped.push(Array.isArray(list) ? list.map((f) => f?.uuid) : null);
      return stamp.call(this, list);
    };
  const out = [];
  for (const r of JSON.parse(readFileSync(readsFile, "utf8"))) {
    stamped.length = 0;
    try {
      const res = await base.prototype.getSession.call(
        self,
        r.sid,
        r.purpose ?? undefined,
        r.changes ? true : undefined,
      );
      out.push({
        frames: res.messages,
        type: res.type,
        ...(typeof stamp === "function" && { stamped: [...stamped] }),
      });
    } catch (e) {
      out.push({ error: String(e?.stack ?? e) });
    }
  }
  // Exit only once the pipe has taken the whole result.
  process.stdout.write(`\n@@STITCH@@${JSON.stringify({ out, warned })}\n`, () =>
    process.exit(0),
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

const FRAG_RE =
  /\/\*ccup:(?:cst|phe):[-\w]+\*\/[\s\S]*?\/\*ccup:(?:cst|phe)End\*\//g;
// The fragments that keep a reader's read whole.
const WHOLE_RE = /\/\*ccup:cst:whole(?:Tail)?\*\/[\s\S]*?\/\*ccup:cstEnd\*\//g;

// Ids: one hex digit names the kind, three the ordinal.
const id = (kind, n) =>
  `${kind}${String(n).padStart(3, "0")}0000-0000-4000-8000-000000000000`;
const SID = {
  main: id("5", 1),
  first: id("5", 2),
  second: id("5", 3),
  plain: id("5", 4),
  echo: id("5", 5),
  big: id("5", 6),
  bigFirst: id("5", 7),
  bigSecond: id("5", 8),
};
// What makes the large conversation's first tool result run past the size
// from which Claude Code 2.1.345 parses a transcript's end alone (5 MiB).
const PAD = "x".repeat(6 * 1024 * 1024);
const LONG = "This reply is long enough to run past a kilobyte. ".repeat(30);

// A transcript writer: records chain by parentUuid unless told otherwise.
function writer(sid, cwd) {
  const lines = [];
  let last = null;
  let clock = Date.parse("2026-11-01T10:00:00.000Z");
  let msg = 0;
  const base = (uuid, extra, parent = last) => {
    clock += 1000;
    const r = {
      parentUuid: parent,
      isSidechain: false,
      uuid,
      timestamp: new Date(clock).toISOString(),
      userType: "external",
      entrypoint: "claude-vscode",
      cwd,
      sessionId: sid,
      version: "2.1.318",
      gitBranch: "main",
      ...extra,
    };
    lines.push(JSON.stringify(r));
    last = uuid;
    return uuid;
  };
  const w = {
    lines,
    count: () => lines.length,
    user: (uuid, content, extra) =>
      base(uuid, {
        type: "user",
        message: { role: "user", content },
        ...extra,
      }),
    said: (uuid, content) =>
      base(uuid, {
        type: "assistant",
        requestId: `req_${++msg}`,
        message: {
          id: `msg_${msg}`,
          type: "message",
          role: "assistant",
          model: "claude-fable-5",
          content,
          stop_reason: content[0].type === "tool_use" ? "tool_use" : "end_turn",
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        },
      }),
    // A boundary closing the conversation at its last record, preserving
    // `kept` (the last records, in order) when given, then its summary.
    compact: (bid, sid2, trigger, preTokens, kept) => {
      const leaf = last;
      base(
        bid,
        {
          logicalParentUuid: leaf,
          type: "system",
          subtype: "compact_boundary",
          content: "Conversation compacted",
          isMeta: false,
          level: "info",
          compactMetadata: {
            trigger,
            preTokens,
            ...(kept && {
              preservedSegment: {
                headUuid: kept[0],
                anchorUuid: sid2,
                tailUuid: kept[kept.length - 1],
              },
              preservedMessages: {
                anchorUuid: sid2,
                uuids: kept,
                allUuids: kept,
              },
            }),
          },
        },
        null,
      );
      base(sid2, {
        type: "user",
        message: {
          role: "user",
          content:
            "This session is being continued from a previous conversation that ran out of context. " +
            `The summary below covers the earlier portion of the conversation.\n\nSummary:\n- ${trigger} ${preTokens}\n${LONG}`,
        },
        isVisibleInTranscriptOnly: true,
        isCompactSummary: true,
      });
    },
    // What a /compact leaves after its summary.
    echo: (n) => {
      w.user(
        id("c", n),
        "<local-command-caveat>Caveat: The messages below were generated by the user while running local commands.</local-command-caveat>",
        { isMeta: true },
      );
      w.user(
        id("c", n + 1),
        "<command-name>/compact</command-name>\n<command-message>compact</command-message>\n<command-args></command-args>",
      );
      w.user(
        id("c", n + 2),
        "<local-command-stdout>Compacted </local-command-stdout>",
      );
    },
  };
  return w;
}

// The main conversation: an auto compaction that preserved its last reply,
// then a manual one that preserved its last reply, then one more turn whose
// edit carries a saved file change. With `pad`, its first tool result carries
// that much more output.
function mainTranscript(sid, cwd, pad = "") {
  const w = writer(sid, cwd);
  const cuts = [];
  w.user(id("a", 1), [{ type: "text", text: "First question." }]);
  w.said(id("b", 1), [{ type: "text", text: `First answer. ${LONG}` }]);
  w.user(id("a", 2), [{ type: "text", text: "Second question." }]);
  w.said(id("b", 2), [
    { type: "tool_use", id: "toolu_1", name: "Bash", input: { command: "ls" } },
  ]);
  w.user(
    id("d", 1),
    [
      {
        type: "tool_result",
        tool_use_id: "toolu_1",
        content: `out ${LONG}${pad}`,
      },
    ],
    { sourceToolAssistantUUID: id("b", 2) },
  );
  w.said(id("b", 3), [{ type: "text", text: `Second answer. ${LONG}` }]);
  cuts.push(w.count());
  w.compact(id("e", 1), id("f", 1), "auto", 150000, [id("b", 3)]);
  w.user(id("a", 3), [{ type: "text", text: "Third question." }]);
  w.said(id("b", 4), [{ type: "text", text: `Third answer. ${LONG}` }]);
  cuts.push(w.count());
  w.compact(id("e", 2), id("f", 2), "manual", 80000, [id("b", 4)]);
  w.echo(1);
  w.user(id("a", 4), [{ type: "text", text: "Fourth question." }]);
  w.said(id("b", 5), [
    {
      type: "tool_use",
      id: "toolu_2",
      name: "Edit",
      input: { file_path: "/tmp/x.txt", old_string: "a", new_string: "b" },
    },
  ]);
  w.user(
    id("d", 2),
    [{ type: "tool_result", tool_use_id: "toolu_2", content: "edited" }],
    {
      sourceToolAssistantUUID: id("b", 5),
      toolUseResult: {
        filePath: "/tmp/x.txt",
        oldString: "a",
        newString: "b",
        originalFile: "a\n",
        structuredPatch: [
          {
            oldStart: 1,
            oldLines: 1,
            newStart: 1,
            newLines: 1,
            lines: ["-a", "+b"],
          },
        ],
        userModified: false,
        replaceAll: false,
      },
    },
  );
  w.said(id("b", 6), [{ type: "text", text: "Fourth answer." }]);
  return { lines: w.lines, cuts };
}

// A session's records under another session id.
const renamed = (lines, from, to) =>
  lines.map((l) =>
    l.replaceAll(`"sessionId":"${from}"`, `"sessionId":"${to}"`),
  );

function plainTranscript(sid, cwd) {
  const w = writer(sid, cwd);
  w.user(id("a", 1), [{ type: "text", text: "Only question." }]);
  w.said(id("b", 1), [{ type: "text", text: "Only answer." }]);
  return w.lines;
}

// A manual compaction that preserved nothing, so its /compact echo follows
// its summary directly.
function echoTranscript(sid, cwd) {
  const w = writer(sid, cwd);
  w.user(id("a", 1), [{ type: "text", text: "First question." }]);
  w.said(id("b", 1), [{ type: "text", text: "First answer." }]);
  w.compact(id("e", 1), id("f", 1), "manual", 60000);
  w.echo(1);
  w.user(id("a", 2), [{ type: "text", text: "Second question." }]);
  w.said(id("b", 2), [{ type: "text", text: "Second answer." }]);
  return w.lines;
}

// The whole run: true when every check passes. scripts/cdp-driver.mjs calls
// it too when handed this file, with a browser the run does not use.
export async function run() {
  const dir = liveBundleDir();
  const P = loadPatcher();
  const host = readFileSync(path.join(dir, "..", "extension.js"), "utf8");
  const native = host.replace(FRAG_RE, "");
  const patched = P.compactStitchHost(host);
  const className = P.compactStitchHostClass(host);
  // Whether the build still reads a session for a diff refresh.
  const refreshes = native.includes('"diff_refresh"');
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

  const tmp = mkdtempSync(path.join(tmpdir(), "ccup-stitch-"));
  try {
    if (
      !check(
        "the patcher builds the host half",
        !!patched && !!className && patched !== native,
      )
    )
      throw new Error("no host half to run");

    // The workspace and its transcripts, under the project folder's name for
    // the path as given and as resolved.
    const ws = path.join(tmp, "ws");
    const config = path.join(tmp, "config");
    mkdirSync(ws, { recursive: true });
    mkdirSync(path.join(tmp, "home"), { recursive: true });
    const main = mainTranscript(SID.main, ws);
    const big = mainTranscript(SID.big, ws, PAD);
    const files = {
      [SID.main]: main.lines,
      [SID.first]: renamed(
        main.lines.slice(0, main.cuts[0]),
        SID.main,
        SID.first,
      ),
      [SID.second]: renamed(
        main.lines.slice(0, main.cuts[1]),
        SID.main,
        SID.second,
      ),
      [SID.plain]: plainTranscript(SID.plain, ws),
      [SID.echo]: echoTranscript(SID.echo, ws),
      [SID.big]: big.lines,
      [SID.bigFirst]: renamed(
        big.lines.slice(0, big.cuts[0]),
        SID.big,
        SID.bigFirst,
      ),
      [SID.bigSecond]: renamed(
        big.lines.slice(0, big.cuts[1]),
        SID.big,
        SID.bigSecond,
      ),
    };
    for (const root of new Set([ws, realpathSync(ws)])) {
      const proj = path.join(
        config,
        "projects",
        root.replace(/[^a-zA-Z0-9]/g, "-"),
      );
      mkdirSync(proj, { recursive: true });
      for (const [sid, lines] of Object.entries(files))
        writeFileSync(path.join(proj, `${sid}.jsonl`), `${lines.join("\n")}\n`);
    }

    const reads = [
      { key: "main", sid: SID.main, purpose: "transcript_open" },
      {
        key: "changes",
        sid: SID.main,
        purpose: "transcript_open",
        changes: true,
      },
      ...(refreshes
        ? [{ key: "refresh", sid: SID.main, purpose: "diff_refresh" }]
        : []),
      { key: "first", sid: SID.first, purpose: "transcript_open" },
      { key: "second", sid: SID.second, purpose: "transcript_open" },
      { key: "plain", sid: SID.plain, purpose: "transcript_open" },
      { key: "echo", sid: SID.echo, purpose: "transcript_open" },
      { key: "big", sid: SID.big, purpose: "transcript_open" },
      { key: "bigFirst", sid: SID.bigFirst, purpose: "transcript_open" },
      { key: "bigSecond", sid: SID.bigSecond, purpose: "transcript_open" },
    ];
    const run = (label, src, asked = reads) => {
      const file = path.join(tmp, `extension-${label}.js`);
      writeFileSync(file, src);
      const readsFile = path.join(tmp, `reads-${label}.json`);
      writeFileSync(readsFile, JSON.stringify(asked));
      const stdout = execFileSync(
        process.execPath,
        [SELF, "--read", file, className, ws, readsFile],
        {
          env: {
            PATH: process.env.PATH,
            HOME: path.join(tmp, "home"),
            CLAUDE_CONFIG_DIR: config,
          },
          maxBuffer: 256 * 1024 * 1024,
          stdio: ["ignore", "pipe", "pipe"],
        },
      ).toString();
      const at = stdout.lastIndexOf("@@STITCH@@");
      if (at < 0)
        throw new Error(`${label}: no result\n${stdout.slice(-2000)}`);
      const { out, warned } = JSON.parse(stdout.slice(at + 10));
      return {
        warned,
        ...Object.fromEntries(asked.map((r, i) => [r.key, out[i]])),
      };
    };
    const N = run("native", native);
    const S = run("patched", patched);

    const bad = [...Object.entries(N), ...Object.entries(S)].filter(
      ([, v]) => v && v.error,
    );
    if (
      !check(
        "every read answers",
        bad.length === 0,
        bad.map(([k, v]) => `${k}: ${v.error.split("\n")[0]}`).join(" | "),
      )
    )
      throw new Error("a read threw");

    const uu = (fs) => fs.map((f) => f.uuid);
    const plain = ({ ccupEarlier, ccupCompact, ...f }) => f;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const names = (fs) =>
      uu(fs)
        .map((u) => (typeof u === "string" ? u.slice(0, 4) : "none"))
        .join(" ");

    // Preconditions: the transcripts load the way real ones do.
    const nat = N.main.frames;
    const first = N.first.frames;
    const second = N.second.frames;
    check(
      "setup: a native read opens on the last summary, with the reply it preserved after it",
      nat.length > 3 &&
        nat[0].uuid === id("f", 2) &&
        nat[0].isCompactSummary === true &&
        uu(nat).includes(id("b", 4)) &&
        uu(nat).indexOf(id("b", 4)) < uu(nat).indexOf(id("a", 4)) &&
        !uu(nat).includes(id("a", 1)) &&
        !uu(nat).includes(id("a", 3)),
      names(nat),
    );
    check(
      "setup: the transcript cut before each compaction loads as that epoch",
      uu(first).includes(id("a", 1)) &&
        uu(first).includes(id("b", 3)) &&
        !uu(first).includes(id("f", 1)) &&
        second[0]?.uuid === id("f", 1) &&
        uu(second).includes(id("a", 3)) &&
        uu(second).includes(id("b", 4)),
      `${names(first)} | ${names(second)}`,
    );

    // Stitched: the earlier epochs, each without what a later one carries,
    // then the native frames.
    const sti = S.main.frames;
    const inNat = new Set(uu(nat));
    const inSecond = new Set(uu(second));
    const want = [
      ...first.filter((f) => !inNat.has(f.uuid) && !inSecond.has(f.uuid)),
      ...second.filter((f) => !inNat.has(f.uuid)),
      ...nat,
    ];
    const early = sti.length - nat.length;
    check(
      "stitched: the read ends with the frames the loader returns, as they were",
      early > 0 && same(sti.slice(early).map(plain), nat),
      `${nat.length} of ${sti.length}`,
    );
    check(
      "stitched: ahead of them, each earlier epoch as the loader builds it from the transcript cut there, less what a later epoch carries",
      same(uu(sti), uu(want)) &&
        same(
          sti
            .slice(0, early)
            .map(plain)
            .map(({ session_id, ...f }) => f),
          want.slice(0, early).map(({ session_id, ...f }) => f),
        ),
      names(sti),
    );
    check(
      "stitched: every earlier frame is marked, and no frame of the loaded conversation is",
      sti.slice(0, early).every((f) => f.ccupEarlier === true) &&
        sti.slice(early).every((f) => f.ccupEarlier === undefined),
    );
    const marks = sti.filter((f) => f.ccupCompact);
    check(
      "stitched: each summary carries its boundary's trigger and token count, and nothing else does",
      marks.length === 2 &&
        marks.every((f) => f.isCompactSummary === true) &&
        same(marks[0].ccupCompact, { trigger: "auto", preTokens: 150000 }) &&
        same(marks[1].ccupCompact, { trigger: "manual", preTokens: 80000 }) &&
        sti.filter((f) => f.isCompactSummary).length === 2,
      JSON.stringify(marks.map((f) => f.ccupCompact)),
    );
    check(
      "stitched: no frame comes twice",
      new Set(uu(sti)).size === sti.length,
    );
    const pos = (u) => uu(sti).indexOf(u);
    check(
      "kept: a preserved reply shows once, after its compaction's summary",
      pos(id("f", 1)) >= 0 &&
        pos(id("b", 3)) > pos(id("f", 1)) &&
        pos(id("b", 3)) < pos(id("a", 3)) &&
        pos(id("b", 4)) > pos(id("f", 2)) &&
        pos(id("a", 2)) < pos(id("f", 1)),
      names(sti),
    );
    const stampedS = S.main.stamped;
    if (stampedS === undefined)
      console.log("      stamped: this build stamps no frames");
    else
      check(
        "stamped: the read's frame stamp takes the earlier epochs, as it takes the loaded conversation",
        stampedS.length > 0 && same(stampedS[stampedS.length - 1], uu(sti)),
        stampedS.length
          ? `${stampedS[stampedS.length - 1]?.length ?? "no list"} of ${sti.length} frames stamped`
          : "nothing stamped",
      );

    // File changes: a new list from the loader's own frames.
    const natC = N.changes.frames;
    const stiC = S.changes.frames;
    const enriched = natC.filter((f) => f.tool_use_result !== undefined).length;
    check(
      "changes: the read with file changes asked for is stitched the same",
      same(uu(stiC), uu(sti)) &&
        same(stiC.slice(stiC.length - natC.length).map(plain), natC),
      `${stiC.length} frames, ${enriched} with a saved change natively`,
    );

    if (refreshes)
      check(
        "refresh: a read for a diff refresh comes back untouched",
        same(S.refresh.frames, N.refresh.frames) &&
          same(uu(N.refresh.frames), uu(nat)),
        `${S.refresh.frames.length} frames`,
      );
    else
      console.log(
        "      refresh: this build reads no session for a diff refresh",
      );
    check(
      "plain: a conversation with no compaction comes back untouched",
      N.plain.frames.length === 2 && same(S.plain.frames, N.plain.frames),
      names(S.plain.frames),
    );

    // Echo: the /compact echo directly after its summary goes ahead of it.
    const natE = uu(N.echo.frames);
    const stiE = uu(S.echo.frames);
    const cmd = id("c", 2);
    check(
      "setup: with nothing preserved, a native read has the /compact echo right after the summary",
      natE[0] === id("f", 1) && natE[1] === cmd,
      names(N.echo.frames),
    );
    check(
      "echo: stitched, the echo sits ahead of its summary, after the turns before it",
      stiE.indexOf(cmd) === stiE.indexOf(id("f", 1)) - 1 &&
        stiE.indexOf(id("b", 1)) === stiE.indexOf(cmd) - 1 &&
        stiE.length === natE.length + 2 &&
        same(
          stiE.filter((u) => u !== cmd && u !== id("f", 1)).slice(2),
          natE.slice(2),
        ),
      names(S.echo.frames),
    );

    // Large: past 5 MiB, Claude Code 2.1.345 parses only the transcript's
    // end where that holds the conversation since its last compaction, and
    // the host half keeps that read whole.
    const natB = N.big.frames;
    const stiB = S.big.frames;
    const inNatB = new Set(uu(natB));
    const inSecondB = new Set(uu(N.bigSecond.frames));
    const wantB = [
      ...N.bigFirst.frames.filter(
        (f) => !inNatB.has(f.uuid) && !inSecondB.has(f.uuid),
      ),
      ...N.bigSecond.frames.filter((f) => !inNatB.has(f.uuid)),
      ...natB,
    ];
    check(
      "large: a transcript past 5 MiB is stitched the same, each earlier epoch as the loader builds it from the transcript cut there",
      same(uu(natB), uu(nat)) &&
        same(uu(stiB), uu(wantB)) &&
        same(stiB.slice(stiB.length - natB.length).map(plain), natB),
      names(stiB),
    );
    const partial = patched.replace(WHOLE_RE, "");
    if (partial === patched)
      console.log("      large: this build reads a large transcript whole");
    else {
      const Q = run("partial", partial, [
        { key: "big", sid: SID.big, purpose: "transcript_open" },
      ]);
      check(
        "setup: without the whole read, the large transcript's first epoch would be left out",
        !!Q.big?.frames &&
          !uu(Q.big.frames).includes(id("a", 1)) &&
          uu(stiB).includes(id("a", 1)),
        Q.big?.frames ? names(Q.big.frames) : Q.big?.error?.split("\n")[0],
      );
    }
    check(
      "the host reported nothing",
      S.warned.length === 0,
      S.warned.slice(0, 2).join(" | "),
    );
  } catch (e) {
    check("the run completes", false, String(e?.message ?? e).slice(0, 400));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`${passed}/${total} checks passed`);
  return passed === total;
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF)
  process.exit((await run()) ? 0 : 1);
