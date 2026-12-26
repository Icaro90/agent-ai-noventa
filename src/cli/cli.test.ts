import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = join(dirname(fileURLToPath(import.meta.url)), "index.js");
function run(cwd: string, ...args: string[]): string { return execFileSync(process.execPath, [cli, ...args], { cwd, encoding: "utf8" }); }

test("CLI initializes without overwriting AGENTS.md and preserves customized files on uninstall", async () => {
  const dir = await mkdtemp(join(tmpdir(), "noventa-cli-"));
  try {
    await writeFile(join(dir, "AGENTS.md"), "# Existing project rules\nKeep this text.\n");
    run(dir, "init");
    const initialized = await readFile(join(dir, "AGENTS.md"), "utf8");
    assert.match(initialized, /Keep this text/);
    assert.match(initialized, /AGENT AI NOVENTA START/);
    const created = JSON.parse(run(dir, "run", "Criar API")) as { execution: { id: string } };
    const prompt = JSON.parse(run(dir, "prompt", created.execution.id, "planner")) as { session: { id: string }; prompt: string };
    assert.match(prompt.prompt, /Planner Agent/);
    assert.match(prompt.session.id, /^SESSION-/);
    run(dir, "task", "claim", "T1", prompt.session.id);
    run(dir, "task", "update", "T1", "completed", "Planejamento concluído");
    const sessions = JSON.parse(await readFile(join(dir, ".agent-ai-noventa", "state", "sessions.json"), "utf8")) as Array<{ status: string }>;
    assert.equal(sessions[0]?.status, "completed");
    await writeFile(join(dir, ".agent-ai-noventa", "agents", "planner.md"), "# Custom planner\n");
    const uninstall = JSON.parse(run(dir, "uninstall")) as { preservedCustomizedFiles: string[] };
    assert.ok(uninstall.preservedCustomizedFiles.includes("agents/planner.md"));
    assert.match(await readFile(join(dir, "AGENTS.md"), "utf8"), /Keep this text/);
    assert.match(await readFile(join(dir, ".agent-ai-noventa", "agents", "planner.md"), "utf8"), /Custom planner/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
