// What VS Code hands a webview under Dark Modern, and the fonts the gallery
// shows. The variables are the ones Claude Code's new look reads, from the
// theme's own files where they set one, else the workbench's default for a dark
// theme (VS Code 1.151).
const COLORS = {
  // The theme's files.
  "badge-background": "#616161",
  "badge-foreground": "#F8F8F8",
  "button-background": "#0078D4",
  "button-border": "#ffffff1a",
  "button-foreground": "#FFFFFF",
  "button-hoverBackground": "#026EC1",
  "button-secondaryBackground": "#00000000",
  "button-secondaryForeground": "#CCCCCC",
  "button-secondaryHoverBackground": "#2B2B2B",
  "chat-slashCommandBackground": "#26477866",
  "chat-slashCommandForeground": "#85B6FF",
  descriptionForeground: "#9D9D9D",
  "dropdown-listBackground": "#1F1F1F",
  "editor-background": "#1F1F1F",
  "editor-findMatchBackground": "#9E6A03",
  "editor-foreground": "#CCCCCC",
  "editor-inactiveSelectionBackground": "#3A3D41",
  "editorGroupHeader-connectedTabsBackground": "#2B2B2B",
  "editorGroupHeader-tabsBackground": "#181818",
  "editorLineNumber-activeForeground": "#CCCCCC",
  "editorWidget-background": "#202020",
  errorForeground: "#F85149",
  focusBorder: "#0078D4",
  foreground: "#CCCCCC",
  "icon-foreground": "#CCCCCC",
  "input-background": "#313131",
  "input-border": "#3C3C3C",
  "input-foreground": "#CCCCCC",
  "input-placeholderForeground": "#989898",
  "inputOption-activeBackground": "#2489DB82",
  "inputOption-activeBorder": "#2488DB",
  "list-dropBackground": "#383B3D",
  "menu-background": "#1F1F1F",
  "menu-border": "#454545",
  "menu-foreground": "#CCCCCC",
  "menu-selectionBackground": "#0078d4",
  "menu-separatorBackground": "#454545",
  "panel-border": "#2B2B2B",
  "panelTitle-activeBorder": "#0078D4",
  "progressBar-background": "#0078D4",
  "settings-dropdownBackground": "#313131",
  "settings-dropdownBorder": "#3C3C3C",
  "sideBar-background": "#181818",
  "tab-activeBackground": "#1F1F1F",
  "tab-activeBorderTop": "#0078D4",
  "tab-activeForeground": "#FFFFFF",
  "tab-border": "#2B2B2B",
  "tab-hoverBackground": "#1F1F1F",
  "tab-inactiveBackground": "#181818",
  "tab-inactiveForeground": "#9D9D9D",
  "textBlockQuote-background": "#2B2B2B",
  "textBlockQuote-border": "#616161",
  "textCodeBlock-background": "#2B2B2B",
  "textLink-activeForeground": "#4daafc",
  "textLink-foreground": "#4daafc",
  "textPreformat-background": "#3C3C3C",
  "textPreformat-foreground": "#D0D0D0",
  "widget-border": "#313131",
  // The workbench's defaults.
  "button-secondaryBorder": "rgba(204,204,204,.15)",
  "charts-blue": "#59a4f9",
  "charts-foreground": "#CCCCCC",
  "charts-green": "#89D185",
  "charts-orange": "#D18616",
  "charts-purple": "#B180D7",
  "charts-red": "#F14C4C",
  "charts-yellow": "#CCA700",
  "diffEditor-diagonalFill": "#cccccc33",
  "diffEditor-insertedLineBackground": "rgba(155,185,85,.2)",
  "diffEditor-insertedTextBackground": "#9ccc2c33",
  "diffEditor-removedLineBackground": "rgba(255,0,0,.2)",
  "diffEditor-removedTextBackground": "#ff000033",
  disabledForeground: "#CCCCCC80",
  "editor-findMatchHighlightBackground": "#EA5C0055",
  "editor-rangeHighlightBackground": "#ffffff0b",
  "editor-selectionBackground": "#264F78",
  "editorGroup-dropBackground": "rgba(83,89,93,.5)",
  "editorGutter-background": "#1F1F1F",
  "editorHoverWidget-background": "#202020",
  "editorHoverWidget-border": "rgba(204,204,204,.2)",
  "editorHoverWidget-foreground": "#CCCCCC",
  "editorStickyScroll-background": "#1F1F1F",
  "editorStickyScroll-shadow": "#000000",
  "editorStickyScrollHover-background": "#2A2D2E",
  "editorUnicodeHighlight-border": "#CCA700",
  "editorWidget-border": "rgba(204,204,204,.2)",
  "editorWidget-foreground": "#CCCCCC",
  "gitDecoration-addedResourceForeground": "#81b88b",
  "gitDecoration-deletedResourceForeground": "#c74e39",
  "inlineChatInput-border": "rgba(204,204,204,.2)",
  "inputOption-activeForeground": "#FFFFFF",
  "inputOption-hoverBackground": "#5a5d5e80",
  "inputValidation-errorBackground": "#5A1D1D",
  "inputValidation-errorBorder": "#BE1100",
  "list-activeSelectionBackground": "#04395E",
  "list-activeSelectionForeground": "#FFFFFF",
  "list-hoverBackground": "#2A2D2E",
  "list-inactiveSelectionBackground": "#37373D",
  "menu-selectionForeground": "#FFFFFF",
  "quickInputList-focusBackground": "#04395E",
  "quickInputList-focusForeground": "#FFFFFF",
  "sash-hoverBorder": "#0078D4",
  "scrollbar-shadow": "#000000",
  "scrollbarSlider-activeBackground": "rgba(191,191,191,.4)",
  "scrollbarSlider-background": "rgba(121,121,121,.4)",
  "scrollbarSlider-hoverBackground": "rgba(100,100,100,.7)",
  "settings-dropdownForeground": "#CCCCCC",
  "settings-textInputBorder": "#3C3C3C",
  "sideBarActivityBarTop-border": "#2B2B2B",
  "terminal-ansiBlack": "#000000",
  "terminal-ansiBlue": "#2472c8",
  "terminal-ansiBrightBlack": "#666666",
  "terminal-ansiCyan": "#11a8cd",
  "terminal-ansiGreen": "#0DBC79",
  "terminal-ansiMagenta": "#bc3fbc",
  "terminal-ansiRed": "#cd3131",
  "terminal-ansiWhite": "#e5e5e5",
  "terminal-ansiYellow": "#e5e510",
  "toolbar-hoverBackground": "#5a5d5e50",
  "tree-indentGuidesStroke": "#585858",
  "widget-shadow": "rgba(0,0,0,.36)",
  // What the configuration panel reads besides.
  "editorError-foreground": "#F14C4C",
  "editorWarning-foreground": "#CCA700",
  "statusBarItem-warningBackground": "#7a6400",
  "tree-tableOddRowsBackground": "rgba(204,204,204,.04)",
};

// What Claude Code's host answers get_code_colors with under that theme: each
// kind of code in the color of its TextMate scope.
export const CODE_COLORS = {
  control: "#C586C0",
  declaration: "#569cd6",
  modifier: "#569cd6",
  keyword: "#569cd6",
  constant: "#569cd6",
  self: "#569cd6",
  primitive: "#4EC9B0",
  type: "#4EC9B0",
  function: "#DCDCAA",
  variable: "#9CDCFE",
  property: "#9CDCFE",
  string: "#ce9178",
  number: "#b5cea8",
  regexp: "#d16969",
  comment: "#6A9955",
  operator: "#d4d4d4",
  wordOperator: "#569cd6",
  tag: "#569cd6",
  attribute: "#9cdcfe",
  selector: "#d7ba7d",
  style: "#9cdcfe",
  key: "#9cdcfe",
  inserted: "#b5cea8",
  deleted: "#ce9178",
  header: "#569cd6",
  styleValue: "#CE9178",
};

// The fonts are ones anyone can have: the system's for the interface, as VS
// Code's chat.fontFamily leaves it, Times for the agent's replies, and Fira
// Code for code, as chat.editor.fontFamily would set it.
export const REPLY_FONT = "Times";
export const CODE_FONT = "Fira Code";
export const CHAT_PX = 15.25;
export const CODE_PX = 12; // chat.editor.fontSize's default

// The settings the gallery shows: the VS Code ones the patch and its panel
// read, and both looks' sets, every setting the new look takes and the old
// look's as the configuration panel figure shows them.
const NEW = "claudeCodeUiPatch.newLook";
const OLD = "claudeCodeUiPatch";
export const SETTINGS = {
  "workbench.experimental.modernUI": true,
  "window.density.layout": "default",
  "chat.fontSize": CHAT_PX,
  "claudeCode.newLook": true,
  "claudeCode.useCtrlEnterToSend": true,
  [`${NEW}.chatHistoryFontSizeEm`]: 1.14,
  [`${NEW}.chatHistoryFontFamily`]: REPLY_FONT,
  [`${NEW}.chatCodeFontSizeEm`]: 0.92,
  [`${NEW}.chatInputHistoryMarkdown`]: true,
  [`${NEW}.chatFindBar`]: true,
  [`${NEW}.chatInputCtrlUpDownToHistory`]: true,
  [`${NEW}.chatInputMaxLines`]: 16,
  [`${NEW}.chatJumpToMessageButtons`]: true,
  [`${NEW}.chatPromptCacheTimeLeft`]: true,
  [`${NEW}.chatPromptHistoryButton`]: true,
  [`${NEW}.chatRawMarkdownButton`]: true,
  [`${NEW}.chatScrollToBottomDot`]: true,
  [`${NEW}.chatSessionCards`]: true,
  [`${NEW}.chatSuggestedTaskStartsInSideBar`]: true,
  [`${NEW}.chatToolGroupStatusChips`]: true,
  [`${NEW}.effortSyncFix`]: true,
  [`${NEW}.planPreviewCommentInputCtrlEnterToSend`]: true,
  [`${NEW}.useCtrlEnterToSendEverywhere`]: true,
  [`${OLD}.chatHistoryFontSize`]: 17.25,
  [`${OLD}.chatHistoryFontFamily`]: REPLY_FONT,
  [`${OLD}.chatHistoryBoldWeight`]: 700,
  [`${OLD}.chatHistoryParagraphSpacing`]: 1.75,
  [`${OLD}.chatInputHistoryFontSize`]: 13.25,
  [`${OLD}.chatInputHistoryFontFamily`]: CODE_FONT,
  [`${OLD}.chatCodeBlockFontSize`]: 14.25,
  [`${OLD}.chatCodeInlineFontSize`]: 14.25,
  [`${OLD}.codeFontFamily`]: CODE_FONT,
  [`${OLD}.chatDiffCardFontSize`]: 13,
  [`${OLD}.chatDiffCardLineNumbers`]: true,
  [`${OLD}.chatMathFontSizeEm`]: 1.1,
  [`${OLD}.planPreviewFontSize`]: 17,
  [`${OLD}.planPreviewFontFamily`]: REPLY_FONT,
  [`${OLD}.planPreviewCodeBlockFontSize`]: 14.25,
  [`${OLD}.planPreviewCodeInlineFontSize`]: 14.75,
  [`${OLD}.planPreviewCommentInputRows`]: 7,
  [`${OLD}.chatFindBar`]: true,
  [`${OLD}.chatInputCtrlUpDownToHistory`]: true,
  [`${OLD}.chatInputMaxLines`]: 20,
  [`${OLD}.chatPopupInputMaxLines`]: 15,
  [`${OLD}.chatJumpToMessageButtons`]: true,
  [`${OLD}.chatPromptHistoryButton`]: true,
  [`${OLD}.chatRawMarkdownButton`]: true,
  [`${OLD}.chatScrollToBottomDot`]: true,
  [`${OLD}.chatSessionCards`]: true,
  [`${OLD}.chatShowMoreAndLessAlign`]: "left",
  [`${OLD}.chatPermissionCodeMatchChatCodeBlock`]: true,
  [`${OLD}.chatPermissionCodeNoWrap`]: true,
  [`${OLD}.planPreviewCommentInputCtrlEnterToSend`]: true,
  [`${OLD}.useCtrlEnterToSendEverywhere`]: true,
};

// The page's styles ahead of Claude Code's own: VS Code's default webview
// sheet, the variables, and the font variables Claude Code's host writes.
export const css = () => `@layer vscode-default{
html{scrollbar-color:var(--vscode-scrollbarSlider-background) var(--vscode-editor-background)}
body{overscroll-behavior-x:none;background-color:transparent;color:var(--vscode-editor-foreground);
font-family:var(--vscode-font-family);font-weight:var(--vscode-font-weight);font-size:var(--vscode-font-size);margin:0;padding:0 20px}
img,video{max-width:100%;max-height:100%}
a{color:var(--vscode-textLink-foreground)}
a:focus,input:focus,select:focus,textarea:focus{outline:1px solid -webkit-focus-ring-color;outline-offset:-1px}
code{font-family:var(--monaco-monospace-font);color:var(--vscode-textPreformat-foreground);
background-color:var(--vscode-textPreformat-background);padding:1px 3px;border-radius:4px}
pre code{background-color:transparent;padding:0}
blockquote{background:var(--vscode-textBlockQuote-background);border-color:var(--vscode-textBlockQuote-border)}}
:root{${Object.entries(COLORS)
  .map(([name, color]) => `--vscode-${name}:${color}`)
  .join(";")};
--vscode-font-family:-apple-system,BlinkMacSystemFont,sans-serif;--vscode-font-size:13px;--vscode-font-weight:normal;
--vscode-editor-font-family:"${CODE_FONT}",Menlo,monospace;--vscode-editor-font-size:${CODE_PX}px;--vscode-editor-font-weight:normal;
--vscode-chat-font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Roboto',sans-serif;--vscode-chat-font-size:${CHAT_PX}px;
--transcript-width:1280px;color-scheme:dark}`;
