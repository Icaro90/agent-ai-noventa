# Agent AI Noventa 1.0.0 — Repository Instructions

This project implements a provider-independent collaborative software engineering squad. Read `agents/` for role definitions and `templates/noventa/AGENT_AI_NOVENTA_PROTOCOL.md` for the shared protocol.

## Non-negotiable principles
- Keep the modular monolith small; no broker, database, microservices or workflow engine without demonstrated need.
- Keep agent definitions, collaboration protocol, task state and SDD artifacts independent of Codex, Devin, Claude and all execution providers.
- The only permanent agent roles are Planner, Designer, Builder and Fixer. Requirements analysis is invoked on demand by Planner or Designer.
- Agents may communicate directly; Planner is not a mandatory relay.
- Builders may work in parallel only when tasks are independent and write conflicts are prevented through isolation or explicit file ownership.
- Agents must create/update SDD artifacts proportionally to the work and communicate material changes.
- Never claim tests passed unless executed; do not commit, push, merge, deploy or access production by default.
