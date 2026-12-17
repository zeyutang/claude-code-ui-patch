# Claude Code UI Patch

[![VS Marketplace](https://badgen.net/vs-marketplace/v/zeyutang.claude-code-ui-patch?label=VS%20Marketplace)](https://marketplace.visualstudio.com/items?itemName=zeyutang.claude-code-ui-patch)
[![VS Marketplace downloads](https://badgen.net/vs-marketplace/d/zeyutang.claude-code-ui-patch)](https://marketplace.visualstudio.com/items?itemName=zeyutang.claude-code-ui-patch)
[![Open VSX](https://img.shields.io/open-vsx/v/zeyutang/claude-code-ui-patch?label=Open%20VSX)](https://open-vsx.org/extension/zeyutang/claude-code-ui-patch)
[![Open VSX downloads](https://img.shields.io/open-vsx/dt/zeyutang/claude-code-ui-patch)](https://open-vsx.org/extension/zeyutang/claude-code-ui-patch)

Patch Claude Code VS Code extension UI to provide finegrained settings for various UI details (font sizes, code blocks, diff cards, and more).

|                     Configuration Panel + Live Preview: New Look                      |
| :-----------------------------------------------------------------------------------: |
| ![Configuration panel and live preview, new look tab](assets/img/webview-newlook.png) |

|                     Configuration Panel + Live Preview: Old Look                      |
| :-----------------------------------------------------------------------------------: |
| ![Configuration panel and live preview, old look tab](assets/img/webview-oldlook.png) |

|      Previous and Next Turn, Scroll to Bottom      |
| :------------------------------------------------: |
| ![Chat navigation button](assets/img/composer.png) |

|              Find Bar               |              Status Bar Icon               |
| :---------------------------------: | :----------------------------------------: |
| ![Find bar](assets/img/findbar.png) | ![Status bar icon](assets/img/tooltip.png) |

|            Find Bar: Match and Match Block            |
| :---------------------------------------------------: |
| ![Find bar match](assets/img/findbar-match-block.png) |

## What This Extension Patches

Claude Code 2.1.333 and later can show a new look of the chat (`claudeCode.newLook`), and this extension keeps a set of patches for each look, applied in the look Claude Code shows.
Settings live under the `claudeCodeUiPatch.*` namespace (prefix omitted below), the new look's under `claudeCodeUiPatch.newLook.*`, and each defaults to Claude Code's native value.
The new look keeps Claude Code's own typography, sized off `chat.fontSize`, so its set sizes only the agent response, in em of `chat.fontSize`, and otherwise holds behavior and fixes.
Each tree shows every knob, what it targets, and what scales with what: an indented child follows its parent until you give it a value.
The exception is each tree's "Always applied" group, which has no setting: it fills in what the native interface leaves out, so installing the patch is the opt-in and uninstalling it is the undo.

### New Look

```text
chat.fontSize & chat.fontFamily        # native VS Code settings, which the new look's text follows
chat.editor.fontSize                   # native VS Code setting, which the new look's code follows

Chat Panel and Tab                     # settings under newLook.*, chat history only
   ├── chatHistoryFontSizeEm           # agent response, em of chat.fontSize, 0 -> native (1em)
   │      └── chatCodeFontSizeEm       # its code, em of chat.fontSize, 0 -> native
   ├── chatHistoryFontFamily           # agent response font, empty -> native
   └── chatInputHistoryMarkdown        # sent messages in Markdown, if On: code, bold, italic,
                                       #   lists, quotes (Claude Code 2.1.334+ draws the code itself)

Behavior                               # settings under newLook.*, e.g. newLook.chatFindBar
   ├── chatFindBar                     # working Cmd/Ctrl+F find bar in the chat, if On
   │      ├── chatFindBar{Next,Previous}MatchKeys       # extra match chords, comma-separated
   │      └── chatFindBar{Next,Previous}MatchBlockKeys  # block-skip chords atop Cmd/Ctrl+(Shift+)Enter
   ├── chatInputCtrlUpDownToHistory    # recall sent messages via Cmd/Ctrl+Up/Down only, if On
   │                                   #   (macOS: Cmd+Ctrl+A/E move to the input's start/end)
   ├── chatInputMaxLines               # input box: grow to N lines, 0 -> native
   ├── chatJumpToMessageButtons        # prev/next above the input box: jump turns, if On
   ├── chatPromptCacheTimeLeft         # input box: minutes left on a warm prompt cache, if On
   ├── chatPromptHistoryButton         # button left of prev/next: pick a message to jump to, if On
   ├── chatRawMarkdownButton           # response hover button: show its Markdown source, if On
   │                                   #   (Claude Code 2.1.339+: in a text reply's button row)
   ├── chatScrollToBottomDot           # button above the input box: scroll to newest, if On
   │                                   #   (in place of Claude Code's own Jump to bottom button)
   ├── chatSessionCards                # sidebar: recent session cards below the input box, if On
   ├── chatSuggestedTaskStartsInSideBar  # side bar: a suggested task's Start session starts it
   │                                   #   there, not in a new editor tab, if On
   ├── chatToolGroupStatusChips        # Focus view group row: Show Failed and Show Blocked chips
   │                                   #   that show just those calls, in their order, if On
   ├── effortSyncFix                   # push persisted effort level to a reloaded session if On
   ├── planPreviewCommentInputCtrlEnterToSend  # Cmd/Ctrl+Enter sends, plain Enter newlines if On
   └── useCtrlEnterToSendEverywhere    # native useCtrlEnterToSend reaches question cards and their
                                       #   "Other" box, the permission feedback box, and the plan
                                       #   comment box if On

Always applied                         # no setting; installing this patch is the opt-in
   ├── wheel reversal                  # chat and lists: turning the wheel back at the end scrolls
   ├── editor scrollbars               # hides scrollbars as editor.scrollbar.* hides them
   ├── permission text selection       # permission/question box: select and copy its text
   ├── expanded prompt header          # "Show more" opens over the reply below; the chat stays put
   │                                   #   (an open prompt keeps the wheel in its own scroller)
   ├── hidden cursor                   # macOS: a cursor hidden by typing hovers nothing until moved
   ├── session delete button           # session list rows: move a conversation to the Trash
   ├── untitled session stays          # opening the history keeps you on an Untitled session
   │                                   #   (Claude Code 2.1.339+ does this itself)
   ├── editor selection colors         # selected text in the editor's selection colors
   ├── session open landing            # an opened session shows its last lines at once, no jump
   ├── session view on return          # a session you go back to shows where you left it
   │                                   #   (Claude Code 2.1.339+ does this itself)
   ├── selection on a session switch   # a session you switch to shows your current selection
   ├── inline math spans               # fix for math rendering
   ├── compacted history               # a reopened session shows its turns from before compactions
   ├── bookmark notes                  # Bookmarks pane rows: annotate a bookmark with your own note
   ├── file link reveal                # a file link goes to the file's open tab in any group
   ├── side bar Cmd/Ctrl+W             # with focus in the secondary side bar, hides it instead of
   │                                   #   closing an editor tab (other extensions' webviews aside)
   ├── shell here-documents            # shell code blocks: a here-document's body reads as text
   ├── sticky copy button              # a code block's copy button stays in view as it scrolls
   ├── banner dismissal                # a dismissed banner stays away until the window reloads
   ├── autocompact card                # stays away in a workspace once answered or closed there,
   │                                   #   and for a model whose window your settings already set
   ├── agent map run time              # Agent map: a resumed agent is timed from its resume
   └── reload during a turn            # a reload while Claude is working reopens that session
```

### Old Look

```text
chat.fontSize & chat.fontFamily        # native VS Code settings, shared by every chat extension
   │                                   # therefore, this patch does NOT override them
   ├── input box
   ├── interface chrome (buttons, headers, token counts)
   ├── user messages + attachment chips (text font: see chatInputHistoryFontFamily)
   └── other chat extensions (Codex, Copilot, ...)

Chat Panel and Tab                     # chat history only, private to Claude Code
   ├── chatHistoryFontSize             # agent message text, 0 -> follows chat.fontSize
   ├── chatHistoryFontFamily           # agent message font, empty -> native UI font
   ├── chatHistoryBoldWeight           # weight of bold text in agent messages, 0 -> native (700)
   ├── chatHistoryParagraphSpacing     # visible gap between agent paragraphs, 1.0 = native
   ├── chatInputHistoryFontSize        # sent user message text, 0 -> follows chat.fontSize
   ├── chatInputHistoryFontFamily      # sent user message font, empty -> native chat font
   ├── chatCodeBlockFontSize           # fenced code blocks, 0 -> native
   │      └── chatCodeInlineFontSize   # inline code, 0 -> follows chatCodeBlockFontSize
   ├── chatMathRendering               # TeX math via bundled KaTeX if On
   │                                   #   (Claude Code 2.1.301+ does this itself)
   ├── chatMathFontSizeEm              # math size in em of chat text, 1.0 = match, 0 -> native
   └── diff cards                      # Edit / MultiEdit tool cards + expand modal
          ├── chatDiffCardFontSize     # diff code size, 0 -> native
          ├── chatDiffCardLineNumbers  # true file line numbers (when known) if On
          └── chatDiffCardThemeSync    # follow VS Code light/dark theme if On
                                       #   (Claude Code 2.1.267+ does this itself)

Plan Mode Markdown Preview
   ├── planPreviewFontSize             # preview text (headings scale with it), 0 -> native
   ├── planPreviewFontFamily           # preview font, empty -> native
   ├── planPreviewCodeBlockFontSize    # fenced code blocks, 0 -> native
   │      └── planPreviewCodeInlineFontSize      # 0 -> follows planPreviewCodeBlockFontSize
   └── select-and-comment UI
          ├── planPreviewCommentInputFontSize    # comment box text, 0 -> native
          ├── planPreviewCommentInputRows        # comment box height in rows, 0 -> native
          ├── planPreviewCommentQuoteFontSize    # selected-text quote, 0 -> native
          └── planPreviewCommentBadgeFontSize    # comment badge, 0 -> native

Behavior
   ├── chatFindBar                     # working Cmd/Ctrl+F find bar in the chat, if On
   │      ├── chatFindBar{Next,Previous}MatchKeys       # extra match chords, comma-separated
   │      └── chatFindBar{Next,Previous}MatchBlockKeys  # block-skip chords atop Cmd/Ctrl+(Shift+)Enter
   ├── chatInputCtrlUpDownToHistory    # recall sent messages via Cmd/Ctrl+Up/Down only, if On
   │                                   #   (macOS: Cmd+Ctrl+A/E move to the input's start/end)
   ├── chatInputMaxLines               # input box: grow to N lines + keep bottom gap, 0 -> native
   ├── chatPopupInputMaxLines          # question "Other" + permission box: N lines, 0 -> native
   ├── chatJumpToMessageButtons        # prev/next above input/permission box: jump turns, if On
   ├── chatPromptHistoryButton         # button left of prev/next: pick a message to jump to, if On
   │                                   #   (compaction summaries, /compact, /model, /effort and
   │                                   #   text-less messages start folded)
   ├── chatRawMarkdownButton           # response hover button: show its markdown source, if On
   ├── chatScrollToBottomDot           # button above input/permission box: scroll to newest, if On
   │                                   #   also auto-scrolls on a permission/question box only when
   │                                   #   already at the bottom, then follows the box as it settles
   │                                   #   (either button On: a question box dims the history like a
   │                                   #   permission box, and an open find bar lifts the dim)
   ├── chatSessionCards                # sidebar: recent session cards below the input box, if On
   │                                   #   (unsent drafts first, with a still dot; breathes orange
   │                                   #   while working, background tasks included, amber with a
   │                                   #   breathing title when it needs you, green when a finished
   │                                   #   turn is unseen)
   ├── chatShowMoreAndLessAlign        # "left" / "right", empty "" -> native
   ├── chatPermissionCodeMatchChatCodeBlock  # permission cmd: IN block's .85em (On) or .9em (Off)
   ├── chatPermissionCodeNoWrap        # permission cmd: no-wrap + h-scroll (On) or wrap (Off)
   ├── effortSyncFix                   # push persisted effort level to a reloaded session if On
   ├── planPreviewCommentInputCtrlEnterToSend  # Cmd/Ctrl+Enter sends, plain Enter newlines if On
   └── useCtrlEnterToSendEverywhere    # native useCtrlEnterToSend reaches question cards and their
                                       #   "Other" box, the permission feedback box, and the plan
                                       #   comment box if On

Always applied                         # no setting; installing this patch is the opt-in
   ├── permission focus ring           # focused permission/question box gets the input box's ring
   ├── question answer box reveal      # typing keeps the "Other" box's border and padding in view
   ├── wheel reversal                  # chat and lists: turning the wheel back at the end scrolls
   ├── attachment chip wheel           # input box: a plain wheel scrolls attachment chips sideways
   ├── editor scrollbars               # hides scrollbars as editor.scrollbar.* hides them
   ├── permission text selection       # permission/question box: select and copy its text
   ├── expanded prompt header          # "Show more" keeps the prompt on top in its own scroller
   ├── hidden cursor                   # macOS: a cursor hidden by typing hovers nothing until moved
   ├── session delete button           # session list rows: move a conversation to the Trash
   ├── untitled session stays          # opening the history keeps you on an Untitled session
   │                                   #   (Claude Code 2.1.339+ does this itself)
   ├── editor selection colors         # selected text in the editor's selection colors
   ├── input box redraw                # selecting chat text no longer redraws the input box
   ├── diff card release               # a session you switch away from no longer stays in memory
   ├── session open landing            # an opened session shows its last lines at once, no jump
   ├── session view on return          # a session you go back to shows where you left it
   │                                   #   (Claude Code 2.1.339+ does this itself)
   ├── selection on a session switch   # a session you switch to shows your current selection
   ├── inline math spans               # fix for math rendering
   ├── last turn delete                # prompt history: delete the last turn within 30s
   ├── compacted history               # a reopened session shows its turns from before compactions
   ├── bookmark notes                  # Bookmarks pane rows: annotate a bookmark with your own note
   ├── file link reveal                # a file link goes to the file's open tab in any group
   ├── side bar Cmd/Ctrl+W             # with focus in the secondary side bar, hides it instead of
   │                                   #   closing an editor tab (other extensions' webviews aside)
   ├── shell here-documents            # shell code blocks: a here-document's body reads as text
   ├── sticky copy button              # a code block's copy button stays in view as it scrolls
   ├── banner dismissal                # a dismissed banner stays away until the window reloads
   ├── autocompact card                # stays away in a workspace once answered or closed there,
   │                                   #   and for a model whose window your settings already set
   ├── agent map run time              # Agent map: a resumed agent is timed from its resume
   └── reload during a turn            # a reload while Claude is working reopens that session

Unified codeFontFamily                 # code font only; IN/OUT block, chrome, diff cards stay native
   ├── chat panel and tab  (fenced code + inline code)
   ├── plan mode preview   (fenced code + inline code)
   └── permission prompt   (command block)
```

## Using This UI Patch

### VS Code

Install from the **VS Code Marketplace**: [Claude Code UI Patch](https://marketplace.visualstudio.com/items?itemName=zeyutang.claude-code-ui-patch)

### VSCodium, Cursor, Windsurf, and other forks

Install from the **Open VSX Registry**: [Claude Code UI Patch](https://open-vsx.org/extension/zeyutang/claude-code-ui-patch)

### Get Claude Code patched

- **Panel controls:** Press `Cmd+Shift+P` / `Ctrl+Shift+P` (or `F1`) to open the Command Palette, then run **Claude Code UI Patch: Open Panel**. Or alternatively, click the `aA` item at the far right of the status bar.
  Use `▼`/`▲`, toggles an On/Off switch, and each row's sync dot shows green (in effect), yellow (waiting for a restart, or not applied yet), or red (unavailable on this Claude Code version).
  The status bar item takes the same colors for the look Claude Code shows, and its tooltip names the settings that can't apply.
  A tab for each look holds that look's set and its live preview, and its **Use this look** button switches Claude Code to that look after a window reload.
  When changes are pending, the header banner turns amber and becomes the apply button, labelled with the lightest restart that will do: **Refresh Webviews** for chat changes, **Restart Extensions** when a Plan Mode Preview change needs a fresh extension host, or **Reload Window** when neither is safe.
  Each one restarts Claude Code's sessions, which stops any reply in progress or background task.
- **Direct edits:** Font families, the math size (`chatMathFontSizeEm`), the input-box line cap, comment-box rows, and the "Show more/less" button alignment have no panel control, set them in VS Code Settings via direct edits. `claudeCodeUiPatch.*` settings apply on the next restart the banner offers.

### Claude Code in Its Own Extension Host

Claude Code can run in an extension host of its own, which the `extensions.experimental.affinity` setting gives it.
This extension works with that setup and can itself stay in the default host.

## Caveats

- A Claude Code update is patched as soon as it installs, and a toast says when: restart after it (its Reload Window, or VS Code's Restart Extensions), since a restart before it loads the update unpatched and takes another.
- `chatDiffCardLineNumbers` numbers lines from the file only for edits made in the live session: cards replayed from history, failed edits, and `replace_all` edits count from 1.
- Each look takes only its own settings: the `newLook.*` ones apply in the new look, and the rest in the old look, the Plan Mode preview included.
- `chatHistoryBoldWeight` restyles bold text, not headings, and a font without a cut at the chosen weight falls back to its nearest one.
- `chatMathRendering` bundles KaTeX (MIT code, fonts under SIL OFL 1.1, licenses in `assets/katex/`) for the chat only, not the Plan Mode preview.
- `chatRawMarkdownButton` shows the source of agent responses only, not of thinking, tool output, compact summaries, or command results.
  A webview reload shows every response rendered again.
- `chatFindBar` searches what you and Claude wrote and the tools' inputs and outputs, not the chat's own labels, and finds math by its TeX source.
  Matches count from the latest message, so `Enter` steps back toward the start of the conversation and `Shift`+`Enter` forward.
- The find bar's Search Folded Content toggle counts a collapsed Focus view group's matches by what its steps hold, so the count can shift a little once the group opens.
- `chatSessionCards` shows local sessions in the sidebar chat only, those you left with an unsent message first, then the rest by the message you last sent or prompt you last answered.
- `newLook.chatPromptCacheTimeLeft` shows the minutes only when the model selector's tooltip has them, so not before a reply has used the cache, nor after a model, effort or fast mode change until the next reply.
- `newLook.chatToolGroupStatusChips` shows the calls a group's counts are made of, so where a count includes a failure a background task reported later, its chip shows the whole group.
- A reopened conversation shows its turns from before each compaction, within the chat's own limit of about 600 rows, past which the oldest tool calls drop first.
- Last turn delete in the old look's prompt history works on the last turn only, within 30 seconds and before Claude uses a tool that can leave changes behind, such as editing a file or running a command.
- Bookmark notes are stored with Claude Code's own bookmarks, and without this patch the next bookmark change in that conversation drops them.
- Cmd/Ctrl+W hides the secondary side bar from Claude Code's chat (Claude Code 2.1.348 and later) and from the bar's title, tabs and the views VS Code draws there, while another extension's webview view there keeps VS Code's own Cmd/Ctrl+W, since VS Code reports no focus for it.
  Keyboard Shortcuts lists it as Hide Secondary Side Bar, where you can remove it.
