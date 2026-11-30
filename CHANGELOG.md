# Changelog

## Unreleased

- The session you switch to in a chat view, such as one picked from the Session history list, now shows your current editor selection in its input box, rather than the one it had when you left it, or none.
  Always applied, no setting.
- Opening or reloading a window no longer spends about a second checking Claude Code's files when nothing has changed since the last window.
- With Claude Code in an extension host of its own (`extensions.experimental.affinity`), the apply button now offers **Restart Extensions** where a fresh extension host is enough, rather than always **Reload Window**.

## 1.7.6

- `chatInputCtrlUpDownToHistory` applies again on Claude Code 2.1.332 and later, where plain `Up`/`Down` had gone back to recalling sent messages.
  On the getting-started screen Claude Code shows new users, moving up from the empty input box to its choices takes the same `Cmd`/`Ctrl`+`Up`.
- On Claude Code 2.1.332 and later, with `chatPromptHistoryButton` on, prompt history entries have their delete button again, which had gone missing.
- With `chatSessionCards` on, the hide button at the end of the strip hides the secondary side bar again on Claude Code 2.1.332 and later, rather than asking you to reload the window.
- With `chatSessionCards` on, the session a card opens now shows your current editor selection in its input box, rather than the one it had when you left it, or none.
- On Claude Code 2.1.332 and later, a banner you dismiss above the input box again stays away in the window's other Claude Code views and after a view reloads, not only in the view where you dismissed it.
- With `useCtrlEnterToSendEverywhere` on, `Cmd`/`Ctrl`+`Enter` in the AskUserQuestion `Other` box sends your answers again on Claude Code 2.1.331 and later, where it had stopped doing anything.
  It now also sends them from anywhere else in a question card, such as a picked option or the Submit answers button, as `1` does, once every question has an answer.
- With `chatFindBar` on, the find bar no longer matches the chat's own labels, such as `Thinking`, a tool's name, `IN` and `OUT`, summaries like `2 lines of output`, Focus view's fold rows, dividers, timestamps, and diff card line numbers.
  What you and Claude wrote, thinking once opened, and the tools' inputs and outputs are still found.

## 1.7.5

- On Claude Code 2.1.331 and later, a conversation reopened after a compaction shows its turns from before each compaction again, rather than starting at the last compaction's summary.
- On Claude Code 2.1.331 and later, with `chatDiffCardLineNumbers` on, diff cards number their lines from the file again, instead of from 1.
- `chatInputCtrlUpDownToHistory` applies again on Claude Code 2.1.331 and later, where plain `Up`/`Down` had gone back to recalling sent messages.
  There the recall takes its modifier alone, so adding `Shift` still selects to the start or end of the message you are typing.
- With `chatScrollToBottomDot` on, a permission or question prompt that arrives while you are reading further up the chat leaves you there again on Claude Code 2.1.331 and later, instead of scrolling you down to it.
- On Claude Code 2.1.331 and later, going back to a session you had scrolled up in shows what you were reading again, rather than its last lines.
- On Claude Code 2.1.331 and later, when the window reloads or the extensions restart while Claude is working, the chat comes back on that session again.
- On Claude Code 2.1.331 and later, a plain turn of the mouse wheel over the attachment chips scrolls them sideways again.
- On Claude Code 2.1.331 and later, clicking a file reference goes to the tab where that file is already open again, including a reference with no line number, which Claude Code now opens in the file's default editor.
- On Claude Code 2.1.331 and later, a here-document in a shell code block is colored as a string again.
- On Claude Code 2.1.331 and later, switching sessions again lets go of the previous session's diff cards, which had kept their editors in memory.
- On macOS and Claude Code 2.1.331 and later, the pointer that hides while you type again lights up nothing in a diff card until you move it.
- With `chatFindBar` on, the Match Case, Match Whole Word, and Use Regular Expression toggles show the editor's icons again on Claude Code 2.1.331 and later, rather than `Aa`, `ab`, and `.*` in text.

## 1.7.4

- The notepad button on each Bookmarks pane row is now a little larger, the size of the pane's own bookmark button.
- Dismissing a banner above the input box now keeps it away in every session of the window until the window reloads or the extensions restart, for (1) the usage-limit warning, (2) the warning that a settings file failed to parse, (3) the warning that Claude Code has two credentials, and (4) the notice some accounts get as Claude wraps up at a usage limit.
  Each had come back in every other session, and the usage warning also in the same one whenever another limit was reported, such as the 5-hour limit after a weekly one.
  A banner saying you have hit a usage limit still shows once, and a settings error or credential warning about something new still shows.
  Always applied, no setting.
- In the Agent map, an agent resumed with another message now shows the time of its current run, rather than the time since it first started, which could read as hundreds of minutes.
  A resumed run that fails or is stopped keeps its own time too, also in a reopened session.
  Always applied, no setting.
- On Claude Code 2.1.329 and later, a conversation reopened after a compaction shows its turns from before each compaction again, rather than starting at the last compaction's summary.
- `useCtrlEnterToSendEverywhere` applies again on Claude Code 2.1.329 and later, where the AskUserQuestion `Other` box and the permission feedback box had gone back to submitting on a plain `Enter`.
- On Claude Code 2.1.330 and later, typing a long answer in the AskUserQuestion `Other` box keeps the box's edges visible around the caret again.

## 1.7.3

- A plain turn of the mouse wheel over the attachment chips above the input box now scrolls them sideways, with no need to hold Shift.
  Always applied, no setting.
- Going back to a session you had scrolled up in now shows what you were reading when you left it, rather than its last lines.
  Focus view folds you had opened in a session are still open when you go back to it.
  This holds however you switch, such as with a session card or from the Session history list.
  A session you left at its last lines still opens there, with whatever arrived since.
  Always applied, no setting.
- A code block's copy button now stays in view as you scroll through a long block, just under the message pinned at the top of the chat, rather than scrolling away with the block's first lines.
  Always applied, no setting.
- The panel's rows now alternate in a slight shade, so a row is easier to follow from its label across to its control.
  The shade is `tree.tableOddRowsBackground`, the one VS Code's own tables use, which a theme or `workbench.colorCustomizations` can change.
- With `chatFindBar` on, matches now count from the latest message, so `1 of n` is the match nearest the end of the conversation.
  `Enter` now steps back toward the start of the conversation and `Shift`+`Enter` forward, as the up and down arrow buttons do, and `Cmd`/`Ctrl`+`Enter` and `Cmd`/`Ctrl`+`Shift`+`Enter` skip blocks in the same directions, landing on a block's lowest match.
  A query lands on the first match back from where you were reading, the lowest one in view when there is one, rather than the highest.
- On Claude Code 2.1.325 and later, with `chatPromptHistoryButton` on, prompt history entries have their delete button again, which had gone missing.

## 1.7.2

- When the window reloads or the extensions restart while Claude is working, the chat now comes back on that session, and Claude Code picks up the interrupted step where it can.
  A turn running for more than 10 minutes had come back as a new session instead, with the interrupted one left in the session history.
  Always applied, no setting.
- With `chatSessionCards` on and more than one window open, a session's card now keeps its place after a window reload.
  The card of the session you last sent a message to could come back in the middle of the strip, moving first only once you opened that session.
- With `chatSessionCards` on, sessions you leave with an unsent message in the input box come first, in the order you left them, their circle a still dot, until you send that message or leave its box empty.
  Answering a permission or question prompt now moves a session's card forward as sending a message does, behind those sessions.
- With `chatSessionCards` on, a working session's circle now breathes in the orange of the context usage indicator rather than grey, and a session waiting on a permission or question prompt shows an amber circle with its title breathing.
  A session whose turn ended while a background task such as a shell command is still running keeps breathing until that task finishes, rather than turning green as if done.
- With `chatFindBar` on, a query now lands on the first match from where you were reading when you began typing it, so a word typed letter by letter lands where the same word pasted whole does.
  Each letter had searched on from wherever the letter before it landed, which could leave the chat far from where you started, and at the top of a long conversation after a first letter as common as `e` or `t`.
  A match already in view no longer scrolls the chat, and the message pinned at the top no longer comes ahead of the matches under it.
  Stepping to a match, or scrolling or clicking in the chat yourself, moves the place the next query searches from.
- With `chatFindBar` on, switching sessions with the find bar open now searches the session you switched to.
  The block ruler and the match count had stayed on screen from the previous session, over a new session with nothing in it too.
  The count reads `? of n` there until you step to a match or change the query.
- With `chatFindBar` on, the match count is exact up to 200000 matches, where it read `20000+`.
- With `chatFindBar` on, text that only screen readers get, such as the hidden copy the chat keeps of each of your messages, no longer counts as a match.
  A message's text had matched twice, and the first of the two matches highlighted nothing.

## 1.7.1

- With `chatSessionCards` on, clicking a card while you are working outside the chat, such as in an editor or the terminal, now puts the cursor in that session's input box, as a click from within the chat already did.
  The strip's New session button does the same for the new session, and a card for a session open in an editor tab still brings up that tab.
- The panel's Behavior rows now say what each toggle adds or changes, such as "A button above the input box that scrolls the chat down to the latest message" in place of "Chat panel or tab: add scroll-to-bottom button".

## 1.7.0

- On Claude Code 2.1.319 and later, with `chatDiffCardLineNumbers` on, diff cards number their lines from the file again, as they did through 2.1.318, instead of from 1.
- With `editor.scrollbar.vertical` or `editor.scrollbar.horizontal` set to `hidden`, the chat and the rest of the Claude Code view hide their scrollbars on that axis too, as VS Code's editors do, and the wheel still scrolls.
  It follows those two settings, with no setting of its own.
- Turning the mouse wheel back at the end of the chat now scrolls at once.
  The same holds in other scrolling areas, such as the input box, the permission and question boxes, menus, dialogs, session lists, side panels, and so on.
  When the wheel first went past the end, such as down with the chat already at the bottom, it had been ignored until it paused for half a second or the pointer moved.
  Always applied, no setting.
- A conversation reopened after a compaction shows its turns from before each compaction again, with a "Compacted chat" row where each one happened, as the chat showed them before the reopen.
  It had started at the last compaction's summary.
  Always applied, no setting.
- With `chatPromptHistoryButton` on, each compaction is an entry holding its summary, folded at first like `/compact`, `/model` and `/effort`, and a click on it goes to that compaction's row.
- With `chatPromptHistoryButton` on, `/compact`, `/model` and `/effort` echoes and messages with no text, such as an attachment sent alone, start folded, and opening their fold keeps them in view for that conversation.
- With `chatSessionCards` on, a new session gets its card once you send it a message or Claude starts working in it, so a window that opens on a new session no longer shows an "Untitled" card for it.
  Leaving a new session with an unsent message in its input box gives it an "Untitled" card that takes you back to that message.
- With `chatSessionCards` on, the cards are as tall as the attachment chips in the input box, following `chat.fontSize` rather than the editor tab height.
  The New session and hide buttons at the strip's ends take the jump buttons' size and rounded corners.
- Text in a permission or question box, such as a question, an option, or the URL a permission asks to fetch, can now be selected and copied.
  Dragging across an option's text selects it without choosing the option, and a click still chooses it.
  Always applied, no setting.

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
  The panel banner, the status-bar link, and the update toast now offer the lightest restart that applies what is pending: **Refresh Webviews** for chat changes, which keeps your Claude Code session running, **Restart Extensions** when a Plan Mode Preview change needs a fresh extension host, and **Reload Window** when neither is safe (right after a Claude Code update, or with a Claude Code chat open in an editor tab).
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
