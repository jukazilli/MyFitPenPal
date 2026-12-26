# RD08 · Auditoria transversal dos CRUDs
26/12/2026 · Prévia local

## Princípio
CRUD não é uma regra estética. Criar, consultar, alterar e excluir onde existe um registro de propriedade do usuário. Ações de estado (concluir, desfazer, retomar, encerrar recorrência e cancelar) quando mais adequadas. Catálogos, conteúdos editoriais, categorias e histórico de revisões não recebem ações destrutivas artificialmente.

| Superfície | C | R | U | D | Ações/decisões |
|---|---|---|---|---|---|
| Aplicações e programações | Sim | Sim | Sim | Sim | Registros realizados separados de calendário; não realizada/reabrir; programação concluída não oferece edição que reabra implicitamente. RD07. |
| Suplementos | Sim | Sim | Sim | Sim | Registrar novamente; sem prescrição ou recorrência de suplementos nesta prévia. RD07. |
| Lembretes | Sim | Sim | Sim | Sim | Concluir/reabrir, separados das aplicações e compromissos. RD07. |
| Compromissos | Sim | Sim | Sim | Sim | Hoje/próximos e anteriores; sem conclusão obrigatória. Valida título, data, horário e duplicata. |
| Peso e medidas | Sim | Sim | Sim | Sim | Peso e registro legado retornam à lista correta. Valores bilaterais preservados; peso por data, medida por região/lado/horário; exclusão confirmada recalcula o gráfico. |
| Sintomas | Sim | Sim | Sim | Sim | Registro factual, sem avaliação médica. Datas futuras e duplicatas exatas bloqueadas; edição preserva observação. |
| Anotações pessoais | Sim | Sim | Sim | Sim | Texto obrigatório; criação/edição/exclusão não alteram conteúdos de cuidados. |
| Diário alimentar (avulso) | Sim | Sim | Sim | Sim | Quantidade, status (consumido/planejado), corrigir data/refeição quando não há vínculo com ocorrência; preservar snapshot e bloquear duplicidade no destino. |
| Repetições alimentares | Sim | Sim | Sim | Sim contextual | Alteração pontual/futura, encerrar repetição, restaurar ocorrência. Vinculados não são movidos de data/refeição para não quebrar o vínculo. Desfazer consumo restaura ocorrência original. |
| Histórico de versões alimentares | Auto | Sim | Não | Não | Revisões imutáveis; não se altera/apaga uma revisão individual. |
| Receitas pessoais | Sim | Sim | Sim | Sim | Uma linha por ficha, busca e ação de consulta/edição; editar nome, ingredientes, quantidades, rendimento e preparo. Ficha mantém ID; snapshots do diário e das repetições permanecem como salvos. |
| Alimentos TACO e fichas editoriais | Não | Sim | Não | Não | Conteúdo do catálogo somente leitura; seleção para refeição/receita, não editor de catálogo. Ficha piloto não está publicada como recomendação. |
| Categorias e exercícios | Não | Sim | Não | Não | Categorias fixas da prévia; apenas consultar. Player não validado aparece como informação, sem botão de play enganoso. |
| Sessão em andamento | Iniciar | Retomar | Registrar/corrigir | Descartar | Rascunho persistido, uma sessão por vez, plano/exercício fixado ao rascunho; séries não confirmadas não viram histórico. Descarte explícito. |
| Histórico de sessões | Finalizar | Sim | Sim | Sim | Corrigir data/exercícios/cargas/repetições e adicionar/remover séries registradas; excluir sessão com confirmação. Sem sessão vazia. |
| Configurações | Não | Sim | Sim | Não | Preferência booleana; ocultar não apaga. |
| Privacidade | Não | Sim | Não | Apagar tudo | Exportar registros; limpeza global confirmada, atômica. Instalação só oferece CTA nativo quando disponível. |

## Integridade e retornos
- IDs estáveis para registros legados sem identidade, sem deletar/mesclar dados antigos.
- Validação compartilhada na criação e edição; datas futuras quando o registro é factual não se tornam fatos.
- Gravação explícita e atômica em armazenamento local; falha e conflito entre abas revertem a alteração e mantêm o formulário.
- Em receitas, rascunho de edição mantém os valores ao adicionar/remover ingredientes. Cancelar a edição não salva. A composição já registrada na dieta e nas regras permanece inalterada; novas fichas avulsas usam composição atual.
- Corrigir data/refeição avulsa preserva o ID e composição; não cria duplicata nem modifica versões recorrentes. Reclassificar consumo vinculado recupera a projeção original; excluir consumo permanece operação diferente.
- Navegação de lembretes pelo sino retorna ao contexto de origem; voltar de peso, medidas antigas, editor de sintomas ou notas volta à lista correta.
- Ações sem efeito útil removidas: consumo em data futura, play de vídeo não validado, botão nativo de instalação sem disponibilidade. Não adicionados CRUDs para conteúdo estático.
- Um rascunho de treino é salvo neste aparelho até finalizar/descartar; não é plano prescrito. Rendimento, repetições e carga apenas números registrados pelo usuário. Alterar série confirmada exige nova confirmação da série.
- A prévia mantém aviso de dados fictícios e armazenamento local. Não há conta, sincronização ou push; não validar dados de saúde reais. Conteúdo editorial e vídeos seguem em curadoria.

## Testes
Testes unitários de migração, CRUD, duplicidade, datas, receita, sessões, medidas bilaterais, desfazer/mover refeições; navegador mobile: cenários felizes, edição, exclusão/cancelamento, migração, rascunho após reload, falha de persistência por conflito e regressão offline. Documentar resultados no commit.
