# Plano técnico — NOVENTA-FLOW-01

## Abordagem
Estender os contratos persistidos de execução/tarefa com nome da feature, tipo de tarefa, vínculo de revisão e ciclo. Manter IDs Tn e o modular monolith. O Dispatcher cria o checkpoint Designer na abertura, acrescenta a barreira arquitetural às tarefas Builder, e adiciona tarefa Fixer dependente para cada Builder. Um veredito estruturado de Fixer dirige correção e revalidação, com limite do config.

## Comunicação e pesquisa
O fechamento da tarefa Planner exige mensagem persistente Planner → Designer (`architecture_question` ou `review_request`). Decisões humanas são armazenadas como mensagens com remetente `user` e liberam o checkpoint bloqueado. O prompt do Designer inclui histórico de mensagens, artefatos SDD, pedido de avaliação de ajustes/decisões e diretrizes para buscar fontes oficiais/primárias quando a arquitetura depender de versões, protocolos ou requisitos externos. Builder recebe orientações para pausar e envolver Planner/Designer diante de mudança de regra ou desenho.

## Componentes
- `src/domain/types.ts`: feature, kind, lineage/verdict.
- `src/orchestration/dispatcher.ts`: checkpoint, tarefas de validação e ciclos de correção.
- `src/cli/index.ts`: gate de Planner e comando `task review`.
- `src/workspace/prompt-builder.ts`: histórico de comunicação e contexto de feature.
- `agents/*.md`, protocolo, README e docs: responsabilidades e comandos.
- testes de Dispatcher, prompt e CLI.

## Segurança e trade-offs
Preservar compatibilidade de IDs e estado JSON; nenhum serviço externo é chamado pelo core. Pesquisa web é instrução para a sessão manual do Designer, com URL/data e declaração explícita quando indisponível. O resultado é orientação arquitetural, não aprovação humana.

## Validação
Adicionar testes de nomeação, gate, geração de Fixer, fail → Builder → Fixer, limite de ciclos, mensagem Planner obrigatória e prompt com fontes/histórico. Executar suíte, typecheck, build e smoke test CLI.
