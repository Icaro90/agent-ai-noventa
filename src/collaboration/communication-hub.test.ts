import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CommunicationHub } from "./communication-hub.js";
import { JsonStore } from "../persistence/json-store.js";
import type { AgentMessage } from "../domain/types.js";

test("agents communicate directly and preserve correlated replies", async () => {
  const dir = await mkdtemp(join(tmpdir(), "noventa-msg-"));
  try {
    const hub = new CommunicationHub(new JsonStore<AgentMessage[]>(join(dir, "messages.json"), []));
    const message = await hub.send({ executionId: "TASK-1", from: "builder", to: "designer", type: "architecture_question", content: "Qual contrato devemos seguir?" });
    const reply = await hub.reply(message.id, "Use o contrato existente e documente a decisão.");
    const items = await hub.list("TASK-1");
    assert.equal(items.length, 2);
    assert.equal(items[0]?.status, "answered");
    assert.equal(reply.responseTo, message.id);
    assert.equal(reply.correlationId, message.correlationId);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
