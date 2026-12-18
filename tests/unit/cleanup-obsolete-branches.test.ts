import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const workflow = readFileSync(".github/workflows/cleanup-obsolete-branches.yml", "utf8");
const scriptMarker = "          script: |\n";
const scriptStart = workflow.indexOf(scriptMarker);
assert.notEqual(scriptStart, -1, "cleanup workflow script must exist");
const scriptLines: string[] = [];
for (const line of workflow.slice(scriptStart + scriptMarker.length).split("\n")) {
  if (!line.trim()) {
    scriptLines.push("");
    continue;
  }
  if (!line.startsWith("            ")) break;
  scriptLines.push(line.slice(12));
}
const cleanupScript = scriptLines.join("\n");

async function runCleanup(status: number, message: string) {
  const failures: string[] = [];
  const github = {
    rest: {
      git: {
        deleteRef: async () => {
          const error = new Error(message) as Error & { status: number };
          error.status = status;
          throw error;
        },
      },
    },
  };
  const core = { setFailed: (failure: string) => failures.push(failure) };
  await runInNewContext(`(async () => { ${cleanupScript} })()`, {
    context: { repo: { owner: "example", repo: "example" } },
    github,
    core,
    console: { log() {}, error() {} },
  });
  return failures;
}

test("cleanup treats an already-missing Git reference as success", async () => {
  assert.deepEqual(await runCleanup(422, "Reference does not exist"), []);
});

test("cleanup still fails for unexpected reference deletion errors", async () => {
  assert.equal((await runCleanup(422, "Reference is protected")).length, 3);
});
