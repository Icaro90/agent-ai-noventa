import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentId, AgentTask, TaskExecution } from "../domain/types.js";
import { AGENTS } from "../agents/catalog.js";

export async function buildAgentPrompt(root: string, agent: AgentId, execution: TaskExecution, task: AgentTask): Promise<string> {
  const role = await readFile(join(root, ".agent-ai-noventa", "agents", `${agent}.md`), "utf8");
  const protocol = await readFile(join(root, ".agent-ai-noventa", "AGENT_AI_NOVENTA_PROTOCOL.md"), "utf8").catch(() => "Leia .agent-ai-noventa/AGENT_AI_NOVENTA_PROTOCOL.md no workspace.");
  return [`# Agent AI Noventa — ${AGENTS[agent].title}`, role, "## Protocolo compartilhado", protocol, `## Solicitação\n${execution.request}`, `## Tarefa\n${task.title}\n\n${task.description}`, `## Dependências\n${task.dependsOn.join(", ") || "Nenhuma"}`, `## Arquivos sob responsabilidade\n${task.files.join("\n") || "Defina antes de escrever; evite sobreposição com outras sessões."}`, "## Instruções finais\nConsulte o SDD atual, registre comunicação pela CLI noventa, atualize os artefatos sob sua responsabilidade e não alegue execução de testes sem evidência."].join("\n\n---\n\n");
}
