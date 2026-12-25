# Motion Lab V01 — MyFitPenPal

Data: 25/12/2026. Referência inicial de experiência e navegação; não é aplicação em produção.

## Como explorar

Abra `myfitpenpal-motion.html` em um navegador. O arquivo é um protótipo estático interativo com estados locais na memória e fonte HTML/CSS/JS editável; não requer login ou API. Os ícones usam uma versão pública fixada de Lucide; sem conexão, podem não aparecer. Nenhuma informação pessoal deve ser informada no protótipo.

### Fluxos de referência

- Home: bento grid, registrar aplicação, lembrete, compromisso, medidas, sintomas e notas.
- Alimentação: Dieta / Sugestões; categorias por contexto, prévia de cardápio com conteúdo ainda em curadoria, seleção e planejamento de os itens por refeição. Dieta: data, resumo nutricional vazio, refeições planejadas e consumidas, seleção múltipla de receitas e alimentos, quantidade/unidade; confirmação de consumo não duplica item planejado.
- Receitas: Receitas / Alimentos; pesquisa no catálogo ilustrativo, seleção múltipla, criação de receita pessoal de demonstração.
- Exercícios: cards de categorias, lista de exercícios, detalhe de vídeo como estado pendente, sessão de demonstração, input de carga/reps, check, resumo.
- Configurações: preferências, privacidade e limpeza dos estados.

Motion: transição curta de entrada entre telas, feedback de toque, estados selecionados e confirmação discreta. Respeita a preferência de movimento reduzido. Paleta: #2859D6, #BFD8F8, #E9F2FF, #FFFFFF, #151922. Protótipo claro, mobile-first, imagens e vídeo finalizados apenas após curadoria.

## Limites e verificação

- Valores de nutrientes, receitas, cardápios e vídeo não foram validados; por isso os valores aparecem indisponíveis e o conteúdo de sugestão é explicitamente ilustrativo. Não prescrever dietas, doses, treinos ou tratamento de sintomas.
- Sem backend, login, TACO real, gravação persistente, notificações reais, integração de vídeo ou sincronização.
- Código JavaScript conferido por sintaxe e simulação de eventos/estado em Node: navegação, contexto, planejamento, seleção múltipla, inclusão de refeição, lembrete e sessão/encerramento de exercício passaram. Não houve teste de layout por navegador real neste ambiente: executável Chromium indisponível. Rever Safari/iPhone e Android, acessibilidade, contrastes, layouts de 320–430 px e estados de erro antes de homologar.
- Não é a especificação visual definitiva. Usar o [briefing](../../../product/briefing.md) como base funcional e atualizar conforme feedback do proprietário. Não implica aprovação de pacientes ou profissionais.

Próxima etapa: retornar à RD02 de pesquisa e curadoria.
