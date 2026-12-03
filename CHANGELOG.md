# Change Log

All notable changes to the "oceanum" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

### Added

- **Suggested replies.** When Oceanum AI asks which of a few things you meant,
  the likely answers are buttons under its question. Click one to send it, or
  type your own.
- **Notebooks tab.** The sidebar now has the same three tabs as the Oceanum
  panel in JupyterLab -- **Notebooks**, **Datamesh**, **Oceanum AI** -- and opens
  on Notebooks. It lists the notebooks you have stored on Oceanum.io and those
  shared with you, and from it you can:
  - **Open** one. It is written to an `Oceanum/` folder in your workspace (or
    the extension's own storage when no folder is open) and opened as a
    notebook. If you already have a copy, you are asked whether to open yours or
    replace it -- it may hold work you never saved back -- and a different
    notebook that happens to share the name is never overwritten.
  - **Save** the notebook in the active editor, from the tab or with
    `Oceanum: Save Notebook to Oceanum.io`. A notebook opened from Oceanum.io
    updates its record; a new one creates a record and is linked to it. If the
    notebook is too large to store, its outputs are left out and you are told.
  - **Share** one of yours with people by email (can view, or can edit), with
    anyone who has the link, or stop it being public. Several addresses can be
    given at once; if only some succeed, the ones that did not are named.

  Notebooks need you to be signed in, not just a Datamesh token: a stored
  notebook belongs to a person, and a token says what an account may access, not
  who is using it. The Datamesh and Oceanum AI tabs work with a token as before.
  "Workspace" and "AI Chat" are those two tabs under their old names.

- **Sign in to Oceanum.io is back.** `Oceanum: Sign In` and `Oceanum: Sign Out`
  return, using the same device-authorization flow as before 0.4.0: a browser
  tab opens on Oceanum.io, you confirm the code shown in the notification, and
  the extension receives the tokens. Tokens live in VS Code's encrypted secret
  storage and are refreshed automatically.

  0.4.0 removed sign-in because it was a second credential for the same access
  -- everything the extension did then worked with the Datamesh token alone.
  That stops being true once it works with notebooks stored on Oceanum, which
  belong to a person: a Datamesh token identifies an account's access, not who
  is using it, so owning and sharing a notebook needs a signed-in identity.

  The Datamesh token still works for everything it worked for. Opening the
  Datamesh UI only asks you to sign in when you have **neither** credential;
  before 0.4.0 it asked whenever you were not signed in, even with a working
  token configured.

### Removed

- The clean-up that deleted stored access and refresh tokens on every
  activation, added in 0.4.0 when nothing used them. It would now sign you out
  each time VS Code started.

## [0.5.0]

### Added

- **New chat** button in the AI panel. It clears the conversation and starts a
  new one. A response still in progress is stopped, without a "Stopped."
  message in the new conversation.
- **The AI panel says what the agent is doing** while it works — "Searching
  the catalogue…", "Reading dataset details…", "Running the code…" — instead
  of a static "Thinking…" for the whole request. The extension asks
  `/api/chat` and `/api/chat/observe` for their `text/event-stream` form, and
  Stop still ends a response mid-stream (OCE-175).

### Changed

- **Each chat has its own notebook.** It is the notebook in the active tab when
  the chat starts (with New chat, or the first message), or, when that tab is
  not a notebook, a new one: created beside the file in the active tab, else in
  the first workspace folder, else untitled when no folder is open. The panel
  shows its name. Its cells are the chat's context, and every answer's cells go
  into it whichever tab is in front: it is brought to the front, opened again
  if it was closed, and followed if it is renamed, moved, or saved from untitled. If it was deleted,
  a new notebook takes its place when an answer has cells to place.
- Answers go below the selected cell when you are working in the chat's
  notebook, and at its end otherwise. Focus stays in the chat.
- Markdown cells are sent as context along with code cells.
- **The chat input follows the conversation.** It is at the top of an empty
  chat and just under the latest answer as the chat grows, instead of pinned
  to the bottom of the panel.

### Fixed

- **An answer's code is no longer shown twice.** It goes into the notebook
  only; the chat shows the agent's message. A block appears in the chat only
  when it could not be placed: the notebook refused it (for example, it is
  read-only) or could not be opened.
- A notebook created for a chat is never written over an existing file.
- The chat's conversation, input and scroll position survive switching
  between the Workspace and AI Chat tabs.

## [0.4.0]

### Removed

- **Auth0 sign-in.** The `Oceanum: Sign In` and `Oceanum: Sign Out` commands,
  the device-authorization flow behind them, and the
  `oceanum.auth0Domain` / `oceanum.auth0ClientId` / `oceanum.auth0Audience`
  settings are gone. The extension now authenticates with the Datamesh token
  alone.

  It was a second credential for the same access. The AI sidebar never used the
  Auth0 token — it sends the Datamesh token as `X-Datamesh-Token` — and the
  embedded Datamesh UI treats the two as alternatives for one header, using
  `Bearer <jwt>` when an Auth0 token is present and `Token <datamesh token>`
  otherwise. Removing it halves what can leak or expire and drops a whole
  refresh/expiry code path.

  The panel's REST calls therefore go out as `Token <datamesh token>` rather
  than `Bearer <jwt>`. The Datamesh gateway accepts both.

  **What you need to do:** if you signed in rather than configuring a token,
  set one with `Oceanum: Configure Token` (get it from
  [home.oceanum.io/account](https://home.oceanum.io/account)). Opening the
  Datamesh UI without a token now prompts for one, as signing in used to.
  Access and refresh tokens stored by earlier versions are deleted from secret
  storage on first activation. If you had set any `oceanum.auth0*` value, VS
  Code will flag it as an unknown setting until you remove the line.

## [0.3.0]

### Added

- `oceanum.autoRunCode`: run code cells the AI inserts as soon as they are placed.
- `oceanum.iterate`: send each cell's output back to the AI so it can fix an error or take the next step (requires `oceanum.autoRunCode`).
- Stop button in the chat panel to abort the current request, including cells it is running.

## [0.2.0]

### Added

- Automatic access-token refresh: stale Auth0 tokens are refreshed silently via the stored refresh token when opening the Datamesh UI.

### Fixed

- Opening the Datamesh UI with an expired access token no longer leaves a blank sign-in screen. Tokens are now validated by expiry, refreshed when possible, and otherwise cleared so the device-login flow runs automatically.

## [0.1.0]

- Initial release
