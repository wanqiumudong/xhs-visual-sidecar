# Usage

## Add The MCP Server In Codex

Open Codex settings, go to MCP servers, and add a STDIO server:

- Name: `xhsvisualserver`
- Command: `node`
- Argument: `C:\path\to\xhs-visual-sidecar\src\mcp-server.js`
- Working directory: `C:\path\to\xhs-visual-sidecar`

If `node` is not found, use the absolute path to `node.exe`, for example:

```text
D:\nodejs\node.exe
```

## Ask The Assistant

After the server is connected and Xiaohongshu is open:

```text
Observe the current Xiaohongshu page and summarize it.
```

```text
Scroll down a little and continue.
```

The assistant should call `observe_xhs`, optionally `scroll_xhs`, then `observe_xhs` again.

## CLI Commands

```powershell
npm run info
npm run observe
npm run scroll -- down 1
npm run context
npm run clear
```
