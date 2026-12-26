# Relatório de execução — NOVENTA-FLOW-01

## Implementado
- Execuções derivam um nome da feature; títulos T1/T2 e tarefas do Planner incluem esse nome, mantendo IDs Tn compatíveis.
- Cada run cria um checkpoint Designer dependente do Planner. Planner não conclui sem comunicação persistida de revisão arquitetural. Builder depende do checkpoint.
- `noventa task decision` registra resposta humana como remetente `user` e libera checkpoint Designer bloqueado.
- Cada tarefa Builder cria uma validação Fixer dependente. `noventa task review pass|fail` registra evidência; falha envia `correction_request`, cria Builder correction e Fixer revalidation. Após o limite, execução bloqueia e escala para Planner.
- Prompts incluem feature, spec/plan/tasks/architecture existentes, resultados/decisões das demais tarefas e últimas 20 mensagens. Instruções de Designer cobrem pesquisa web com fontes primárias, URL/data e limites explícitos.
- Builder pode pausar e pedir reabertura de requisito ao Planner ou arquitetura ao Designer; uma nova gate `architecture-review` passa a bloquear Builder subsequentes.
- Corrigida a validação cross-platform de caminhos SDD fora do workspace.

## Validação observada
- `npm run typecheck`: passou.
- `npm test`: passou; build e 12 testes, 0 falhas.
- O teste de CLI cobre Planner gate, decisão humana, nome de feature, Builder → Fixer pass, Builder correction e mensagem de falha.

## Limitações
- O core ainda prepara handoffs manuais e não executa modelo de IA. Pesquisa web ocorre na sessão manual do Designer; Noventa registra mensagens e tarefas, mas não inicia navegador/modelo.
- IDs continuam Tn; o nome da feature aparece no campo `featureName` e no título para preservar compatibilidade de dependências.
- Dados JSON legados são legíveis; gates e validadores automáticos são criados para novas execuções/tarefas Builder, sem migração retroativa de tasks existentes.
