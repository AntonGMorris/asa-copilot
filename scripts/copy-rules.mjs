// Copies src/rules/*.yml → dist/rules/*.yml so the packaged build can load
// them at runtime alongside the compiled JS. Keeps the build step
// tsc-only friendly.
import { promises as fs } from "node:fs";
import * as path from "node:path";

const src = path.resolve("src/rules");
const dest = path.resolve("dist/rules");

await fs.mkdir(dest, { recursive: true });
const entries = await fs.readdir(src, { withFileTypes: true });
let count = 0;
for (const entry of entries) {
  if (!entry.isFile()) continue;
  if (!entry.name.endsWith(".yml") && !entry.name.endsWith(".yaml")) continue;
  await fs.copyFile(path.join(src, entry.name), path.join(dest, entry.name));
  count++;
}
console.log(`copy-rules: ${count} rule file${count === 1 ? "" : "s"} → dist/rules/`);
