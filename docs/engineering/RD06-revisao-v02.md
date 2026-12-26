# RD06 — Revisão do MyFitPenPal V0.2
Data: 25/12/2026. Escopo: prévia de desenvolvimento com dados fictícios, não lançamento.
## Soluções
- Reutilização do domínio de medições do Bulbulks (lib/measurements.mjs) e react-muscle-highlighter 1.2.0 MIT. Frente/costas, dois modelos visuais, 9 regiões, lados independentes, registro parcial ou conjunto em cm convertido para milímetros inteiros, histórico, revisão e gráfico neutro. Peso separado. Registros V0.1 preservados sem presumir bilateralidade.
- Componentes de formulário com tokens, contraste, foco, inputs 16px, layout responsivo e estados. Fotos WebP editoriais com créditos (public/editorial/credits.txt), armazenamento local, sem dependência de terceiros em runtime; não retratam receitas específicas.
- Plano pessoal recorrente com dias da semana. O diário distingue planejado avulso, ocorrência recorrente e efetivamente consumido. A primeira criação parte do planejado do dia selecionado, não do consumido; nada é copiado automaticamente de um diário de consumo. Revisão tem vigência futura; corrigir uma revisão ainda não ativa na mesma data preserva a versão anterior mas a mais recente vence. Pausa mantém a composição; reativação é uma revisão. O histórico mostra as versões.
## Regras e riscos
| Falha | Cobertura |
|---|---|
| Recriar o plano a cada dia | Projetar ocorrências por data, sem duplicar fisicamente todos os dias no storage. |
| Comparar nomes ou confundir cru/cozido | Chave por ID do catálogo/receita, refeição e unidade. V0.1 sem ID mantém ID da linha; não inferir identidade pelo nome. |
| Quantidade muda | Recalcular proporcionalmente de snapshot; mostrar alterado, não remoção + adição. |
| Mesmo item em duas refeições | São ocorrências independentes; movimento identificado apenas quando inequívoco. Duplicatas homogêneas agregadas pelo ID/unidade/refeição. |
| Alteração da receita ou exclusão | Snapshot do nome, quantidade, unidade e nutrientes; valores anteriores não dependem da receita atual. |
| Dia com mudança excepcional | Ajustar, pular, restaurar naquele dia, sem alterar a recorrência; consumo confirmado uma vez. Apagar consumo traz item de volta para planejado. |
| Histórico alterado | Vigência depois de hoje, versões imutáveis, snapshots de consumo, data de início explícita; não permitir consumo futuro. |
| Correção antes do início | Revisões podem compartilhar uma vigência ainda futura: maior revisão vence, anterior identificada como substituída. |
| Sem mudanças | Não criar revisão; dias da semana também entram na comparação. |
| Alterações manuais futuras | Bloqueia revisão que sobreponha datas com exceções ou planejamento/consumo avulso. Usuário deve resolver conflito ou usar uma vigência posterior. |
| Duplicidade manual vs recorrência | Detectar ID e refeição ao adicionar; orientar a ajustar/consumir o item já existente. Legados não têm ID semântico. |
| Duas abas | Comparação de estado armazenado e ID de revisão, bloqueio conservador contra sobrescritas. localStorage não é transacional; sincronização concorrente real exige backend. |
## Limites e próximas entregas
- Uma rotina recorrente com a mesma composição em seus dias ativos; não há alternância A/B, planos com menus distintos por dia, importação ou compartilhamento.
- A prévia mantém registros locais, sem autenticação/sincronização; não é apropriada para dados reais. Atualização de dia com app aberto atravessando meia-noite requer reabrir. No Neon, criar transação com chave única por ocorrência, controle de versão otimista e snapshots/escopo por usuário; não alterar DB nesta rodada.
- Sugestões de saúde, receitas oficiais, planos de exercícios e vídeos continuam em curadoria; não prescrever dieta, calorias, doses ou exercício. A V0.2 não introduz conteúdo clínico.
- Testes node: 17 casos; browser Chromium com 390x844: receitas, diário, recorrência e revisão, ajuste pontual, remoção/restauração, proteção de registros futuros, medidas, notas, sessão, persistência e offline; verificar também Safari/iPhone e Chrome/Android reais antes de lançar.

### Ajuste de UX: repetição diretamente no diário
- O card "Plano recorrente" e o CTA "Criar plano" saíram da tela de Dieta. O controle "Repetir outros dias" aparece abaixo do resumo nutricional, com dias Seg–Dom exibidos apenas quando ligado. Seleção explícita + "Salvar repetição"; após salvar, o botão desaparece até a próxima mudança. 
- Para a primeira repetição, a origem é a composição da data aberta (planejado, consumo realizado e ocorrências que ainda não foram consumidas), com aviso de que a cópia será planejamento, não consumo. Não repete datas passadas e não duplica uma ocorrência já consumida.
- Para uma repetição existente, mudar os dias conserva a composição. Se a data aberta tem composição diferente, "Usar refeições deste dia" permite substituição explícita com confirmação das diferenças. Desligar pausa a rotina mediante confirmação; ligar novamente permite retomar dias anteriores.
- Reutiliza as versões imutáveis, o cálculo de quantidades e as proteções de vigência. Se houver refeições/ajustes futuros já registrados, o início é calculado depois da última data protegida e mostrado antes de salvar.
- O histórico de versões está em Configurações. O armazenamento local e a revisão exclusivamente futura permanecem.

### Ajuste de UX: registro único por refeição (26/12/2026)
- A tela de Dieta não tem mais controle de recorrência. O formulário "Adicionar à refeição" reúne quantidades, refeição, toggle Consumido, toggle Repetir outros dias e um único botão Salvar na Dieta.
- Consumido desligado: data herdada do diário (ou hoje se o fluxo começou em Receitas). Consumido ligado: campo habilitado com data inicial do diário, limitada a hoje; se a data do diário for futura, começa em hoje. O histórico não pode ser falsamente consumido no futuro.
- Repetir desligado: registro apenas na data de origem. Repetir ligado: seleção obrigatória de dias da semana; o registro de origem permanece planejado ou consumido conforme escolha, e as próximas projeções são exclusivamente planejadas. As quantidades e dias não se perdem quando se alternam os toggles durante o preenchimento.
- Nova lista local `mealRepeatVersions`: snapshots versionados por refeição e dia da semana. A adição atualiza a identidade alimento/receita + refeição + unidade nos dias escolhidos, preservando todos os outros dias e alimentos; editar uma ocorrência permite alterar só naquele dia ou também redefinir os dias e quantidades das próximas ocorrências. Remover também pode valer só para a ocorrência ou para próximas repetições.
- Não há migração destrutiva: os planos gerais antigos (`mealPlanVersions`) continuam projetados até a vigência de uma revisão específica por refeição. O primeiro versionamento específico herda as regras anteriores. IDs de ocorrências antigas, exceções e consumo realizado são mantidos. As novas revisões começam no futuro, depois da data de origem, revisões programadas e registros futuros protegidos daquela refeição; a vigência estimada é exibida no formulário.
- Salvar o registro de origem e a revisão é uma escrita local única, com rollback se o storage falhar. Um alimento já planejado é ajustado/convertido em consumo, sem duplicação; o usuário precisa confirmar uma porção adicional se já houver consumo dessa identidade na data/refeição. Sem matching por nome em dados legados sem ID do catálogo.
- Histórico de revisões continua em Configurações. Ainda não há sincronização/API autenticada; o novo domínio será mapeado ao banco somente na etapa de backend. Validação via Chromium em viewport mobile e testes de domínio; Safari/iPhone físico é validação pendente.

### Revisão: edição e exclusão de alimentos e receitas recorrentes

- O lápis e a lixeira abrem o mesmo fluxo para registros avulsos, consumidos e ocorrências projetadas. O escopo padrão é o dia selecionado.
- Quando existe regra futura para a mesma identidade (refeição + identificador de origem + unidade), o usuário pode ligar “Alterar/Remover também as próximas repetições”.
- Na edição futura, “Repetir outros dias” permite manter/alterar os dias ou encerrar a recorrência, preservando o registro do dia selecionado. Para um item avulso, o mesmo controle permite iniciar a repetição.
- A vigência é exibida antes de salvar e calculada pela política já existente: após o dia selecionado, sem retroagir sobre consumo, ajustes pontuais e planejamento explicitamente salvo; revisões agendadas não são reordenadas.
- Revisões afetam exclusivamente a identidade selecionada. Alterar somente dias mantém as porções individuais dos dias retidos; alterar a quantidade aplica a nova porção aos dias escolhidos. Regras idênticas não geram nova versão.
- Apagar um item consumido associado a uma repetição não o faz reaparecer silenciosamente como planejado. “Restaurar” é explícito e mantém o ajuste de quantidade anterior à remoção. Re-adicionar um item removido reutiliza sua ocorrência; registros legados conflitantes são detectados para evitar duplicação. Porções consumidas adicionais continuam sendo permitidas apenas mediante confirmação no fluxo de inclusão.
- Persistência das quatro listas relacionadas é atômica no armazenamento local, com rollback em falha. Testes unitários e navegador cobrem edição pontual, inclusão/encerramento de repetição, remoção, restauração e proteção do histórico.
