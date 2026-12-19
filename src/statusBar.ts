import * as vscode from "vscode";
import { Patcher, shownViews, tooltipLines } from "./patcher";

// A status-bar item at the far right, speaking for the look or looks the
// window shows (see shownViews). Hover shows a read-only summary of that
// look's font sizes with a settings link, and click opens the webview panel
// for interactive controls. Its background follows the panel's dots: amber
// while something there waits, a written patch for its reload or one not in
// Claude Code's files yet, and red while a setting in use has no place on
// this Claude Code version, or while a patch in place fails in the chat (see
// Patcher.noteFault), an always-applied fix's as much as a setting's. Amber
// wins, since only it has something to act on. An always-applied fix this
// version has no place for shows only in the panel, since some have had none
// for many versions and would keep the item red.
export class StatusBar {
  private readonly item: vscode.StatusBarItem;
  private readonly sub: vscode.Disposable;

  constructor(private readonly patcher: Patcher) {
    this.item = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right,
      -1000000,
    );
    this.item.name = "Claude Code UI Patch";
    this.item.command = "claudeCodeUiPatch.panel";
    this.render();
    this.item.show();
    this.sub = patcher.onDidChange(() => this.render());
  }

  private render(): void {
    const snap = this.patcher.snapshot();
    this.item.text = "$(text-size)";

    const md = new vscode.MarkdownString();
    md.isTrusted = true;
    md.supportThemeIcons = true;
    const lines = tooltipLines(snap);
    md.appendMarkdown(
      lines.length
        ? lines.join("\n")
        : "**Claude Code UI Patch**\n\nClaude Code not detected.",
    );
    this.item.tooltip = md;

    const views = snap ? shownViews(snap) : [];
    const color = views.some((v) => v.needsReload || v.actionable)
      ? "statusBarItem.warningBackground"
      : views.some(
            (v) =>
              v.lost.length > 0 ||
              v.faults.length > 0 ||
              v.faultyFixes.length > 0,
          )
        ? "statusBarItem.errorBackground"
        : undefined;
    this.item.backgroundColor = color
      ? new vscode.ThemeColor(color)
      : undefined;
  }

  dispose(): void {
    this.sub.dispose();
    this.item.dispose();
  }
}
