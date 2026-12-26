# RD09 — Calendário compartilhado de aplicações e lembretes
26/12/2026 · Ambiente de desenvolvimento

## Fluxos
- Home: card de aplicação mantém próxima data/status e último registro, apenas CTA **Aplicações**. A tela de Aplicações contém histórico, **Nova aplicação** (fato passado) e **Programar** (calendário informado).
- A programação e os lembretes possuem o mesmo seletor: Não repetir, Diariamente, Semanalmente, Mensalmente, Personalizado.
- Diário repete na hora escolhida; semanal repete no dia da primeira data; mensal repete no dia do mês da primeira data (ex.: 16). Personalizado aceita a cada 1–365 dias, semanas ou meses. Não há frequência padrão de medicamento nem inferência de posologia.
- Meses sem o dia escolhido são ignorados. A UI informa a regra; não há antecipação automática.
- Mostrar a ocorrência pendente mais antiga por série, não criar infinitas linhas nem pular atrasos. Concluir um lembrete cria apenas uma conclusão datada. A próxima ocorrência independe da data real de conclusão. O histórico continua acessível. Reabrir uma conclusão válida restaura a pendência. Encerrar uma série com conclusões conserva o histórico. Excluir todo histórico exige confirmação separada.
- Aplicações continuam com operações de registrar realização e não realizada; ambas são vinculadas ao horário previsto. A realização é factual, nunca automática. Não realizada só depois do horário programado. A programação não é ajustada em função de atrasos, e não orienta compensação de doses.
- Editar somente título/observação mantém a âncora original; alterar data/frequência inicia uma nova regra a partir da próxima data informada, sem reescrever confirmações passadas. Impedir alteração retroativa que colida com horários resolvidos.

## Avisos
- Sininho: central com pendentes e próximos avisos; indicador calcula itens vencidos da agenda. Abrir um aviso direciona ao módulo correspondente, sem confirmar automaticamente. Módulo desativado deixa de gerar avisos mas retém histórico.
- Permissão opcional para notificações locais através de service worker quando a aplicação está aberta e o navegador permite. Nenhum nome de medicamento, dose ou anotação aparece no texto da notificação do dispositivo. A entrega é deduplicada por ocorrência, com fallback para in-app. Desativar permissão no app não afeta a agenda.
- A prévia não tem agendamento confiável em segundo plano, push remoto nem sincronização multi-dispositivo. Para produção: API autenticada, banco de dados, serviço de agendamento e Web Push com consentimento, deduplicação server-side, revogação, segurança e validação em dispositivos reais.
- Datas são civis locais, mantendo o horário selecionado; alterações de fuso do dispositivo não constituem instrução clínica.

## Compatibilidade e QA
- Migração idempotente de antigos intervalos em dias e lembretes concluídos; IDs e vínculos permanecem. Os testes de domínio abrangem virada de ano, fevereiro bissexto, dias 29–31, unidade personalizada, validação, confirmação/skip, edição sem reancorar, conclusão/reabertura/encerramento, agenda, isolamento e deduplicação.
- A UI não substitui orientação profissional. Não há sugestão de frequência ou dose.
