import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AgentTask } from "../domain/types.js";

const exec = promisify(execFile);
const MAX_RESULT_CHARS = 12_000;

export interface ProjectContextEvidence {
  provider: string;
  query: string;
  result: string;
  observedAt: string;
  projectRevision?: string;
}

export interface ProjectContextProvider {
  readonly id: string;
  query(task: AgentTask, workspace: string): Promise<ProjectContextEvidence>;
}

/** Optional adapter for Graphify's documented local `graphify query "..."` CLI. */
export class GraphifyCliContextProvider implements ProjectContextProvider {
  readonly id = "graphify-cli";
  constructor(private readonly executable = "graphify", private readonly timeoutMs = 15_000) {}

  async query(task: AgentTask, workspace: string): Promise<ProjectContextEvidence> {
    const query = `For task ${task.title}: ${task.description}. Identify the relevant components, dependencies, callers, tests, and paths that may be affected. Distinguish extracted facts from inferred relationships and include source references.`.slice(0, 2_000);
    let result: string;
    try {
      const response = await exec(this.executable, ["query", query], { cwd: workspace, timeout: this.timeoutMs, maxBuffer: 256 * 1024, windowsHide: true });
      result = response.stdout.trim();
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`Não foi possível consultar Graphify no workspace ${workspace}. Verifique se a CLI graphify está instalada, se o grafo foi gerado e se a consulta terminou com sucesso. Detalhe: ${detail}`);
    }
    if (!result) throw new Error("Graphify não retornou contexto para esta tarefa.");
    const bounded = result.length > MAX_RESULT_CHARS ? `${result.slice(0, MAX_RESULT_CHARS)}\n[resultado truncado pelo Noventa]` : result;
    let projectRevision: string | undefined;
    try { projectRevision = (await exec("git", ["rev-parse", "--short", "HEAD"], { cwd: workspace, timeout: 2_000, windowsHide: true })).stdout.trim() || undefined; } catch { /* Workspace may not be a Git checkout. */ }
    return { provider: this.id, query, result: bounded, observedAt: new Date().toISOString(), projectRevision };
  }
}
