# Security Notes

This project is intentionally narrow.

Allowed capabilities:

- Locate the Xiaohongshu desktop app window.
- Capture only that window.
- Return screenshots and metadata to the MCP client.
- Send small mouse-wheel scrolls to the Xiaohongshu window.
- Keep temporary session context under `artifacts/session/`.

Intentionally unsupported capabilities:

- Clicking arbitrary coordinates.
- Liking, commenting, following, messaging, publishing, paying, or submitting forms.
- Reading cookies, login state, browser profiles, SMS codes, tokens, or API keys.
- Reverse engineering private APIs or bypassing platform protections.
- Full-desktop screenshots.

If risky UI text is detected by OCR, `scroll_xhs` refuses to scroll until the user handles the screen manually. OCR is optional, so MCP clients should still treat login, captcha, payment, private message, publishing, follow, and authorization screens as manual-stop states when visible.
