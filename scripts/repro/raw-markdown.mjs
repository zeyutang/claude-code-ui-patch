// Scenario for scripts/cdp-driver.mjs: verify the raw-markdown toggle's hover
// button and raw block against the LIVE bundle's own stylesheet: that the
// button paints only on an agent response (never on tool-result text or a
// thinking block), that the <div> host the patch wraps around the markdown root
// and the rail it hangs off are both layout-inert, that the button pins under
// the turn header stuck to the top of the chat once its response scrolls past,
// that it rides the turn's timeline gutter centered on the thread line, where
// it covers neither the response's own text nor the copy button every fence
// carries at its top right, that the reveal is the response row's own hover
// band so the button can be approached along that line and across the gap from
// the text, and that the raw block inherits the chat's code font with none of
// a code block's chrome.
//
//   node scripts/cdp-driver.mjs scripts/repro/raw-markdown.mjs 900 700
//
// The CSS mirrors rawMdCssBuild in src/patcher.ts, the DOM mirrors the shape
// its four inline fragments produce, and pinJs mirrors the IIFE of its pin
// line, which runs here for real; keep all of it in sync. The site check asks
// the compiled patcher (out/, so compile first) whether it can locate the
// point's sites in the live bundle, so it doubles as a drift canary that checks
// exactly what the patcher locates. The live bundle is found under
// ~/.vscode/extensions (newest Claude Code install) or via $CCUP_BUNDLE (the
// webview directory).
import { readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TESTID_RE = /"data-testid":"assistant-message"/;

// The compiled patcher, for its own site check. It reads vscode only inside
// functions, so an empty stand-in is enough to load the module.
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

// --- CSS-module hashes the replica needs ------------------------------------
const MD_ROOT_RE = /\.root_([-\w]+) code\{font-family/; // stylesheet, not js
// The markdown module ties the root span, a fence's wrapper and the class that
// positions its copy button to one hash; the shared copy-button module carries
// that button's own box. Together they are the clearance check's anchor: a
// build that moves the copy button off the top right has to show up here.
// Other keys may sit between root and the wrapper (2.1.301 put its KaTeX
// classes there), and between the wrapper and the button (2.1.341 moved the
// wrapper up beside the root).
const MD_MODULE_RE =
  /root:"root_([-\w]+)",(?:"?[-\w]+"?:"[-\w]+",)*codeBlockWrapper:"codeBlockWrapper_\1",(?:"?[-\w]+"?:"[-\w]+",)*copyButton:"copyButton_\1"/;
const COPY_MODULE_RE =
  /copyButton:"copyButton_([-\w]+)",copyIcon:"copyIcon_([-\w]+)"/;
const COPY_POS_RE = (h) =>
  new RegExp(
    `\\.copyButton_${h}\\{position:absolute;top:(\\d+)px;right:(\\d+)px\\}`,
  );
const TIMELINE_RE = /timelineMessage:"timelineMessage_([-\w]+)"/;
const MSGS_RE = /messagesContainer:"messagesContainer_([-\w]+)"/;
const STICKY_MODE_RE = /stickyMode:"stickyMode_([-\w]+)"/;
const TOOL_RESULT_RE = /toolResult:"toolResult_([-\w]+)"/;
const THINKING_RE = /thinkingContent:"thinkingContent_([-\w]+)"/;
// The pin line's two class-map anchors (MSGS_RE above is the other): a rename
// has to show up here as well. TURN_RE only shapes the replica.
const STICKY_RE = /stickyHeader:"stickyHeader_([-\w]+)"/;
const TURN_RE = /turn:"turn_([-\w]+)"/;
// The scroller's top gap: a pseudo-element before Claude Code 2.1.331, a
// spacer element after it, which the replica then has to carry as well.
const TOP_SPACER_RE = /topSpacer:"topSpacer_([-\w]+)"/;
const USER_MSG_RE = /userMessage:"userMessage_([-\w]+)"/;
const USER_CONT_RE = /userMessageContainer:"userMessageContainer_([-\w]+)"/;
// The native paragraph rule the spacing knob rewrites, whose `>:first-child`
// reset is the reason the button hangs off a host div instead of the root span.
const PARA_RE =
  /\.root_([-\w]+) p\{white-space:pre-wrap;margin-top:([\d.]+)em;margin-bottom:([\d.]+)em\}/;

// rawMdRailLeft's anchors: the gutter an assistant message indents by, and the
// thread line its :after draws through the dots.
const TL_RE = /\.timelineMessage_([-\w]+)\{([^}]*)\}/;
const TL_AFTER_RE = (h) =>
  new RegExp(`\\.timelineMessage_${h}:after\\{([^}]*)\\}`);
const cssPx = (body, prop) => {
  const m = body.match(new RegExp(`(?:^|;)${prop}:\\s*([\\d.]+)px`));
  return m ? parseFloat(m[1]) : undefined;
};

const PARA_MULT = 3; // an off-native chatHistoryParagraphSpacing, for the reset check
const GAP = 6; // rawMdCssBuild's RAWMD_GAP
const SIZE = 26; // rawMdCssBuild's RAWMD_BTN_SIZE
const DIM = 0.4; // rawMdCssBuild's RAWMD_DIM

function liveBundleDir() {
  if (process.env.CCUP_BUNDLE) return process.env.CCUP_BUNDLE;
  const root = join(homedir(), ".vscode", "extensions");
  const dirs = readdirSync(root)
    .filter((d) => d.startsWith("anthropic.claude-code-"))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!dirs.length) throw new Error(`no Claude Code install under ${root}`);
  return join(root, dirs[dirs.length - 1], "webview");
}

// rawMdCssBuild's output, minus the marker comment.
function rawMdCss(railLeft) {
  const rail =
    `display:none;position:absolute;top:0;left:${railLeft}px;bottom:0;` +
    `width:${SIZE}px;pointer-events:none`;
  const btn =
    "box-sizing:border-box;display:flex;position:sticky;" +
    `top:calc(var(--ccup-rawmd-top,0px) + ${GAP}px);` +
    "align-items:center;justify-content:center;" +
    `width:${SIZE}px;height:${SIZE}px;margin:0;padding:0;` +
    "border:1px solid var(--app-input-border);border-radius:5px;" +
    "background:var(--app-input-secondary-background);color:var(--app-secondary-foreground);" +
    "box-shadow:0 1px 3px #00000033;cursor:pointer;opacity:0;pointer-events:none;" +
    "transition:opacity .15s ease;z-index:2";
  return (
    ".ccup-rawmd-host{position:relative}" +
    '[data-testid="assistant-message"]>.ccup-rawmd-host{align-self:stretch}' +
    ".ccup-rawmd{margin:0;white-space:pre-wrap;overflow-wrap:break-word;tab-size:4}" +
    `.ccup-rawmd-rail{${rail}}` +
    '[data-testid="assistant-message"]>.ccup-rawmd-host>.ccup-rawmd-rail{display:block}' +
    `.ccup-rawmd-btn{${btn}}` +
    '[data-testid="assistant-message"]:hover:where(:not([data-ccup-nohover])) .ccup-rawmd-btn,' +
    ".ccup-rawmd-btn:focus-visible," +
    ".ccup-rawmd-btn[aria-pressed=true]{opacity:1;pointer-events:auto}" +
    `.ccup-rawmd-btn[aria-pressed=true]{opacity:${DIM}}` +
    '[data-testid="assistant-message"]:hover:where(:not([data-ccup-nohover])) .ccup-rawmd-btn[aria-pressed=true],' +
    ".ccup-rawmd-btn[aria-pressed=true]:focus-visible{opacity:1;pointer-events:auto}" +
    ".ccup-rawmd-btn:hover:where(:not([data-ccup-nohover])),.ccup-rawmd-btn[aria-pressed=true]" +
    "{color:var(--app-primary-foreground);border-color:var(--app-secondary-foreground)}" +
    ".ccup-rawmd-btn svg{display:block;width:16px;height:16px}"
  );
}

// rawMdPinBuild's IIFE, minus the marker comment.
function pinJs(chat, sticky) {
  return (
    "(function(){try{" +
    "if(window.__ccupRawMdPin)return;window.__ccupRawMdPin=1;" +
    'var raf=0,st=null,txt="";' +
    `function upd(){raf=0;var cs=document.querySelectorAll(".messagesContainer_${chat}"),css="";` +
    `for(var k=0;k<cs.length;k++){var t=cs[k],hs=t.querySelectorAll(".stickyHeader_${sticky}"),` +
    "top=t.getBoundingClientRect().top+1,lo=0,hi=hs.length-1,i=-1,v=0;" +
    "while(lo<=hi){var m=(lo+hi)>>1;if(hs[m].getBoundingClientRect().top<=top){i=m;lo=m+1}else hi=m-1}" +
    "if(i>=0){var r=hs[i].getBoundingClientRect();if(r.top>=top-3)v=r.height}" +
    'if(t.getAttribute("data-ccup-pin")!==""+k)t.setAttribute("data-ccup-pin",k);' +
    `css+='[data-ccup-pin="'+k+'"] .ccup-rawmd-btn{--ccup-rawmd-top:'+v+'px}'}` +
    'if(!st||!st.isConnected){st=document.createElement("style");' +
    '(document.head||document.documentElement).appendChild(st);txt=""}' +
    "if(css!==txt){txt=css;st.textContent=css}}" +
    "function que(){if(!raf)raf=requestAnimationFrame(upd)}" +
    'document.addEventListener("scroll",que,!0);window.addEventListener("resize",que);' +
    "new MutationObserver(que)" +
    '.observe(document.body,{childList:!0,subtree:!0,attributes:!0,attributeFilter:["class","style"]});' +
    "que()" +
    "}catch(e){}})();"
  );
}

// The spacing knob's line at PARA_MULT, so the first-child reset is under test
// in the form that actually competes with it (both halves !important).
function paraCss(hash, top, bottom) {
  const m = PARA_MULT;
  return (
    `.root_${hash} p{margin-top:calc(${top}em * ${m}) !important;` +
    `margin-bottom:max(0em, calc(${bottom}em * ${m} + (${m} - 1) * (1lh - 1em))) !important}` +
    `.root_${hash}>:first-child{margin-top:0 !important}`
  );
}

// rawMdApplyInline's RAWMD_ICON, so the shots carry the real mark.
const ICON =
  "<svg viewBox='0 0 16 16' fill='none' stroke='currentColor' stroke-width='1.3' " +
  "stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>" +
  "<rect x='1.4' y='3.4' width='13.2' height='9.2' rx='1.8'/>" +
  "<path d='M4.1 10.3V5.9l1.95 2.4 1.95-2.4v4.4'/>" +
  "<path d='M11.4 5.9v4.4'/><path d='M9.9 8.6l1.5 1.7 1.5-1.7'/></svg>";

const PROSE = [
  "<p>Here are the seven calls, each with the principle it rests on and why the read's own text forces it.</p>",
  "<p>Section names refer to <a href='#'>seam-protocol.md</a> throughout.</p>",
].join("");
// A response tall enough to scroll through, so the pinned button has somewhere
// to ride: its top-left corner leaves the view long before its bottom does.
const LONG = Array.from(
  { length: 14 },
  (_, i) =>
    `<p>Paragraph ${i + 1} of a response long enough that its own top scrolls ` +
    `out of view while the rest of it is still being read, which is the whole ` +
    `case the pinned button exists for.</p>`,
).join("");
// The case the left edge exists for: a response that opens with a fence, whose
// own copy button sits at the top right of the very first thing in the block.
const FENCE = [
  "Add a button to read a reply's markdown source",
  "",
  "* new opt-in setting, off by default",
  "* splice a toggle beside the copy button",
].join("\n");
const RAW = [
  "Here are the seven calls, each with the principle it rests on.",
  "",
  "1. **The regime is two directed matches, each read alone.**",
  "   - Principle: the Nutshell says a standing declaration",
  '     "is published by one principal alone".',
  "",
  "| column | meaning |",
  "| ------ | ------- |",
  "| `flow` | the pathway a declaration takes |",
].join("\n");

export async function run(ctx) {
  const dir = liveBundleDir();
  const js = readFileSync(join(dir, "index.js"), "utf8");
  const css = readFileSync(join(dir, "index.css"), "utf8");
  console.log(
    `live bundle: ${dir}${js.includes("/*ccup:rawMd") ? " (rawMd applied)" : ""}`,
  );

  let ok = true;
  const check = (name, cond, detail) => {
    console.log(
      `${cond ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`,
    );
    if (!cond) ok = false;
    return cond;
  };

  // --- live-bundle sites ---------------------------------------------------
  check(
    "the patcher locates the point's sites in the markdown component",
    loadPatcher().rawMdSitesFound(js),
  );
  check("assistant-message testid present", TESTID_RE.test(js));

  // Each key's hash from the module the served stylesheet styles: since
  // 2.1.333 the new look's modules name many of the same keys (ahead of the
  // chat's own for timelineMessage), with their rules in newLook.css alone.
  const hashOf = (re) => {
    const all = [...js.matchAll(new RegExp(re.source, "g"))].map((m) => m[1]);
    const key = re.source.slice(0, re.source.indexOf(":"));
    return all.find((h) => css.includes(`.${key}_${h}`)) ?? all[0];
  };
  const md = css.match(MD_ROOT_RE)?.[1];
  const msg = hashOf(TIMELINE_RE);
  const cont = hashOf(MSGS_RE);
  const mode = hashOf(STICKY_MODE_RE);
  const tool = hashOf(TOOL_RESULT_RE);
  const think = hashOf(THINKING_RE);
  const turn = hashOf(TURN_RE);
  const sticky = hashOf(STICKY_RE);
  const spacer = hashOf(TOP_SPACER_RE);
  const uMsg = hashOf(USER_MSG_RE);
  const uCont = hashOf(USER_CONT_RE);
  const mdMod = js.match(MD_MODULE_RE)?.[1];
  const copyMod = js.match(COPY_MODULE_RE)?.[1];
  const para = css.match(PARA_RE);
  if (
    !check(
      "css-module hashes parse",
      Boolean(
        md &&
        msg &&
        cont &&
        mode &&
        tool &&
        think &&
        turn &&
        sticky &&
        uMsg &&
        uCont &&
        mdMod &&
        copyMod &&
        para,
      ),
      `md=${md} msg=${msg} turn=${turn} sticky=${sticky} tool=${tool} thinking=${think} copy=${copyMod}`,
    )
  ) {
    return false;
  }
  check(
    "markdown root is an inline span natively",
    !/display:/.test(
      (css.match(new RegExp(`\\.root_${md}\\{([^}]*)\\}`)) ?? ["", ""])[1],
    ),
  );
  check(
    "a fence's wrapper and copy button share the markdown module's hash",
    mdMod === md,
    `module=${mdMod} stylesheet=${md}`,
  );
  // Why the button hangs off the left: the right edge of every fence is spoken
  // for. If this ever stops matching, the rail could go back to the right.
  const copyPos = css.match(COPY_POS_RE(md));
  check(
    "a fence's copy button is absolute at its own top right",
    Boolean(copyPos),
    copyPos ? `top:${copyPos[1]}px right:${copyPos[2]}px` : "not at top/right",
  );
  // rawMdRailLeft, recomputed here: the gutter, the thread line's column, and
  // the offset that centers a 26px square on it (keep in sync).
  const tl = css.match(TL_RE);
  const tlAfter = tl && css.match(TL_AFTER_RE(tl[1]));
  const gutter = tl && cssPx(tl[2], "padding-left");
  const threadLeft = tlAfter && cssPx(tlAfter[1], "left");
  const threadW = tlAfter && cssPx(tlAfter[1], "width");
  if (
    !check(
      "the turn's timeline gutter and thread line parse",
      gutter !== undefined &&
        threadLeft !== undefined &&
        threadW !== undefined &&
        gutter > SIZE,
      `padding-left=${gutter} thread left=${threadLeft} width=${threadW}`,
    )
  ) {
    return false;
  }
  const threadMid = threadLeft + threadW / 2;
  const railLeft = threadMid - gutter - SIZE / 2;
  console.log(
    `  rail left: ${railLeft}px (thread mid ${threadMid}px of a ${gutter}px gutter)`,
  );
  check(
    "turn headers are what pins to the top of the chat",
    /position:sticky/.test(
      (css.match(new RegExp(`\\.stickyHeader_${sticky}\\{([^}]*)\\}`)) ?? [
        "",
        "",
      ])[1],
    ),
  );

  // --- serve the live stylesheet plus the point's own line ----------------
  // A live install carrying the point has its own copy of the line, possibly
  // an older form, which would compete with the mirror under test.
  const sheet = `${css.replace(/\n?\/\*ccup:rawMdCss\*\/[^\n]*/g, "")}\n${rawMdCss(railLeft)}`;
  const page = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/index.css">
<style>
:root{--vscode-foreground:#cccccc;--vscode-descriptionForeground:#9d9d9d;
--vscode-sideBar-background:#181818;--vscode-editor-background:#1f1f1f;
--vscode-menu-background:#1f1f1f;--vscode-input-border:#3c3c3c;
--vscode-editor-font-family:"SF Mono",monospace;--vscode-editor-font-size:12px;
--vscode-textCodeBlock-background:#7f7f7f26;--vscode-inputOption-activeBorder:#2488db;
--vscode-sideBarActivityBarTop-border:#2b2b2b;--vscode-chat-font-size:13px;
--vscode-font-family:system-ui;color-scheme:dark}
body{margin:0;padding:0;background:var(--vscode-sideBar-background);
color:var(--vscode-foreground);font-family:var(--vscode-font-family);font-size:13px;line-height:1.5}
/* The panel's own frame: the chat is a flex column, the messages its scroller.
   The width belongs here, not on body: the live sheet gives body flex:1, whose
   flex-basis beats any width of ours. */
#host{display:flex;flex-direction:column;flex:none;width:420px;height:520px}
</style></head><body class="vscode-dark"><div id="host"></div></body></html>`;
  const server = createServer((req, res) => {
    if (req.url.startsWith("/index.css")) {
      res.writeHead(200, { "content-type": "text/css" }).end(sheet);
    } else {
      res.writeHead(200, { "content-type": "text/html" }).end(page);
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;

  try {
    await ctx.navigate(`http://127.0.0.1:${port}/`);
    // Four turns in a real scroller. Turn one holds one .message_ per case:
    // `native` is the shape the bundle renders on its own; `patched` is the
    // same content behind the host div; `counter` puts the button inside the
    // root span instead, which is what the host div exists to avoid. Turn two
    // is the pinning case (a multi-line header, a response taller than the
    // scrollport). Turn three is the folded case the bundle produces for a
    // message sent while Claude is busy: two sticky headers in one turn, the
    // later and taller one taking the top over. Turn four only gives the
    // others something to scroll past.
    const built = await ctx.evaluate(`(() => {
      const md = ${JSON.stringify(md)}, msg = ${JSON.stringify(msg)};
      const cont = ${JSON.stringify(cont)}, mode = ${JSON.stringify(mode)};
      const tool = ${JSON.stringify(tool)}, think = ${JSON.stringify(think)};
      const turn = ${JSON.stringify(turn)}, sticky = ${JSON.stringify(sticky)};
      const uMsg = ${JSON.stringify(uMsg)}, uCont = ${JSON.stringify(uCont)};
      const prose = ${JSON.stringify(PROSE)}, long = ${JSON.stringify(LONG)};
      const raw = ${JSON.stringify(RAW)}, fence = ${JSON.stringify(FENCE)};
      const copyMod = ${JSON.stringify(copyMod)};
      const spacer = ${JSON.stringify(spacer ?? null)};
      const icon = ${JSON.stringify(ICON)};
      const btn = (pressed) =>
        '<button type="button" class="ccup-rawmd-btn"' +
        (pressed ? ' aria-pressed="true"' : ' aria-pressed="false"') +
        '>' + icon + '</button>';
      const root = (inner) => '<span class="root_' + md + '">' + inner + '</span>';
      // The shape ML0 renders: the copy button first, then the <pre>.
      const fenceBlock = (src) =>
        '<div class="codeBlockWrapper_' + md + '">' +
        '<button type="button" class="copyButton_' + copyMod + ' copyButton_' + md +
        '" title="Copy code" aria-label="Copy code to clipboard">' +
        '<svg class="copyIcon_' + copyMod + '" viewBox="0 0 16 16"></svg></button>' +
        '<pre><code>' + src.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</code></pre></div>';
      const resp = (id, inner) =>
        '<div class="message_' + msg + ' timelineMessage_' + msg +
        '" data-testid="assistant-message" data-transcript-message="" id="' + id + '">' +
        inner + '</div>';
      const host = (inner, pressed) =>
        '<div class="ccup-rawmd-host">' + inner +
        '<div class="ccup-rawmd-rail">' + btn(pressed) + '</div></div>';
      const header = (id, text) =>
        '<div class="message_' + msg + ' ' + uCont + ' stickyHeader_' + sticky +
        '" id="' + id + '"><div class="userMessage_' + uMsg + '">' + text + '</div></div>';
      const asTurn = (id, inner) =>
        '<div class="turn_' + turn + '" id="' + id + '">' + inner + '</div>';
      document.getElementById('host').innerHTML =
        '<div class="messagesContainer_' + cont + ' stickyMode_' + mode + '" id="scroller">' +
        (spacer ? '<div class="topSpacer_' + spacer + '"></div>' : '') +
        asTurn('turn-cases',
          header('head-cases', 'One line of prompt.') +
          resp('native', root(prose)) +
          resp('patched', host(root(prose), false)) +
          resp('rawon', host(root('<pre class="ccup-rawmd"><code>' +
            raw.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</code></pre>'), true)) +
          resp('nested', '<div class="toolResult_' + tool + '">' +
            host(root('<p>Tool result text, same component, deeper in the tree.</p>'), false) +
            '</div>') +
          resp('thinking', '<div class="thinkingContent_' + think + '">' +
            host(root('<p>A thinking block, same component.</p>'), false) + '</div>') +
          resp('codelead', host(root(fenceBlock(fence) + prose), false)) +
          resp('counter', '<span class="root_' + md + '">' + btn(false) + prose + '</span>')) +
        asTurn('turn-long',
          header('head-long', 'A prompt long enough to wrap onto several lines, ' +
            'so that the header it pins is plainly taller than a one-liner and ' +
            'no hardcoded offset could have stood in for measuring it.') +
          resp('long', host(root(long), false))) +
        asTurn('turn-fold',
          header('head-fold1', 'A short prompt.') +
          resp('fold-a', host(root(prose), false)) +
          header('head-fold2', 'A follow-up sent while Claude was still working, ' +
            'long enough to wrap onto several lines, folded into the same turn as a ' +
            'second sticky header that takes the top over once it scrolls past.') +
          resp('fold-b', host(root(long), false))) +
        asTurn('turn-open',
          header('head-open', Array.from({ length: 30 }, (_, i) =>
            'Line ' + (i + 1) + ' of a prompt opened with Show more, which the ' +
            'expandedHeader fix unsticks so it scrolls away like content.').join('<br>'))
            .replace('id="head-open"', 'id="head-open" style="position:relative"') +
          resp('open', host(root(long), false))) +
        asTurn('turn-tail',
          header('head-tail', 'A later prompt.') +
          resp('tail', host(root(long), false))) +
        '</div>';
      return true;
    })()`);
    check("replica built", built === true);

    // Mount the spacing knob's line last, so it competes with the stock reset
    // exactly as it does on a patched install.
    await ctx.evaluate(`(() => {
      const s = document.createElement('style');
      s.textContent = ${JSON.stringify(paraCss(md, para[2], para[3]))};
      document.head.appendChild(s);
      return true;
    })()`);

    // The point's own pin line, run for real: it publishes the stuck header's
    // height as --ccup-rawmd-top on the scroller's buttons from here on,
    // through a rule in a style element of its own.
    await ctx.evaluate(pinJs(cont, sticky));
    await ctx.sleep(80);
    const heads = await ctx.evaluate(`(() => {
      const h = (id) => +document.getElementById(id).getBoundingClientRect().height.toFixed(2);
      return { cases: h('head-cases'), long: h('head-long'), fold1: h('head-fold1'), fold2: h('head-fold2') };
    })()`);
    check(
      "the replica's headers differ in height",
      heads.cases > 20 && heads.long > heads.cases && heads.fold2 > heads.fold1,
      JSON.stringify(heads),
    );

    const probe = async () =>
      ctx.evaluate(`(() => {
        const num = (v) => +parseFloat(v).toFixed(2);
        const box = (el) => { const r = el.getBoundingClientRect();
          return { x: num(r.left), y: num(r.top), w: num(r.width), h: num(r.height),
                   right: num(r.right), bottom: num(r.bottom) }; };
        const pad = (el) => num(getComputedStyle(el).paddingTop);
        const MD = ${JSON.stringify(md)};
        const name = (el) => {
          if (!el) return null;
          if (el.closest && el.closest('.ccup-rawmd-btn')) return 'ccup-rawmd-btn';
          if (el.closest && el.closest('.copyButton_' + MD)) return 'copyButton';
          return typeof el.className === 'string' && el.className ? el.className : el.tagName;
        };
        const at = (b) => name(document.elementFromPoint(b.x + b.w / 2, b.y + b.h / 2));
        const read = (id) => {
          const turn = document.getElementById(id);
          const b = turn.querySelector('.ccup-rawmd-btn');
          const s = getComputedStyle(b);
          const hostEl = turn.querySelector('.ccup-rawmd-host');
          const railEl = turn.querySelector('.ccup-rawmd-rail');
          const p = turn.querySelector('p');
          const code = turn.querySelector('pre.ccup-rawmd code');
          const pre = turn.querySelector('pre.ccup-rawmd');
          const q = box(b);
          return {
            display: s.display, opacity: num(s.opacity), pe: s.pointerEvents,
            position: s.position, top: s.top, zIndex: s.zIndex,
            btn: q, turn: box(turn), turnPad: pad(turn),
            host: hostEl ? box(hostEl) : null,
            rail: railEl ? box(railEl) : null,
            railDisplay: railEl ? getComputedStyle(railEl).display : null,
            railPe: railEl ? getComputedStyle(railEl).pointerEvents : null,
            para: p ? { box: box(p), marginTop: getComputedStyle(p).marginTop } : null,
            hit: at(q),
            copy: (() => { const el = turn.querySelector('.copyButton_' + MD);
              if (!el) return null;
              const cb = box(el);
              return { box: cb, opacity: num(getComputedStyle(el).opacity), hit: at(cb) }; })(),
            fence: (() => { const el = turn.querySelector('.codeBlockWrapper_' + MD);
              return el ? box(el) : null; })(),
            // The thread line and the dot are pseudo-elements, so their column
            // is only readable as resolved style, not as a box.
            thread: (() => { const cs = getComputedStyle(turn, '::after');
              return { left: num(cs.left), width: num(cs.width) }; })(),
            dot: (() => { const cs = getComputedStyle(turn, '::before');
              return { left: num(cs.left), width: num(cs.width) }; })(),
            code: code ? { family: getComputedStyle(code).fontFamily,
              size: getComputedStyle(code).fontSize,
              bg: getComputedStyle(code).backgroundColor,
              pad: getComputedStyle(code).padding } : null,
            pre: pre ? { ws: getComputedStyle(pre).whiteSpace,
              scrollW: pre.scrollWidth, clientW: pre.clientWidth } : null,
          };
        };
        const ids = ['native','patched','rawon','nested','thinking','counter','codelead','long','fold-a','fold-b','open','tail'];
        const out = {};
        for (const id of ids) { try { out[id] = read(id); } catch (e) { out[id] = String(e); } }
        out.native = (() => { const t = document.getElementById('native');
          const p = t.querySelector('p');
          return { turn: box(t), turnPad: pad(t),
                   para: { box: box(p), marginTop: getComputedStyle(p).marginTop },
                   rootW: num(t.querySelector('span').getBoundingClientRect().width) }; })();
        const sc = document.getElementById('scroller');
        out.scroller = { ...box(sc), scrollTop: num(sc.scrollTop),
                         scrollH: sc.scrollHeight, clientH: sc.clientHeight };
        out.headLong = box(document.getElementById('head-long'));
        out.headFold1 = box(document.getElementById('head-fold1'));
        out.headFold2 = box(document.getElementById('head-fold2'));
        out.headOpen = box(document.getElementById('head-open'));
        const pb = sc.querySelector('.ccup-rawmd-btn');
        out.pinned = pb ? parseFloat(getComputedStyle(pb).getPropertyValue('--ccup-rawmd-top')) || 0 : -1;
        out.pinSheets = [...document.querySelectorAll('style')].filter((x) => x.textContent.includes('--ccup-rawmd-top:')).length;
        out.scrollerVar = getComputedStyle(sc).getPropertyValue('--ccup-rawmd-top');
        return out;
      })()`);

    // What sits under one point, named the way probe() names its own hits.
    const hitAt = (x, y) =>
      ctx.evaluate(`(() => {
        const el = document.elementFromPoint(${x}, ${y});
        if (!el) return null;
        if (el.closest && el.closest('.ccup-rawmd-btn')) return 'ccup-rawmd-btn';
        if (el.classList && el.classList.contains('ccup-rawmd-host')) return 'ccup-rawmd-host';
        return typeof el.className === 'string' && el.className ? el.className : el.tagName;
      })()`);
    // The id of the response row a point falls in, if any.
    const rowAt = (x, y) =>
      ctx.evaluate(`(() => {
        const el = document.elementFromPoint(${x}, ${y});
        const row = el && el.closest('[data-testid="assistant-message"]');
        return row ? row.id : null;
      })()`);
    // Move the pointer and let the .15s fade settle before reading.
    const hoverAt = async (x, y) => {
      await ctx.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x,
        y,
        buttons: 0,
      });
      await ctx.sleep(250);
      return probe();
    };

    let r = await probe();
    check(
      "the pin line writes one rule, never a variable on the scroller",
      r.pinSheets === 1 && r.scrollerVar === "",
      `rules=${r.pinSheets} scroller var="${r.scrollerVar}"`,
    );
    check(
      "nothing stuck at the very start reads 0",
      r.pinned === 0 && r.scroller.scrollTop === 0,
      `var=${r.pinned} scrollTop=${r.scroller.scrollTop}`,
    );
    // --- scope: only a response's own text block gets a rail --------------
    check(
      "response rail is laid out",
      r.patched.railDisplay === "block",
      r.patched.railDisplay,
    );
    check(
      "tool-result text gets no rail",
      r.nested.railDisplay === "none",
      r.nested.railDisplay,
    );
    check(
      "thinking block gets no rail",
      r.thinking.railDisplay === "none",
      r.thinking.railDisplay,
    );
    check(
      "button is invisible at rest",
      r.patched.opacity === 0 && r.patched.pe === "none",
      `opacity=${r.patched.opacity} pointer-events=${r.patched.pe}`,
    );
    check(
      "nothing under the resting button intercepts the pointer",
      r.patched.hit !== "ccup-rawmd-btn",
      r.patched.hit,
    );
    check(
      "the rail itself never takes the pointer",
      r.patched.railPe === "none",
      r.patched.railPe,
    );

    // --- geometry ----------------------------------------------------------
    check(
      "host stretches to the response's full width",
      Math.abs(r.patched.host.w - r.native.rootW) < 1.5 ||
        r.patched.host.w >= r.native.rootW,
      `host=${r.patched.host.w} native root=${r.native.rootW}`,
    );
    check(
      "rail hangs in the turn's timeline gutter",
      Math.abs(r.patched.rail.x - (r.patched.host.x + railLeft)) < 0.6 &&
        Math.abs(r.patched.rail.h - r.patched.host.h) < 0.6 &&
        r.patched.rail.w === SIZE,
      `rail=${JSON.stringify(r.patched.rail)} host h=${r.patched.host.h}`,
    );
    check(
      "button matches the jump pair's square",
      r.patched.btn.w === SIZE && r.patched.btn.h === SIZE,
      `${r.patched.btn.w}x${r.patched.btn.h}`,
    );
    check(
      "button sits level with the block's top while that is in view",
      Math.abs(r.patched.btn.x - (r.patched.host.x + railLeft)) < 0.6 &&
        Math.abs(r.patched.btn.y - r.patched.host.y) < 0.6,
      `btn left=${r.patched.btn.x}/${r.patched.host.x + railLeft} ` +
        `top=${r.patched.btn.y}/${r.patched.host.y}`,
    );
    // The point of the offset: the button's own middle on the line the turn
    // draws through its dots, measured off the pseudo-elements themselves.
    const mid = (m) => m.turn.x + m.thread.left + m.thread.width / 2;
    check(
      "button centers on the turn's thread line",
      Math.abs(r.patched.btn.x + r.patched.btn.w / 2 - mid(r.patched)) < 0.6,
      `btn mid=${r.patched.btn.x + r.patched.btn.w / 2} thread mid=${mid(r.patched)}`,
    );
    check(
      "the message dot shares that column",
      Math.abs(
        r.patched.dot.left +
          r.patched.dot.width / 2 -
          (r.patched.thread.left + r.patched.thread.width / 2),
      ) < 0.6,
      `dot=${r.patched.dot.left}+${r.patched.dot.width} thread=${r.patched.thread.left}+${r.patched.thread.width}`,
    );
    check(
      "button clears the response's content column entirely",
      r.patched.btn.right <= r.patched.host.x + 0.5,
      `btn right=${r.patched.btn.right} content left=${r.patched.host.x}`,
    );
    check(
      "the chat's own padding leaves the gutter square unclipped",
      r.patched.btn.x >= r.scroller.x - 0.5 &&
        r.patched.btn.y >= r.patched.turn.y - 0.5,
      `btn left=${r.patched.btn.x} chat left=${r.scroller.x}`,
    );
    check(
      "button is pinned in the header's own paint layer",
      r.patched.position === "sticky" && r.patched.zIndex === "2",
      `position=${r.patched.position} z-index=${r.patched.zIndex}`,
    );

    // --- the host div and the rail are layout-inert ------------------------
    // Against each turn's CONTENT box: only the first .message_ in a container
    // zeroes --message-padding-top, and the replica stacks several turns.
    const inTurn = (m) => ({
      x: m.para.box.x - m.turn.x,
      y: m.para.box.y - m.turn.y - m.turnPad,
    });
    const dx = inTurn(r.patched).x - inTurn(r.native).x;
    const dy = inTurn(r.patched).y - inTurn(r.native).y;
    check(
      "first paragraph keeps its native offset in the turn",
      Math.abs(dx) < 0.6 && Math.abs(dy) < 0.6,
      `dx=${dx} dy=${dy}`,
    );
    check(
      "first paragraph keeps its native box",
      Math.abs(r.patched.para.box.w - r.native.para.box.w) < 0.6 &&
        Math.abs(r.patched.para.box.h - r.native.para.box.h) < 0.6,
      `w ${r.patched.para.box.w}/${r.native.para.box.w} h ${r.patched.para.box.h}/${r.native.para.box.h}`,
    );
    check(
      "first-child margin reset still reaches the paragraph",
      r.patched.para.marginTop === "0px" && r.native.para.marginTop === "0px",
      `patched=${r.patched.para.marginTop} native=${r.native.para.marginTop}`,
    );
    // Why the host exists: inside the root span the button would take the
    // :first-child reset for itself and the paragraph would gain the scaled
    // margin back (3x the native .1em here).
    check(
      "a button inside the root span would break that reset",
      r.counter.para.marginTop !== "0px",
      `counter=${r.counter.para.marginTop}`,
    );

    // --- hover -------------------------------------------------------------
    const c = { x: r.patched.host.x + 40, y: r.patched.host.y + 8 };
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: c.x,
      y: c.y,
      buttons: 0,
    });
    await ctx.sleep(250);
    r = await probe();
    check(
      "hovering the response lights the button",
      r.patched.opacity === 1 && r.patched.pe === "auto",
      `opacity=${r.patched.opacity} pointer-events=${r.patched.pe}`,
    );
    check(
      "the lit button is clickable",
      r.patched.hit === "ccup-rawmd-btn",
      r.patched.hit,
    );
    check(
      "hovering one response leaves the others dark",
      r.nested.opacity === 0 || r.nested.railDisplay === "none",
      `nested opacity=${r.nested.opacity}`,
    );
    await ctx.shot("hover");

    // --- the approach: a hover band at the row's height -------------------
    // The button hangs in the gutter, outside the host it belongs to. Keyed on
    // that host, the reveal died in the few px between the two: dropping the
    // hover takes the button's own pointer-events with it, so it faded and
    // could not be re-hovered on the way in, and only a sweep fast enough to
    // land in one mousemove reached it. Each step below is a pointer position,
    // read after the .15s fade would have run.
    const midX = mid(r.patched);
    r = await hoverAt(r.patched.host.x - 2, r.patched.btn.y + SIZE / 2);
    check(
      "the gap between the text column and the rail keeps it lit",
      r.patched.opacity === 1 && r.patched.pe === "auto",
      `opacity=${r.patched.opacity} pointer-events=${r.patched.pe}`,
    );
    r = await hoverAt(midX, r.patched.btn.y + SIZE / 2);
    check(
      "the button itself stays lit and takes the pointer",
      r.patched.opacity === 1 && r.patched.hit === "ccup-rawmd-btn",
      `opacity=${r.patched.opacity} hit=${r.patched.hit}`,
    );
    // Cold approach: off the response entirely, then straight down the thread
    // line well below the button, the move that used to raise nothing at all.
    r = await hoverAt(5, 5);
    check(
      "leaving the row puts the button away",
      r.patched.opacity === 0 && r.patched.pe === "none",
      `opacity=${r.patched.opacity} pointer-events=${r.patched.pe}`,
    );
    // Halfway between the button's bottom edge and the host's, read off the
    // block's own boxes: the block's height follows the stylesheet's text size
    // and paragraph spacing, and a fixed offset that stays inside it at a large
    // chat font lands in the next response at the native 13px, right on that
    // raw-mode response's own button.
    const below = (r.patched.btn.bottom + r.patched.host.bottom) / 2;
    check(
      "the probe point is on this response's thread line, below the button",
      below - r.patched.btn.bottom >= SIZE &&
        (await rowAt(midX, below)) === "patched",
      `y=${below} btn bottom=${r.patched.btn.bottom} host bottom=${r.patched.host.bottom}`,
    );
    r = await hoverAt(midX, below);
    check(
      "the thread line well below the button raises it",
      r.patched.opacity === 1 && r.patched.pe === "auto",
      `opacity=${r.patched.opacity} pointer-events=${r.patched.pe}`,
    );
    check(
      "and the square is then the element under the pointer",
      (await hitAt(midX, r.patched.btn.y + SIZE / 2)) === "ccup-rawmd-btn",
    );
    // The band is the row's full width, so the ragged space past the lines
    // raises it too, and it stays one row's own business.
    r = await hoverAt(r.patched.turn.right - 4, r.patched.host.y + 20);
    check(
      "the space past the response's lines raises it too",
      r.patched.opacity === 1,
      `opacity=${r.patched.opacity}`,
    );
    check(
      "one row's band leaves the other responses alone",
      r.rawon.opacity === DIM && r.nested.railDisplay === "none",
      `rawon=${r.rawon.opacity} nested rail=${r.nested.railDisplay}`,
    );

    // --- clearance: a response that opens with a fence --------------------
    // Bring it into view clear of the turn header stuck at the top, so the
    // button rests at the host's own top-left corner: the fence is the block's
    // first child, so its copy button then sits in the very same band, which
    // is the case the right edge could not serve.
    await ctx.evaluate(`(() => {
      const sc = document.getElementById('scroller');
      const host = document.querySelector('#codelead .ccup-rawmd-host');
      sc.scrollTop += host.getBoundingClientRect().top - sc.getBoundingClientRect().top - 120;
      return true;
    })()`);
    await ctx.sleep(120);
    r = await probe();
    // Hover the fence itself, low and centered, so both buttons are lit and
    // the pointer is over neither of them.
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: r.codelead.fence.x + r.codelead.fence.w / 2,
      y: r.codelead.fence.bottom - 6,
      buttons: 0,
    });
    await ctx.sleep(250);
    r = await probe();
    const cl = r.codelead;
    check(
      "the fence's copy button sits at its own top right",
      Math.abs(cl.copy.box.right - (cl.fence.right - 4)) < 1.5 &&
        Math.abs(cl.copy.box.y - (cl.fence.y + 4)) < 1.5,
      `copy=${JSON.stringify(cl.copy.box)} fence=${JSON.stringify(cl.fence)}`,
    );
    check(
      "hovering the fence lights both buttons",
      cl.opacity === 1 && cl.copy.opacity === 1,
      `ours=${cl.opacity} copy=${cl.copy.opacity}`,
    );
    check(
      "the button rests level with the fence's own top",
      Math.abs(cl.btn.x - (cl.host.x + railLeft)) < 0.6 &&
        Math.abs(cl.btn.y - cl.host.y) < 0.6,
      `btn=${cl.btn.x},${cl.btn.y} want=${cl.host.x + railLeft},${cl.host.y}`,
    );
    check(
      "our button clears the copy button's square",
      cl.btn.right <= cl.copy.box.x + 0.5,
      `ours right=${cl.btn.right} copy left=${cl.copy.box.x}`,
    );
    check(
      "the fence's copy button stays clickable",
      cl.copy.hit === "copyButton",
      cl.copy.hit,
    );
    check(
      "our own button is clickable over the fence",
      cl.hit === "ccup-rawmd-btn",
      cl.hit,
    );
    // Why the rail is on the left: at the response's right edge the same
    // button would have sat on top of that copy button and taken its click.
    check(
      "a right-edge button would have covered the copy button",
      cl.host.right - SIZE < cl.copy.box.right &&
        cl.copy.box.x < cl.host.right &&
        cl.btn.y < cl.copy.box.bottom &&
        cl.copy.box.y < cl.btn.bottom,
      `right-edge slot x=[${cl.host.right - SIZE},${cl.host.right}] ` +
        `y=[${cl.btn.y},${cl.btn.bottom}] ` +
        `copy x=[${cl.copy.box.x},${cl.copy.box.right}] ` +
        `y=[${cl.copy.box.y},${cl.copy.box.bottom}]`,
    );
    await ctx.shot("fence");

    // --- pinning: scroll into the long response ---------------------------
    // Deep enough that the long block's own top-left corner is well above the
    // scrollport, with its bottom still far below it.
    const midway = await ctx.evaluate(`(() => {
      const sc = document.getElementById('scroller');
      const host = document.querySelector('#long .ccup-rawmd-host');
      sc.scrollTop += host.getBoundingClientRect().top - sc.getBoundingClientRect().top + 200;
      return +sc.scrollTop.toFixed(2);
    })()`);
    // Keep the pointer inside the long response so the button stays lit.
    r = await probe();
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: r.long.host.x + 40,
      y: r.scroller.y + r.scroller.clientH / 2,
      buttons: 0,
    });
    await ctx.sleep(250);
    r = await probe();
    const wantTop = r.scroller.y + heads.long + GAP;
    check(
      "the long response's own top is above the scrollport",
      r.long.host.y < r.scroller.y - 100,
      `host top=${r.long.host.y} scrollport top=${r.scroller.y} scrollTop=${midway}`,
    );
    check(
      "the pin line publishes the stuck header's height",
      Math.abs(r.pinned - heads.long) < 0.6,
      `var=${r.pinned} header=${heads.long}`,
    );
    check(
      "button pins under the header stuck to the top of the chat",
      Math.abs(r.long.btn.y - wantTop) < 1,
      `btn top=${r.long.btn.y} want=${wantTop} (header=${heads.long} + gap=${GAP})`,
    );
    check(
      "the gap is measured off the pinned header, not guessed",
      Math.abs(r.long.btn.y - r.headLong.bottom - GAP) < 1,
      `btn top=${r.long.btn.y} header bottom=${r.headLong.bottom}`,
    );
    check(
      "the pinned button keeps the gutter column",
      Math.abs(r.long.btn.x - (r.long.host.x + railLeft)) < 0.6 &&
        Math.abs(r.long.btn.x + r.long.btn.w / 2 - mid(r.long)) < 0.6,
      `btn left=${r.long.btn.x} want=${r.long.host.x + railLeft}`,
    );
    check(
      "the pinned button is on top, not behind the header",
      r.long.hit === "ccup-rawmd-btn",
      r.long.hit,
    );
    check(
      "earlier responses' buttons stay with their own blocks",
      r.patched.btn.bottom < r.scroller.y + 1,
      `patched btn bottom=${r.patched.btn.bottom} scrollport top=${r.scroller.y}`,
    );
    await ctx.shot("pinned");

    // Past the end of the long response: the button rode to the block's bottom
    // and left with it.
    await ctx.evaluate(`(() => {
      const sc = document.getElementById('scroller');
      const host = document.querySelector('#long .ccup-rawmd-host');
      sc.scrollTop += host.getBoundingClientRect().bottom - sc.getBoundingClientRect().top + 40;
      return true;
    })()`);
    await ctx.sleep(120);
    r = await probe();
    check(
      "the button leaves with its own block",
      r.long.btn.bottom <= r.scroller.y + 1,
      `btn bottom=${r.long.btn.bottom} scrollport top=${r.scroller.y}`,
    );
    check(
      "the next turn's own button pins under its own header",
      r["fold-a"].btn.y >= r.scroller.y - 0.5,
      `fold-a btn top=${r["fold-a"].btn.y} scrollport top=${r.scroller.y}`,
    );

    // --- the folded case: a second, taller header in the same turn ---------
    // Scroll into the second response of the folded turn: its own top is above
    // the scrollport, the folded header is the one stuck to the top, and the
    // turn's first header is under it in the pile.
    await ctx.evaluate(`(() => {
      const sc = document.getElementById('scroller');
      const host = document.querySelector('#fold-b .ccup-rawmd-host');
      sc.scrollTop += host.getBoundingClientRect().top - sc.getBoundingClientRect().top + 200;
      return true;
    })()`);
    await ctx.sleep(120);
    r = await probe();
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: r["fold-b"].host.x + 40,
      y: r.scroller.y + r.scroller.clientH / 2,
      buttons: 0,
    });
    await ctx.sleep(250);
    r = await probe();
    check(
      "folded case: both headers of the turn are stuck at the top",
      Math.abs(r.headFold1.y - r.scroller.y) < 1 &&
        Math.abs(r.headFold2.y - r.scroller.y) < 1,
      `first=${r.headFold1.y} folded=${r.headFold2.y} scrollport=${r.scroller.y}`,
    );
    check(
      "folded case: the pin line picks the later, taller header",
      Math.abs(r.pinned - heads.fold2) < 0.6,
      `var=${r.pinned} first=${heads.fold1} folded=${heads.fold2}`,
    );
    check(
      "folded case: the button clears the folded header, not the first",
      Math.abs(r["fold-b"].btn.y - r.headFold2.bottom - GAP) < 1 &&
        r["fold-b"].btn.y > r.headFold1.bottom + GAP + 1,
      `btn top=${r["fold-b"].btn.y} folded bottom=${r.headFold2.bottom} first bottom=${r.headFold1.bottom}`,
    );
    check(
      "folded case: the pinned button is on top and clickable",
      r["fold-b"].hit === "ccup-rawmd-btn",
      r["fold-b"].hit,
    );
    await ctx.shot("folded");

    // --- an unstuck header (the expandedHeader fix's expanded prompt) ------
    // It scrolls clean past like content, so inside its response nothing is
    // stuck to the top and the button pins to the scrollport top itself.
    await ctx.evaluate(`(() => {
      const sc = document.getElementById('scroller');
      const host = document.querySelector('#open .ccup-rawmd-host');
      sc.scrollTop += host.getBoundingClientRect().top - sc.getBoundingClientRect().top + 200;
      return true;
    })()`);
    await ctx.sleep(120);
    r = await probe();
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: r.open.host.x + 40,
      y: r.scroller.y + r.scroller.clientH / 2,
      buttons: 0,
    });
    await ctx.sleep(250);
    r = await probe();
    check(
      "unstuck case: the tall header has scrolled clean past",
      r.headOpen.bottom < r.scroller.y && r.headOpen.h > r.scroller.clientH / 2,
      `head bottom=${r.headOpen.bottom} h=${r.headOpen.h} chat top=${r.scroller.y}`,
    );
    check(
      "unstuck case: the pin line reads nothing stuck",
      r.pinned === 0,
      `var=${r.pinned}`,
    );
    check(
      "unstuck case: the button pins to the scrollport top",
      Math.abs(r.open.btn.y - r.scroller.y - GAP) < 1,
      `btn top=${r.open.btn.y} chat top=${r.scroller.y}`,
    );

    // --- raw mode ----------------------------------------------------------
    await ctx.evaluate(
      `(() => { document.getElementById('scroller').scrollTop = 0; return true })()`,
    );
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: 5,
      y: 5,
      buttons: 0,
    });
    await ctx.sleep(250);
    r = await probe();
    check(
      "a response in raw mode keeps its button visible but translucent",
      r.rawon.opacity === DIM,
      `opacity=${r.rawon.opacity} want=${DIM}`,
    );
    check(
      "the translucent button is still the one taking clicks",
      r.rawon.pe === "auto" && r.rawon.hit === "ccup-rawmd-btn",
      `pointer-events=${r.rawon.pe} hit=${r.rawon.hit}`,
    );
    check(
      "raw block is monospace",
      /mono|SF Mono/i.test(r.rawon.code.family),
      r.rawon.code.family,
    );
    check(
      "raw block carries no code-block chrome",
      r.rawon.code.bg === "rgba(0, 0, 0, 0)" && r.rawon.code.pad === "0px",
      `bg=${r.rawon.code.bg} padding=${r.rawon.code.pad}`,
    );
    check(
      "raw block preserves whitespace and wraps",
      r.rawon.pre.ws === "pre-wrap" &&
        r.rawon.pre.scrollW <= r.rawon.pre.clientW + 1,
      `white-space=${r.rawon.pre.ws} scrollW=${r.rawon.pre.scrollW} clientW=${r.rawon.pre.clientW}`,
    );
    check(
      "raw block follows the chat's code size",
      r.rawon.code.size !== "0px" && parseFloat(r.rawon.code.size) > 6,
      r.rawon.code.size,
    );
    await ctx.shot("raw");

    // Hovering the response it belongs to takes the ghost solid again, so the
    // toggle back to rendered is never a click at 40% of a button.
    await ctx.cdp("Input.dispatchMouseEvent", {
      type: "mouseMoved",
      x: r.rawon.host.x + 60,
      y: r.rawon.btn.y + SIZE / 2,
      buttons: 0,
    });
    await ctx.sleep(250);
    r = await probe();
    check(
      "hovering a raw response takes its button solid",
      r.rawon.opacity === 1,
      `opacity=${r.rawon.opacity}`,
    );
    await ctx.shot("raw-hover");

    console.log(ok ? "\nall green" : "\nFAILURES above");
    return ok;
  } finally {
    server.close();
  }
}
