import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AgentDispatcher } from "./dispatcher.js";
import { JsonStore } from "../persistence/json-store.js";
import type { AgentTask, TaskExecution } from "../domain/types.js";

test("dispatcher enables independent tasks in parallel and respects dependencies", async () => {
  const dir = await mkdtemp(join(tmpdir(), "noventa-dispatch-"));
  try {
    const dispatcher = new AgentDispatcher(new JsonStore<TaskExecution[]>(join(dir, "runs.json"), []), new JsonStore<AgentTask[]>(join(dir, "tasks.json"), []), 2);
    const execution = await dispatcher.create("Criar uma funcionalidade");
    const first = await dispatcher.addTask(execution.id, { title: "Backend", description: "Implementar API", assignedTo: "builder", files: ["src/api.ts"] });
    const second = await dispatcher.addTask(execution.id, { title: "Testes", description: "Criar testes", assignedTo: "builder", files: ["test/api.test.ts"] });
    const third = await dispatcher.addTask(execution.id, { title: "Integração", description: "Integrar", assignedTo: "builder", dependsOn: [first.id], files: ["src/integration.ts"] });
    await dispatcher.claim(first.id, "session-1");
    await dispatcher.claim(second.id, "session-2");
    await assert.rejects(() => dispatcher.claim(third.id, "session-3"), /Dependências/);
    await dispatcher.updateStatus(first.id, "completed", "API pronta");
    const claimed = await dispatcher.claim(third.id, "session-3");
    assert.equal(claimed.status, "running");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("dispatcher enforces maximum parallel task count", async () => {
  const dir = await mkdtemp(join(tmpdir(), "noventa-limit-"));
  try {
    const dispatcher = new AgentDispatcher(new JsonStore<TaskExecution[]>(join(dir, "runs.json"), []), new JsonStore<AgentTask[]>(join(dir, "tasks.json"), []), 1);
    const execution = await dispatcher.create("Tarefa");
    const a = await dispatcher.addTask(execution.id, { title: "A", description: "A", assignedTo: "builder", files: ["src/a.ts"] });
    const b = await dispatcher.addTask(execution.id, { title: "B", description: "B", assignedTo: "builder", files: ["src/b.ts"] });
    await dispatcher.claim(a.id, "s1");
    await assert.rejects(() => dispatcher.claim(b.id, "s2"), /Limite/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});


test("parallel writers require explicit non-overlapping file ownership", async () => {
  const dir = await mkdtemp(join(tmpdir(), "noventa-files-"));
  try {
    const dispatcher = new AgentDispatcher(new JsonStore<TaskExecution[]>(join(dir, "runs.json"), []), new JsonStore<AgentTask[]>(join(dir, "tasks.json"), []), 3);
    const execution = await dispatcher.create("Implementar em paralelo");
    const first = await dispatcher.addTask(execution.id, { title: "A", description: "A", assignedTo: "builder", files: ["src/catalog"] });
    const conflict = await dispatcher.addTask(execution.id, { title: "B", description: "B", assignedTo: "builder", files: ["src/catalog/item.ts"] });
    const safe = await dispatcher.addTask(execution.id, { title: "C", description: "C", assignedTo: "builder", files: ["src/orders.ts"] });
    await dispatcher.claim(first.id, "s1");
    await assert.rejects(() => dispatcher.claim(conflict.id, "s2"), /Conflito de arquivos/);
    assert.equal((await dispatcher.claim(safe.id, "s3")).status, "running");
  } finally { await rm(dir, { recursive: true, force: true }); }
});
