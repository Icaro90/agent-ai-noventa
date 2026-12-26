import { randomUUID } from "node:crypto";
import type { AgentId, AgentTask, ExecutionMode, TaskExecution, TaskStatus } from "../domain/types.js";
import { JsonStore } from "../persistence/json-store.js";

export class AgentDispatcher {
  constructor(private readonly executions: JsonStore<TaskExecution[]>, private readonly tasks: JsonStore<AgentTask[]>, private readonly maxParallel = 3) {}
  async create(request: string): Promise<TaskExecution> {
    if (!request.trim()) throw new Error("Informe uma solicitação.");
    const now = new Date().toISOString(); const execution: TaskExecution = { id: `TASK-${randomUUID().slice(0, 8).toUpperCase()}`, request: request.trim(), status: "planning", mode: "single", taskIds: [], createdAt: now, updatedAt: now };
    const task: AgentTask = { id: "T1", executionId: execution.id, title: "Analisar e planejar solicitação", description: "Consultar contexto e SDD, esclarecer ambiguidades e decompor o trabalho em tarefas independentes.", assignedTo: "planner", status: "ready", dependsOn: [], files: [], createdAt: now, updatedAt: now };
    execution.taskIds = [task.id];
    await this.executions.update(items => ({ value: [...items, execution], result: undefined }));
    await this.tasks.update(items => ({ value: [...items, task], result: undefined }));
    return execution;
  }
  async addTask(executionId: string, input: { title: string; description: string; assignedTo: AgentId; dependsOn?: string[]; files?: string[] }): Promise<AgentTask> {
    const task = await this.tasks.update(items => {
      const siblings = items.filter(item => item.executionId === executionId);
      if (!siblings.length) throw new Error(`Execução não encontrada: ${executionId}`);
      const dependencies = input.dependsOn ?? [];
      const unknown = dependencies.filter(id => !siblings.some(item => item.id === id));
      if (unknown.length) throw new Error(`Dependências desconhecidas: ${unknown.join(", ")}`);
      const nextId = Math.max(0, ...siblings.map(item => Number(item.id.slice(1)) || 0)) + 1;
      const created: AgentTask = { id: `T${nextId}`, executionId, title: input.title, description: input.description, assignedTo: input.assignedTo, status: dependencies.length ? "pending" : "ready", dependsOn: dependencies, files: input.files ?? [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      return { value: [...items, created], result: created };
    });
    const siblings = await this.listTasks(executionId);
    await this.executions.update(items => ({ value: items.map(item => item.id === executionId ? { ...item, taskIds: [...item.taskIds, task.id], updatedAt: new Date().toISOString(), mode: this.modeFor([...item.taskIds, task.id], siblings) } : item), result: undefined }));
    return task;
  }
  async listTasks(executionId: string): Promise<AgentTask[]> { return (await this.tasks.read()).filter(task => task.executionId === executionId); }
  async listExecutions(): Promise<TaskExecution[]> { return this.executions.read(); }
  async getExecution(id: string): Promise<TaskExecution | undefined> { return (await this.executions.read()).find(item => item.id === id); }
  async claim(taskId: string, sessionId: string): Promise<AgentTask> {
    const claimed = await this.tasks.update(items => {
      const index = items.findIndex(item => item.id === taskId); if (index < 0) throw new Error(`Tarefa não encontrada: ${taskId}`);
      const task = items[index]!; const siblings = items.filter(item => item.executionId === task.executionId);
      if (task.status !== "ready" && task.status !== "pending") throw new Error(`Tarefa não pode ser reivindicada no estado ${task.status}.`);
      const unresolved = task.dependsOn.filter(dep => siblings.find(item => item.id === dep)?.status !== "completed");
      if (unresolved.length) throw new Error(`Dependências ainda não concluídas: ${unresolved.join(", ")}`);
      const activeTasks = siblings.filter(item => item.status === "running");
      const isWriter = task.assignedTo === "builder" || task.assignedTo === "fixer";
      if (isWriter) {
        const activeWriters = activeTasks.filter(item => item.assignedTo === "builder" || item.assignedTo === "fixer");
        for (const activeWriter of activeWriters) {
          if (!task.files.length || !activeWriter.files.length) throw new Error("Execução paralela de escrita exige lista explícita de arquivos para ambas as tarefas ou workspace isolado.");
          const overlaps = task.files.some(path => activeWriter.files.some(other => pathsOverlap(path, other)));
          if (overlaps) throw new Error(`Conflito de arquivos com ${activeWriter.id}; tarefas de escrita não podem compartilhar arquivos em paralelo.`);
        }
      }
      if (activeTasks.length >= this.maxParallel) throw new Error(`Limite de ${this.maxParallel} tarefas paralelas atingido.`);
      const updated = { ...task, status: "running" as const, claimedBy: sessionId, updatedAt: new Date().toISOString() };
      const next = [...items]; next[index] = updated; return { value: next, result: updated };
    });
    await this.executions.update(items => ({ value: items.map(item => item.id === claimed.executionId ? { ...item, status: "active", updatedAt: new Date().toISOString() } : item), result: undefined }));
    return claimed;
  }
  async updateStatus(taskId: string, status: TaskStatus, result?: string): Promise<AgentTask> {
    return this.tasks.update(items => {
      const index = items.findIndex(item => item.id === taskId); if (index < 0) throw new Error(`Tarefa não encontrada: ${taskId}`);
      const updated = { ...items[index]!, status, result, updatedAt: new Date().toISOString() };
      const next = [...items]; next[index] = updated;
      for (let i = 0; i < next.length; i++) { const item = next[i]!; if (item.executionId === updated.executionId && item.status === "pending" && item.dependsOn.every(dep => next.find(candidate => candidate.id === dep)?.status === "completed")) next[i] = { ...item, status: "ready", updatedAt: new Date().toISOString() }; }
      return { value: next, result: updated };
    });
  }
  async refreshExecution(executionId: string): Promise<TaskExecution> {
    const tasks = await this.listTasks(executionId); const status: TaskExecution["status"] = tasks.every(t => t.status === "completed") ? "completed" : tasks.some(t => t.status === "blocked") ? "blocked" : "active";
    return this.executions.update(items => { const index = items.findIndex(item => item.id === executionId); if (index < 0) throw new Error("Execução não encontrada."); const updated = { ...items[index]!, status, updatedAt: new Date().toISOString() }; const next = [...items]; next[index] = updated; return { value: next, result: updated }; });
  }
  private modeFor(ids: string[], tasks: AgentTask[]): ExecutionMode { if (ids.length <= 1) return "single"; return tasks.some(t => t.dependsOn.length) ? "hybrid" : "parallel"; }
}

function pathsOverlap(left: string, right: string): boolean {
  const normalize = (value: string) => value.replaceAll("\\", "/").replace(/\/+$/, "");
  const a = normalize(left); const b = normalize(right);
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}
