# XHS Visual Sidecar

Windows-only MCP server for observing the Xiaohongshu / RedNote app launched through the Tencent App Store / Microsoft Store desktop wrapper.

This tool is a local desktop-vision sidecar. It does not use Xiaohongshu private APIs, does not reverse engineer traffic, and does not read cookies or browser profiles. It only captures the visible Xiaohongshu window, returns the screenshot to an MCP client such as Codex, and optionally sends a limited mouse-wheel scroll to that same window.

## Features

- MCP server over STDIO.
- Finds the visible Xiaohongshu window and returns window metadata.
- Captures only the Xiaohongshu window, not the full desktop.
- Returns screenshots to vision-capable MCP clients for page understanding.
- Provides limited scroll-only control.
- Keeps temporary screenshots under `artifacts/session/`.
- Blocks scroll after risky UI text is detected by OCR, when OCR is available.

## Safety Boundaries

The server intentionally does not expose tools for clicking, liking, commenting, following, messaging, publishing, paying, submitting forms, reading cookies, or bypassing any platform protection.

Use it only for your own account and content that is normally visible on your screen.

## Requirements

- Windows 10/11
- Node.js 20+
- Xiaohongshu / RedNote desktop app launched through Tencent App Store / Microsoft Store
- Optional: Tesseract OCR with `chi_sim` language data

## Install From Source

```powershell
git clone https://github.com/wanqiumudong/xhs-visual-sidecar.git
cd xhs-visual-sidecar
npm install
```

Optional OCR:

```powershell
winget install UB-Mannheim.TesseractOCR
```

The tool still works without OCR. In that case, the MCP client should inspect the returned screenshot with vision capabilities.

## Local Smoke Test

Open Xiaohongshu first, then run:

```powershell
npm run info
npm run observe
npm run scroll -- down 1
npm run clear
```

To try launching the app:

```powershell
npm run launch
```

## MCP Configuration

In Codex or another MCP client, add a STDIO server:

```text
Name: xhsvisualserver
Command: node
Arguments: C:\path\to\xhs-visual-sidecar\src\mcp-server.js
Working directory: C:\path\to\xhs-visual-sidecar
```

For Codex TOML config:

```toml
[mcp_servers.xhsvisualserver]
command = "node"
args = ['C:\path\to\xhs-visual-sidecar\src\mcp-server.js']
```

Available tools:

- `launch_xhs_app`
- `xhs_window_info`
- `observe_xhs`
- `scroll_xhs`
- `get_recent_context`
- `clear_session_artifacts`

Recommended agent rule:

> Before answering questions about the current Xiaohongshu page, call `observe_xhs`. Only use `scroll_xhs` for small scrolls. Do not click or perform social, payment, publishing, login, or authorization actions. If login, captcha, payment, private message, publishing, follow, or authorization UI appears, stop and ask the user to handle it manually.

## Release Packaging

Create a local release zip:

```powershell
npm run package:release
```

The asset is written to:

```text
dist/xhs-visual-sidecar-v0.1.0.zip
```

Optional GitHub Actions templates are available under `docs/github-workflows/`.
Copy them to `.github/workflows/` only after your GitHub token has the `workflow`
scope, otherwise GitHub will reject pushes that create workflow files.
