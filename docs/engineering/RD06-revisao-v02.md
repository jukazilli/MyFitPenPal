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
