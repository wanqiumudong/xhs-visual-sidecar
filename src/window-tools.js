import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { CONFIG, RISK_KEYWORDS } from "./config.js";

const contextPath = path.join(CONFIG.sessionDir, "context.json");
const psScriptPath = path.join(CONFIG.scriptsDir, "xhs-window.ps1");

function safeJsonParse(text) {
  const trimmed = text.trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first === -1 || last === -1 || last < first) {
    throw new Error(`PowerShell did not return JSON: ${trimmed}`);
  }
  const parsed = JSON.parse(trimmed.slice(first, last + 1));
  if (parsed.base64Json) {
    return JSON.parse(Buffer.from(parsed.base64Json, "base64").toString("utf8"));
  }
  return parsed;
}

export async function ensureSessionDir() {
  await fs.mkdir(CONFIG.sessionDir, { recursive: true });
}

export function runPowerShell(action, args = {}) {
  return new Promise((resolve, reject) => {
    const psArgs = [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      psScriptPath,
      "-Action",
      action,
      "-AppId",
      CONFIG.appId
    ];

    if (CONFIG.titlePattern) {
      psArgs.push("-Pattern", CONFIG.titlePattern);
    }

    if (args.outputDir) {
      psArgs.push("-OutputDir", args.outputDir);
    }
    if (args.direction) {
      psArgs.push("-Direction", args.direction);
    }
    if (Number.isInteger(args.amount)) {
      psArgs.push("-Amount", String(args.amount));
    }

    const child = spawn("powershell.exe", psArgs, {
      cwd: CONFIG.repoRoot,
      windowsHide: true
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      try {
        const payload = safeJsonParse(stdout);
        if (stderr.trim()) {
          payload.stderr = stderr.trim();
        }
        if (code !== 0 && payload.ok !== false) {
          payload.ok = false;
          payload.error = payload.error || `PowerShell exited with ${code}`;
        }
        resolve(payload);
      } catch (error) {
        reject(new Error(`${error.message}\nExit code: ${code}\nStderr: ${stderr}`));
      }
    });
  });
}

async function commandExists(name) {
  return new Promise((resolve) => {
    const child = spawn("where.exe", [name], { windowsHide: true });
    child.on("close", (code) => resolve(code === 0));
    child.on("error", () => resolve(false));
  });
}

async function runTesseract(imagePath) {
  if (!(await commandExists("tesseract.exe"))) {
    return {
      available: false,
      text: "",
      warning: "tesseract.exe is not installed; OCR text is unavailable."
    };
  }

  return new Promise((resolve) => {
    const child = spawn(
      "tesseract.exe",
      [imagePath, "stdout", "-l", "chi_sim+eng", "--psm", "6"],
      { windowsHide: true }
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("close", (code) => {
      resolve({
        available: true,
        ok: code === 0,
        text: stdout.trim(),
        warning: code === 0 ? undefined : stderr.trim()
      });
    });
    child.on("error", (error) => {
      resolve({
        available: true,
        ok: false,
        text: "",
        warning: error.message
      });
    });
  });
}

function detectRisk(ocrText) {
  const hits = RISK_KEYWORDS.filter((keyword) => ocrText.includes(keyword));
  return {
    blocked: hits.length > 0,
    keywords: hits
  };
}

function inferPageType(ocrText, windowTitle) {
  if (/收藏/.test(ocrText)) return "favorites";
  if (/评论|赞|收藏|分享/.test(ocrText)) return "note_detail";
  if (/登录|验证码|手机号/.test(ocrText)) return "auth_or_verification";
  if (/小红书|RedNote|Xiaohongshu/.test(windowTitle || "")) return "xhs_unknown";
  return "unknown";
}

async function appendContext(frame) {
  await ensureSessionDir();
  let existing = [];
  try {
    existing = JSON.parse(await fs.readFile(contextPath, "utf8"));
  } catch {
    existing = [];
  }
  existing.push(frame);
  const recent = existing.slice(-12);
  await fs.writeFile(contextPath, `${JSON.stringify(recent, null, 2)}\n`, "utf8");
  return recent;
}

export async function launchXhs() {
  await ensureSessionDir();
  const result = await runPowerShell("Launch", { outputDir: CONFIG.sessionDir });
  return result;
}

export async function getWindowInfo() {
  return runPowerShell("Info");
}

export async function observeXhs({ includeImage = true } = {}) {
  await ensureSessionDir();
  const capture = await runPowerShell("Capture", { outputDir: CONFIG.sessionDir });
  if (!capture.ok) {
    return {
      ok: false,
      capture,
      content: [],
      frame: null
    };
  }

  const imagePath = capture.screenshotPath;
  const ocr = await runTesseract(imagePath);
  const risk = detectRisk(ocr.text || "");
  const pageType = inferPageType(ocr.text || "", capture.window?.title || "");
  const stat = await fs.stat(imagePath);
  const frame = {
    id: path.basename(imagePath, path.extname(imagePath)),
    observedAt: new Date().toISOString(),
    pageType,
    screenshotPath: imagePath,
    imageBytes: stat.size,
    window: capture.window,
    rect: capture.rect,
    ocr,
    risk,
    visualSummary: "Not generated by sidecar. The calling vision-capable model should inspect the returned image."
  };
  await appendContext(frame);

  const content = [];
  if (includeImage && stat.size <= CONFIG.maxReturnedImageBytes) {
    const data = await fs.readFile(imagePath);
    content.push({
      type: "image",
      data: data.toString("base64"),
      mimeType: "image/png"
    });
  }

  return {
    ok: true,
    capture,
    frame,
    content
  };
}

export async function scrollXhs({ direction = "down", amount = 1 } = {}) {
  const normalizedDirection = direction === "up" ? "up" : "down";
  const normalizedAmount = Math.max(1, Math.min(CONFIG.maxScrollAmount, Number(amount) || 1));
  const recent = await getRecentContext();
  const last = recent.at(-1);
  if (last?.risk?.blocked) {
    return {
      ok: false,
      stopped: true,
      reason: "Recent observation contains high-risk UI text; scroll was not sent.",
      risk: last.risk
    };
  }
  return runPowerShell("Scroll", {
    direction: normalizedDirection,
    amount: normalizedAmount
  });
}

export async function getRecentContext() {
  try {
    return JSON.parse(await fs.readFile(contextPath, "utf8"));
  } catch {
    return [];
  }
}

export async function clearSessionArtifacts() {
  const resolved = path.resolve(CONFIG.sessionDir);
  const root = path.resolve(CONFIG.artifactsDir);
  if (!resolved.startsWith(root)) {
    throw new Error(`Refusing to clear unexpected path: ${resolved}`);
  }
  if (fsSync.existsSync(resolved)) {
    await fs.rm(resolved, { recursive: true, force: true });
  }
  await ensureSessionDir();
  return {
    ok: true,
    cleared: resolved
  };
}
