// Scenario for scripts/cdp-driver.mjs: the plan preview's size and font
// points, on the page the patched extension.js serves, in both of Claude
// Code's looks. The page is the template literal around the comment popup's
// markup. Since Claude Code 2.1.333 its new look adds a stylesheet of its own
// after the page's rules, through the host's `</head>` splice, which the
// scenario reads out of the bundle (the look's scripts stay out, since only
// styles are under test). Each pass applies the compiled patcher (out/, so
// compile first) to a temp copy of the install under one set of settings,
// renders the page in each look, sends it a plan and the chat font sizes as
// the host does, opens the comment popup on a selection, adds a comment, and
// reads computed styles:
//   native  every size at its native value in each look, which also shows
//           that the new look's sheet took effect (Claude Code 2.1.300 and
//           later, whose sizes follow the chat font size)
//   pins    each size knob pins its element in the old look, inline code
//           follows the block size, the plan font leaves the Add Comment
//           button on the interface font, the code font reaches code, and
//           the comment box opens taller with its rows; the new look's page,
//           which these settings are not for, stays native
//   inline  the inline code size wins over the block size in the old look
//
//   node scripts/cdp-driver.mjs scripts/repro/plan-preview.mjs 900 900
//
// The install is the newest Claude Code under ~/.vscode/extensions, or the
// parent of $CCUP_BUNDLE (its webview directory) as for the other scenarios.
// In the new look the comment box sizes itself to its content, so its rows
// show as a note there.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const FILES = [
  "extension.js",
  "webview/index.js",
  "webview/index.css",
  "webview/monaco.js",
  "webview/monaco.css",
  "webview/newLook.css",
];

// The compiled patcher, with a vscode stand-in that reads settings out of a
// plain object the passes swap.
const config = {};
function loadPatcher() {
  const conf = (ns) => ({
    get: (key, dflt) => {
      const full = ns ? `${ns}.${key}` : key;
      return full in config ? config[full] : dflt;
    },
    inspect: (key) => ({ globalValue: config[ns ? `${ns}.${key}` : key] }),
    update: async () => {},
  });
  const none = () => ({ dispose() {} });
  const stub = {
    workspace: { getConfiguration: conf, onDidChangeConfiguration: none },
    window: { showErrorMessage() {}, showWarningMessage() {} },
    commands: { executeCommand: async () => {}, registerCommand: none },
    extensions: { getExtension: () => undefined, onDidChange: none },
    EventEmitter: class {
      event = none;
      fire() {}
      dispose() {}
    },
    Disposable: { from: none },
    ConfigurationTarget: { Global: 1 },
  };
  const require = createRequire(import.meta.url);
  const Module = require("node:module");
  const load = Module._load;
  Module._load = (request, ...rest) =>
    request === "vscode" ? stub : load(request, ...rest);
  try {
    return require(join(root, "out", "patcher.js"));
  } finally {
    Module._load = load;
  }
}

function installDir() {
  if (process.env.CCUP_BUNDLE) return dirname(process.env.CCUP_BUNDLE);
  const base = join(homedir(), ".vscode", "extensions");
  const dirs = readdirSync(base)
    .filter((d) => d.startsWith("anthropic.claude-code-"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!dirs.length) throw new Error(`no Claude Code install under ${base}`);
  return join(base, dirs[dirs.length - 1]);
}

// The host bundle as an apply under these settings writes it, from a copy
// restored to native first, since the install arrives patched.
function patchedHost(P, dir, settings) {
  for (const k of Object.keys(config)) delete config[k];
  Object.assign(config, settings);
  const work = mkdtempSync(join(tmpdir(), "ccup-plan-"));
  try {
    mkdirSync(join(work, "webview"));
    for (const rel of FILES) {
      if (existsSync(join(dir, rel)))
        copyFileSync(join(dir, rel), join(work, rel));
    }
    const version = basename(dir).match(/claude-code-([\d.]+)/)?.[1] ?? "0";
    const ext = { dir: work, version };
    P.restorePatch(ext, {});
    P.applyPatch(ext, P.readSizes(), P.readToggles(), {});
    return readFileSync(join(work, "extension.js"), "utf8");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// The value of the string or template literal that opens at index s (its
// quote), or undefined for a template with substitutions.
function literalAt(c, s) {
  const q = c[s];
  for (let i = s + 1; i < c.length; i++) {
    if (c[i] === "\\") i++;
    else if (q === "`" && c[i] === "$" && c[i + 1] === "{") return undefined;
    else if (c[i] === q) return new Function(`return ${c.slice(s, i + 1)}`)();
  }
  return undefined;
}

// The page in each look: the template around the popup's markup, and where
// the bundle has a new look, that template with the look's sheets spliced
// into its head and the look's attributes on its body, as the host does.
export function pages(host) {
  const at = host.indexOf('id="comment-input"');
  let s = at;
  while (s >= 0 && !(host[s] === "`" && host[s - 1] !== "\\")) s--;
  const old = s >= 0 ? literalAt(host, s) : undefined;
  if (!old) return {};
  const splice =
    /\.replace\("<\/head>",\(\)=>`<style>@supports \$\{([\w$]+)\} \{((?:\$\{[\w$]+\})+)\}<\/style><\/head>`\)/.exec(
      host,
    );
  const body =
    /\.replace\("<body>",'(<body [^']*data-look="new"[^']*>)'\)/.exec(host);
  if (!splice || !body) return { old };
  const valueOf = (name) => {
    const def = new RegExp(
      `(?<![\\w$.])${name.replace(/\$/g, "\\$")}=[\`"]`,
      "g",
    );
    for (const m of host.matchAll(def)) {
      const v = literalAt(host, m.index + m[0].length - 1);
      if (typeof v === "string") return v;
    }
    return undefined;
  };
  const test = valueOf(splice[1]);
  const sheets = [...splice[2].matchAll(/\$\{([\w$]+)\}/g)].map((m) =>
    valueOf(m[1]),
  );
  if (test === undefined || sheets.some((v) => v === undefined)) return { old };
  return {
    old,
    new: old
      .replace(
        "</head>",
        () => `<style>@supports ${test} {${sheets.join("")}}</style></head>`,
      )
      .replace("<body>", body[1]),
  };
}

// What VS Code gives a webview, and a stand-in for its API.
const VARS = `:root{--vscode-font-family:Helvetica;--vscode-font-size:13px;
--vscode-editor-font-family:Menlo;--vscode-editor-font-size:12px;
--vscode-foreground:#cccccc;--vscode-editor-foreground:#cccccc;
--vscode-editor-background:#1f1f1f;--vscode-sideBar-background:#181818;
--vscode-textLink-foreground:#4daafc;--vscode-panel-border:#2b2b2b;
--vscode-input-background:#313131;--vscode-input-foreground:#cccccc;
--vscode-button-background:#0078d4;--vscode-button-foreground:#ffffff;
--vscode-editorWidget-background:#202020;color-scheme:dark}`;
const STUB = `window.__posted=[];window.__errors=[];
addEventListener("error",function(e){window.__errors.push(String(e.message))});
window.acquireVsCodeApi=function(){return{postMessage:function(m){window.__posted.push(m)},getState:function(){},setState:function(){}}};`;
const testPage = (page) =>
  page
    .replaceAll("{{NONCE}}", "ccup")
    .replace(
      /<body([ >])/,
      '<body class="vscode-dark" data-vscode-theme-kind="vscode-dark"$1',
    )
    .replace(
      "</head>",
      () =>
        `<style>${VARS}</style><script nonce="ccup">${STUB}</script></head>`,
    );

const CHAT = 16;
const EDITOR = 14;
const PLAN = `<h1>Plan</h1><p>Rename the <code>readSizes</code> helper and keep the callers.</p>
<pre><code>const sizes = readSizes();
</code></pre><p>Then run the audit over every build.</p>`;

// The page's own flow: a plan, the chat sizes, comments on, a selection, the
// Add Comment button, then a comment sent, which leaves its badge. The sizes
// go in both of the host's forms, `setFontSizes` through Claude Code 2.1.348
// and `setSizes` from 2.1.349 (with the transcript's width, at its default),
// and each page reads only its own.
const DRIVE = `(function(){
var send=function(m){window.postMessage(m,"*")};
send({type:"updateContent",html:${JSON.stringify(PLAN)}});
send({type:"setCommentsEnabled",enabled:true});
send({type:"setFontSizes",chatFontSize:${CHAT},editorFontSize:${EDITOR}});
send({type:"setSizes",chatFontSize:${CHAT},editorFontSize:${EDITOR},transcriptWidth:1280});
return "sent"})()`;
const COMMENT = `(function(){
var p=document.querySelectorAll("#content p")[1];if(!p)return "no paragraph";
var r=document.createRange();r.selectNodeContents(p);
var s=getSelection();s.removeAllRanges();s.addRange(r);
document.dispatchEvent(new MouseEvent("mouseup",{bubbles:true}));
document.getElementById("comment-btn").click();
var box=document.getElementById("comment-input");
window.__box=box.style.display;
var t=document.getElementById("comment-textarea");
window.__popup={quote:parseFloat(getComputedStyle(document.getElementById("selected-text-preview")).fontSize),
input:parseFloat(getComputedStyle(t).fontSize),rows:t.rows,height:t.offsetHeight};
t.value="Looks right";document.getElementById("submit-btn").click();
return window.__box})()`;
const READ = `JSON.stringify((function(){
var cs=function(q){var e=document.querySelector(q);return e&&getComputedStyle(e)};
var px=function(q){var s=cs(q);return s?Math.round(parseFloat(s.fontSize)*1000)/1000:null};
var pop=window.__popup||{};
return {body:px("body"),h1:px("#content h1"),inline:px("#content p code"),block:px("#content pre code"),
quote:Math.round(pop.quote*1000)/1000,input:Math.round(pop.input*1000)/1000,badge:px("mark .comment-indicator"),
rows:pop.rows,height:pop.height,bodyFamily:cs("body").fontFamily,btnFamily:cs("#comment-btn").fontFamily,
codeFamily:cs("#content pre code").fontFamily,look:document.body.dataset.look||"old",
posted:window.__posted.map(function(m){return m.type}),errors:window.__errors}})())`;

const PINS = {
  "claudeCodeUiPatch.planPreviewFontSize": 19,
  "claudeCodeUiPatch.planPreviewCodeBlockFontSize": 15.5,
  "claudeCodeUiPatch.planPreviewCommentQuoteFontSize": 17,
  "claudeCodeUiPatch.planPreviewCommentInputFontSize": 16.5,
  "claudeCodeUiPatch.planPreviewCommentBadgeFontSize": 11.5,
  "claudeCodeUiPatch.planPreviewFontFamily": "Georgia",
  "claudeCodeUiPatch.codeFontFamily": "Courier New",
  "claudeCodeUiPatch.planPreviewCommentInputRows": 6,
};
const PASSES = [
  { name: "native", settings: {} },
  { name: "pins", settings: PINS },
  {
    name: "inline",
    settings: {
      ...PINS,
      "claudeCodeUiPatch.planPreviewCodeInlineFontSize": 13.5,
    },
  },
];

// Native sizes as Claude Code 2.1.300 and later set them, by look: prose one
// px above the chat text, the old popup's sizes below it, the new look's
// popup on the chat size and its tokens, inline code at 0.9em there.
function nativeSizes(look) {
  const prose = CHAT + 1;
  return look === "new"
    ? {
        body: prose,
        h1: prose * 1.6,
        inline: prose * 0.9,
        block: EDITOR,
        quote: (CHAT * 12) / 13,
        input: CHAT,
        badge: CHAT * 0.85,
      }
    : {
        body: prose,
        h1: prose * 1.6,
        inline: EDITOR,
        block: EDITOR,
        quote: prose - 2,
        input: prose - 1,
        badge: prose - 4,
      };
}

export async function run(ctx) {
  const dir = installDir();
  const P = loadPatcher();
  P.initMathAssets(root);
  P.initFindKeys(join(tmpdir(), "ccup-plan-no-keybindings.json"));
  console.log(`install: ${dir}`);

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };
  const near = (a, b) => typeof a === "number" && Math.abs(a - b) < 0.01;

  // The comment box's height per look in the native pass, for the rows.
  const nativeHeight = {};
  let html = "";
  const server = createServer((_req, res) =>
    res.writeHead(200, { "content-type": "text/html" }).end(html),
  );
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;

  try {
    for (const pass of PASSES) {
      const host = patchedHost(P, dir, pass.settings);
      const page = pages(host);
      if (
        !check(`${pass.name}: the plan page is found in the bundle`, !!page.old)
      )
        continue;
      const looks = page.new ? ["old", "new"] : ["old"];
      if (pass.name === "native" && !page.new)
        console.log(
          "note: this build has no new look, so only the old look runs",
        );
      const native = page.old.includes("--plan-font-size");
      for (const look of looks) {
        html = testPage(page[look]);
        await ctx.navigate(`${base}?${pass.name}-${look}`);
        await ctx.evaluate(DRIVE);
        await ctx.sleep(150);
        const box = await ctx.evaluate(COMMENT);
        await ctx.sleep(100);
        const got = JSON.parse(await ctx.evaluate(READ));
        const tag = `${pass.name}, ${look} look`;
        check(
          `${tag}: the page runs in the look it was built for`,
          got.look === look,
          got.look,
        );
        check(
          `${tag}: the comment popup opens on a selection`,
          box === "block",
          box,
        );
        check(
          `${tag}: the comment is sent and leaves its badge`,
          got.posted.includes("comment") && got.badge !== null,
          JSON.stringify(got.posted),
        );
        check(
          `${tag}: the page reports no error`,
          !got.errors.length,
          got.errors.join("; "),
        );
        // The passes set the old look's settings, which leave the new look
        // as Claude Code draws it.
        const takes = pass.name !== "native" && look === "old";
        const want = !takes
          ? native
            ? nativeSizes(look)
            : undefined
          : {
              body: 19,
              h1: 19 * 1.6,
              inline: pass.name === "inline" ? 13.5 : 15.5,
              block: 15.5,
              quote: 17,
              input: 16.5,
              badge: 11.5,
            };
        if (!want) {
          console.log(`note: ${tag}: no native sizes to compare on this build`);
        } else {
          for (const [k, v] of Object.entries(want)) {
            check(
              `${tag}: ${k} text is ${Math.round(v * 1000) / 1000}px`,
              near(got[k], v),
              got[k],
            );
          }
        }
        if (pass.name !== "native" && !takes) {
          check(
            `${tag}: the look keeps its own plan and code fonts`,
            !/^"?Georgia/.test(got.bodyFamily) &&
              !/^"?Courier New/.test(got.codeFamily),
            `${got.bodyFamily}; ${got.codeFamily}`,
          );
        } else if (pass.name !== "native") {
          check(
            `${tag}: the plan takes the plan font`,
            /^"?Georgia/.test(got.bodyFamily),
            got.bodyFamily,
          );
          check(
            `${tag}: Add Comment stays on the interface font`,
            /^"?Helvetica/.test(got.btnFamily),
            got.btnFamily,
          );
          check(
            `${tag}: code takes the code font`,
            /^"?Courier New/.test(got.codeFamily),
            got.codeFamily,
          );
          check(
            `${tag}: the comment box has the rows set`,
            got.rows === 6,
            got.rows,
          );
          const was = nativeHeight[look];
          if (look === "old") {
            check(
              `${tag}: the comment box opens taller with them`,
              got.height > was * 1.5,
              `${was}px native, ${got.height}px`,
            );
          } else {
            console.log(
              `note: ${tag}: the look sizes the comment box to its content (${was}px native, ${got.height}px)`,
            );
          }
        } else {
          nativeHeight[look] = got.height;
        }
        await ctx.shot(`plan-${pass.name}-${look}`);
      }
    }
  } finally {
    server.close();
  }
  return ok;
}
