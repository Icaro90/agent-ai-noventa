# Project context evidence

## Use when
The handoff includes evidence from an optional project-context provider such as a locally generated Graphify graph.

## Procedure
1. Read the provider name, query, observation time and workspace revision attached to the evidence.
2. Treat explicit/extracted relations as leads with source references; treat inferred relations as hypotheses.
3. Confirm relevant symbols, callers, tests and file relationships in the current workspace before planning or changing code.
4. If the workspace revision differs from the evidence revision, consider the evidence stale and re-query or verify every relied-on fact.
5. Record which evidence informed the task and note any mismatch between the graph and source.

## Limits
Do not present graph output as a business rule or proof that a path is executed. Do not claim the provider ran unless its evidence is present in the handoff.
