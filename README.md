# Agent AI Noventa 1.0.0

**Collaborative Multi-Agent Software Engineering Squad**

Agent AI Noventa is a lightweight, provider-independent collaboration core with four roles: Planner, Designer, Builder and Fixer. Agents can communicate directly, review each other's work, request corrections, revisit requirements and maintain SDD artifacts.

## What is included in 1.0.0

- Four agent roles: Planner, Designer, Builder and Fixer.
- Requirements analysis as an on-demand responsibility, not a permanent mandatory agent.
- Direct, persistent agent-to-agent messages.
- Task decomposition, dependencies and parallel task tracking.
- Cross-review and correction workflow defined in the shared protocol.
- SDD artifact manager with ownership, versions, checksums and dependency references.
- Provider-neutral `AgentRuntime` contract and local manual handoff runtime.
- Prompt generation for an agent/task so sessions can be started manually in an AI coding desktop environment.
- JSON/Markdown persistence; no database or message broker.

## Explicitly not included

This release does **not** connect to Codex, Devin, Claude, MCP or another AI execution provider. It does not execute an AI model. `noventa run` creates a task and SDD starting artifacts; `noventa prompt` prepares the instructions for a human-started agent session. Provider adapters are future work.

## Requirements

- Node.js 20.11+
- npm

## Install locally

```bash
npm install
npm run typecheck
npm test
npm run build
npm link
```

## Initialize a project

```bash
noventa init
```

This creates `.agent-ai-noventa/` with agent instructions, the shared protocol, SDD guide and local state. If `AGENTS.md` already exists, Noventa appends a clearly marked instruction section without replacing existing content.

## Start a task

```bash
noventa run "Criar uma API de produtos"
```

The command creates an execution and initial SDD artifacts under `.agent-ai-noventa/sdd/<TASK-ID>/`. It does not start an AI session.

Generate a Planner handoff prompt and a prepared local session record:

```bash
noventa prompt <TASK-ID> planner
```

The command returns a `SESSION-ID` and the prompt. After reviewing it, claim the task with `noventa task claim T1 <SESSION-ID>`.

After the Planner decomposes the work, register independent tasks:

```bash
noventa task add <TASK-ID> builder "Implementar endpoints" "Criar endpoints REST de produtos" --depends T1 --files=src/products.ts
noventa task add <TASK-ID> builder "Criar testes" "Criar testes unitários e de integração" --depends T1 --files=test/products.test.ts
noventa task update T1 completed "Plano e decomposição concluídos"
noventa task list <TASK-ID>
noventa task claim <TASK-ITEM-ID> <SESSION-ID>
noventa prompt <TASK-ID> builder T2
```

Use separate Codex Desktop conversations/sessions for independent Builder tasks. For parallel writers, prefer isolated worktrees/branches. If isolated workspaces are unavailable, assign non-overlapping files and do not allow simultaneous edits to shared files. The task dispatcher also rejects parallel Builder/Fixer writes when file ownership is missing or overlaps.

## Agent communication

Agents can communicate directly; Planner is not a mandatory relay.

```bash
noventa message send <TASK-ID> builder designer architecture_question "Precisamos validar a estratégia de persistência."
noventa message list <TASK-ID>
noventa message reply <MESSAGE-ID> "Use o padrão existente do projeto; registre a decisão em architecture.md."
```

## Commands

```text
noventa init
noventa agents
noventa run "<solicitação>"
noventa status
noventa show <TASK-ID>
noventa prompt <TASK-ID> <agent> [TASK-ITEM-ID]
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
```

## Architecture decision: executor independence

The collaboration protocol, agent definitions, message contracts, task state and SDD artifacts belong to Agent AI Noventa. They must not depend on Codex, Devin, Claude or any other executor.

The first intended manual validation environment is GPT Codex for Desktop. A Devin CLI adapter may be added later. Changing the executor must not require rewriting the agents, protocol, SDD format or collaboration rules. Each adapter must implement only capabilities actually supported by its target environment.

## SDD

Artifacts are created on demand. Planner owns planning artifacts; Designer owns architecture artifacts; Builder owns implementation-related technical artifacts; Fixer owns defect and root-cause artifacts. Other agents may review or propose changes. When an artifact changes, identify dependent tasks/artifacts and notify affected agents.

## Safety and limitations

- No commit, push, merge or deploy by default.
- Do not invent business rules; ask the user when clarification is necessary.
- Parallel writes require isolated workspaces or explicit non-overlapping file ownership.
- JSON persistence is intended for a local single-process workspace; it is not a distributed database.
- The current CLI prepares prompts and records collaboration state. It does not run an AI model or provide autonomous background agents.
- Tests validate the Noventa core only, not a future Codex Desktop or Devin CLI integration.

## Tests

```bash
npm run typecheck
npm test
npm run build
```
