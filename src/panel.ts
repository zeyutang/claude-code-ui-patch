import * as vscode from "vscode";
import {
  APPLY_COMMAND,
  Patcher,
  Snapshot,
  Knob,
  Look,
  LookView,
  PreviewModel,
  SECTION_ORDER,
  HIDDEN_KNOBS,
  knobStanding,
  FAULTS,
} from "./patcher";

// A webview panel that serves as the detailed control surface (opened by
// clicking the status-bar item). The hover tooltip is a compact read-only
// summary; this panel adds per-knob ▼/▲ adjust, Restore Last Applied / Factory
// Reset, and per-knob sync-state dots. Communication uses postMessage.
//
// On a Claude Code with a second look (2.1.333 on) each look's set has a tab of
// its own, with its rows, its actions and its live preview, and a control that
// has Claude Code show that look (its claudeCode.newLook setting). The tab on
// screen is the webview's own state: picking a tab shows a set and switches
// nothing.
//
// Snappiness: clicking an arrow updates the px display in the webview
// immediately (optimistically) and posts the absolute target value. The full
// HTML is rebuilt only when the panel's structure changes (version, which knobs
// exist); ordinary value/dot/status updates are pushed as lightweight "sync"
// messages that patch the DOM in place, so nothing reloads on each click.
export class PatchPanel {
  private static current: PatchPanel | undefined;
  private readonly panel: vscode.WebviewPanel;
  private readonly sub: vscode.Disposable;
  private shape = ""; // signature of the last full render's structure

  private constructor(
    private readonly patcher: Patcher,
    extensionUri: vscode.Uri,
  ) {
    this.panel = vscode.window.createWebviewPanel(
      "claudeCodeUiPatch.panel",
      "Claude Code UI Patch",
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        localResourceRoots: [],
        retainContextWhenHidden: true,
      },
    );
    // The workbench draws the tab icon, so localResourceRoots does not gate it.
    this.panel.iconPath = vscode.Uri.joinPath(extensionUri, "tab-icon.png");
    this.sub = vscode.Disposable.from(
      patcher.onDidChange(() => this.update()),
      this.panel.onDidDispose(() => {
        PatchPanel.current = undefined;
        this.sub.dispose();
      }),
      this.panel.webview.onDidReceiveMessage((m) => this.onMessage(m)),
    );
    this.update();
  }

  static show(patcher: Patcher, extensionUri: vscode.Uri): void {
    if (PatchPanel.current) {
      PatchPanel.current.panel.reveal();
      return;
    }
    PatchPanel.current = new PatchPanel(patcher, extensionUri);
  }

  // Full re-render on a structural change; otherwise patch the DOM in place.
  private update(): void {
    const snap = this.patcher.snapshot();
    const shape = shapeOf(snap);
    if (shape !== this.shape) {
      this.shape = shape;
      this.panel.webview.html = this.html(snap);
    } else if (snap) {
      this.sync(snap);
    }
  }

  // Push current state without re-rendering.
  private sync(snap: Snapshot | undefined = this.patcher.snapshot()): void {
    if (!snap) return;
    void this.panel.webview.postMessage({
      type: "sync",
      ...syncPayload(snap),
    });
  }

  // Close before a restart that would orphan this panel: the workbench leaves a
  // live webview editor in place when the extension host goes away, so the tab
  // would sit there frozen with nothing behind it.
  static closeIfOpen(): void {
    PatchPanel.current?.panel.dispose();
  }

  private async onMessage(msg: {
    command: string;
    target?: string;
    value?: number;
    on?: boolean;
    key?: string;
    look?: string;
  }): Promise<void> {
    const look: Look = msg.look === "new" ? "new" : "old";
    switch (msg.command) {
      case "set":
        if (msg.target !== undefined && msg.value !== undefined)
          await this.patcher.setSize(msg.target, msg.value, look);
        break;
      case "nativeSet":
        if (msg.target !== undefined && msg.value !== undefined)
          await this.patcher.setNative(msg.target, msg.value);
        break;
      case "toggleSet":
        if (msg.target !== undefined && msg.on !== undefined)
          await this.patcher.setToggle(msg.target, msg.on, look);
        break;
      case "discard":
        await this.patcher.discard(look);
        break;
      case "restore":
        await this.patcher.restore(look);
        break;
      case "useLook":
        await this.patcher.useLook(look);
        break;
      case "reload":
        void vscode.commands.executeCommand(APPLY_COMMAND);
        break;
      case "retry":
        this.patcher.reapply();
        break;
      case "ready":
        // The webview came up (first paint, or a Refresh Webviews pass rebuilt
        // it from the HTML we last set, which drops every in-place sync since).
        this.sync();
        break;
      case "openSettings":
        void vscode.commands.executeCommand(
          "workbench.action.openSettings",
          msg.key ?? "claudeCodeUiPatch",
        );
        break;
    }
  }

  // --- HTML generation ---

  private knobHtml(k: Knob): string {
    const { cls: dotClass, title: dotTitle } = dotInfo(k);
    const dot = `<span class="dot-slot"><span class="dot ${dotClass}" title="${dotTitle}">●</span></span>`;
    if (k.kind === "toggle") {
      // A version that ships the feature leaves the setting with nothing to
      // switch, so the row reports "Native" instead of an On/Off control that
      // would look live and do nothing. No data-cmd makes it inert to the click
      // handler, and the class deliberately is not .btn-toggle, which is the
      // selector the sync handler uses to write On/Off back into a row.
      const control =
        k.state === "native"
          ? `<span class="btn-native" title="This Claude Code version does it itself in this look, so the setting no longer applies">Native</span>`
          : `<button class="btn-toggle ${k.on ? "on" : "off"}" data-cmd="toggle" role="switch" aria-checked="${k.on}">${k.on ? "On" : "Off"}</button>`;
      return `      <div class="knob" data-id="${k.id}" data-kind="toggle">
        ${dot}
        <span class="label">${k.label}</span>
        <span class="controls">${control}</span>
      </div>`;
    }
    const cmd = k.native ? "nativeAdjust" : "adjust";
    // Range and unit ride on the row, the step on each arrow's delta, so one
    // handler adjusts a px size and a bare font-weight alike.
    return `      <div class="knob" data-id="${k.id}" data-min="${k.min}" data-max="${k.max}" data-unit="${k.unit}">
        ${dot}
        <span class="label">${k.label}</span>
        <span class="controls">
          <button class="btn-sm" data-cmd="${cmd}" data-delta="${-k.step}"><b>&#9660;</b></button>
          <span class="px">${k.px}${k.unit}</span>
          <button class="btn-sm" data-cmd="${cmd}" data-delta="${k.step}"><b>&#9650;</b></button>
        </span>
      </div>`;
  }

  // The size a look's em knobs count in (1em), chat.fontSize, on a line of
  // its own: a box to type a size into, which sets it on Enter or on leaving
  // the box (Escape puts the size back), and no arrows, since every em knob
  // moves with it. The box is a label of its input, so a click anywhere in it
  // puts the caret there.
  private baseHtml(k: Knob): string {
    const { cls: dotClass, title: dotTitle } = dotInfo(k);
    const id = `em-base-${k.look}`;
    return `      <div class="knob em-base" data-id="${k.id}" data-min="${k.min}" data-max="${k.max}" data-unit="${k.unit}">
        <span class="dot-slot"><span class="dot ${dotClass}" title="${dotTitle}">●</span></span>
        <label class="label" for="${id}"><b>1em</b> = <code>chat.fontSize</code></label>
        <span class="controls"><label class="em-field" for="${id}"><input id="${id}" class="em-box" type="text" inputmode="decimal" spellcheck="false" autocomplete="off" value="${k.px}" data-value="${k.px}" title="Type a size and press Enter"><span class="em-unit">${k.unit}</span></label></span>
      </div>`;
  }

  // The always-applied fixes of a look have no setting and so no row: a note
  // names those that fail in its chat, above its rows, where it says why the
  // status bar item can be red over rows that are all in effect, and another
  // those this Claude Code version has no place for, under them.
  private fixesNote(says: string): string {
    return `      <div class="fixes-note"><span class="dot-slot"><span class="dot dot-lost">●</span></span><span>${says}</span></div>\n`;
  }
  private faultyFixesHtml(view: LookView): string {
    const fixes = view.faultyFixes.map(([name, what]) => `${name} (${what})`);
    return fixes.length
      ? this.fixesNote(
          `Always-applied fixes that don't work as they should in the chat: ${fixes.join(", ")}. They have no setting, so the status bar item can be red with every dot below green.`,
        )
      : "";
  }
  private lostFixesHtml(view: LookView): string {
    return view.lostFixes.length
      ? this.fixesNote(
          `Always-applied fixes unavailable on this Claude Code version: ${view.lostFixes.join(", ")}`,
        )
      : "";
  }

  // One look's rows, by section, with a divider between sections (above every
  // group after the first), not under each title, so section headings read as
  // headings, not underlines. Each section's rows get their own box, so the row
  // stripes restart under every heading. A section's 1em line comes first,
  // outside the stripes.
  private sectionsHtml(view: LookView): string {
    const groups = SECTION_ORDER.map((sec) => {
      const knobs = view.knobs.filter(
        (k) => k.section === sec && !HIDDEN_KNOBS.has(k.id),
      );
      return {
        sec,
        base: knobs.filter((k) => k.base),
        knobs: knobs.filter((k) => !k.base),
      };
    }).filter((g) => g.knobs.length || g.base.length);
    return groups
      .map(
        (g, i) =>
          `${i > 0 ? '    <hr class="divider">\n' : ""}    <h2>${g.sec}</h2>\n${g.base
            .map((k) => `${this.baseHtml(k)}\n`)
            .join("")}    <div class="knob-group">\n${g.knobs
            .map((k) => this.knobHtml(k))
            .join("\n")}\n    </div>`,
      )
      .join("\n");
  }

  private html(snap: Snapshot | undefined): string {
    const nonce = getNonce();
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${this.panel.webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">`;
    if (!snap || !snap.available) {
      return `<!DOCTYPE html><html><head><meta charset="UTF-8">
${csp}
<style>${baseCss}</style></head><body>
<p>Claude Code extension not detected.</p></body></html>`;
    }

    const views: LookView[] = snap.looks.new
      ? [snap.looks.old, snap.looks.new]
      : [snap.looks.old];
    // Each look's controls: the look line, its rows, its actions. Without a
    // second look there is one pane and no tabs.
    const panes = views
      .map(
        (v) => `      <div class="look-pane" data-look="${v.look}">
${snap.looks.new ? `      <div class="look-line" data-look="${v.look}">${lookLine(snap, v)}</div>\n      <hr class="divider">\n` : ""}${this.faultyFixesHtml(v)}${this.sectionsHtml(v)}
${this.lostFixesHtml(v)}      <hr class="divider">
      <div class="actions">
        <button class="btn btn-green${v.needsReload ? "" : " quiet"}" data-cmd="discard" title="Revert this look's settings to the values the running Claude Code UI is currently showing">Restore Last Applied</button>
        <button class="btn btn-red" data-cmd="restore" title="Reset this look's settings to Claude Code's native values">Factory Reset</button>
      </div>
      </div>`,
      )
      .join("\n");
    const tabs = snap.looks.new
      ? `      <div class="tabs" role="tablist">
        <button class="tab" role="tab" data-tab="old">Old look</button>
        <button class="tab" role="tab" data-tab="new">New look</button>
      </div>\n`
      : "";
    // The live preview mirrors each look's chat (and the old look's plan)
    // surface, the one of the tab on screen.
    const previews = views
      .map((v) => {
        const has = (sec: string) =>
          v.knobs.some((k) => k.section === sec && !HIDDEN_KNOBS.has(k.id));
        const inner =
          v.look === "new"
            ? previewNewHtml()
            : previewHtml(
                has("Chat Panel or Tab"),
                has("Plan Mode Markdown Preview"),
              );
        return inner
          ? `    <div class="col col-preview look-pane" data-look="${v.look}">\n${inner}    </div>\n`
          : "";
      })
      .join("");
    // Embed the initial values so the first paint is styled before any sync
    // arrives. Escape "<" so a font family can never close the <script>.
    const initialPreview = JSON.stringify({
      old: snap.looks.old.preview,
      new: snap.looks.new?.preview,
    }).replace(/</g, "\\u003c");
    // The tab first shown: the look Claude Code shows by its setting, the old
    // one while Claude Code decides.
    const firstTab: Look = snap.lookChoice === "new" ? "new" : "old";

    return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8">
${csp}
<style>${baseCss}</style>
</head>
<body data-tab="${firstTab}">
  <div class="layout">
    <div class="col col-controls">
      <h1>Claude Code UI Patch</h1>
      <div class="spacer"></div>
      <div class="version-line">Patching: <span class="version-value">Claude Code v${snap.version}</span></div>
      <div class="header-status">${statusInner(snap)}</div>
      <hr class="divider">
${tabs}${panes}
      <a class="link" data-cmd="openSettings">&#9881; Open Settings</a>
    </div>
${previews}  </div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const pending = {}; // look:id -> last optimistic value we sent (ignore stale echoes until it matches)
    const pendingToggle = {}; // look:id -> last optimistic on/off we sent
    function fmt(n) { return String(Math.round(n * 100) / 100); }
    function setToggleBtn(btn, on) {
      btn.classList.toggle('on', on);
      btn.classList.toggle('off', !on);
      btn.textContent = on ? 'On' : 'Off';
      btn.setAttribute('aria-checked', String(on));
    }

    // Tabs: the one on screen is the webview's own state, so it survives the
    // panel being hidden and a Refresh Webviews pass alike.
    const state = vscode.getState() || {};
    function showTab(look) {
      if (!document.querySelector('.tab')) look = 'old';
      document.body.dataset.tab = look;
      document.querySelectorAll('.tab').forEach(function (t) {
        const on = t.dataset.tab === look;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      vscode.setState(Object.assign({}, vscode.getState() || {}, { tab: look }));
    }
    showTab(state.tab || document.body.dataset.tab);
    function lookOf(el) {
      const pane = el.closest('[data-look]');
      return pane ? pane.dataset.look : 'old';
    }

    // Live preview: style the sample DOM from the effective values so each block
    // is WYSIWYG-true, i.e. exactly what the Claude Code window shows after a
    // reload (same px, family, and paragraph spacing). Nothing here is scaled. A
    // null family means native, so we clear the inline family and let the
    // element's CSS rule (a --vscode-*-font-family var) take over.
    const initialPreview = ${initialPreview};
    function pvPx(n) { return (Math.round(n * 100) / 100) + 'px'; }
    function pvFam(f) { return f || ''; }
    function pvLabel(f) { return f ? f : 'native'; }
    function pvSetVal(pane, key, text) {
      const el = pane.querySelector('.pv-cap-val[data-val="' + key + '"]');
      if (el) el.textContent = text;
    }
    function pvStyle(pane, sel, sizePx, family) {
      pane.querySelectorAll(sel).forEach(function (el) {
        if (sizePx != null) el.style.fontSize = pvPx(sizePx);
        el.style.fontFamily = pvFam(family);
      });
    }
    function applyPreview(p) {
      if (!p) return;
      const pane = document.querySelector('.col-preview[data-look="' + p.look + '"]');
      if (!pane) return;
      const c = p.chat, pl = p.plan;
      if (p.look === 'new') {
        // The new look's own sizes: chat.fontSize (1em) for the chat, the
        // response at its em of it in its family, and the response's code at
        // its own em of it, else a block's at chat.editor.fontSize, or 0.9 of
        // the response's text at that setting's default (inline code keeps
        // 0.9 of the text either way). A code block's label stays chrome, at
        // 0.85 of the chat text.
        const reply = c.agentSizePx;
        const sized = c.agentCodeEm != null;
        const code = sized ? c.inputSizePx * c.agentCodeEm : p.chosenCodePx != null ? p.chosenCodePx : 0.9 * reply;
        pvStyle(pane, '.pv-new-chat', c.inputSizePx, null);
        pvStyle(pane, '.pv-new-reply', reply, c.agentFamily);
        pvStyle(pane, '.pv-new-code', code, null);
        pane.querySelectorAll('.pv-new-inline').forEach(function (el) { el.style.fontSize = sized ? pvPx(code) : ''; });
        pvStyle(pane, '.pv-new-lang', 0.85 * c.inputSizePx, null);
        // The prompt as typed, with its code drawn where the look draws it
        // itself, or in Markdown.
        const md = c.userMarkdown ? 'all' : p.nativePromptCode ? 'code' : 'plain';
        pane.querySelectorAll('.pv-md').forEach(function (el) { el.hidden = el.dataset.md !== md; });
        pvSetVal(pane, 'newUser', pvPx(c.inputSizePx) + ' · native' + (c.userMarkdown ? ' · Markdown' : p.nativePromptCode ? ' · code by Claude Code' : ''));
        pvSetVal(pane, 'newReply', pvPx(reply) + ' (' + fmt(c.agentEm) + 'em) · ' + pvLabel(c.agentFamily));
        pvSetVal(pane, 'newCode', pvPx(code) + (sized ? ' (' + fmt(c.agentCodeEm) + 'em)' : ' · native'));
        return;
      }
      // Chat surface.
      pvStyle(pane, '.pv-agent-text', c.agentSizePx, c.agentFamily);
      // Bold runs carry their own weight, so paragraph 2's <strong> shows the
      // regular/bold contrast the knob is tuning against the same reading font.
      pane.querySelectorAll('.pv-agent-text strong').forEach(function (el) {
        el.style.fontWeight = String(c.agentBoldWeight);
      });
      // Paragraph gaps use the same compensated formula the patch writes: the
      // multiplier scales the native margins plus the line leading (1lh - 1em),
      // clamped at zero, so the preview band matches the chat's visible gap;
      // the first block keeps a zero top margin.
      pane.querySelectorAll('.pv-agent-text p').forEach(function (pp, i) {
        pp.style.marginTop = i === 0 ? '0' : ('calc(0.1em * ' + c.paraSpacing + ')');
        pp.style.marginBottom = 'max(0em, calc(0.2em * ' + c.paraSpacing + ' + (' + c.paraSpacing + ' - 1) * (1lh - 1em)))';
      });
      pvStyle(pane, '.pv-input-text', c.inputSizePx, null); // input box uses the native UI font
      pvStyle(pane, '.pv-chat-inline-ctx', c.agentSizePx, c.agentFamily); // prose around the token
      pvStyle(pane, '.pv-chat-inline', c.codeInlineSizePx, c.codeFamily);
      pvStyle(pane, '.pv-chat-code', c.codeBlockSizePx, c.codeFamily);
      pvStyle(pane, '.pv-user-text', c.userSizePx, c.userFamily);
      // Plan surface.
      pvStyle(pane, '.pv-plan-text', pl.textSizePx, pl.textFamily);
      pvStyle(pane, '.pv-plan-inline-ctx', pl.textSizePx, pl.textFamily);
      pvStyle(pane, '.pv-plan-inline', pl.codeInlineSizePx, pl.codeFamily);
      pvStyle(pane, '.pv-plan-code', pl.codeBlockSizePx, pl.codeFamily);
      // Select-and-comment popup. The quote and the badge digit declare no family
      // in the bundle, so they ride the plan family; the composer is pinned to the
      // native UI font there, so only its size is set here. Rows go on the real
      // textarea's own attribute, so its height comes out exactly as in the popup
      // (no attribute = native, where the 60px floor decides).
      pvStyle(pane, '.pv-plan-quote', pl.quoteSizePx, pl.textFamily);
      pvStyle(pane, '.pv-plan-comment', pl.commentSizePx, null);
      pvStyle(pane, '.pv-badge', pl.badgeSizePx, pl.textFamily);
      pane.querySelectorAll('.pv-plan-comment').forEach(function (el) {
        if (pl.commentRows) el.setAttribute('rows', String(pl.commentRows));
        else el.removeAttribute('rows');
      });
      // Captions read out the true configured values.
      pvSetVal(pane, 'chatAgent', pvPx(c.agentSizePx) + ' · ' + pvLabel(c.agentFamily) + ' · bold ' + c.agentBoldWeight + ' · paragraph spacing ' + c.paraSpacing + '×');
      pvSetVal(pane, 'chatInput', pvPx(c.inputSizePx) + ' · native');
      pvSetVal(pane, 'chatInline', pvPx(c.codeInlineSizePx) + ' · ' + pvLabel(c.codeFamily));
      pvSetVal(pane, 'chatCode', pvPx(c.codeBlockSizePx) + ' · ' + pvLabel(c.codeFamily));
      pvSetVal(pane, 'chatUser', pvPx(c.userSizePx) + ' · ' + pvLabel(c.userFamily));
      pvSetVal(pane, 'planAgent', pvPx(pl.textSizePx) + ' · ' + pvLabel(pl.textFamily));
      pvSetVal(pane, 'planInline', pvPx(pl.codeInlineSizePx) + ' · ' + pvLabel(pl.codeFamily));
      pvSetVal(pane, 'planCode', pvPx(pl.codeBlockSizePx) + ' · ' + pvLabel(pl.codeFamily));
      pvSetVal(pane, 'planQuote', pvPx(pl.quoteSizePx) + ' · ' + pvLabel(pl.textFamily));
      pvSetVal(pane, 'planComment', pvPx(pl.commentSizePx) + ' · native · ' + (pl.commentRows ? pl.commentRows + ' rows' : 'native rows'));
      pvSetVal(pane, 'planBadge', pvPx(pl.badgeSizePx) + ' · ' + pvLabel(pl.textFamily));
    }
    applyPreview(initialPreview.old);
    applyPreview(initialPreview.new);

    document.addEventListener('click', function (e) {
      const tab = e.target.closest('.tab');
      if (tab) { showTab(tab.dataset.tab); return; }
      const el = e.target.closest('[data-cmd]');
      if (!el) return;
      e.preventDefault();
      const cmd = el.dataset.cmd;
      const look = lookOf(el);
      if (cmd === 'toggle') {
        const knob = el.closest('.knob');
        if (!knob) return;
        const id = knob.dataset.id;
        const next = !el.classList.contains('on');
        setToggleBtn(el, next); // optimistic: flip instantly
        pendingToggle[look + ':' + id] = next;
        vscode.postMessage({ command: 'toggleSet', target: id, on: next, look: look });
        return;
      }
      if (cmd === 'adjust' || cmd === 'nativeAdjust') {
        const knob = el.closest('.knob');
        if (!knob) return;
        const pxEl = knob.querySelector('.px');
        const id = knob.dataset.id;
        const min = parseFloat(knob.dataset.min);
        const max = parseFloat(knob.dataset.max);
        const cur = parseFloat(pxEl.textContent);
        const delta = parseFloat(el.dataset.delta);
        let next = cur + delta;
        // An em knob lands on its step's grid, so a size off it (the code's
        // native size) steps to the next one either way.
        if (knob.dataset.unit === 'em') {
          const step = Math.abs(delta);
          next = (delta > 0 ? Math.floor(cur / step + 1e-6) + 1 : Math.ceil(cur / step - 1e-6) - 1) * step;
        }
        next = Math.min(max, Math.max(min, next));
        next = Math.round(next * 100) / 100;
        if (next === cur) return;
        pxEl.textContent = fmt(next) + (knob.dataset.unit || ''); // optimistic: show it instantly
        pending[look + ':' + id] = fmt(next);
        vscode.postMessage({ command: cmd === 'nativeAdjust' ? 'nativeSet' : 'set', target: id, value: next, look: look });
        return;
      }
      vscode.postMessage({ command: cmd, key: el.dataset.key, look: look });
    });

    // The 1em line's box: a typed size goes out on Enter or when the box loses
    // focus, clamped to the row's range. Anything not a number, and Escape,
    // put back the size in place. Only a box typed into sends, so a size that
    // changed elsewhere while the box had focus is not sent back.
    function isBox(el) { return !!(el && el.classList && el.classList.contains('em-box')); }
    function baseCommit(box) {
      const cur = box.dataset.value;
      if (!box.dataset.typed) { box.value = cur; return; }
      delete box.dataset.typed;
      const knob = box.closest('.knob');
      const n = parseFloat(box.value.replace(',', '.'));
      if (!isFinite(n)) { box.value = cur; return; }
      const next = Math.round(Math.min(parseFloat(knob.dataset.max), Math.max(parseFloat(knob.dataset.min), n)) * 100) / 100;
      box.value = fmt(next);
      if (fmt(next) === cur) return;
      const look = lookOf(knob);
      box.dataset.value = fmt(next);
      pending[look + ':' + knob.dataset.id] = fmt(next);
      vscode.postMessage({ command: 'nativeSet', target: knob.dataset.id, value: next, look: look });
    }
    document.addEventListener('input', function (e) {
      if (isBox(e.target)) e.target.dataset.typed = '1';
    });
    document.addEventListener('keydown', function (e) {
      if (!isBox(e.target)) return;
      const box = e.target;
      if (e.key === 'Enter') { e.preventDefault(); baseCommit(box); box.select(); }
      else if (e.key === 'Escape') { e.preventDefault(); delete box.dataset.typed; box.value = box.dataset.value; box.select(); }
    });
    document.addEventListener('focusout', function (e) {
      if (isBox(e.target)) baseCommit(e.target);
    });

    window.addEventListener('message', function (e) {
      const m = e.data;
      if (!m || m.type !== 'sync') return;
      (m.knobs || []).forEach(function (k) {
        const knob = document.querySelector('.look-pane[data-look="' + k.look + '"] .knob[data-id="' + k.id + '"]');
        if (!knob) return;
        const key = k.look + ':' + k.id;
        const dot = knob.querySelector('.dot');
        if (dot) { dot.className = 'dot ' + k.dotClass; dot.title = k.dotTitle; }
        const pxEl = knob.querySelector('.px');
        if (pxEl) {
          const unit = knob.dataset.unit || '';
          if (pending[key] === undefined) { pxEl.textContent = k.px + unit; }
          else if (pending[key] === k.px) { pxEl.textContent = k.px + unit; delete pending[key]; }
        }
        // The 1em box keeps what is being typed into it.
        const box = knob.querySelector('.em-box');
        if (box && (pending[key] === undefined || pending[key] === k.px)) {
          delete pending[key];
          box.dataset.value = k.px;
          if (!box.dataset.typed) box.value = k.px;
        }
        const tg = knob.querySelector('.btn-toggle');
        if (tg && typeof k.on === 'boolean') {
          if (pendingToggle[key] === undefined) { setToggleBtn(tg, k.on); }
          else if (pendingToggle[key] === k.on) { setToggleBtn(tg, k.on); delete pendingToggle[key]; }
        }
      });
      if (typeof m.status === 'string') {
        const st = document.querySelector('.header-status');
        if (st) st.innerHTML = m.status;
      }
      (m.looks || []).forEach(function (l) {
        const line = document.querySelector('.look-line[data-look="' + l.look + '"]');
        if (line) line.innerHTML = l.line;
        const disc = document.querySelector('.look-pane[data-look="' + l.look + '"] button[data-cmd="discard"]');
        if (disc) disc.classList.toggle('quiet', !l.reloadPending);
        if (l.preview) applyPreview(l.preview);
      });
    });

    // Ask for a fresh sync on load: a Refresh Webviews pass rebuilds this iframe
    // from the HTML the host set last, so every in-place update since is gone.
    vscode.postMessage({ command: 'ready' });
  </script>
</body>
</html>`;
  }
}

// Structure signature: a full re-render happens only when this changes. Labels
// are part of the structure (they are baked into the HTML, not synced), so a
// label change in an update re-renders an already-open panel.
function shapeOf(snap: Snapshot | undefined): string {
  if (!snap || !snap.available) return "none";
  const views = snap.looks.new
    ? [snap.looks.old, snap.looks.new]
    : [snap.looks.old];
  return [
    snap.supported,
    snap.version,
    ...views.map(
      (v) =>
        `${v.look}:${v.knobs.map((k) => `${k.id}:${k.label}`).join(",")}:${v.lostFixes.join(",")}:${v.faultyFixes.join(",")}`,
    ),
  ].join("|");
}

// A tab's look line: whether Claude Code shows that look, by its own setting,
// with the control that has it show it otherwise. Claude Code switches looks
// on the next window reload, which the control offers.
function lookLine(snap: Snapshot, v: LookView): string {
  const name = v.look === "new" ? "new" : "old";
  const shows =
    snap.lookChoice === v.look
      ? `<span class="look-state on">Claude Code shows the ${name} look</span>`
      : snap.lookChoice === "auto"
        ? `<span class="look-state">Claude Code picks its look itself</span>`
        : `<span class="look-state">Claude Code shows the other look</span>`;
  const use =
    snap.lookChoice === v.look
      ? ""
      : `<button class="btn btn-look" data-cmd="useLook" title="Set claudeCode.newLook to ${v.look === "new"}, then reload the window">Use this look</button>`;
  // The new look reaches its own script through the host's switch, whose
  // anchor a build can lack: it then runs the old look's.
  const warn = v.loads
    ? ""
    : `<div class="look-warn">On this Claude Code version the new look runs the old look's script, so this tab's styles apply there and its behaviors follow the old look's tab.</div>`;
  return `<div class="look-row">${shows}${use}</div>${warn}`;
}

// The per-knob "traffic light", which the status bar item follows: green when
// the patch is in effect, yellow when a reload is due or the patch is not in
// Claude Code's files yet, red when the setting is wanted but its anchor is
// gone on this Claude Code version (so it can't apply until a build restores
// it), or when the patch is in place and fails in the chat. Green again when
// the version does the job itself, since the behavior is there either way and
// there is no edit left to be pending on.
function dotInfo(k: Knob): { cls: string; title: string } {
  switch (knobStanding(k)) {
    case "lost":
      return {
        cls: "dot-lost",
        title: "unavailable on this Claude Code version",
      };
    case "native":
      return {
        cls: "dot-ok",
        title: "built into this Claude Code version, no patch needed",
      };
    case "live":
      return { cls: "dot-ok", title: "live" };
    case "pending":
      return { cls: "dot-warn", title: "reload window to take effect" };
    case "unapplied":
      return { cls: "dot-warn", title: "not applied yet" };
    case "faulty":
      return {
        cls: "dot-lost",
        title: `doesn't work as it should in the chat: ${FAULTS[k.fault ?? ""]}`,
      };
    default:
      return { cls: "dot-ok", title: "in effect" };
  }
}

// The banner doubles as the control that resolves it: each amber state renders
// as a real <button> (keyboard and focus come free) wired to its action, the
// restart a written patch waits for or another try at one not in Claude Code's
// files, so the cue and the action are one element. The amber ones come first,
// since the clay ones, for what can't apply here and for what fails in the
// chat, have nothing to act on (their title names those settings, which may
// have no row, and those always-applied fixes with their look). An
// always-applied fix this version has no place for leaves the banner green, as
// it leaves the status bar item plain, and is listed under its look's rows.
function statusInner(snap: Snapshot): string {
  if (!snap.supported)
    return `<span class="status-banner lost">Patch not supported on Claude Code v${snap.version}</span>`;
  if (snap.needsReload)
    return `<button class="status-banner warn status-action" data-cmd="reload" title="${snap.apply.detail}">&#8635; CLICK HERE to ${snap.apply.label} and Apply Changes</button>`;
  if (snap.actionable)
    return `<button class="status-banner warn status-action" data-cmd="retry" title="Write the patches to Claude Code's files again">&#8635; Patches Not Applied Yet, CLICK HERE to Try Again</button>`;
  const views = snap.looks.new
    ? [snap.looks.old, snap.looks.new]
    : [snap.looks.old];
  const faulty = views.flatMap((v) => v.faults.map(([key]) => key));
  const fixes = views.flatMap((v) =>
    v.faultyFixes.map(([name]) => `${name} (${v.look} look)`),
  );
  const named = [...faulty, ...fixes];
  if (snap.partialLoss) {
    const lost = views.flatMap((v) => (v.supported ? v.lost : []));
    return `<span class="status-banner lost" title="${[...lost, ...named].join(", ")}">Some settings can't be applied on this version</span>`;
  }
  if (named.length) {
    // Both kinds go by one word, which keeps the banner to a line.
    const what = !fixes.length
      ? "settings"
      : !faulty.length
        ? "fixes"
        : "patches";
    return `<span class="status-banner lost" title="${named.join(", ")}">Some ${what} don't work as they should in the chat</span>`;
  }
  return `<span class="status-banner ok">All Settings Applied</span>`;
}

// Lightweight per-knob state + header status for in-place DOM updates, both
// looks' rows by look and id.
function syncPayload(snap: Snapshot): {
  knobs: Array<{
    id: string;
    look: Look;
    px: string;
    on: boolean;
    dotClass: string;
    dotTitle: string;
  }>;
  status: string;
  looks: Array<{
    look: Look;
    line: string;
    reloadPending: boolean;
    preview: PreviewModel;
  }>;
} {
  const views = snap.looks.new
    ? [snap.looks.old, snap.looks.new]
    : [snap.looks.old];
  const knobs = views.flatMap((v) =>
    v.knobs.map((k) => {
      const { cls: dotClass, title: dotTitle } = dotInfo(k);
      return { id: k.id, look: k.look, px: k.px, on: k.on, dotClass, dotTitle };
    }),
  );
  return {
    knobs,
    status: statusInner(snap),
    looks: views.map((v) => ({
      look: v.look,
      line: lookLine(snap, v),
      reloadPending: v.needsReload,
      preview: v.preview,
    })),
  };
}

// Static sample markup for the live-preview column. The webview script sizes and
// fonts it from the PreviewModel on first paint and on every sync, and fills each
// caption's value. Inline code and code blocks get separate examples, and the two
// surfaces are grouped under headings that mirror the control sections; each is
// gated on whether its knob section exists on this Claude Code version. Keep the
// code samples free of backticks and "${" so they survive this template literal.
function previewHtml(hasChat: boolean, hasPlan: boolean): string {
  const chat = hasChat
    ? `      <hr class="divider">
      <h2>Chat Panel or Tab</h2>
      <div class="pv-cap">Agent response <span class="pv-cap-val" data-val="chatAgent"></span></div>
      <div class="pv-bubble"><div class="pv-agent-text"><p>This is paragraph 1: this is an example sentence.</p><p>This is paragraph 2: this live preview is <strong>WYSIWYG-true</strong> to what a Developer: Reload Window would show.</p></div></div>
      <div class="pv-cap">User message input <span class="pv-cap-val" data-val="chatInput"></span></div>
      <div class="pv-inputbox"><div class="pv-input-text">This is the textarea where you type...</div></div>
      <div class="pv-cap">User message history <span class="pv-cap-val" data-val="chatUser"></span></div>
      <div class="pv-bubble pv-user"><div class="pv-user-text">This is the message you sent.</div></div>
      <div class="pv-cap">Inline code <span class="pv-cap-val" data-val="chatInline"></span></div>
      <div class="pv-bubble"><div class="pv-chat-inline-ctx">Inline code example: <code class="pv-inline pv-chat-inline">helloWorld()</code>.</div></div>
      <div class="pv-cap">Code block <span class="pv-cap-val" data-val="chatCode"></span></div>
      <pre class="pv-pre pv-chat-code"><code>function greet(name) {\n  return "Hello, " + name;\n}</code></pre>\n`
    : "";
  const plan = hasPlan
    ? `      <hr class="divider">
      <h2>Plan Mode Markdown Preview</h2>
      <div class="pv-cap">Claude's drafted plan <span class="pv-cap-val" data-val="planAgent"></span></div>
      <div class="pv-bubble"><div class="pv-plan-text"><p>This is the rendered Markdown plan in the Plan Mode.</p></div></div>
      <div class="pv-cap">Inline code <span class="pv-cap-val" data-val="planInline"></span></div>
      <div class="pv-bubble"><div class="pv-plan-inline-ctx">This is the inline code in Markdown Preview <code class="pv-inline pv-plan-inline">helloWorld()</code>.</div></div>
      <div class="pv-cap">Code block <span class="pv-cap-val" data-val="planCode"></span></div>
      <pre class="pv-pre pv-plan-code"><code>def load_config(path):\n    with open(path) as f:\n        return json.load(f)</code></pre>
      <div class="pv-cap">Comment badge <span class="pv-cap-val" data-val="planBadge"></span></div>
      <div class="pv-bubble"><div class="pv-plan-text">This is <mark class="pv-mark">the text you selected to comment on<span class="pv-badge">1</span></mark> in the Plan Mode</div></div>
      <div class="pv-cap">Comment quote <span class="pv-cap-val" data-val="planQuote"></span> | Comment input box <span class="pv-cap-val" data-val="planComment"></span></div>
      <div class="pv-popup" aria-hidden="true">
        <div class="pv-plan-quote">the text you selected to comment on</div>
        <textarea class="pv-plan-comment" readonly tabindex="-1">This is the comment you type...</textarea>
        <div class="pv-actions">
          <button class="pv-cancel" tabindex="-1">Cancel</button>
          <button class="pv-submit" tabindex="-1">Add Comment</button>
        </div>
      </div>\n`
    : "";
  if (!chat && !plan) return "";
  return `      <h2 class="pv-title">Live Preview</h2>
      <div class="pv-note">Only font size and spacing knobs that you tune by eye are previewed here, not the whole patch (toggles, diff cards, chat nav buttons, find bar, and other fixes are not in this preview).</div>
${chat}${plan}`;
}

// The new look's live preview: Claude Code's own typography in that look, as
// its native sizes set it (chat.fontSize for the chat, chat.editor.fontSize
// for code, 0.9 of the text around it at that setting's default), with the
// response at its own em of chat.fontSize and in its own family, and its code
// at its own em, drawn in the look's shapes: a prompt in a full-width bubble
// (as typed, with its code drawn where the look draws it itself, or in
// Markdown, lists included), a reply on the thread with its dot, inline code,
// and a code block under its language label, each under its caption. The
// prompt as typed writes its backticks as &#96;, which this template literal
// would otherwise take for its own end, and its lines with \n, kept by the
// bubble's pre-wrap as the look keeps them.
function previewNewHtml(): string {
  const typed = "\n* a bullet point\n1. a numbered point\n1. numbered for you";
  const lists =
    '<ul class="pv-md-list"><li>a bullet point</li></ul><ol class="pv-md-list"><li>a numbered point</li><li>numbered for you</li></ol>';
  return `      <h2 class="pv-title">Live Preview</h2>
      <div class="pv-note">The new look keeps Claude Code's own typography, sized off VS Code's chat.fontSize (1em) and chat.editor.fontSize, and the agent response and its code can take sizes in em, the response a family of its own. Its behaviors are not in this preview.</div>
      <hr class="divider">
      <h2>Chat Panel or Tab</h2>
      <div class="pv-cap">User message <span class="pv-cap-val" data-val="newUser"></span></div>
      <div class="pv-new">
        <div class="pv-new-prompt pv-new-chat"><span class="pv-md" data-md="plain">This is the message you sent, with &#96;code&#96; and **bold**:${typed}</span><span class="pv-md" data-md="code" hidden>This is the message you sent, with <code class="pv-md-code">code</code> and **bold**:${typed}</span><span class="pv-md" data-md="all" hidden>This is the message you sent, with <code class="pv-md-code">code</code> and <strong>bold</strong>:${lists}</span></div>
      </div>
      <div class="pv-cap">Agent response <span class="pv-cap-val" data-val="newReply"></span> | Code <span class="pv-cap-val" data-val="newCode"></span></div>
      <div class="pv-new">
        <div class="pv-new-reply">
          <p>This is paragraph 1 of a reply, with <code class="pv-new-inline">helloWorld()</code> inline.</p>
          <p>This is paragraph 2: the new look draws <strong>bold</strong> at 600.</p>
          <div class="pv-new-block"><div class="pv-new-lang">TypeScript</div><pre class="pv-new-code"><code>function greet(name) {\n  return "Hello, " + name;\n}</code></pre></div>
        </div>
        <div class="pv-new-input pv-new-chat">Reply to Claude</div>
      </div>\n`;
}

const baseCss = `
  body {
    font-family: var(--vscode-font-family);
    font-size: calc(var(--vscode-font-size) * 1.2);
    color: var(--vscode-foreground);
    background: var(--vscode-editor-background);
    max-width: 1040px;
    padding: 16px 28px;
  }
  /* Controls on the left, live preview on the right. They wrap to a single
     column when the panel is too narrow to hold both at their min widths. */
  .layout { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px 36px; }
  .col-controls { flex: 1 1 440px; min-width: 420px; max-width: 520px; }
  .col-preview { flex: 1 1 340px; min-width: 300px; }
  h1 { font-size: 1.7em; font-weight: 700; margin: 0; }
  /* The preview's column title. Its section headings reuse the h2 rule below, so
     they match the control panel's section headings in size and color exactly. */
  .pv-title { font-size: 1.35em; font-weight: 700; margin: 0 0 4px; }
  .spacer { height: 4px; }
  .version-line { font-size: 1.1em; font-weight: 400; margin-bottom: 4px; }
  .version-value { color: #d97757; }
  .header-status { margin-top: 10px; margin-bottom: 2px; font-size: 1.1em; font-weight: 500; }
  h2 { font-size: 1.1em; margin: 12px 0 5px; }
  /* Rows alternate in the stripe VS Code's own tables use (none in high
     contrast), restarting under each heading. VS Code counts rows from 0, so
     its odd rows are the even children here, and each section's first row is
     plain. The band reaches 6px past the column on each side and the padding
     takes it back, so the label column keeps its width. */
  .knob { display: flex; align-items: center; margin: 0 -6px; padding: 3px 6px; border-radius: 4px; }
  .knob-group > .knob:nth-child(even) { background: var(--vscode-tree-tableOddRowsBackground); }
  .dot-slot { width: 14px; flex-shrink: 0; text-align: center; margin-right: 14px; }
  .knob .label { flex: 1 1 auto; min-width: 160px; }
  .knob .controls { display: flex; align-items: center; justify-content: center; width: 168px; flex-shrink: 0; margin-left: 16px; }
  .knob .btn-sm { width: 34px; flex-shrink: 0; text-align: center; margin: 0 2px; }
  .knob .px { width: 72px; flex-shrink: 0; text-align: center; font-family: var(--vscode-editor-font-family); font-variant-numeric: tabular-nums; color: var(--vscode-textLink-foreground); }
  .knob .note { font-size: .85em; color: var(--vscode-descriptionForeground); margin-left: 8px; }
  .btn { color: var(--vscode-button-foreground); background: var(--vscode-button-background); border: none; padding: 5px 16px; border-radius: 2px; cursor: pointer; font-size: inherit; font-weight: 600; }
  .btn:hover { background: var(--vscode-button-hoverBackground); }
  .btn-green { background: #3fa34d; color: #fff; }
  .btn-green:hover { background: #368c42; }
  /* Quiet (nothing pending): "Restore Last Applied" has nothing to revert, so it
     recedes to an outline instead of shouting in solid green. The border is an
     inset box-shadow, not a real border, so the box stays the same size as the
     solid state and toggling between them never shifts layout. */
  .btn-green.quiet { background: transparent; color: #3fa34d; box-shadow: inset 0 0 0 1px #3fa34d; }
  .btn-green.quiet:hover { background: rgba(63, 163, 77, 0.12); }
  .btn-red { background: #c74e39; color: #fff; }
  .btn-red:hover { background: #b13f2c; }
  .btn-sm { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); border: none; padding: 2px 0; border-radius: 2px; cursor: pointer; font-size: inherit; font-weight: bold; }
  .btn-sm:hover { background: var(--vscode-button-secondaryHoverBackground); }
  .knob .btn-toggle { width: 100%; text-align: center; border: none; border-radius: 2px; padding: 3px 0; cursor: pointer; font-size: inherit; font-weight: 600; }
  .knob .btn-toggle.on { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  .knob .btn-toggle.off { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
  .knob .btn-toggle.on:hover { background: var(--vscode-button-hoverBackground); }
  .knob .btn-toggle.off:hover { background: var(--vscode-button-secondaryHoverBackground); }
  .knob .btn-native { display: block; width: 100%; text-align: center; border-radius: 2px; padding: 3px 0; font-size: inherit; font-weight: 600; cursor: default; background: transparent; color: var(--vscode-descriptionForeground); border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border)); }
  /* The 1em line: chat.fontSize above a section's rows and outside their
     stripes, its size in a box that takes a typed number. The box spans a
     row's arrows and value (two 34px arrows, each with 2px on its inner side,
     and the 72px value), and its number and unit sit together in its middle,
     where a row's value sits, the input growing with what it holds. */
  .em-base { margin-bottom: 4px; }
  .em-base .label code { font-family: var(--vscode-editor-font-family); font-size: .92em; }
  .em-field { display: inline-flex; align-items: baseline; justify-content: center; box-sizing: border-box; width: 144px; padding: 1px 6px; border: 1px solid var(--vscode-input-border, var(--vscode-panel-border)); border-radius: 2px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); cursor: text; }
  .em-field:focus-within { outline: 1px solid var(--vscode-focusBorder); outline-offset: -1px; }
  .em-box { flex: 0 1 auto; field-sizing: content; min-width: 1ch; max-width: 100%; margin: 0; padding: 0; border: none; outline: none; background: transparent; color: inherit; font: inherit; font-family: var(--vscode-editor-font-family); font-variant-numeric: tabular-nums; text-align: right; }
  .em-unit { flex: none; margin-left: 1px; font-family: var(--vscode-editor-font-family); color: var(--vscode-descriptionForeground); }
  .actions { margin-top: 12px; display: flex; flex-direction: row; justify-content: space-between; align-items: center; gap: 10px; }
  .divider { border: none; border-top: 1px solid var(--vscode-panel-border); margin: 9px 0; }
  /* Every header status is a full-width banner so the strip never changes height
     between states: green when every setting is applied, yellow when a reload is
     due or a patch isn't in Claude Code's files yet, and Claude clay when the
     version is unsupported or some wanted settings can't be applied on it. The
     amber states are real buttons (their own action), so they reset button
     chrome to the banner look and only add a pointer and a hover shade. */
  .status-banner { display: block; width: 100%; box-sizing: border-box; color: #fff; padding: 4px 12px; border-radius: 3px; font-weight: 700; }
  .status-banner.ok { background: #3fa34d; }
  .status-banner.warn { background: var(--vscode-statusBarItem-warningBackground, #b7791f); }
  .status-banner.lost { background: #d97757; }
  button.status-action { border: none; text-align: left; font-family: inherit; font-size: inherit; cursor: pointer; }
  button.status-action:hover { filter: brightness(0.92); }
  .dot { font-size: .8em; }
  .dot-ok { color: var(--vscode-gitDecoration-addedResourceForeground); }
  .dot-warn { color: var(--vscode-editorWarning-foreground); }
  .dot-lost { color: var(--vscode-editorError-foreground, #c74e39); }
  a.link { color: var(--vscode-textLink-foreground); cursor: pointer; text-decoration: none; font-size: 1.1em; margin-top: 12px; display: block; }
  /* Live preview. A faithful mock of the chat and plan surfaces; the script
     sizes and fonts each element from the PreviewModel. The font-family rules
     below are the native state (family null), overridden inline by the script
     when a family is set, so clearing the inline style falls back to native. */
  .pv-note { font-size: .9em; color: var(--vscode-descriptionForeground); margin: 2px 0 10px; line-height: 1.4; }
  .pv-cap { font-size: .85em; color: var(--vscode-descriptionForeground); margin: 10px 0 3px; }
  /* Two captions in a row label one sample (the comment popup covers both). */
  .pv-cap + .pv-cap { margin-top: 0; }
  .pv-cap-val { font-variant-numeric: tabular-nums; opacity: .85; }
  .pv-bubble { border: 1px solid var(--vscode-panel-border); border-radius: 6px; padding: 7px 10px; background: var(--vscode-editor-background); }
  .pv-bubble.pv-user { background: var(--vscode-textBlockQuote-background, rgba(127,127,127,.08)); }
  .pv-agent-text, .pv-chat-inline-ctx { font-family: var(--vscode-font-family); }
  /* The chat container sets line-height 1.5, which the paragraph-gap formula
     reads through its 1lh term, so the mock must match for a true gap. */
  .pv-agent-text p { margin: 0; white-space: pre-wrap; line-height: 1.5; }
  /* Native bold: what a browser computes for <strong> against a 400 parent. Pinned
     rather than left to the UA default so a theme body weight can't shift the
     baseline the script overrides. */
  .pv-agent-text strong { font-weight: 700; }
  .pv-user-text { font-family: var(--vscode-font-family); }
  /* The chat input box: a mock text field sized by the native chat.fontSize. */
  .pv-inputbox { border: 1px solid var(--vscode-input-border, var(--vscode-panel-border)); border-radius: 6px; padding: 7px 10px; background: var(--vscode-input-background, var(--vscode-editor-background)); }
  .pv-input-text { font-family: var(--vscode-font-family); color: var(--vscode-input-foreground, var(--vscode-foreground)); }
  /* The plan preview's body sets line-height 1.6, and the quote's 60px clip is
     measured against it, so the plan mock carries it too. */
  .pv-plan-text, .pv-plan-inline-ctx, .pv-plan-quote { font-family: var(--vscode-markdown-font-family, var(--vscode-font-family)); line-height: 1.6; }
  .pv-plan-text p { margin: 0; }
  /* Select-and-comment popup, ruled the way the plan preview's own stylesheet
     rules it, so the mock wraps and clips like the real popup. Its 320px box is
     content-box there, hence 346px here with the 12px padding and 1px border
     folded in; the cap lets a narrow panel shrink it instead of overflowing. */
  .pv-popup { width: 346px; max-width: 100%; box-sizing: border-box; padding: 12px; border: 1px solid var(--vscode-editorWidget-border, var(--vscode-panel-border)); border-radius: 6px; background: var(--vscode-editorWidget-background); box-shadow: 0 4px 16px rgba(0,0,0,0.3); }
  .pv-plan-quote { color: var(--vscode-descriptionForeground); border-left: 2px solid var(--vscode-textBlockQuote-border); padding: 4px 8px; margin-bottom: 8px; max-height: 60px; overflow: hidden; white-space: pre-wrap; word-break: break-word; }
  /* A real (read-only) textarea, so the rows knob shows its true height and the
     60px floor and resize grip come along with it. */
  .pv-plan-comment { display: block; width: 100%; min-height: 60px; box-sizing: border-box; padding: 6px 8px; border: 1px solid var(--vscode-input-border, var(--vscode-panel-border)); border-radius: 3px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); font-family: var(--vscode-font-family); resize: vertical; }
  /* Cancel / Add Comment are not patched: the bundle leaves their font-family
     unset, so they keep the default control font at a pinned 12px. Inert in the
     mock, hence the default cursor. */
  .pv-actions { display: flex; gap: 6px; margin-top: 8px; justify-content: flex-end; }
  .pv-actions button { padding: 4px 12px; border-radius: 3px; font-size: 12px; border: none; cursor: default; }
  .pv-actions .pv-submit { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  .pv-actions .pv-cancel { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
  /* A commented span and its badge: the knob sizes the digit, the 14px circle
     around it is fixed. */
  .pv-mark { background: color-mix(in srgb, var(--vscode-editor-findMatchHighlightBackground, #ea5c0055) 60%, transparent); border-radius: 2px; padding: 1px 0; }
  .pv-badge { display: inline-block; width: 14px; height: 14px; background: var(--vscode-textLink-foreground); color: var(--vscode-editor-background); border-radius: 50%; line-height: 14px; text-align: center; margin-left: 2px; vertical-align: middle; }
  .pv-inline { padding: 0 4px; border-radius: 3px; background: var(--vscode-textCodeBlock-background, rgba(127,127,127,.15)); }
  .pv-chat-inline, .pv-plan-inline { font-family: var(--vscode-editor-font-family); }
  .pv-pre { margin: 0; padding: 8px 10px; border-radius: 6px; background: var(--vscode-textCodeBlock-background, rgba(127,127,127,.1)); overflow-x: auto; white-space: pre; }
  .pv-pre code { font-family: inherit; }
  .pv-chat-code, .pv-plan-code { font-family: var(--vscode-editor-font-family); }
  /* One look's set per tab: the panes of the other tab's look stay out of the
     layout, the preview column's included. */
  body[data-tab="old"] .look-pane[data-look="new"], body[data-tab="new"] .look-pane[data-look="old"] { display: none; }
  .tabs { display: flex; gap: 0; margin: 4px 0 0; border-bottom: 1px solid var(--vscode-panel-border); }
  .tab { font: inherit; font-weight: 600; padding: 5px 16px; margin-bottom: -1px; border: 1px solid transparent; border-bottom: none; border-radius: 4px 4px 0 0; background: transparent; color: var(--vscode-descriptionForeground); cursor: pointer; }
  .tab:hover { color: var(--vscode-foreground); }
  .tab.active { color: var(--vscode-foreground); background: var(--vscode-editor-background); border-color: var(--vscode-panel-border); }
  .look-line { margin-top: 10px; }
  .look-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .look-state { color: var(--vscode-descriptionForeground); }
  .look-state.on { color: var(--vscode-gitDecoration-addedResourceForeground); font-weight: 600; }
  .btn-look { padding: 3px 14px; }
  .look-warn { margin-top: 6px; font-size: .9em; color: var(--vscode-editorWarning-foreground); }
  /* A note on a look's always-applied fixes, set as one more row: above its
     rows for those that fail in the chat, under them for those this version
     has no place for. */
  .fixes-note { display: flex; align-items: baseline; margin-top: 12px; font-size: .9em; line-height: 1.4; color: var(--vscode-descriptionForeground); }
  /* The new look's preview, drawn in that look's shapes with Claude Code's own
     sizes: the script sets the chat and code sizes, the families stay native. */
  .pv-new { display: flex; flex-direction: column; gap: 10px; font-family: var(--vscode-font-family); line-height: 1.5; }
  .pv-new-prompt { padding: 8px 12px; border-radius: 12px; background: var(--vscode-input-background, rgba(127,127,127,.12)); white-space: pre-wrap; }
  .pv-new-reply { position: relative; padding-left: 20px; }
  .pv-new-reply::before { content: ""; position: absolute; left: 3px; top: .5lh; width: 7px; height: 7px; margin-top: -3.5px; border-radius: 50%; background: var(--vscode-descriptionForeground); }
  .pv-new-reply p { margin: 0 0 .65em; }
  .pv-new-reply strong { font-weight: 600; }
  .pv-new-inline { font-family: var(--vscode-editor-font-family); font-size: .9em; padding: 0 3px; border-radius: 4px; background: var(--vscode-textCodeBlock-background, rgba(127,127,127,.15)); }
  .pv-new-block { border: 1px solid var(--vscode-panel-border); border-radius: 8px; overflow: hidden; background: var(--vscode-textCodeBlock-background, rgba(127,127,127,.08)); }
  .pv-new-lang { padding: 4px 12px 0; font-family: var(--vscode-font-family); font-size: .85em; color: var(--vscode-descriptionForeground); }
  /* A sent message in Markdown: inline code, bold and lists as the look draws
     them in a response, a list with the patch's margin, none at the end. */
  .pv-md-code { font-family: var(--vscode-editor-font-family); font-size: .9em; padding: 0 3px; border-radius: 4px; background: var(--vscode-textCodeBlock-background, rgba(127,127,127,.15)); }
  .pv-new-prompt strong { font-weight: 600; }
  .pv-md-list { margin: .35em 0; padding-inline-start: 1.8em; }
  .pv-md-list:last-child { margin-bottom: 0; }
  .pv-md-list > li + li { margin-top: .25em; }
  .pv-md-list > li::marker { font-variant-numeric: tabular-nums; }
  .pv-new-code { margin: 0; padding: 4px 12px 10px; white-space: pre; overflow-x: auto; font-family: var(--vscode-editor-font-family); }
  .pv-new-code code { font-family: inherit; }
  .pv-new-input { padding: 10px 12px; border: 1px solid var(--vscode-input-border, var(--vscode-panel-border)); border-radius: 12px; color: var(--vscode-input-placeholderForeground, var(--vscode-descriptionForeground)); }
`;

// Per-render nonce so the Content-Security-Policy can allow only this panel's
// own inline <script> (the HTML is fully extension-generated, so this is
// defense in depth rather than a fix for a known injection).
function getNonce(): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let text = "";
  for (let i = 0; i < 32; i++) {
    text += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return text;
}
