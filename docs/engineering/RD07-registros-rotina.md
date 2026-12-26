# RD07 · Aplicações, suplementos e lembretes
26/12/2026 · MVP de prévia local

## Benchmark e decisões
- Shotsy (https://shotsyapp.com/pt-BR/ e https://shotsyapp.com/semaglutide-tracker/): calendário registrado, histórico, dose informada, local de aplicação, sintomas.
- MeAgain (https://meagain.com/glp-1-dose-tracker-app): programação, registro do horário real, ausência de realização e histórico; não orienta conduta sobre dose esquecida.
- Apple Saúde (https://support.apple.com/en-us/105064): registro de eventos realizados e agendamento.
- As páginas são publicações dos próprios produtos (funcionalidades declaradas, não métricas de eficácia ou auditoria clínica). A implementação é distinta, com Poppins, cards e inputs do MyFitPenPal.
- Não oferecer estimativas de medicamento no sangue, conversão de unidades de medicamentos, orientação de dose, rotação de local ou decisão sobre aplicação atrasada. O usuário informa o calendário definido com o profissional. Nenhum registro futuro corresponde a uma aplicação realizada.

## Requisitos
| ID | Módulo | RF |
|---|---|---|
| RF-71 | Configurações | Habilitar/ocultar registro de aplicações, sem apagar dados. Persistir configuração. |
| RF-72 | Aplicações | Home: próxima programação ou pendência e último registro; tela própria com histórico e programação. |
| RF-73 | Aplicações | Criar e editar registro realizado: medicamento, data/horário, dose informada em mg, local utilizado e observação (últimos três opcionais); excluir com confirmação. |
| RF-74 | Programação | Criar/editar/excluir calendário de aplicação; repetir em intervalo informado opcional, sem dose predefinida; encerrar repetição ao editar ou excluir a programação. |
| RF-75 | Programação | Associar realização a uma programação quando explicitamente escolhida. Marcar não realizada só quando o horário já ocorreu; desfazer exclusão de status reabre um horário ainda ativo. Realização tardia não altera calendário. |
| RF-76 | Suplementos | Registrar, consultar, editar e excluir consumo realizado; nome, data/horário, quantidade + unidade opcionais, nota; acesso a últimos suplementos para novo registro. |
| RF-77 | Lembretes | Criar, consultar, editar e excluir tarefas gerais de agenda; título, data/horário, nota, concluir/reabrir. Não registrar aplicação ou suplemento pela conclusão de um lembrete. |
| RF-78 | Migração | Lembretes antigos do tipo Aplicação migram para programação avulsa sem inferir medicamento; registros antigos preservados. |
| RNF-71 | Persistência | Todas as alterações locais têm chave estável e persistência atômica/rollback. Controle de conflito entre abas já existente. |
| RNF-72 | Segurança | Impedir datas inválidas, registro de consumo futuro, horário inválido, quantidade inválida, duplicidade exata e vínculo de programação obsoleto; respeitar histórico. |
| RNF-73 | UX | Formulários dedicados, botões claros, data e horário lado a lado, ações de volta, confirmação de exclusão, feedback de erro e estados vazios. |
| RNF-74 | Privacidade | Prévia com dados fictícios, sem envio de registros a servidor; exportação/limpeza local já existentes. |
| RNF-75 | PWA | Agenda local durante uso do app. Sem promessa de alerta no telefone ou execução em segundo plano; push dependerá de infraestrutura e permissões em etapa posterior. |

## Fluxos e exceções validadas
| Fluxo feliz | Caminho de erro/retorno |
|---|---|
| Registrar aplicação realizada diretamente | Data/horário futuro, nome vazio, dose inválida, duplicidade exata: manter formulário e informar erro. |
| Registrar realização de horário pendente | Programação mudou ou ocorrência já foi resolvida: reabrir programação. Nunca sugerir aplicação em atraso. |
| Programar repetição conforme calendário informado | Intervalo vazio/inválido, conflito de medicamento já programado, data passada nova: informar erro. Não cria realização futura. |
| Editar/encerrar/excluir programação | Confirmação de exclusão; histórico não é apagado. Alterar calendário futuro não reescreve aplicações realizadas. |
| Marcar não realizada | Antes do horário: não disponível; remover registro explicitamente pode reabrir horário ainda na programação. |
| Habilitar/desabilitar aplicações | Preferência persistida; ocultação não cancela ou interrompe tratamento, nem apaga o registro. |
| Registrar suplemento | Quantidade/unidade inconsistentes ou consumo futuro: informar erro; nome/hora duplicados: editar existente. |
| Criar, concluir e reabrir lembrete | Título ausente, nova data passada ou duplicata: informar erro. Concluir não altera outros módulos. |
| Excluir qualquer registro | Tela de confirmação, cancelar preserva tudo; falha de persistência reverte estado. |
| Voltar/navegar sem salvar | Nenhum registro criado/alterado. |

## Modelo
- dose: histórico de aplicação realizada ou não realizada, vínculo opcional por scheduleId/data/horário, dados reais separados da programação. O campo doseMg é apenas declaratório.
- applicationSchedules: programa com data inicial, horário e intervalo em dias (0 = único); projeção do próximo horário não resolvido, ancorado no calendário, sem cálculo farmacológico.
- supplements: registros independentes de consumo; quantidade/unidade opcionais.
- reminders: tarefas gerais com status pending/done e data de conclusão; sem referência implícita a tratamento.
- preferences.applicationsEnabled: booleano; true por padrão, ocultação não cancela dados.
- Para manter o MVP simples, lembretes gerais são avulsos; o único intervalo repetitivo nesta etapa é a programação de aplicações. Sem sincronização entre aparelhos ou notificações push.

Uma realização vinculada exige o mesmo medicamento informado na programação (exceto migração em que o nome não existia). O nome vinculado fica somente leitura. Outro registro do mesmo nome no mesmo dia e horário diferente exige confirmação de que se trata de um fato distinto; não é incentivo a uma nova dose. Horários futuros não exibem ação de realização.
