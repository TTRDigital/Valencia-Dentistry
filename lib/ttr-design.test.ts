import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { TTR_DESIGN } from "./content/page-layout.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(tsx?|jsx?)$/.test(f) && !f.endsWith(".test.ts") ? [p] : [];
  });
}

test("the design marker is this site's value", () => {
  assert.equal(TTR_DESIGN, "valencia-v1");
});

test("only the TTR OS page template carries data-ttr-design", () => {
  const users = ["app", "components", "lib"].flatMap((d) => files(join(root, d))).filter((p) => /data-ttr-design|TTR_DESIGN/.test(readFileSync(p, "utf8")));
  const rel = users.map((p) => p.slice(root.length)).sort();
  assert.deepEqual(rel, ["components/ContentPageView.tsx", "lib/content/page-layout.ts"]);
  const view = readFileSync(join(root, "components/ContentPageView.tsx"), "utf8");
  assert.equal(view.match(/data-ttr-design/g)?.length, 1);
  assert.match(view, /<article data-ttr-design=\{TTR_DESIGN\}>/);
});
