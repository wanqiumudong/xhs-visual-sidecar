#!/usr/bin/env node
import {
  clearSessionArtifacts,
  getRecentContext,
  getWindowInfo,
  launchXhs,
  observeXhs,
  scrollXhs
} from "./window-tools.js";

const command = process.argv[2] || "info";

async function main() {
  if (command === "launch") {
    console.log(JSON.stringify(await launchXhs(), null, 2));
    return;
  }
  if (command === "info") {
    console.log(JSON.stringify(await getWindowInfo(), null, 2));
    return;
  }
  if (command === "observe") {
    const result = await observeXhs({ includeImage: false });
    console.log(JSON.stringify({ ok: result.ok, frame: result.frame, capture: result.capture }, null, 2));
    return;
  }
  if (command === "scroll") {
    const direction = process.argv[3] || "down";
    const amount = Number.parseInt(process.argv[4] || "1", 10);
    console.log(JSON.stringify(await scrollXhs({ direction, amount }), null, 2));
    return;
  }
  if (command === "context") {
    console.log(JSON.stringify(await getRecentContext(), null, 2));
    return;
  }
  if (command === "clear") {
    console.log(JSON.stringify(await clearSessionArtifacts(), null, 2));
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
