# Project Rules

- Treat this project as a local Windows desktop observation sidecar for the user's own Xiaohongshu account.
- Do not add tools that click, like, comment, follow, message, publish, pay, or submit forms unless the user explicitly redesigns the safety model.
- Do not read, store, print, or commit cookies, login state, phone numbers, SMS codes, API keys, or browser profiles.
- Store temporary screenshots and context only under `artifacts/session/`, and keep that path ignored by git.
- Prefer bounded high-level MCP tools over arbitrary mouse coordinates or full-desktop screenshots.
- If the observed UI includes login, captcha, payment, private messages, publishing, following, or authorization prompts, stop automated actions and ask the user to handle it manually.
- When the user asks about the current Xiaohongshu page, call `observe_xhs` before answering if the `xhsVisualSidecar` MCP server is available.
- When the user asks to continue browsing, call only `scroll_xhs` with a small amount, then call `observe_xhs` again before interpreting the page.
