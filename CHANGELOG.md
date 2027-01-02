# Changelog

## Unreleased

- In the new look, the find bar (`newLook.chatFindBar`) is a little roomier and fully covers Claude Code's count of changed lines, whose top edge used to show above it.
- With `chatSessionCards` or `newLook.chatSessionCards` on:
  - a card you have seen to no longer turns green again, and a green one no longer turns back into a ring at a window reload, when a session in another window finishes at about the same time
  - a finished session that a terminal, another window or an editor tab also has open stays green and unread while another session is on screen, instead of going back to a ring

## 1.9.7

- With `chatSessionCards` or `newLook.chatSessionCards` on, the cards go by Claude Code's own rule for which sessions are working or need you, as the count on its icon does in the new look:
  - a session whose turn is over turns green even while a command or a monitor it started still runs, instead of showing as working until that ends
  - from when you do something in that session until the command or monitor ends, its card shows the working mark standing still, in the new look the three dots of the task count under the input box, which are green before that
  - a message from another session that waits for your review turns its card amber
  - a session at work or waiting on you in a terminal or another window has a hollow mark

## 1.9.6

- With `chatSessionCards` or `newLook.chatSessionCards` on:
  - a card that a finished turn turned green is still green after a window reload or a restart of the extensions, until you do something in its session
  - a green session is marked unread in Claude Code too, so its Session history and its list of sessions show a dot for it, and in the new look the count on its icon now includes a green session that is not on screen
  - a finished session that Claude Code brings on screen, such as one you pick in its list of sessions in another view, stays green until you do something in it

## 1.9.5

- With `chatSessionCards` or `newLook.chatSessionCards` on, the open session's card turns green when its turn finishes, as the other cards do, instead of going back to a ring, and stays green until you click, type or scroll in the chat, even after you leave for another desktop or window and come back.
- A drag across the chat's text selects it even when the focus was elsewhere, such as in a file or the terminal, instead of only putting the cursor in the input box (always applied).

## 1.9.4

- In the new look, the find bar (`newLook.chatFindBar`) sits a little below the title bar instead of touching it, and its close button lines up with the side bar's own.
- In a narrow view, such as the side bar at its default width, the find bar (`chatFindBar`, `newLook.chatFindBar`) moves its counter and match buttons to a second row, instead of running past the right edge with its close button.
- With `newLook.chatSessionCards` on, the three dots of a working session's card move as those of Claude Code's own working line do, instead of fading in and out.
- With `chatSessionCards` or `newLook.chatSessionCards` on, a session that created or updated an artifact no longer shows as working once its turn has ended.
- Only `Enter` saves a session's name you are editing, in the chat's header or in the session list: a click elsewhere discards the edit, as `Escape` does, instead of saving it (always applied).
- Leaving a session while you edit its name, such as by a session card or the New Session button, discards the edit and closes its box, instead of keeping the box open over the next session (always applied).

## 1.9.3

- In the new look, the Show raw Markdown button (`newLook.chatRawMarkdownButton`) sits after the copy and bookmark buttons of every response that has them, and no longer in the left gutter beside some responses.

## 1.9.2

- With `newLook.chatToolGroupStatusChips` on:
  - Show Failed and Show Blocked show just those calls in a group that also holds background agents' reports, instead of opening the whole group
  - the chips filter a group you opened yourself, which shows every call again once you release them, while a group a chip opened folds again
  - a group you open stays open as a response goes on, instead of folding at the end of the turn or after a message you send meanwhile
  - the chat stays where it is while a group you opened is in view, instead of scrolling along with the response
- With `newLook.chatSessionCards` on, a working session's card shows the new look's own three dots instead of a single dot, and the amber dot of one waiting on you has a halo.
- The status bar item turns red when a patch is in place but doesn't work as it should in the chat, and its tooltip says what went wrong:
  - a setting's dot in the panel turns red too, for instance when the Show raw Markdown button (`chatRawMarkdownButton`, `newLook.chatRawMarkdownButton`) leaves the response beside its source
  - an always-applied fix has no dot, so a note above the panel's rows names it, for instance when a session list row shows two delete buttons

## 1.9.1

- Cmd+W (Ctrl+W on Windows and Linux) in the secondary side bar hides the side bar instead of closing an editor tab, from Claude Code's chat and from the views VS Code draws there (always applied).
- With `newLook.chatToolGroupStatusChips` on:
  - the chips read Show Failed and Show Blocked
  - Show Failed also shows just the failed calls where a failure came without an error, such as a web page answering 404, tests failing in a command that itself succeeded, or a background command failing later, instead of opening the whole group
- In the new look, the find bar's block ruler (`newLook.chatFindBar`) sits just left of the conversation instead of running through its text.
- `newLook.chatSuggestedTaskStartsInSideBar` starts a suggested task in the side bar chat when you press its Start session button there, instead of in a new editor tab.
- The status bar item turns red while a setting in use can't apply on this Claude Code version.
- The status bar item and its tooltip follow the look Claude Code shows, or both while Claude Code picks one, and the tooltip marks values waiting for a reload and names settings that can't apply.
- In the panel:
  - a setting not yet in Claude Code's files shows a yellow dot instead of a green one, and the banner offers to try again
  - a setting that can't apply no longer hides the banner's reload button, and the banner's tooltip names it
  - each look's tab lists the always-applied fixes this Claude Code version has no place for
- Working again on Claude Code 2.1.347 and later:
  - the Show raw Markdown button (`chatRawMarkdownButton`, `newLook.chatRawMarkdownButton`) replacing a response with its source, instead of adding the source above it
  - the new look's session rows keeping one delete button, the one that asks "sure?", instead of showing Claude Code's own beside it

## 1.9.0

- `newLook.chatToolGroupStatusChips` shows Failed and Blocked chips on a Focus view group's row, each opening the group to just those calls, in their order.
- The session cards (`chatSessionCards`, `newLook.chatSessionCards`) have a hairline below them on which a mark in Claude's clay color shows which part of the row is in view.
- With `chatFindBar` or `newLook.chatFindBar` on:
  - Search Folded Content folds back the groups, thinking blocks, prompts and tool output it opened once a search lands elsewhere, so each search starts from the folds as they were before it
  - `Enter` keeps stepping after a match in a tool's longer output, instead of moving into the chat
  - in the new look, Search Folded Content also finds text in the calls `newLook.chatToolGroupStatusChips` leaves out of a group
- Working again on Claude Code 2.1.345 and later:
  - a reopened conversation's turns from before each compaction
  - a reopened conversation's compaction rows showing whether the compaction was automatic or manual, and from how many tokens

## 1.8.10

- Working again on Claude Code 2.1.341 and later:
  - a click on a permission or question card's text keeping the keyboard on the card, so a number you type answers it
  - a reload during a long turn reopening its session
- Working again on Claude Code 2.1.340 and later:
  - closed usage, settings-file, credential and wrap-up banners staying closed in every view of the window
- With a permission or question card up on Claude Code 2.1.341 and later, the buttons above the input box (`chatScrollToBottomDot`, `chatJumpToMessageButtons`, `chatPromptHistoryButton`, and their `newLook.` forms) show once, above the card, and a prompt history list open on the input box closes.

## 1.8.9

- `newLook.chatPromptCacheTimeLeft` shows the minutes left on a warm prompt cache in the input box, beside the mode, whenever the model selector's tooltip shows them.
- In the new look, the session cards (`newLook.chatSessionCards`) are taller, sit further below the input box, and size their titles with `chat.fontSize` as the look's other small text does.
- The session cards (`chatSessionCards`, `newLook.chatSessionCards`) show a session started in an editor tab, such as by a suggested task's Start session button, or in a terminal in the same folder, without a visit to Session history.
- The session list's delete button works again on Claude Code 2.1.341 and later (always applied).
- In the new look, the session list's delete button sits left of the rename button, draws the trash icon of the look's queued messages, turns red under the pointer as theirs does, and leaves the row's buttons where the look puts them (always applied).
- In the new look on Claude Code 2.1.337 and later, a session list row stays highlighted again while the pointer crosses its buttons (always applied).
- With `chatFindBar` or `newLook.chatFindBar` on:
  - a Search Folded Content toggle in the find bar also finds text in collapsed Focus view groups, closed thinking blocks, and folded tool output, and opens what holds a match when you step to it or pause typing on it
  - with the toggle off, the new look's folded tool output no longer counts as matches
  - the find bar no longer counts the copy of a prompt in the new look's pinned line or the hidden copy of a diff card's removed lines in the old look, which show nowhere

## 1.8.8

- In the new look, pressing a text-only response's Show raw Markdown button (`newLook.chatRawMarkdownButton`) leaves the button and the response's copy and bookmark buttons where they are, and the response's raw Markdown, or the response rendered again, extends upward from them.
- The microphone's tooltip, such as "Microphone access is off", covers the buttons above the input box (`chatScrollToBottomDot`, `chatJumpToMessageButtons`, `chatPromptHistoryButton`, and their `newLook.` forms) as other tips do.
- With `chatSessionCards` or `newLook.chatSessionCards` on:
  - the cards span the sidebar's whole width, and the New session and hide buttons at their ends are gone
  - cards you scroll and then leave without opening a session scroll back 2 seconds later
  - in the new look, the cards' corners take the secondary side bar's corner radius

## 1.8.7

- With `newLook.chatRawMarkdownButton` on:
  - the Show raw Markdown button after a text-only response's copy and bookmark buttons centers its icon as they do
  - raw Markdown shows at the size of the chat's code blocks
- Hover popups from the input box's footer, such as the session idle note, cover the buttons above the box (`chatScrollToBottomDot`, `chatJumpToMessageButtons`, `chatPromptHistoryButton`, and their `newLook.` forms) as other tips do.

## 1.8.6

- Deleting a session from the session list works right after you leave it for another session in the same tab or the sidebar, such as by archiving it, instead of saying it is still open in this window.
  A session still at work out of view gets a message saying so (always applied).
- Working again on Claude Code 2.1.339 and later:
  - `useCtrlEnterToSendEverywhere` and `newLook.useCtrlEnterToSendEverywhere`
  - `chatInputCtrlUpDownToHistory` and `newLook.chatInputCtrlUpDownToHistory`, in the new look from a typed draft too
  - `newLook.chatInputHistoryMarkdown`, its bullet lists included
  - a session you switch to showing your current selection
  - inline math spans that Claude Code leaves as text
- In the new look on Claude Code 2.1.339 and later, a text-only response's Show raw Markdown button (`newLook.chatRawMarkdownButton`) sits after its copy and bookmark buttons.
- In the new look, the session cards' New session and hide buttons (`newLook.chatSessionCards`) draw their icons at the send button's icon size, and on Claude Code 2.1.339 and later New session keeps its icon.
- In the new look on Claude Code 2.1.339 and later, a code block's copy button, when pinned as you scroll, matches the look's restyled button (always applied).

## 1.8.5

- Working again on Claude Code 2.1.335 and later:
  - the "Autocompact now defaults to ..." card staying away once you answer or close it in a workspace, and for a model whose autocompact window your settings set
  - a compacted conversation picking up a turn a reload interrupted
- On Claude Code 2.1.336 and later, a reopened conversation's turns from before each compaction show Claude's narration as the later turns do.
- In the new look, the Show raw Markdown button (`newLook.chatRawMarkdownButton`) centers on its response's dot.
- In the new look, the buttons above the input box (`newLook.chatScrollToBottomDot`, `newLook.chatJumpToMessageButtons`, `newLook.chatPromptHistoryButton`) draw their icons at the send button's icon size, which grows with `chat.fontSize`.

## 1.8.4

- Claude Code's "Autocompact now defaults to ..." card stays away in a workspace once you answer or close it there, and never shows for a model whose autocompact window your settings already set (always applied).
- The Refresh Webviews hover now says that Claude Code's sessions restart.
- In the new look, the Show raw Markdown button (`newLook.chatRawMarkdownButton`) moves to the left gutter beside each response, and on a long response stays in view under your message pinned to the top of the chat.
- With the find bar on (`chatFindBar` and `newLook.chatFindBar`), a search with more than about 500 matches in view highlights all of them.
- A Claude Code update is patched as soon as it installs, and a toast and the status bar then offer Reload Window, after which the update runs patched with no second restart.
- A restart that comes while a patch is still being written now asks for one more, where every patch had shown as applied.
- While any extension's update waits to load, the apply button offers Reload Window instead of Restart Extensions, which would leave that update waiting.

## 1.8.3

- Working again on Claude Code 2.1.334 and later:
  - a reopened conversation's compaction rows showing whether the compaction was automatic or manual, and from how many tokens
  - bookmark notes in the Bookmarks pane
- The new look's set leaves out last turn delete, so its prompt history list (`newLook.chatPromptHistoryButton`) has no delete buttons.
- In the new look, a code block's copy button stays in view while you scroll, wherever the pointer is, in a reply that holds math too (always applied).
- With the scroll-to-bottom, jump or prompt history buttons on, the input box's menus (add, slash commands, model, mode) open at full height again: in the new look they had shrunk to about one row, and in the old look the mode menu had.
- In the new look, the Show raw Markdown button (`newLook.chatRawMarkdownButton`) shows a quieter label until hovered, and a reply's timestamp no longer shows through it.
- In the prompt history, opening a compaction's fold shows that compaction alone rather than every compaction of the conversation, and those it had brought into view fold again (`chatPromptHistoryButton` and `newLook.chatPromptHistoryButton`).
- In the new look, Show more opens a sent message downward over the reply below it, and the rest of the chat stays where it was (always applied).
- In the new look with `editor.scrollbar.vertical` hidden (always applied):
  - a sent message's Show less lines up with its Show more
  - Bookmarks pane rows keep their note button in line with Remove bookmark
  - a permission card's command box keeps its room on the right
  - the slash command, model and output style lists keep their rows in line with the rest of their menu
  - with only that scrollbar hidden, the look's own scrollbars hide too
- With `newLook.chatInputHistoryMarkdown` on, sent messages show `> ` quotes, nested ones included.

## 1.8.2

- Working again on Claude Code 2.1.334 and later:
  - `useCtrlEnterToSendEverywhere` and `newLook.useCtrlEnterToSendEverywhere`
- In the new look, with `newLook.useCtrlEnterToSendEverywhere` on, `Cmd`/`Ctrl`+`Enter` sends a question card's answers as `1` does, also on a card that came up while an expand button in the chat had focus.
- In the new look, the prompt history list (`newLook.chatPromptHistoryButton`) takes the input box's width and corners.
- In the new look, a session list row stays highlighted while the pointer is on its buttons, the button under the pointer highlights on top of it, and the delete button keeps its size (always applied).
- In the new look, the Show raw Markdown button (`newLook.chatRawMarkdownButton`) takes the style of Claude Code's own Run in background button.
- In the new look, the buttons above the input box stand as far apart from each other as from the box.

## 1.8.1

- New in the new look's set:
  - `newLook.chatHistoryFontSizeEm` sizes agent responses in em of `chat.fontSize`, `newLook.chatCodeFontSizeEm` sizes their code, and `newLook.chatHistoryFontFamily` sets their font
  - `newLook.chatInputHistoryMarkdown` shows your sent messages with minimal Markdown: code blocks, inline code, bold, italic, and bullet and numbered lists (all but the code on Claude Code 2.1.334 and later, which draw the code themselves)
- The panel's New look tab shows `chat.fontSize` as 1em, on a line of its own where you type a size.
- In the new look:
  - the buttons above the input box and the session cards below it sit closer to the box
  - the buttons above a permission or question card sit just as close to it, and move aside for the mascot on its top edge
  - the scroll-to-bottom button (`newLook.chatScrollToBottomDot`) shows in place of Claude Code's own Jump to bottom button
  - the tips of the buttons above the input box and of the session cards take the look's own tip size and style
  - a session list row's highlight no longer flickers as the pointer crosses its buttons (always applied)

## 1.8.0

- Claude Code's new look (`claudeCode.newLook`) now takes a patch set of its own, with its own settings under `claudeCodeUiPatch.newLook.*`, and keeps the look's own typography.
  The existing settings make up the old look's set and leave the new look native.
- The panel has a tab for each look, holding its settings and live preview, and a Use this look button that switches Claude Code's look after a window reload.
- In the new look:
  - the raw markdown button (`newLook.chatRawMarkdownButton`) is a Show raw Markdown button under each response, staying in view above the input box on a long response
  - replies no longer open with a blank line while the raw markdown button is on
  - the buttons above the input box, the session cards' buttons, and the session list's delete button match the look's own, and the buttons above the input box move aside for the start screen's mascot
  - bookmark notes follow the look's Bookmarks pane, and an open prompt on top keeps the look's own Show less row (always applied)

## 1.7.9

- Working again on Claude Code 2.1.333 and later:
  - the plan preview's text, comment quote, and comment box sizes
  - the plan preview's Add Comment button keeping the interface font with `planPreviewFontFamily` set
- In Claude Code's new look (`claudeCode.newLook`), the plan preview's comment quote, comment box, and comment badge sizes now apply too, and inline code there follows `planPreviewCodeBlockFontSize`.
- Selected text in Claude Code's new look (`claudeCode.newLook`) now takes the editor's selection colors as well, the input box and images included (always applied).

## 1.7.8

- Working again on Claude Code 2.1.333 and later:
  - a reopened conversation's turns from before each compaction
  - `chatDiffCardLineNumbers`
  - opening a session without a jump
  - the mouse wheel scrolling the attachment chips sideways
  - a dismissed banner staying away in the window's other Claude Code views and after a view reload
  - the session list's buttons sitting clear of the list's scrollbar
- In a reopened conversation, each `Compacted chat` row now sits where the summarized turns end, ahead of the messages that compaction kept.
- Claude Code's new look (`claudeCode.newLook`, 2.1.333 and later) now takes the patch's chat styles too, from fonts and sizes to the find bar and the raw markdown button.
  The look keeps its own selection colors, permission focus ring, and sticky copy button, and `chatRawMarkdownButton` no longer upsets the layout of its replies.

## 1.7.7

- A session you switch to now shows your current editor selection in its input box (always applied).
- Opening or reloading a window no longer spends about a second re-checking Claude Code's files when nothing changed.
- With Claude Code in an extension host of its own (`extensions.experimental.affinity`), the apply button offers Restart Extensions where that is enough, rather than always Reload Window.

## 1.7.6

- Working again on Claude Code 2.1.332 and later:
  - `chatInputCtrlUpDownToHistory`, where `Cmd`/`Ctrl`+`Up` also reaches the getting-started screen's choices
  - the prompt history's delete buttons (`chatPromptHistoryButton`)
  - the session cards' hide button (`chatSessionCards`)
  - a dismissed banner staying away in the window's other Claude Code views and after a view reload
- With `useCtrlEnterToSendEverywhere` on, `Cmd`/`Ctrl`+`Enter` sends AskUserQuestion answers again on Claude Code 2.1.331 and later, from the `Other` box or anywhere else in the card, once every question has an answer.
- With `chatSessionCards` on, the session a card opens shows your current editor selection in its input box.
- `chatFindBar` no longer matches the chat's own labels, such as `Thinking`, tool names, `IN` and `OUT`, and timestamps.

## 1.7.5

- Working again on Claude Code 2.1.331 and later:
  - a reopened conversation's turns from before each compaction
  - `chatDiffCardLineNumbers`
  - `chatInputCtrlUpDownToHistory`, where adding `Shift` still selects to the start or end of the message
  - `chatScrollToBottomDot` leaving you where you were reading when a prompt arrives
  - a session you go back to showing what you were reading
  - a reload or extension restart during a turn reopening that session
  - the mouse wheel scrolling the attachment chips sideways
  - a file reference going to the file's open tab, with or without a line number
  - here-documents in shell code blocks colored as strings
  - a session switch freeing the previous session's diff cards
  - on macOS, the pointer hidden by typing lighting up nothing in a diff card
  - the find bar's option toggles showing the editor's icons (`chatFindBar`)

## 1.7.4

- A dismissed banner above the input box now stays away in every session of the window until it reloads or the extensions restart, for the usage-limit warning, the settings-file parse warning, the two-credentials warning, and the wrap-up notice at a usage limit (always applied).
  A usage limit you have hit, or a new settings error or credential warning, still shows.
- In the Agent map, a resumed agent now shows the time of its current run rather than the time since it first started (always applied).
- The Bookmarks pane's notepad button is now the size of the pane's own bookmark button.
- Working again on Claude Code 2.1.329 and later:
  - a reopened conversation's turns from before each compaction
  - `useCtrlEnterToSendEverywhere` in the AskUserQuestion `Other` box and the permission feedback box
- On Claude Code 2.1.330 and later, the AskUserQuestion `Other` box again keeps its edges in view as you type a long answer.

## 1.7.3

- A plain mouse wheel over the attachment chips now scrolls them sideways (always applied).
- Going back to a session you had scrolled up in now shows what you were reading, with the Focus view folds you opened still open (always applied).
- A code block's copy button now stays in view while you scroll through a long block (always applied).
- The panel's rows now alternate in VS Code's `tree.tableOddRowsBackground` shade.
- `chatFindBar` now counts matches from the latest message, so `Enter` and `Cmd`/`Ctrl`+`Enter` step back toward the start of the conversation, and their `Shift` forms forward.
  A query lands on the first match back from where you were reading.
- On Claude Code 2.1.325 and later, the prompt history's delete buttons are back (`chatPromptHistoryButton`).

## 1.7.2

- A reload or extension restart while Claude is working now reopens that session, also in a turn running over 10 minutes, and Claude Code picks up the interrupted step where it can (always applied).
- With `chatSessionCards` on:
  - a card keeps its place after a window reload when several windows are open
  - sessions you leave with an unsent message come first, with a still dot
  - answering a permission or question prompt moves a session forward as sending a message does
  - a working session's circle breathes orange, one waiting on a prompt shows amber with its title breathing, and one whose background task still runs keeps breathing until it ends
- With `chatFindBar` on:
  - a query lands on the first match from where you were reading when you began typing, and a match already in view no longer scrolls the chat
  - switching sessions searches the new session, whose count reads `? of n` until you step to a match or change the query
  - the match count is exact up to 200000 (was `20000+`)
  - text only screen readers get, such as a hidden copy of each of your messages, no longer matches

## 1.7.1

- With `chatSessionCards` on, a card or the New session button clicked from outside the chat, such as from an editor or the terminal, now puts the cursor in that session's input box.
- The panel's Behavior rows now say what each toggle adds or changes.

## 1.7.0

- On Claude Code 2.1.319 and later, `chatDiffCardLineNumbers` numbers lines from the file again.
- With `editor.scrollbar.vertical` or `editor.scrollbar.horizontal` set to `hidden`, the Claude Code view hides that scrollbar too, as editors do.
- Turning the mouse wheel back at the end of the chat, or of another scrolling area such as the input box or a menu, now scrolls at once instead of waiting for a pause (always applied).
- A conversation reopened after a compaction now shows its turns from before each compaction, with a "Compacted chat" row at each, rather than starting at the last summary (always applied).
- With `chatPromptHistoryButton` on, each compaction is an entry holding its summary.
  These entries start folded, as do messages with no text and the echoes of `/compact`, `/model`, and `/effort`.
- With `chatSessionCards` on:
  - a new session gets its card once you send it a message, Claude starts working in it, or you leave it with an unsent message
  - cards are as tall as the input box's attachment chips, and the buttons at the strip's ends match the jump buttons
- Text in a permission or question box can now be selected and copied, and dragging across an option selects its text without choosing it (always applied).

## 1.6.5

- On Claude Code 2.1.314 and later, math in the chat draws with its own fonts again: `\neq` had shown as a box, and other symbols in a substitute font.
- With `chatSessionCards` on, a card's circle breathes while its session is working, instead of staying filled.
  A finished turn you have not seen shows a solid green circle instead of a clay ring, and a waiting permission or question prompt always shows a solid clay one.
- With `chatSessionCards` on, cards slide to their new places: a card that moves first passes over the others, and a new session's card slides in from the left end, pushing the others right.
  Scrolling the cards with the mouse wheel settles on a whole card as soon as the wheel slows, instead of pausing and then gliding on after the wheel stops.
  Clicking a card while the cards are scrolled no longer shifts them back by a card.
- In a shell code block in the chat, a here-document, such as a commit message after `<<'EOF'`, is colored as a string through its closing line, apart from the `$` expansions of an unquoted one such as `<<EOF`.
  Its body had been colored as shell code: an apostrophe colored everything up to the next apostrophe as a string, and words such as `in` and `for` as keywords.
  Always applied, no setting.

## 1.6.4

- New `chatSessionCards` setting: along the bottom of the sidebar chat, below its input box, a strip of cards for your local sessions, the one where you last sent a message first, scrolling sideways through every session that is not archived.
  A click opens that session as the Session history list does.
  Buttons at the strip's ends start a new session and hide the secondary side bar.
  Changing a session's model or effort, or running a slash command, does not count as a message.
  Each card's circle is filled while the session is working, and turns clay while it needs you: a permission or question prompt, or a finished turn you have not seen.
  The card of the session on screen joins the chat above it, and also carries a blue line along its bottom when `window.density.layout` is compact.
- Switching sessions no longer keeps the previous session's transcript in memory, which had made a window that switched often grow slower until it was reloaded.
- Switching to a long session is faster: the find bar's match colors and the selection colors no longer add work to every redraw of the chat.
- Opening a session no longer jumps: its last lines show at once instead of sitting behind the input box until the view scrolls down to them.
- Clicking a file reference in the chat, such as `README.md:42`, goes to the tab where that file is already open, in whichever editor group holds it, instead of opening a second copy in the active group.
  An image already showing in VS Code's image preview still opens a second tab in the active group.
  Always applied, no setting.
- With `chatPromptHistoryButton` on, every entry in the prompt history has a delete button, and only the last one works: for 30 seconds after that message appears in the list, and until Claude uses a tool that can leave changes behind, such as editing a file or running a command.
  The other buttons are greyed out, and hovering one says why.

## 1.6.3

- On Claude Code 2.1.307 and later, a long message of yours opened with "Show more" shows its last lines and its "Show less" button again, which had been cut off below the message's edge.
  "Show less" now stays at the bottom of the open message while you scroll through it, and at the end it sits below the last line instead of covering it.
- The panel's tab shows its own icon instead of a generic file icon.
- On Claude Code 2.1.285 and later, with `chatPromptHistoryButton` on, the last entry in the prompt history has a delete button: click it, then "sure?", and that turn stops and leaves the conversation, its reply and transcript lines included, as if the prompt had never been sent.
  Only the last turn has one, so delete one turn at a time to go further back.
  Always applied, no setting of its own.
- Deleting a conversation from the session list no longer opens a dialog: click its delete button, then the "sure?" that takes the place of the row's buttons, and the conversation moves to the Trash.
- The session list's buttons sit further in from the right edge, where the list's scrollbar no longer covers them.
- `chatFindBar` has Match Case, Match Whole Word, and Use Regular Expression toggles in its input, as the editor's find widget does, each with a hover tip, and they stay as you left them after a reload.
  An invalid regular expression shows its error under the input.
- `chatFindBar` opens on the chat header and covers its New session button, which used to show past the bar's right edge.
- The prompt history's hide button is one line tall, like the delete button on the last entry, and sits closer to the entry's left edge and its text, which leaves the messages more of the list's width.
  The list's icons grow and shrink with `chat.fontSize`, as its text does.
- On macOS, with `chatInputCtrlUpDownToHistory` on, `Cmd`+`Ctrl`+`A` and `Cmd`+`Ctrl`+`E` move the caret to the very start and end of the message you are typing.
- On Claude Code 2.1.286 and later, each row of the Bookmarks pane has a notepad button that adds a note of your own, which the row then shows in place of the response's opening line.
  `Enter` or clicking away keeps the note, `Escape` leaves it as it was, and emptying the box removes it.
  Always applied, no setting.
- With `chatScrollToBottomDot` on, a permission or question prompt that arrives while you are reading further up the chat leaves you there again on Claude Code 2.1.302 and later, instead of scrolling you down to it.

## 1.6.2

- Text you select in the chat shows in the editor's selection color, following your theme, and in its inactive selection color once the chat loses focus.
  Always applied, no setting.
- Dragging a selection across the chat no longer redraws the input box on every mouse move, which leaves long conversations less work per move.
  Always applied, no setting.
- `chatFindBar` finds math in agent responses by its TeX source, so a query such as `\pi` or `\frac{a}{b}` highlights each formula that contains it.
  The match and its block ruler no longer vanish a moment after the bar scrolls to a formula, and the symbols a formula renders, such as `π`, no longer match.
- `chatFindBar` keeps up with your typing in a long conversation, and a query with many matches no longer slows the chat down while the bar is open.
  Closing the bar right after typing no longer leaves its matches highlighted.
- With `chatRawMarkdownButton` on, scrolling a long conversation no longer stalls each time a different message pins to the top.
- The prompt history's hide button is larger and sits under the message number, where the list's scrollbar no longer covers it.
- More inline math in agent responses renders as math on Claude Code 2.1.301 and later instead of keeping its dollar signs.
  Always applied, no setting; prices, shell variables, and template placeholders such as `$5 and $10`, `$PATH:$HOME`, and `$END$` still show as text.
- With `chatDiffCardLineNumbers` on, the line numbers in diff cards and their expanded view sit a few pixels in from the left edge, matching the room above and below them.

## 1.6.1

- New `chatPromptHistoryButton` setting: a button above the input box, left of the jump buttons, lists your messages in the conversation, numbered from 1, each in at most two lines with line breaks shown as `\n`.
  Clicking one jumps to it as the jump buttons do, and the list stays open so you can hop between messages until `Escape` closes it.
  A message's hover button hides it behind a slim fold that brings it back on a click, and it stays hidden in that conversation.
- Opening the chat's history dropdown while on an Untitled session no longer switches the chat to the session you had open before it, a running one included.
  Always applied, no setting.
- `chatRawMarkdownButton` works again on Claude Code 2.1.301 and later, where agent responses had lost their raw markdown button.
- Claude Code 2.1.301 and later render math in agent responses themselves, so there `chatMathRendering` shows as Native and bundles nothing.
- `chatMathFontSizeEm` now defaults to `0`, which keeps the native math size, and on Claude Code 2.1.301 and later it sizes the math Claude Code renders, with `chatMathRendering` on or off.
  A setting still at its old default of `1` is reset once on upgrade, so nothing you see changes.
- With `chatMathRendering` off, or after a restore, math in agent responses on Claude Code 2.1.301 and later renders in its own KaTeX fonts again rather than fallback glyphs.
  The next apply puts back the font files 1.6.0 had removed.

## 1.6.0

- `chatCodeBlockFontSize`, `chatDiffCardFontSize`, and the five plan preview sizes now default to `0`, which keeps Claude Code's native size, as the other size settings already did.
  Any other value pins that size, the old default value included.
  On Claude Code 2.1.300 and later the native sizes follow `chat.fontSize` and `chat.editor.fontSize`, while a pinned size stays put when either changes.
  At `0` the panel shows the size Claude Code renders, so the first `▼`/`▲` starts from there.
  A setting still at its old default value is reset once on upgrade, so nothing you see changes.
- Rows in the session list (the chat's history dropdown and the sidebar list), archived or not, get a delete button beside their archive or unarchive button, which moves the conversation to the Trash once you confirm.
  Always applied, no setting; a conversation still open in a tab, another window, or a terminal stays until you close it there.
- On macOS, the mouse pointer that hides while you type now stays inert until you move it, so a button the growing input box slides under it no longer pops a tooltip or lights up.
  Always applied, no setting; a click still lands where the pointer rests.
- `chatDiffCardFontSize` and `chatDiffCardLineNumbers` apply again on Claude Code 2.1.300 and later, where diff cards had gone back to the native size and lost their line numbers.
- `planPreviewFontSize`, `planPreviewCodeBlockFontSize`, `planPreviewCommentQuoteFontSize`, `planPreviewCommentInputFontSize`, and `planPreviewCommentBadgeFontSize` apply again on Claude Code 2.1.300 and later.

## 1.5.5

- `useCtrlEnterToSendEverywhere` applies again on Claude Code 2.1.290 and later, where the AskUserQuestion `Other` box and the permission feedback box had gone back to submitting on a plain `Enter`.
- `chatMathRendering` now bundles KaTeX 0.19.0 (was 0.18.1), so `\reflectbox`, `\mapsfrom`, and braced delimiter sizes such as `\big{(}` render instead of showing as red source.
  Characters missing from KaTeX's own fonts now fall back to the platform's math font before Times New Roman, and a numbered `align` or `gather` ending in `\\` shows the empty numbered row LaTeX gives it.

## 1.5.4

- `chatMathRendering` renders math in agent responses again on Claude Code 2.1.286 and later.
- `chatRawMarkdownButton` works again on Claude Code 2.1.286 and later, where agent responses had lost their raw markdown button.
- `useCtrlEnterToSendEverywhere` applies again on Claude Code 2.1.286 and later, where the AskUserQuestion `Other` box and the permission feedback box had gone back to submitting on a plain `Enter`.
- With `chatDiffCardLineNumbers` on, diff cards again number their lines by the file's real line numbers on Claude Code 2.1.285 and later, instead of counting from 1 within the snippet.

## 1.5.3

- `chatRawMarkdownButton` works again on Claude Code 2.1.282 and later, where agent responses had lost their raw markdown button.
- `useCtrlEnterToSendEverywhere` applies again on Claude Code 2.1.280 and later, where the AskUserQuestion `Other` box and the permission feedback box had gone back to submitting on a plain `Enter`.
- With `chatDiffCardLineNumbers` on, diff cards again number their lines by the file's real line numbers on Claude Code 2.1.274 and later, instead of counting from 1 within the snippet.
- With `chatScrollToBottomDot` on, an arriving permission prompt again leaves the chat where it is while you read back through history on Claude Code 2.1.275 and later, and answering one no longer jumps you to the bottom.

## 1.5.2

- New `chatRawMarkdownButton` setting: each agent response grows a button, on hover, that swaps the rendered markdown for the source Claude wrote and back.
  The button rides the left gutter on the line through the message dots, clear of both the response's own text and the copy button on a code block, and pins under the user message stuck to the top of the chat once the response's own top scrolls away.
  It shows while the pointer is anywhere at that response's height, the gutter included.
  The raw view follows your chat code font and size, and each response switches on its own.
  A response reading as source keeps its button in place, faded until you hover it.
- A message of yours opened with "Show more" now stays stuck to the top like a collapsed one, capped at half the chat with its own scrollbar, so a wheel over it reads the message and never moves the response beneath it.
  "Show less" shows the message's start again.

## 1.5.1

- With `useCtrlEnterToSendEverywhere` on, `Cmd`/`Ctrl`+`Enter` in the AskUserQuestion `Other` box now sends your answers.
  It sends once every question has an answer and moves to the next question until then, instead of doing nothing on a single-question popup or on the last question.

## 1.5.0

- Pending changes no longer always cost a window reload.
  The panel banner, the status-bar link, and the update toast now offer the lightest restart that applies what is pending: **Refresh Webviews** for chat changes, **Restart Extensions** when a Plan Mode Preview change needs a fresh extension host, and **Reload Window** when neither is safe (right after a Claude Code update, or with a Claude Code chat open in an editor tab).
- After a **Refresh Webviews** apply, the chat rows go green on their own instead of staying amber until the next window reload.

## 1.4.12

- `chatDiffCardThemeSync` no longer reports as broken on Claude Code 2.1.267, which syncs diff cards to the VS Code light/dark theme on its own.
  The panel now shows that row as `Native` with a green dot instead of a red "unavailable on this Claude Code version" one, and no longer offers an apply that would change nothing.
  On Claude Code 2.1.266 and earlier the setting still works as before.

## 1.4.11

- Settings changes no longer rewrite Claude Code's chat bundle when it is already in the state your settings ask for, so a change with nothing to apply now leaves the files on disk untouched.

## 1.4.10

- `useCtrlEnterToSendEverywhere` applies again on Claude Code 2.1.261, where the AskUserQuestion `Other` box and the permission feedback box had gone back to submitting on a plain `Enter`.
- With `chatScrollToBottomDot` or `chatJumpToMessageButtons` on, an arriving permission prompt again leaves the chat where it is while you read back through history on Claude Code 2.1.261, and answering one no longer jumps you to the bottom.

## 1.4.9

- The previous/next turn and scroll-to-bottom buttons now step aside while a banner opens over the input box (the session feedback survey, the review prompt), instead of covering its buttons and its dismiss control.
  They come back as soon as the banner is answered or dismissed.

## 1.4.8

- The panel's live preview now includes the Plan Mode select-and-comment popup, so the comment quote, the comment box (its text size and its rows), and the comment badge can all be tuned by eye like the rest of the preview.

## 1.4.7

- `useCtrlEnterToSendEverywhere` applies again on Claude Code 2.1.245, where it had gone back to submitting on a plain `Enter` in the AskUserQuestion `Other` box and the permission feedback box.
- With `chatDiffCardLineNumbers` on, diff cards again number their lines by the file's real line numbers on Claude Code 2.1.245, instead of counting from 1 within the snippet.
- With `chatScrollToBottomDot` or `chatJumpToMessageButtons` on, an arriving permission prompt no longer pulls the chat down while you read back through history, and when you are already at the bottom it now scrolls the whole way instead of stopping a popup's height short.

## 1.4.6

- The previous/next turn and scroll-to-bottom buttons no longer cover a notice banner above the input box (Remote Control, rate limit, a browser or debugger or Jupyter connection, a settings file that failed to parse).
  They now sit above the banner, leaving its text and its dismiss button clear.

## 1.4.5

- Patches now re-apply as soon as a Claude Code auto-update lands, instead of waiting for the next settings change or window reload.
  Previously an update could leave the freshly installed bundle running with native styling until something else re-triggered the patcher.

## 1.4.4

- Add `claudeCodeUiPatch.chatPopupInputMaxLines`: how many lines the AskUserQuestion `Other` box and the permission feedback box grow to before they scroll (clamped to 70% of the window height).
  `0` keeps the native fixed 120px cap, which fits fewer lines the larger the chat font.

## 1.4.3

- Typing a long answer in the AskUserQuestion `Other` box no longer pins the text flush against the popup's scroll edge with the box's bottom padding and border hidden from view.
  When the question list has to scroll, it now keeps the box's edges visible around the caret.
  Always applied, no setting; the permission prompt's feedback box never had this problem.

## 1.4.2

- `chatHistoryParagraphSpacing` now multiplies the visible gap between paragraphs, the native margins plus the line leading, so `2` looks twice as far apart as `1`.
  Previously only the hairline native margins scaled, the constant leading dwarfed them, and even `5` read as roughly double.
- With `chatInputMaxLines` set, the text no longer paints one line away from the caret while editing at the box's cap (it could fall a line behind after deleting back to a line end).
- Add `claudeCodeUiPatch.useCtrlEnterToSendEverywhere`, off by default: with Claude Code's `useCtrlEnterToSend` on, the AskUserQuestion `Other` box and the permission feedback box also insert a newline on `Enter` and submit on `Cmd`/`Ctrl`+`Enter`, following the native setting live.
  The Plan Mode comment box follows it too, with its value from the last reload.
- The panel's knobs and live preview now respond to each click or settings edit immediately, and a burst of quick changes patches the bundle once instead of once per change.
- The panel's status banner is now the reload control: when it turns amber it reads "Click here ...", replacing the Reload Window link at the bottom.
- The panel now ends with a "Behavior" section, mirroring the README tree: the feature toggles move there, each named for the surface it changes, like "Chat panel or tab: add FindBar (Cmd/Ctrl+F)", and the two surface sections keep the font, size, diff card, and math knobs.
  The plan section's text knob is now labeled "Claude's drafted plan".
  The status-bar tooltip keeps just the two surface sections, and the plan comment send key keeps its setting with no panel row ("Cmd/Ctrl + Enter to send everywhere" already reaches the plan comment box).

## 1.4.1

- Add an "agent bold weight" knob that sets the weight of bold text in agent messages, for more contrast against the regular weight.
  It steps by 100 between 400 and 900, applies to bold runs rather than headings, and shows in the live preview's second sample paragraph.

## 1.4.0

- Add a live preview to the panel (opened from the status bar) that shows agent and user messages, inline and fenced code, and the Plan Mode preview at the true size, font, and paragraph spacing from your settings.
  It updates as you change the font, size, and paragraph-spacing knobs, so you can tune them by eye and reload the window once at the end instead of after each change.
- Add a "user message input" size knob for the chat input box.
  It applies live from the panel with no reload, driving the built-in `chat.fontSize`.
- Lay the panel out with the controls and the live preview side by side.
  The effort-level indicator sync is no longer shown as a knob in the panel or its tooltip, and still applies on its own.
- Diff cards with line numbers on avoid re-applying their editor options when the gutter is unchanged, trimming the work done on each render.

## 1.3.9

- With the scroll-to-bottom or previous/next buttons on, the chat input no longer stutters when something opens, filters, or closes inside it, such as the `@` file picker or the slash-command menu narrowing its list as you type.
  The rule that dimmed history under a permission or question box was re-styling the whole transcript on each of those, which grew with the conversation: measured at 3ms over 40 messages and 10ms over 150.

## 1.3.8

- With diff card line numbers on, an Edit card now relabels its gutter with the file's real line numbers the moment the edit's result lands, instead of rebuilding the whole diff about a second later.
  The rebuild re-tokenized both sides and recomputed the diff from scratch, so the numbers arrived with a visible redraw that stuttered the rest of the UI, typing included.
- Diff card line numbers no longer hold a second copy of every tool result (whole files read, whole command outputs) for the life of the window, and no longer re-scan the edited file on every render of the card.

## 1.3.7

- The focused permission or question box now gets the same soft ring as the chat input box, tinted with its own border color; natively only the border color changes.
  It has no setting: installing the patch is the opt-in, so a default install now patches Claude Code (and asks for its one reload) where it used to leave it untouched.
- With the scroll-to-bottom or previous/next buttons on, a permission or question box dims the chat history to 40% again, and opening the find bar lifts the dim so you can read and navigate while you search.
  A question box now dims like a permission box does; natively it leaves the history bright.
- With the scroll-to-bottom button on, a permission or question box arriving while you sit at the bottom now scrolls the history down to the box's settled position instead of stopping short of it.

## 1.3.6

- Add `claudeCodeUiPatch.chatInputCtrlUpDownToHistory`, off by default: `Cmd`+`Up`/`Down` (macOS, leaving `Ctrl`+`Up`/`Down` to Mission Control) or `Ctrl`+`Up`/`Down` (Windows/Linux) recalls previous/next sent messages from anywhere in the chat input, and plain `Up`/`Down` only moves the caret.
  Off = native: plain `Up`/`Down` recalls once the caret sits at the input's very start/end, which overshoots when holding `Up`/`Down` through a multi-line draft.

## 1.3.5

- Fix the previous/next message buttons while a permission or question box is up.
  They misplaced the newest user message, so next jumped straight to the bottom instead of stopping at it, previous skipped over it scrolling up, and previous crept past the first message instead of dimming there.

## 1.3.4

- Add `claudeCodeUiPatch.chatHistoryParagraphSpacing`, a multiplier on the gap between agent-message paragraphs (default `1` = native).
  It scales the native `em` margins, so the spacing still tracks `chatHistoryFontSize`; `1.2` is 20% looser and `0` closes the gap.

## 1.3.3

- With the scroll-to-bottom or previous/next buttons on, the chat history is no longer dimmed to 40% while a permission or question box is up, so it stays readable while you navigate; the native dim returns when both are off.
- The next-message button now glides to the bottom when no later user message exists below, dimming only at the bottom.
  It used to dim anywhere inside the latest turn, exactly where reading history under a pending permission box leaves you.

## 1.3.2

- Fix the find bar's block ruler painting over the pinned user-message header while scrolling; the ruler now spans only the visible part of its block.
- The scroll-to-bottom and previous/next message buttons now also sit above the top-right corner of the permission or question box while it replaces the input box, where they used to disappear.
- With the scroll-to-bottom button on, an incoming permission request or question no longer scrolls the chat history to the bottom while you are reading it.
  The scroll still happens when the view is already at the bottom.
- Clicking the scroll-to-bottom button no longer moves focus (matching the jump buttons), so a permission box's keyboard shortcuts keep working after a click.

## 1.3.1

- Fix the scroll-to-bottom and previous/next message buttons painting over the input box's pop-up menus (the `@` file picker, the mode and model menus): the buttons now hide while any such menu is open.

## 1.3.0

- Add `claudeCodeUiPatch.chatFindBar`, off by default: `Cmd`/`Ctrl`+`F` in the chat (tab or sidebar) opens a find bar that highlights matches with a "k of n" counter and, unlike the native search box, actually moves between them.
  Next/previous follow your Find Next / Find Previous keybindings (single chords); `Escape` closes.
  Block-skip buttons jump between the blocks that hold matches, and a ruler beside the transcript marks the current block; nothing auto-expands.
  Block skip is also on `Cmd`/`Ctrl`+`Enter` (shifted for previous), and all four navigation buttons take extra comma-separated chords via `chatFindBar{Next,Previous}MatchKeys` / `chatFindBar{Next,Previous}MatchBlockKeys`.
- The scroll-to-bottom and jump buttons now show prompt hover tips: "Scroll to Bottom", "Previous Message", "Next Message".
- Rename the settings link in the panel and the status-bar tooltip from "Open VS Code Settings" to "Open Settings", which stays accurate on forks.
- Tighten every settings description in `package.json` to one concise shape: what the setting controls, one behavior note, and the `0`/`Empty`/`Off = native` closing shorthand.

## 1.2.1

- The patcher now locates Claude Code through the extensions API, so it works unchanged on VS Code forks (VSCodium, Cursor, code-server, ...), remote hosts, portable installs, and custom `--extensions-dir` locations, always targeting the copy the current window loads.
- Install folders pending deletion (leftovers of an uninstall, update, or downgrade) are never selected as the patch target.

## 1.2.0

- Add `claudeCodeUiPatch.chatMathRendering`: render TeX math in agent chat messages with a bundled KaTeX (`$…$`, `$$…$$`, `\(…\)`, `\[…\]`), off by default.
  Code blocks and inline code are left untouched, and currency like `$5 and $10` stays literal; `$$…$$` alone on its line(s) renders as display math, inline otherwise.
  Invalid TeX shows KaTeX's red error span with the raw source instead of breaking the message.
- Add `claudeCodeUiPatch.chatMathFontSizeEm`: math size in `em`, relative to the surrounding chat text, defaulting to `1.0` (match the text); KaTeX's own document-oriented default is `1.21`.
- Add `claudeCodeUiPatch.chatInputHistoryFontSize`: text size in px for your sent messages in the chat history, `0` (follow the native `chat.fontSize`) by default.
  It shows in the panel and the status-bar summary as "user message history"; attachment chips and slash-command echoes keep the native size.
- Add `claudeCodeUiPatch.chatInputHistoryFontFamily`: font family for the text of your sent messages in the chat history, empty (native) by default.
  Attachment chips, the "Show more"/"Show less" buttons, slash-command echoes, the input box, and the agent transcript keep their native fonts.
- Fix `claudeCodeUiPatch.chatDiffCardLineNumbers` re-applying needlessly at every activation whenever the scroll-to-bottom button or the jump buttons were also on.

## 1.1.13

- `claudeCodeUiPatch.chatDiffCardLineNumbers` now numbers diff-card lines by their true position in the edited file whenever the edit's location is known, instead of always restarting at 1.
  Cards replayed from history, failed edits, and `replace_all` edits keep the 1-based fallback; the expand modal shows the same numbers.
- The line-number gutter is now as narrow as the shown digits require, replacing the fixed two-digit minimum.
- Remove the diff card's dead left strip in the side-by-side view.
- Add ~5px of breathing room where the two panes' line numbers meet in the inline (narrow) view.

## 1.1.12

- Add `claudeCodeUiPatch.chatJumpToMessageButtons`: two always-visible buttons above the chat input box's top-right corner, a chevron-up "previous" and a chevron-down "next" that step through the conversation a turn at a time, lining up left of the scroll-to-bottom button when both are enabled.
  A direction with nowhere to go dims.
- The scroll-to-bottom button no longer hides at the bottom: it stays visible and dims when there is nothing to scroll to.

## 1.1.10

- Scroll-to-bottom uses a fixed 100ms scrolling instead of smooth scrolling, regardless of how long the history (instant under reduced motion)
- Align the scroll-to-bottom button with the send button, with more pronounced highlight

## 1.1.9

- Add `claudeCodeUiPatch.chatScrollToBottomDot`: a small button above the chat input box's top-right corner that shows whenever the conversation is scrolled away from the bottom; clicking glides back to the latest message (instant under reduced motion).

## 1.1.7

- The panel now surfaces partial patch loss: a setting changed from its native value whose patch target is gone on the installed Claude Code version renders as a lost knob with a red dot, instead of the panel reading "All settings applied".
  Lost knobs keep live controls, so the preference re-applies if a later Claude Code build restores support.
- Reword the post-update reload notification.

## 1.1.6

- Add reload notification after `claude-code` update
- Add `claudeCodeUiPatch.planPreviewCommentInputCtrlEnterToSend`: in the Plan Mode preview's comment box, send on `Cmd`/`Ctrl`+`Enter` and let plain `Enter` insert a newline. Off = native (`Enter` sends, `Shift`+`Enter` newlines).
- Fix `claudeCodeUiPatch.planPreviewFontFamily`: the floating **Add Comment** button no longer picks up the reading font; the rest of the preview keeps it.

## 1.1.5

- Add `claudeCodeUiPatch.chatInputMaxLines`: how many lines the chat input box grows to before it scrolls (clamped to 70% of the window height), keeping the box's bottom padding in view while typing at the end.
  `0` = native (a fixed 200px cap).

## 1.1.4

- Add `claudeCodeUiPatch.codeFontFamily`: one font family for code only, covering chat fenced and inline code, the Plan Mode preview, and the permission command block; prose, chrome, and diff cards stay native.
  Composes with `chatHistoryFontFamily`, so a reading font and a code font can be set together.
- Normalize the code-block setting keys to `CodeBlock` casing (`chatCodeBlockFontSize`, `planPreviewCodeBlockFontSize`, `chatPermissionCodeMatchChatCodeBlock`); existing values migrate automatically.

## 1.1.3

- Add `claudeCodeUiPatch.chatPermissionCodeNoWrap`: stop the permission command block from wrapping; each visual row is one logical line and a long command scrolls sideways.

## 1.1.2

- Retire the `Claude Code UI Patch: Restore Font Sizes` command. Use the panel's **Factory Reset** button instead, which reverts every setting (not just font sizes) to Claude Code's native values.
- Panel polish: the "Reload Window" link is always a badge now (green when everything is applied, yellow when a reload is pending), so it no longer changes size between states. "Restore Last Applied" recedes to a quiet outline when there is nothing to revert, and turns solid green only while a reload is pending.
- Panel header: the target version reads as a light "Patching: " followed by a clay-colored "Claude Code v…" rather than a filled badge, and the status line is now a full-width banner (green when applied, yellow when a reload is due or the version is unsupported) rather than tinted text.

## 1.1.1

- Fix `claudeCodeUiPatch.chatShowMoreAndLessAlign`: pinning the "Show more" button no longer enlarges the message box vertically when it appears on hover.

## 1.1.0

- Add `claudeCodeUiPatch.chatHistoryFontSize`: a font size for the agent responses only, private to Claude Code. The input box, interface, your own messages, and other chat extensions stay on the shared native `chat.fontSize`. `0` follows `chat.fontSize`. Replaces the panel's native `chat.fontSize` knob.
- Add `claudeCodeUiPatch.chatHistoryFontFamily`: a font family for the agent responses only. The interface and input box stay in the native UI font, which also keeps the input caret aligned.
- Add `claudeCodeUiPatch.chatCodeInlineFontSize`: size chat inline code separately from fenced blocks. `0` follows `chatCodeBlockFontSize`.
- Add `claudeCodeUiPatch.chatPermissionCodeMatchChatCodeBlock`: match the permission command block to the tool input block size (`0.85em` instead of `0.9em`).
- Add `claudeCodeUiPatch.chatShowMoreAndLessAlign`: pin the chat "Show more" and "Show less" buttons to `left` or `right`. Empty follows the native (drifting) position.
- Add `claudeCodeUiPatch.planPreviewFontFamily`: a font family for the Plan Mode preview panel.
- Add `claudeCodeUiPatch.planPreviewCodeInlineFontSize`: size plan-preview inline code separately from fenced blocks. `0` follows `planPreviewCodeBlockFontSize`.
- Add `claudeCodeUiPatch.planPreviewCommentInputRows`: the select-and-comment box height in rows. `0` follows the native height (about 3).
- Unify the setting descriptions into a concise, consistent style.
- Highlight the panel's Reload Window link while a reload is pending.

## 1.0.3

- Improve README

## 1.0.2

- Include `claudeCodeUiPatch.effortSyncFix`

## 1.0.1

- Include example UI Patch configuration panel figures

## 1.0.0

Initial release. Adds settings that reach font sizes and a few behaviors Claude Code otherwise pins, by editing the installed extension's bundled files in place and reverting cleanly on demand.

### Highlights

- **Chat panel/tab:** code-block font size, plus the Edit-diff card's font size, its line-number gutter, and light/dark theme sync (the latter two as on/off toggles). The native `chat.fontSize` is surfaced alongside them.
- **Plan-mode Markdown preview:** font sizes for the rendered text, code, selected-text quote, comment input, and comment badge.
- **Status bar + panel:** hover the status bar for current values; open the panel for `▼`/`▲` sizing, On/Off toggles, per-knob sync dots, and Discard / Restore.
- **Resilient:** native values are captured per Claude Code version, and settings are re-applied after a Claude Code update reverts the patch.

### Commands

- `Claude Code UI Patch: Open Panel`
- `Claude Code UI Patch: Restore Font Sizes`
