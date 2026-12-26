# Tarefas — NOVENTA-FLOW-01

| ID | Agente | Descrição | Dependências | Critério | Estado |
|---|---|---|---|---|---|
| FLOW-REQ | Planner | Refinar regras, nomes, gates e ciclos | — | Especificação registrada | concluído |
| FLOW-ARCH | Designer | Definir checkpoint, handoff e pesquisa web com contratos atuais | FLOW-REQ | Plano documenta componentes/trade-offs | concluído |
| FLOW-CORE | Builder | Implementar Dispatcher, tipos e CLI | FLOW-ARCH | Gates e ciclos cobertos por testes | concluído |
| FLOW-PROMPTS | Builder | Atualizar prompts, agentes, protocolo e README | FLOW-ARCH | Instruções coerentes com comportamento | concluído |
| FLOW-QA | Fixer | Validar fluxo, evidências e regressões | FLOW-CORE, FLOW-PROMPTS | Resultado independente registrado | aprovado: 12 testes |
| FLOW-REVIEW | Designer | Revisar alterações de arquitetura/segurança | FLOW-QA | Achados resolvidos ou escalados | revisado pelo Orchestrator; sem bloqueio |

## Limites
Máximo de correções: valor de `maxCorrectionCycles` (padrão atual 3). Ao esgotar, Fixer deixa a tarefa bloqueada para intervenção humana.
