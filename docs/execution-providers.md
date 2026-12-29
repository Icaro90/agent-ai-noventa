# Execution providers

There are no external execution providers in v1.0.0.

The internal `AgentRuntime` interface is a provider-neutral port. The current `ManualAgentRuntime` prepares local session handoffs and does not execute an AI model.

At prompt construction time, Noventa selects provider-neutral skills based on the role, task kind and active Builder work, then includes their content in the handoff prompt. This makes the procedures available to the agent in the selected execution environment; it does not execute skills as tools or start agents automatically. `noventa prompt --workspace=...` records a workspace prepared by the user or execution environment, but does not create or launch a Git worktree.

The intended first validation is manual use with GPT Codex for Desktop. Devin CLI is a possible later adapter. Both must preserve the same agent role files, communication protocol, task contracts and SDD artifacts. Do not claim an adapter works until its actual capabilities and integration tests have been verified.
