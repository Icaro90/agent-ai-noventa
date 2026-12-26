# Run — NOVENTA-FLOW-01

- **Data:** 2026-12-26
- **Requisito:** tarefas do Planner identificadas pela feature; avaliação arquitetural Designer antes da implementação; Builder sempre validado pelo Fixer; correções e retorno dinâmico a Planner/Designer.
- **Fluxo:** Planner → Designer checkpoint → Builder → Fixer → correção Builder/revalidação Fixer; Planner/Designer podem reentrar quando requisito/arquitetura mudar.
- **Limite:** `maxCorrectionCycles` (padrão 3); depois disso a execução fica bloqueada para o usuário.

## Histórico
- Auditoria confirmou workflow manual/provider-neutral, IDs Tn, Communication Hub persistente, estados de dependência e `maxCorrectionCycles` já configurado, mas ainda sem validação automática, checkpoint arquitetural ou contexto de mensagens nos prompts.
- Plano e especificação registrados antes da implementação.
- Implementados feature labels, checkpoint Planner → Designer obrigatório, bloqueio de Builder por dependência, contexto SDD/mensagens no prompt, pesquisa web orientada para fontes primárias, decisões humanas explícitas, validação automática Fixer e ciclos de correção/revalidação.
- Ajustada a resolução segura de caminho SDD para ser compatível com separadores Windows; teste de contenção agora passa.
- Validação: `npm run typecheck` passou; `npm test` passou com 12 testes (inclui build e CLI end-to-end). Dependências foram instaladas com `npm install --ignore-scripts --no-package-lock`; sem vulnerabilidades reportadas.
