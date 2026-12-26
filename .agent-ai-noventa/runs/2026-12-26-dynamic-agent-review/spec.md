# Especificação — NOVENTA-FLOW-01

## Objetivo
Tornar o fluxo interno do Agent AI Noventa rastreável por feature: Planner produz tarefas nomeadas, recebe avaliação arquitetural do Designer antes do Builder, Builder sempre passa por validação independente do Fixer e achados reabrem a implementação com limite configurado. Builder pode pedir retorno a Planner ou Designer quando surgir requisito ou decisão técnica.

## Escopo
- Acrescentar o nome da feature às execuções e títulos de tarefa, preservando IDs Tn compatíveis.
- Inserir checkpoint obrigatório Planner → Designer em cada execução e bloquear tarefas Builder até o checkpoint terminar.
- Exigir que Planner registre a solicitação arquitetural no Communication Hub antes de concluir seu plano.
- Criar tarefa de validação do Fixer para cada tarefa Builder.
- Registrar aprovação/reprovação do Fixer; reprovação cria tarefa de correção Builder e revalidação Fixer até `maxCorrectionCycles`, depois bloqueia e escala.
- Atualizar instruções, prompts, CLI e documentação para pesquisa arquitetural com fontes e retornos dinâmicos.

## Regras
- Tarefas mantêm IDs estáveis T1, T2 etc.; títulos sempre incluem o nome da feature.
- Designer registra `sem ajustes/decisões` ou bloqueia seu checkpoint com a pergunta humana objetiva.
- Usuário registra a decisão pelo comando `noventa task decision`; a mensagem é persistida como autoria `user`.
- Builder não inicia enquanto o checkpoint Designer estiver pendente/bloqueado.
- Fixer não implementa a correção de uma implementação Builder que está validando; encaminha evidência ao Builder.
- Evidência de pesquisa inclui URL e data; se busca não estiver disponível, Designer declara que não pesquisou.
- Mensagens de agentes não representam aprovação humana.

## Critérios de aceite
- [x] Nome da feature deriva da solicitação e aparece nas tarefas novas.
- [x] Cada execução tem checkpoint Designer dependente do Planner; Builder depende desse checkpoint.
- [x] Planner não consegue concluir sem mensagem de revisão arquitetural para Designer.
- [x] Cada Builder gera uma tarefa Fixer de validação que só fica elegível após a implementação.
- [x] `task review <fixer-task> pass|fail` registra veredito/evidência; falha cria correção Builder e revalidação Fixer.
- [x] Ciclos esgotados bloqueiam execução e preservam evidências.
- [x] Prompts de Designer pedem avaliação de decisão humana, pesquisa web confiável quando relevante e fontes verificáveis.
- [x] Prompts incluem resultados de tarefas anteriores, decisão humana, histórico de mensagens e SDD atual.
- [x] Prompts de Builder/Fixer permitem reabrir Planner/Designer e registram interações.
- [x] README, protocolo e agentes descrevem os comandos e responsabilidades reais.
- [x] Testes relevantes, typecheck e build passam ou limitações do ambiente são registradas.

## Compatibilidade
Execuções JSON legadas sem `featureName` usam a solicitação como nome de feature. Tarefas legadas sem tipo ou ciclo continuam legíveis; a nova validação automática vale para Builder tasks criadas após a atualização.
