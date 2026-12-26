# Claude Code UI Patch

[![VS Marketplace](https://badgen.net/vs-marketplace/v/zeyutang.claude-code-ui-patch?label=VS%20Marketplace)](https://marketplace.visualstudio.com/items?itemName=zeyutang.claude-code-ui-patch)
[![VS Marketplace downloads](https://badgen.net/vs-marketplace/d/zeyutang.claude-code-ui-patch)](https://marketplace.visualstudio.com/items?itemName=zeyutang.claude-code-ui-patch)
[![Open VSX](https://img.shields.io/open-vsx/v/zeyutang/claude-code-ui-patch?label=Open%20VSX)](https://open-vsx.org/extension/zeyutang/claude-code-ui-patch)
[![Open VSX downloads](https://img.shields.io/open-vsx/dt/zeyutang/claude-code-ui-patch)](https://open-vsx.org/extension/zeyutang/claude-code-ui-patch)

Patch Claude Code VS Code extension UI to provide finegrained settings for various UI details (font sizes, code blocks, diff cards, and more).

|                         Configuration Panel + Live Preview: New Look                         |
| :------------------------------------------------------------------------------------------: |
| ![Configuration panel and live preview, new look tab](assets/img/gallery/panel-new-look.png) |

## Gallery

Each figure shows the new look with this patch, beside Claude Code's own where the two differ.
The theme is Dark Modern, with replies in Times and code in Fira Code.
Settings omit their `claudeCodeUiPatch.newLook.` prefix.

### Chat Panel and Tab

|                                                    Agent Response Type                                                     |                                                     Sent Messages in Markdown                                                      |
| :------------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------: |
| ![The same response in the chat's font, and in Times at 1.14em with its code at 0.92em](assets/img/gallery/reply-type.png) | ![A sent message with its Markdown marks, and with bold, italic, lists and a quote rendered](assets/img/gallery/sent-markdown.png) |
|                           `chatHistoryFontSizeEm`, `chatHistoryFontFamily`, `chatCodeFontSizeEm`                           |                                                     `chatInputHistoryMarkdown`                                                     |

### Behavior

|                                                                Find Bar                                                                 |                                                            Search in Folded Content                                                             |
| :-------------------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------: |
| ![The find bar over the chat, its matches highlighted and a ruler beside the block of the current one](assets/img/gallery/find-bar.png) | ![With Search Folded Content on, a match inside a collapsed group of tool calls, which the find bar opened](assets/img/gallery/find-folded.png) |
|                                                   `chatFindBar`, with its key chords                                                    |                                                                  `chatFindBar`                                                                  |

|                                          Prompt History                                          |                                                                 Failed and Blocked Calls                                                                 |
| :----------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------: |
| ![The numbered list of sent messages above the input box](assets/img/gallery/prompt-history.png) | ![A group of tool calls with Show Failed and Show Blocked chips, and the same group showing its failed calls alone](assets/img/gallery/status-chips.png) |
|                                    `chatPromptHistoryButton`                                     |                                                                `chatToolGroupStatusChips`                                                                |

|                                                  Buttons Above the Input Box                                                   |                                                     Session Cards                                                     |
| :----------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------: |
| ![Buttons above the input box: prompt history, previous message, next message, latest message](assets/img/gallery/buttons.png) | ![Recent sessions as cards below the input box, each with a mark for its state](assets/img/gallery/session-cards.png) |
|                         `chatPromptHistoryButton`, `chatJumpToMessageButtons`, `chatScrollToBottomDot`                         |                                                  `chatSessionCards`                                                   |

|                                                       Suggested Task in the Side Bar                                                        |
| :-----------------------------------------------------------------------------------------------------------------------------------------: |
| ![A task Claude suggests, and the session that its Start session button starts in the same side bar](assets/img/gallery/suggested-task.png) |
|                                                     `chatSuggestedTaskStartsInSideBar`                                                      |

|                                                   Raw Markdown                                                   |                                                          Input Box Height                                                          |
| :--------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------: |
| ![A response, and its Markdown source after a press on the button below it](assets/img/gallery/raw-markdown.png) | ![A long draft scrolled in Claude Code's input box, and shown whole in one that grows further](assets/img/gallery/input-lines.png) |
|                                             `chatRawMarkdownButton`                                              |                                                        `chatInputMaxLines`                                                         |

|                                          Cmd/Ctrl+Enter in Every Box                                           |                                          Plan Comments                                           |
| :------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------: |
| ![A question card with a typed answer of two lines, sent by Cmd/Ctrl+Enter](assets/img/gallery/ctrl-enter.png) | ![A comment of two lines on a plan, sent by Cmd/Ctrl+Enter](assets/img/gallery/plan-comment.png) |
|                                         `useCtrlEnterToSendEverywhere`                                         |                             `planPreviewCommentInputCtrlEnterToSend`                             |

|                                                        Message Recall                                                         |                                            Prompt Cache Time Left                                            |
| :---------------------------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------------: |
| ![A draft in which Up moves the cursor, and the last message brought back by Cmd/Ctrl+Up](assets/img/gallery/recall-keys.png) | ![The minutes left on the prompt cache, beside the mode in the input box](assets/img/gallery/cache-time.png) |
|                                                `chatInputCtrlUpDownToHistory`                                                 |                                          `chatPromptCacheTimeLeft`                                           |

### Always Applied

|                                                  Session Delete Button                                                  |                                                  Permission Text Selection                                                   |
| :---------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------: |
| ![A trash button on a Session history row, which asks "sure?" before it deletes](assets/img/gallery/session-delete.png) | ![A command in a question card that a drag leaves unselected, and selected with the patch](assets/img/gallery/card-text.png) |

|                                                           Compacted History                                                           |                                       Expanded Prompt Header                                        |
| :-----------------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------: |
| ![A reopened session that starts at its compaction, and one that shows the turns before it](assets/img/gallery/compacted-history.png) | ![A long prompt folded, and opened over the reply below it](assets/img/gallery/expanded-prompt.png) |

|                                       Inline Math Spans                                        |                                 Shell Here-Documents                                  |
| :--------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------: |
| ![Formulas left as dollar signs, and the same ones typeset](assets/img/gallery/math-spans.png) | ![A here-document colored as shell code, and as text](assets/img/gallery/heredoc.png) |

|                                            Sticky Copy Button                                             |                                            Agent Map Run Time                                            |
| :-------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------: |
| ![A scrolled code block without its copy button, and with it in view](assets/img/gallery/copy-button.png) | ![An agent resumed 43 seconds ago, timed at 5 hours and at 43 seconds](assets/img/gallery/agent-map.png) |

|                                                   Side Bar Cmd/Ctrl+W                                                   |                                                   File Link Reveal                                                   |
| :---------------------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------: |
| ![Cmd/Ctrl+W in the chat closing an editor tab, and hiding the side bar instead](assets/img/gallery/side-bar-close.png) | ![A file link opening a second tab of the file, and going to the tab already open](assets/img/gallery/file-link.png) |

|                                               Banner Dismissal                                               |                                            Selection on a Session Switch                                             |
| :----------------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------------------: |
| ![A dismissed usage banner back in the next session, and one that stays away](assets/img/gallery/banner.png) | ![A session showing the 6 lines it last had, and the 24 lines selected now](assets/img/gallery/selection-switch.png) |

|                                               Bookmark Notes                                               |                                        Editor Selection Colors                                         |
| :--------------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------------------: |
| ![The Bookmarks pane with a note on each bookmark, one being typed](assets/img/gallery/bookmark-notes.png) | ![Selected text in the chat's own color, and in the editor's](assets/img/gallery/selection-colors.png) |

## What This Extension Patches

Claude Code 2.1.333 and later can show a new look of the chat (`claudeCode.newLook`), and this extension keeps a set of patches for each look, applied in the look Claude Code shows.
Settings live under the `claudeCodeUiPatch.*` namespace (prefix omitted below), the new look's under `claudeCodeUiPatch.newLook.*`, and each defaults to Claude Code's native value.
The new look's set is below, and the old look's is in [README-oldlook.md](README-oldlook.md).
The new look keeps Claude Code's own typography, sized off `chat.fontSize`, so its set sizes only the agent response, in em of `chat.fontSize`, and otherwise holds behavior and fixes.
The tree shows every knob, what it targets, and what scales with what: an indented child follows its parent until you give it a value.
The exception is its "Always applied" group, which has no setting: it fills in what the native interface leaves out, so installing the patch is the opt-in and uninstalling it is the undo.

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
   │                                   #   (Claude Code 2.1.347+ does this itself)
   ├── chatPromptHistoryButton         # button left of prev/next: pick a message to jump to, if On
   ├── chatRawMarkdownButton           # button after a response's copy and bookmark buttons: show
   │                                   #   its Markdown source, if On
   ├── chatScrollToBottomDot           # button above the input box: scroll to newest, if On
   │                                   #   (in place of Claude Code's own Jump to bottom button)
   ├── chatSessionCards                # sidebar: recent session cards below the input box, if On
   ├── chatSuggestedTaskStartsInSideBar  # side bar: a suggested task's Start session starts it
   │                                   #   there, not in a new editor tab, if On
   ├── chatToolGroupStatusChips        # Focus view group row: Show Failed and Show Blocked chips
   │                                   #   that filter it to just those calls, and a group you open
   │                                   #   stays open and in view as a response streams in, if On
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
   ├── drag selection from outside     # a drag selects chat text even when the focus was elsewhere
   ├── session name edits              # only Enter saves a name you are editing: clicking elsewhere
   │                                   #   or leaving the session discards it and closes its box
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

## Using This UI Patch

### VS Code

Install from the **VS Code Marketplace**: [Claude Code UI Patch](https://marketplace.visualstudio.com/items?itemName=zeyutang.claude-code-ui-patch)

### VSCodium, Cursor, Windsurf, and other forks

Install from the **Open VSX Registry**: [Claude Code UI Patch](https://open-vsx.org/extension/zeyutang/claude-code-ui-patch)

### Get Claude Code patched

- **Panel controls:** Press `Cmd+Shift+P` / `Ctrl+Shift+P` (or `F1`) to open the Command Palette, then run **Claude Code UI Patch: Open Panel**. Or alternatively, click the `aA` item at the far right of the status bar.
  Use `▼`/`▲`, toggles an On/Off switch, and each row's sync dot shows green (in effect), yellow (waiting for a restart, or not applied yet), or red (unavailable on this Claude Code version, or not working as it should in the chat).
  The status bar item takes the same colors for the look Claude Code shows, and its tooltip names the settings behind a red one.
  An always-applied fix that doesn't work as it should in the chat turns it red too.
  Such a fix has no row, so every dot can be green, and the tooltip and a note above the rows name it.
  A tab for each look holds that look's set and its live preview, and its **Use this look** button switches Claude Code to that look after a window reload.
  When changes are pending, the header banner turns amber and becomes the apply button, labelled with the lightest restart that will do: **Refresh Webviews** for chat changes, **Restart Extensions** when a Plan Mode Preview change needs a fresh extension host, or **Reload Window** when neither is safe.
  Each one restarts Claude Code's sessions, which stops any reply in progress or background task.
- **Direct edits:** Font families, the math size (`chatMathFontSizeEm`), the input-box line cap, comment-box rows, and the "Show more/less" button alignment have no panel control, set them in VS Code Settings via direct edits. `claudeCodeUiPatch.*` settings apply on the next restart the banner offers.

### Claude Code in Its Own Extension Host

Claude Code can run in an extension host of its own, which the `extensions.experimental.affinity` setting gives it.
This extension works with that setup and can itself stay in the default host.

## Caveats

- A Claude Code update is patched as soon as it installs, and a toast says when: restart after it (its Reload Window, or VS Code's Restart Extensions), since a restart before it loads the update unpatched and takes another.
- Each look takes only its own settings: the `newLook.*` ones apply in the new look, and the rest in the old look, the Plan Mode preview included.
- `chatRawMarkdownButton` shows the source of agent responses only, not of thinking, tool output, compact summaries, or command results.
  A webview reload shows every response rendered again.
- `chatFindBar` searches what you and Claude wrote and the tools' inputs and outputs, not the chat's own labels, and finds math by its TeX source.
  Matches count from the latest message, so `Enter` steps back toward the start of the conversation and `Shift`+`Enter` forward.
- The find bar's Search Folded Content toggle counts a collapsed Focus view group's matches by what its steps hold, so the count can shift a little once the group opens.
- `chatSessionCards` shows local sessions in the sidebar chat only, those you left with an unsent message first, then the rest by the message you last sent or prompt you last answered.
- With `newLook.chatToolGroupStatusChips` on, the chat doesn't scroll along with a response while a group you opened is in view.
  Fold the group, scroll past it, press a button that goes to the latest message, or send a message, and it does again.
- `newLook.chatPromptCacheTimeLeft` shows the minutes only when the model selector's tooltip has them, so not before a reply has used the cache, nor after a model, effort or fast mode change until the next reply.
- A reopened conversation shows its turns from before each compaction, within the chat's own limit of about 600 rows, past which the oldest tool calls drop first.
- Bookmark notes are stored with Claude Code's own bookmarks, and without this patch the next bookmark change in that conversation drops them.
- Cmd/Ctrl+W hides the secondary side bar from Claude Code's chat (Claude Code 2.1.348 and later) and from the bar's title, tabs and the views VS Code draws there, while another extension's webview view there keeps VS Code's own Cmd/Ctrl+W, since VS Code reports no focus for it.
  Keyboard Shortcuts lists it as Hide Secondary Side Bar, where you can remove it.
