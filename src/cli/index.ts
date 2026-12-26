#!/usr/bin/env node
import { copyFile, mkdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AGENTS, isAgentId } from "../agents/catalog.js";
import type { ProjectConfig, TaskExecution } from "../domain/types.js";
import { CommunicationHub } from "../collaboration/communication-hub.js";
import { AgentDispatcher } from "../orchestration/dispatcher.js";
import { JsonStore } from "../persistence/json-store.js";
import { ArtifactManager } from "../sdd/artifact-manager.js";
import { buildAgentPrompt } from "../workspace/prompt-builder.js";
import { ManualAgentRuntime } from "../runtime/agent-runtime.js";

const cwd = process.cwd();
const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const base = join(cwd, ".agent-ai-noventa");
const [command, ...args] = process.argv.slice(2);
const executions = new JsonStore<TaskExecution[]>(join(base, "state", "executions.json"), []);
const tasks = new JsonStore<import("../domain/types.js").AgentTask[]>(join(base, "state", "tasks.json"), []);
const messages = new JsonStore<import("../domain/types.js").AgentMessage[]>(join(base, "communication", "messages.json"), []);
const sessions = new JsonStore<import("../domain/types.js").AgentSession[]>(join(base, "state", "sessions.json"), []);
const artifacts = new ArtifactManager(cwd, new JsonStore(join(base, "state", "artifacts.json"), []));
const dispatcher = new AgentDispatcher(executions, tasks, 4);
const hub = new CommunicationHub(messages);
const runtime = new ManualAgentRuntime(sessions);

function help(): void {
  console.log(`Agent AI Noventa 1.0.0 — Collaborative Multi-Agent Software Engineering Squad

Comandos:
  noventa init
  noventa agents
  noventa run "<solicitação>"
  noventa status
  noventa show <TASK-ID>
  noventa prompt <TASK-ID> <planner|designer|builder|fixer> [TASK-ITEM-ID]
  noventa task add <TASK-ID> <agent> "<título>" "<descrição>" [--depends T1,T2] [--files a.ts,b.ts]
  noventa task list <TASK-ID>
  noventa task claim <TASK-ITEM-ID> <SESSION-ID>
  noventa task update <TASK-ITEM-ID> <status> "<resultado>"
  noventa artifact register <owner> <path> [--depends=path1,path2]
  noventa artifact list
  noventa message send <TASK-ID> <from> <to> <type> "<mensagem>"
  noventa message reply <MESSAGE-ID> "<resposta>"
  noventa message list [TASK-ID]
  noventa resume <TASK-ID>
  noventa uninstall

Esta versão prepara o núcleo e os handoffs locais. Não executa modelos de IA nem integra Codex/Devin.`);
}
async function init(): Promise<void> {
  if (existsSync(base)) throw new Error(`${base} já existe. Preserve os dados existentes; não há sobrescrita automática.`);
  await mkdir(base, { recursive: true });
  for (const folder of ["agents", "sdd", "communication", "context", "state", "sessions", "reports"]) await mkdir(join(base, folder), { recursive: true });
  for (const agent of Object.keys(AGENTS)) await copyFile(join(packageRoot, "agents", `${agent}.md`), join(base, "agents", `${agent}.md`));
  await copyFile(join(packageRoot, "templates", "noventa", "AGENT_AI_NOVENTA_PROTOCOL.md"), join(base, "AGENT_AI_NOVENTA_PROTOCOL.md"));
  await copyFile(join(packageRoot, "templates", "noventa", "SDD_GUIDE.md"), join(base, "sdd", "SDD_GUIDE.md"));
  const config: ProjectConfig = { version: "1.0.0", maxParallelSessions: 4, maxCorrectionCycles: 3, maxCommunicationDepth: 5, maxMessagesPerAgent: 10, requireIsolatedWorkspacesForParallelWrites: true };
  await writeFile(join(base, "config.json"), `${JSON.stringify(config, null, 2)}\n`);
  const markerStart = "<!-- AGENT AI NOVENTA START -->"; const markerEnd = "<!-- AGENT AI NOVENTA END -->";
  const instructions = `${markerStart}\nFollow the collaboration protocol in .agent-ai-noventa/AGENT_AI_NOVENTA_PROTOCOL.md. Agent definitions are in .agent-ai-noventa/agents/. Use SDD artifacts under .agent-ai-noventa/sdd/. Communicate directly through the Noventa message log/CLI and never overwrite another agent's work.\n${markerEnd}\n`;
  const agentsFile = join(cwd, "AGENTS.md");
  if (!existsSync(agentsFile)) await writeFile(agentsFile, `# Project instructions\n\n${instructions}`);
  else { const existing = await readFile(agentsFile, "utf8"); if (!existing.includes(markerStart)) await writeFile(agentsFile, `${existing.trimEnd()}\n\n${instructions}`); }
  await writeFile(join(base, "context", "project-context.md"), `# Project context\n\nPreencha com stack, comandos, convenções e arquitetura observados no repositório. Não invente informações.\n`);
  const managedPaths = ["config.json", "AGENT_AI_NOVENTA_PROTOCOL.md", "sdd/SDD_GUIDE.md", "context/project-context.md", ...Object.keys(AGENTS).map(agent => `agents/${agent}.md`)];
  const manifest: Record<string, string> = {};
  for (const relative of managedPaths) manifest[relative] = createHash("sha256").update(await readFile(join(base, relative))).digest("hex");
  await writeFile(join(base, "managed-files.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`Agent AI Noventa 1.0.0 inicializado em ${base}`);
}
async function main(): Promise<void> {
  if (!command || command === "help" || command === "--help") return help();
  if (command === "init") return init();
  if (command === "agents") { console.log(Object.values(AGENTS).map(agent => `${agent.id}: ${agent.mission}\nArtefatos: ${agent.outputs.join(", ")}`).join("\n\n")); return; }
  if (!existsSync(base)) throw new Error("Agent AI Noventa não inicializado. Execute noventa init.");
  if (command === "run") {
    const request = args.join(" "); const execution = await dispatcher.create(request);
    const paths = await artifacts.createExecutionArtifacts(execution.id, execution.request);
    console.log(JSON.stringify({ execution, artifacts: paths, next: `noventa prompt ${execution.id} planner`, note: "A sessão do Planner está preparada para execução no ambiente de IA escolhido pelo usuário. Nenhum modelo foi iniciado por esta versão." }, null, 2)); return;
  }
  if (command === "status") { console.log(JSON.stringify({ executions: await dispatcher.listExecutions(), tasks: await tasks.read(), sessions: await sessions.read() }, null, 2)); return; }
  if (command === "show") { const id = args[0]; if (!id) throw new Error("Informe o TASK-ID."); const execution = await dispatcher.getExecution(id); if (!execution) throw new Error("Execução não encontrada."); console.log(JSON.stringify({ execution, tasks: await dispatcher.listTasks(id), messages: await hub.list(id), sessions: (await sessions.read()).filter(session => session.executionId === id), artifacts: (await artifacts.list()).filter(artifact => artifact.path.includes(id)) }, null, 2)); return; }
  if (command === "prompt") {
    const id = args[0]; const agent = args[1]; if (!id || !agent || !isAgentId(agent)) throw new Error("Uso: noventa prompt <TASK-ID> <planner|designer|builder|fixer>");
    const execution = await dispatcher.getExecution(id); if (!execution) throw new Error("Execução não encontrada.");
    const taskId = args[2]; const task = (await dispatcher.listTasks(id)).find(item => taskId ? item.id === taskId && item.assignedTo === agent : item.assignedTo === agent && item.status !== "completed"); if (!task) throw new Error(`Nenhuma tarefa pendente para ${agent}.`);
    const session = await runtime.prepareSession(task, cwd);
    console.log(JSON.stringify({ session, prompt: await buildAgentPrompt(cwd, agent, execution, task) }, null, 2)); return;
  }
  if (command === "task") {
    const subcommand = args[0];
    if (subcommand === "list") { const id = args[1]; if (!id) throw new Error("Uso: noventa task list <TASK-ID>"); console.log(JSON.stringify(await dispatcher.listTasks(id), null, 2)); return; }
    if (subcommand === "add") {
      const [_, executionId, agent, title, description, ...options] = args;
      if (!executionId || !agent || !isAgentId(agent) || !title || !description) throw new Error('Uso: noventa task add <TASK-ID> <agent> "<título>" "<descrição>" [--depends T1,T2] [--files a.ts,b.ts]');
      const dependsArg = options.find(value => value.startsWith("--depends="))?.slice(10) ?? (options.includes("--depends") ? options[options.indexOf("--depends") + 1] : "");
      const filesArg = options.find(value => value.startsWith("--files="))?.slice(8) ?? (options.includes("--files") ? options[options.indexOf("--files") + 1] : "");
      const task = await dispatcher.addTask(executionId, { title, description, assignedTo: agent, dependsOn: dependsArg ? dependsArg.split(",").filter(Boolean) : [], files: filesArg ? filesArg.split(",").filter(Boolean) : [] });
      console.log(JSON.stringify(task, null, 2)); return;
    }
    if (subcommand === "claim") {
      const taskId = args[1]; const sessionId = args[2]; if (!taskId || !sessionId) throw new Error("Uso: noventa task claim <TASK-ITEM-ID> <SESSION-ID>");
      const session = (await sessions.read()).find(item => item.id === sessionId);
      if (!session || session.taskId !== taskId) throw new Error("Sessão não encontrada ou não pertence à tarefa informada.");
      const claimed = await dispatcher.claim(taskId, sessionId);
      await runtime.updateSessionStatus(sessionId, "running");
      console.log(JSON.stringify(claimed, null, 2)); return;
    }
    if (subcommand === "update") {
      const [_, taskId, status, ...result] = args;
      if (!taskId || !["ready", "running", "blocked", "review", "completed", "cancelled"].includes(status ?? "")) throw new Error("Uso: noventa task update <TASK-ITEM-ID> <status> <resultado>");
      const updated = await dispatcher.updateStatus(taskId, status as import("../domain/types.js").TaskStatus, result.join(" "));
      await dispatcher.refreshExecution(updated.executionId);
      if (updated.claimedBy && ["completed", "blocked", "cancelled", "running"].includes(status!)) await runtime.updateSessionStatus(updated.claimedBy, status as import("../domain/types.js").AgentSession["status"]);
      console.log(JSON.stringify(updated, null, 2)); return;
    }
    throw new Error("Uso: noventa task add|list|update ...");
  }
  if (command === "artifact") {
    if (args[0] === "list") { console.log(JSON.stringify(await artifacts.list(), null, 2)); return; }
    if (args[0] === "register") {
      const owner = args[1]; const path = args[2];
      if (!owner || !isAgentId(owner) || !path) throw new Error("Uso: noventa artifact register <owner> <path> [--depends path1,path2]");
      const dependencyOption = args.find(item => item.startsWith("--depends="))?.slice(10) ?? "";
      const record = await artifacts.registerExisting({ path, owner, updatedBy: owner, dependsOn: dependencyOption ? dependencyOption.split(",").filter(Boolean) : [] });
      console.log(JSON.stringify(record, null, 2)); return;
    }
    throw new Error("Uso: noventa artifact register|list ...");
  }
  if (command === "message") {
    if (args[0] === "list") { console.log(JSON.stringify(await hub.list(args[1]), null, 2)); return; }
    if (args[0] === "reply") { const id = args[1]; const response = args.slice(2).join(" "); if (!id || !response) throw new Error('Uso: noventa message reply <MESSAGE-ID> "<resposta>"'); console.log(JSON.stringify(await hub.reply(id, response), null, 2)); return; }
    if (args[0] === "send") {
      const [_, executionId, from, to, type, ...content] = args;
      if (!executionId || !from || !to || !type || !content.length || !isAgentId(from) || !isAgentId(to)) throw new Error('Uso: noventa message send <TASK-ID> <from> <to> <type> "<mensagem>"');
      const allowedTypes = ["information_request", "review_request", "review_feedback", "correction_request", "requirement_question", "architecture_question", "decision_proposal", "artifact_update", "task_status", "completion_report", "escalation", "message_response"];
      if (!allowedTypes.includes(type)) throw new Error(`Tipo de mensagem inválido: ${type}`);
      const message = await hub.send({ executionId, from, to, type: type as import("../domain/types.js").MessageType, content: content.join(" ") }); console.log(JSON.stringify(message, null, 2)); return;
    }
    throw new Error("Uso: noventa message send|list ...");
  }
  if (command === "resume") { const id = args[0]; if (!id) throw new Error("Informe o TASK-ID."); const execution = await dispatcher.getExecution(id); if (!execution) throw new Error("Execução não encontrada."); const pending = (await dispatcher.listTasks(id)).filter(task => task.status !== "completed" && task.status !== "cancelled"); console.log(JSON.stringify({ execution, pendingTasks: pending, nextPrompts: pending.map(task => `noventa prompt ${id} ${task.assignedTo} ${task.id}`) }, null, 2)); return; }
  if (command === "uninstall") {
    const markerStart = "<!-- AGENT AI NOVENTA START -->"; const markerEnd = "<!-- AGENT AI NOVENTA END -->"; const agentsFile = join(cwd, "AGENTS.md");
    if (existsSync(agentsFile)) { const text = await readFile(agentsFile, "utf8"); const start = text.indexOf(markerStart); const end = text.indexOf(markerEnd); if (start >= 0 && end >= start) await writeFile(agentsFile, `${text.slice(0, start)}${text.slice(end + markerEnd.length)}`.trim() + "\n"); }
    const manifestPath = join(base, "managed-files.json");
    let preserved: string[] = [];
    if (existsSync(manifestPath)) {
      const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as Record<string, string>;
      for (const [relative, expectedHash] of Object.entries(manifest)) {
        const target = join(base, relative);
        if (!existsSync(target)) continue;
        const actualHash = createHash("sha256").update(await readFile(target)).digest("hex");
        if (actualHash === expectedHash) await unlink(target); else preserved.push(relative);
      }
      await unlink(manifestPath).catch(() => undefined);
    }
    for (const folder of ["agents", "sdd", "context", "communication", "sessions", "state", "reports"]) await rm(join(base, folder), { recursive: false, force: false }).catch(() => undefined);
    console.log(JSON.stringify({ removedManagedFiles: true, preservedCustomizedFiles: preserved, userDataPreserved: true, note: "Dados de execução, mensagens e artefatos SDD não são removidos automaticamente." }, null, 2)); return;
  }
  throw new Error(`Comando desconhecido: ${command}`);
}
main().catch(error => { console.error(`Erro: ${(error as Error).message}`); process.exitCode = 1; });
