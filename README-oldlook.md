# Claude Code UI Patch: Old Look

[Claude Code UI Patch](README.md) keeps a set of patches for each look of Claude Code's chat, and this page holds the old look's: the look before Claude Code 2.1.333, and since then wherever the new look is off (`claudeCode.newLook`).
[Using This UI Patch](README.md#using-this-ui-patch) and the [Caveats](README.md#caveats) both looks share are in the README.

|                         Configuration Panel + Live Preview: Old Look                         |
| :------------------------------------------------------------------------------------------: |
| ![Configuration panel and live preview, old look tab](assets/img/gallery/panel-old-look.png) |

## What This Extension Patches

Settings live under the `claudeCodeUiPatch.*` namespace (prefix omitted below), and each defaults to Claude Code's native value.
The tree shows every knob, what it targets, and what scales with what: an indented child follows its parent until you give it a value.
The exception is its "Always applied" group, which has no setting: it fills in what the native interface leaves out, so installing the patch is the opt-in and uninstalling it is the undo.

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
   │                                   #   breathing title when it needs you, green once a turn
   │                                   #   finishes, until you do something in the session)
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
   ├── drag selection from outside     # a drag selects chat text even when the focus was elsewhere
   ├── session name edits              # only Enter saves a name you are editing: clicking elsewhere
   │                                   #   or leaving the session discards it and closes its box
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

## Old Look Caveats

- `chatDiffCardLineNumbers` numbers lines from the file only for edits made in the live session: cards replayed from history, failed edits, and `replace_all` edits count from 1.
- `chatHistoryBoldWeight` restyles bold text, not headings, and a font without a cut at the chosen weight falls back to its nearest one.
- `chatMathRendering` bundles KaTeX (MIT code, fonts under SIL OFL 1.1, licenses in `assets/katex/`) for the chat only, not the Plan Mode preview.
- Last turn delete in the prompt history works on the last turn only, within 30 seconds and before Claude uses a tool that can leave changes behind, such as editing a file or running a command.
