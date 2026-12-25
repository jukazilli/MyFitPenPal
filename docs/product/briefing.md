# MyFitPenPal — briefing de produto e UX

Versão 0.6 — RD04-B/C (discovery documental e curadoria piloto). Revisão: estratégia comercial app-first solicitada pelo proprietário; tipografia Poppins aprovada mantida; RD02/RD03 de mercado e curadoria. Estado: escopo inicial orientado pelo proprietário; prioridades após RD01; decisões propostas ainda sujeitas a refinamento. Não representa implementação ou homologação.

## 1. Produto e público

App acompanhante de rotina, para adultos que já utilizam medicamentos de controle de peso prescritos por profissional. Combina organização, alimentação, receitas, movimento e autocuidado. Complementar (não substituir) atendimento médico/nutricional. Não recomendar iniciar tratamento, produto farmacêutico, dose, esquema, compensação, mudança ou interrupção. Nome definido: MyFitPenPal. PT-BR; Brasil primeiro.

Entregáveis finais:
1. App dedicado, produto principal da oferta, com identidade e UX próprias.
2. PDFs objetivos, complementos por ocasião da refeição ou coleção; as receitas estarão disponíveis também no catálogo do app para adicionar a refeições. Se título promete 10 cafés da manhã, entrega dez receitas completas e nada de capítulos de SEO. Receitas terão curadoria com base em fontes confiáveis, adaptação original e teste de preparo/rendimento, não receitas ou fotos copiadas.
3. Página comercial separada para SEO, oferta, descrição exata, perguntas, preço, compra Kiwify, limites da proposta e política de privacidade. Uso informativo, sem promoção de medicamentos nem promessas clínicas.

Diretriz comercial vigente: app vendido como produto principal independente, com meta mínima de R$20 após taxa padrão de venda da Kiwify; R$24,90 é o preço inicial sugerido (R$20,17 após taxa). PDFs opcionais exclusivamente como ofertas complementares de baixo valor (R$5–10 por coleção), sem necessidade de comprá-los para obter o valor central do app. Preço final, duração de acesso, eventual recorrência e margem após custos a validar. A primeira coleção de 10 cafés da manhã é candidata a upsell, podendo ter receitas integradas ao catálogo; a compra do PDF não é requisito para uso do app. Landing e criativos partem das dores reais e demonstram ações do app; não prometem resultados clínicos. Ver [RD04: tese comercial e criativos](../discovery/RD04-app-first-tese-comercial-e-criativos.md), [RD04-B: evidências, concorrência, MVP e teste de oferta](../discovery/RD04B-validacao-documental-dores-mvp-e-oferta.md) e [RD04-C: curadoria e ficha piloto](../discovery/RD04C-curadoria-receitas-e-ficha-piloto.md). As novas listagens confirmam que TACO e receitas já são anunciadas por concorrentes; hipótese de diferenciação é a qualidade e facilidade de escolher, preparar e registrar refeições brasileiras. Não anunciar exclusividade. A primeira sessão candidata começa pelo gate “O que preparar hoje?”, levando a Alimentação/Sugestões; não exigir peso, dose ou meta para consultar catálogo. Sem alterar a navegação já aprovada. Exercícios e cuidados completos seguem escopo, publicação de orientações específicas após revisão.

## 2. Experiência e identidade visual

Mobile-first. Tipografia oficial aprovada pelo proprietário: **Poppins** (400/500/600/700; fallback sans-serif). O Motion Lab carrega a fonte via Google Fonts; para produção avaliar hospedagem local, licença e privacidade. Reaproveitamento de princípio do The Bulbulks: números tabulares, ícones consistentes, áreas de toque de pelo menos 44px, contraste e texto legível, navegação fixa respeitando safe areas, suporte a fonte ampliada, sem rolagem horizontal. Baixa densidade; poucos botões por tela. Sem mensagens moralizantes de peso ou metas. Imagens próprias/licenciadas, diversidade corporal, sem focar em corpos idealizados ou antes/depois.

Paleta proposta (revisar contraste na prototipação):
- Azul action #2859D6
- Azul aesthetic #BFD8F8
- Azul névoa #E9F2FF
- Branco #FFFFFF
- Fundo #F6F8FC
- Texto carvão quase preto #151922
- Texto secundário #526078
- Escuro para áreas de destaque #102038

Usar azul profundo para ações e azul claro para superfícies, tinta escura no azul claro. Branco predominante; preto/carvão para contraste e áreas pontuais. Não depender apenas de cor para estados. Visual original: inspiração em catálogos de treino por cards, não cópia da tela/imagens do app de referência.

## 3. Navegação principal (cinco destinos)

1. Home
2. Alimentação
3. Exercícios
4. Receitas
5. Configurações

Home é dashboard bento de atalhos e estados atuais; operações acontecem em telas dedicadas. Evitar formulário de edição inteiro em widget, links sem função ou duplicidade de rotas. Tabbar permanece na navegação principal e pode ficar em segundo plano nas operações/telas de treino ativo. Voltar preserva rascunhos onde aplicável; sair/descartar exige confirmação quando houver edição não salva.

### 3.1 Home

Widgets, cada um com estado vazio, carregamento, erro e ação contextual:
- Próxima aplicação: data/hora configurada pelo usuário segundo prescrição, última data registrada, botão Registrar (abre formulário).
- Compromissos: agenda de hoje e próximos eventos, com opção de criar/editar/cancelar, incluindo consulta médica ou nutricional, sem marcar compromisso externo automaticamente.
- Medidas: último peso/medida, tendência neutra e botão Registrar. Vai à operação dedicada; escolher parte corporal opcional, data, cm e lado quando aplicável. Mostrar histórico sem incentivar aferição obsessiva; nenhuma medida obrigatória.
- Lembretes: próximo, status e atalho gerenciar. Criar, editar, desativar, remover, consentir notificações. Usuário configura recorrência; não supor frequência/dose nem calcular regra para dose perdida. Mensagem de notificação genérica (não revelar medicamento ou sintomas na tela bloqueada).
- Cuidados: entra em biblioteca de dicas curtas com fonte e data; tópicos alimentação/hidratação, saúde muscular, pele/conforto e sinais de alerta. Usuário pode criar, editar, apagar anotações privadas; anotações são distintas de informação editorial.
- Sintomas: atalho para registrar e consultar histórico com intensidade/duração/opcional nota. Mostrar sinais de alerta essenciais com acesso imediato a orientação de buscar cuidado; não oferecer diagnóstico.
- Alimentação de hoje: resumo informativo e ação Registrar refeição.
- Próxima atividade/treino: acesso à ficha ou retomar sessão iniciada quando existir.

Organização adaptável sem inserir números fictícios. Widgets usam informação real; se não houver registro, texto e CTA de estado vazio.

### 3.2 Alimentação

Tabbar secundária: **Dieta | Sugestões**. Dieta é o diário e planejamento pessoal; Sugestões é um catálogo editorial de combinações de refeições com foco na tolerância e praticidade, de adesão voluntária. Não há algoritmo de diagnóstico ou prescrição.

#### Dieta

Resumo do dia e seletor de data: calorias (estimativa, sem meta de déficit automática), proteína, carboidratos, gordura, fibra, água. Metas são opcionais, inseridas conforme necessidade definida individualmente com equipe de saúde; nenhum valor universal imposto e nenhum incentivo a pular refeições ou restringir ingestão. Nutrientes ausentes aparecem como indisponíveis, não zero.

Refeições: café da manhã, lanche da manhã, almoço, café da tarde, lanche da tarde, jantar, ceia. Usuário pode ocultar/exibir ou registrar quando desejar, sem obrigatoriedade de horários ou quantidade de refeições. Registrar uma ou mais receitas e alimentos, ajustar quantidade/porções, revisar total, salvar. Editar/excluir entradas com histórico consistente. Não somar o mesmo consumo duas vezes. Não alterar automaticamente metas históricas.

Fluxo: Alimentação > refeição > adicionar > picker (Receitas / Alimentos) > seleção múltipla > quantidade/porção > revisar > salvar. Voltar conserva seleção. Se vier de Receitas, escolher refeição/data antes de confirmar.

#### Sugestões — cardápios e combinações de refeições

Problema de baixo atrito a resolver: quando o apetite e a tolerância mudam, a pessoa não deveria precisar montar todas as refeições do zero. Em Sugestões poderá escolher um contexto, consultar combinações preparadas pela curadoria e usar as que lhe forem adequadas. Separar exemplos alimentares educativos de um plano individualizado: não prescrever, prometer tratar sintomas ou exigir metas rígidas.

Categorias iniciais de discovery, nomes provisórios:
- Dias com enjoo: preparações e sabores de potencial melhor tolerância, opções com menor odor.
- Pouco apetite / saciedade precoce: opções de composição nutricional adequada e preparo acessível, sem incentivar comer menos.
- Conforto intestinal: investigar alternativas distintas para constipação, diarreia e desconforto, evitando a mesma lógica de fibras para todos os sintomas.
- Refluxo / sensação de estômago cheio: opções culinárias conforme tolerância individual.
- Alimentação cotidiana e equilíbrio nutricional: variedade, refeições brasileiras e hábitos sustentáveis.
- Hidratação e bebidas: investigar bebidas e infusões culinárias, inclusive gengibre/hortelã, sem apresentá-las como tratamento garantido ou substituir hidratação, refeições ou atendimento. Verificar evidência específica para GLP-1, alergias, contraindicações, interações e tolerância; não sugerir blends medicinais, laxativos/detox ou suplementos.

O nome “Reduzir enjoo” não deve virar promessa terapêutica. Copy recomendada: “Dias com enjoo” / “Opções de refeições para quando sinto enjoo”. O contexto é selecionado pelo usuário; se coexistirem sintomas, o app não combina regras automaticamente.

Fluxo: Alimentação > Sugestões > contexto > escolher coleção/cardápio exemplificativo > prévia (refeições, receitas, alimentos, substituições e nutrientes estimados) > selecionar refeições/ingredientes que deseja adicionar > escolher data > confirmar planejamento. O item entra na aba Dieta como **planejado**, não consumido; usuário registra o que efetivamente comeu depois. Permitir adaptar, trocar, desfazer e não sobrescrever o planejamento existente sem confirmação. Sem alterar automaticamente metas ou incrementar alimentos para forçar números. Sugestões não exigem cadastro de sintomas nem registro da medicação.

A meta de qualidade é contribuir para adequação nutricional, com diversidade de alimentos e nutrientes, não déficit ou perda de peso acelerados. Mostrar os totais estimados e comparação informativa apenas com metas pessoais já definidas com o profissional; sem meta, mostrar valores e fontes sem rotular adequação. Um cardápio geral não consegue garantir necessidades individuais. Se ingestão for insuficiente de forma persistente ou o usuário não conseguir se alimentar/hidratar, orientar buscar a equipe assistente (não tentar compensar com cardápio). Incluir alerta em contexto de sintomas persistentes, vômitos repetidos ou incapacidade de manter líquidos; para dor abdominal intensa e persistente, orientar atendimento imediato conforme Anvisa.

Critérios de curadoria e publicação: fonte científica/institucional e data, população e força/limitações da evidência, objetivo culinário, ingredientes acessíveis, rendimento e porções verificadas, estimativa TACO/rotulagem, alergênicos, substituições, variedade, orientações breves de hábitos; revisão nutricional habilitada antes da publicação de cardápios voltados a sintomas/condições. Se a evidência não sustentar uma associação, não atribuir benefício específico. A pesquisa/design podem avançar sem travar na aprovação, porém materiais clínicos devem ter controles de segurança proporcionais. Não há receitas, cardápios ou valores de metas validados nesta versão.

A educação alimentar será inserida em pequenas orientações contextualizadas (ex.: preparar com antecedência, variar ingredientes, reconhecer tolerância, respeitar preferências), e não em introduções longas. Ao longo do tempo o usuário pode continuar utilizando Dieta e receitas sem depender de um contexto de sintomas.

### 3.3 Receitas e Alimentos

Tabbar secundária: Receitas | Alimentos.
- Receitas: catálogo curado + receitas do usuário, pesquisa, filtros (tipo de refeição, tempo, ingredientes, textura, restrições declaradas quando verificáveis), favoritos. Detalhe: foto própria/licenciada, ingredientes com quantidades, preparo, rendimento, porção, estimativa nutricional, fonte/origem e alergênicos quando pertinentes. Nomes distintos e objetivos. Adicionar múltiplas receitas a uma refeição, ajustar porções.
- Alimentos: catálogo TACO com consulta de alimentos e nutrientes, quantidade/unidade/estado cru ou preparado, pesquisa por nomes e sinônimos e alimento personalizado. Selecionar um ou mais alimentos; ação “Adicionar à refeição” e “Criar receita”. Criar receita abre formulário com nome, ingredientes, quantidades, rendimento e preparo; salva no catálogo pessoal.
- Receita própria não se torna pública por padrão; distinguir catálogo editorial de registro privado.
- TACO: base oficial NEPA/UNICAMP 4ª edição — atribuição e referência original; catálogo derivado do The Bulbulks exige preservar licença MIT e procedência do arquivo. Verificar licenças/atribuição antes de portar. Completar porções somente com medidas confiáveis e fonte, não presumir equivalência de ml e g. Alimentos crus e preparados são registros distintos.
- Cálculo: quantidade relativa à base × nutriente da base. Para receita, totalizar ingredientes e dividir pelo rendimento; usar precisão decimal, arredondar apenas apresentação; registrar snapshots de alimentos e receitas, evitando alterar histórico quando catálogo é editado. Estimativa não é diagnóstico.

### 3.4 Exercícios

Catálogo de planos em cards de imagem original: em casa, academia, fortalecimento e saúde muscular. A denominação “anti-flacidez” solicitada inicialmente não será uma promessa: excesso de pele não é prevenido ou revertido de forma garantida por treino. Curadoria prioriza movimento seguro para iniciantes, alternativas e acessibilidade. Escopo adulto; não estabelecer intensidade agressiva, usar sintomas/limitações como alerta para interromper e procurar orientação quando necessário. Programas estruturados/sugestões técnicas precisam de revisão profissional antes da entrega pública; fluxos e protótipo podem avançar em paralelo.

Fluxo: categoria > plano > dias/sessões > lista de exercícios > detalhe/mídia > iniciar > executar/registrar > pausa/retomar > resumo > histórico. Reaproveitar conhecimento do The Bulbulks: linhas de séries, somente métricas pertinentes, cronômetro opcional, finalizar com resumo, rascunho persistente, registro de sessão independente do plano, alternativas de exercício e acesso a histórico.

Cada exercício deve ter vídeo curto, de fonte confiável (idealmente 15–45 segundos de demonstração útil; não cortar orientação essencial de segurança), nome do canal, botão play e instruções breves. Usar incorporação oficial do YouTube com início/fim quando pertinente e vídeo autorizado para embed; não baixar/republicar, remover atribuição ou contornar restrições. Salvar ID público, intervalo e estado de disponibilidade; fallback para link e orientação textual original. Não afirmar que YouTube permite usar conteúdo de qualquer canal comercialmente sem verificar regras e permissões.

### 3.5 Configurações

Perfil opcional; preferências de exibição/unidades; notificações por categoria; privacidade e controle de dados; exportação de registros e exclusão; medicação informada e lembretes; sobre, referências, termos e ajuda. Tratamento pode ser encerrado no registro sem recomendação. Nenhuma exposição pública de peso, medidas, tratamento, sintomas e notas.

## 4. Dados e segurança

Entidades conceituais: usuário, configurações, registro de aplicação (medicação informada, dose já realizada opcional, data/hora/local opcional), lembrete, compromisso, nota privada, sintoma, peso, medida corporal, alimento, medida/porção, receita/ingredientes/rendimento, coleção de sugestões/cardápio editorial versionado/contexto/fonte/revisão, planejamento pessoal, refeição/itens/snapshot, registro de água, plano/exercício/sessão/série. Sem lógica de dose calculada, ajuste, sugestão de local, diagnóstico, determinação de nível de medicamento, prescrição e otimização clínica automática no MVP.

Dados de saúde são sensíveis na LGPD: minimização, finalidade, transparência, base legal adequada, controles de acesso, consentimento granular quando aplicável, exportação/exclusão, proteção em trânsito e armazenamento, contas isoladas, logs sem dados de saúde, nenhuma publicidade baseada em condição de saúde. Evitar terceiros nos dados do diário; vídeos sob demanda com privacidade adequada. Sem analytics que recebam sintomas, doses ou medidas pessoais. Avaliar necessidade de parecer legal/regulatório antes de publicar, além de políticas de lojas e Kiwify. Não usar dados reais em fixtures, demos ou repo público.

## 5. Reaproveitamento do The Bulbulks

Verificação em 25/12/2026: projeto acessível em [jukazilli/thebulbulks](https://github.com/jukazilli/thebulbulks). Referências de UX/modelagem existentes; não significa código já portado ou teste executado no MyFitPenPal.

| Domínio | Arquivos consultados ou identificados | Reuso planejado |
|---|---|---|
| Medidas | [lib/measurements.mjs](https://github.com/jukazilli/thebulbulks/blob/main/lib/measurements.mjs), [app/measurements-screen.jsx](https://github.com/jukazilli/thebulbulks/blob/main/app/measurements-screen.jsx), tests/measurements.test.mjs | Partes/ lados, precisão em mm, conversão cm, filtros de período, interação do mapa corporal; redesenhar visual para público amplo. |
| Alimentação/receitas | [docs/diet-module.md](https://github.com/jukazilli/thebulbulks/blob/main/docs/diet-module.md), app/diet-item-picker.jsx, app/diet-screen.jsx, lib/diet-model.mjs, lib/diet-food-catalog.mjs, lib/diet-portions.mjs | Catálogo, seleção, porções, receitas e consumo, snapshots, nutrição ausente null, validações. |
| TACO | lib/diet-food-catalog.mjs, [licença](https://github.com/jukazilli/thebulbulks/blob/main/lib/diet-food-catalog-TACO-LICENSE.txt), [tests/diet-food-measures.test.mjs](https://github.com/jukazilli/thebulbulks/blob/main/tests/diet-food-measures.test.mjs) | Preservar licença MIT do dataset derivado e creditar NEPA/UNICAMP; validar cálculo e procedência. |
| Execução | [docs/ux-flows.md](https://github.com/jukazilli/thebulbulks/blob/main/docs/ux-flows.md), [docs/execution-v064.md](https://github.com/jukazilli/thebulbulks/blob/main/docs/execution-v064.md), app/execution-actions.jsx, lib/execution.mjs | Sessão persistente, fluxo de séries, timer, finalização/histórico, safe areas. |
| Lembretes e peso | [docs/weight-tracking.md](https://github.com/jukazilli/thebulbulks/blob/main/docs/weight-tracking.md), app/weight-screen.jsx, lib/weight-recurrence.mjs | Preferências por conta/dispositivo, autorização de notificações, estados e recorrência; não reutilizar chaves, credenciais, dados ou worker existente. |

A reutilização de código será decidida após auditoria de dependências, licenças e testes. Reaproveitar arquitetura quando vantajoso; separar bancos, identidades, chaves e deployment. Stack ainda aberta; candidata é arquitetura semelhante ao Bulbulks (web/PWA, Neon e serviços isolados), avaliar limitações de notificações em iOS/Android e estratégia de app nativo; não provisionar infraestrutura nesta rodada.

## 6. Roadmap de entrega

- RD01: problemas e evidências (registrado).
- RD02: pesquisa de palavras/dificuldades, concorrência aprofundada, curadoria de receitas, sugestões de cardápios educativos com base em tolerância e matriz de fontes. Evidência de pagamento permanece não validada.
- RD03: evidências de demanda, concorrência e kit de teste (histórico; hipóteses PDF-first e preços substituídos pela RD04).
- RD04-B/C: pesquisa documental atualizada e ficha piloto com cálculo TACO; validação real com usuários, preparo físico e conteúdo final permanecem pendentes.
- RD04: validar dores e mensagens; curar 10 receitas; testar app a R$24,90 (meta de R$20 após taxa) e PDFs opcionais na faixa R$5–10 em order bump ou upsell; landing e criativos independentes; calcular custos e duração sustentável de acesso.
- V0: app funcional com catálogo inicial e diário, página comercial do app e fichas de 10 receitas (após curadoria) para PDF opcional integrado ao catálogo. Validar inicialmente interesse/preço com protótipo identificado e, depois, compra real só com entrega operacional. Conteúdo de saúde seguro, sem comercializar promessas de perda de peso. Não vender PDF sozinho como oferta principal.
- MVP app: home, lembretes/compromissos, aplicações registradas, sintomas e medidas, diário alimentar/receitas/TACO e tabbar Dieta | Sugestões; conteúdo de cuidados conciso. Exercícios como catálogo educativo e execução validada (se necessário publicar em etapa subsequente para não atrasar o núcleo).
- V1: biblioteca completa de movimentos/treinos, experiência de execução, dados exportáveis para consulta, melhorias de retenção, acessibilidade, revisão de notificações; continuidade do PDF.
- V2: funcionalidades guiadas por uso real, melhorias de integração, gráficos e conteúdos; não adicionar recursos clínicos de risco sem avaliação específica.

Sem necessidade de aprovação formal a cada research pass: continuar e registrar decisões, evidências e limitações. Não confundir publicação comercial com prototipação e discovery; revisão profissional adequada é controle de segurança e credibilidade antes de materiais clínicos/treinos estruturados, não etapa de bloqueio para construir UX ou fazer pesquisa.

## Fontes adicionais

- [NEPA/UNICAMP, orientação para reprodução e atribuição TACO](https://nepa.unicamp.br/publicacoes/).
- [TACO 4ª edição](https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/).
- [YouTube IFrame Player, parâmetros de incorporação (start/end)](https://developers.google.com/youtube/player_parameters?hl=pt-BR).
- [Kiwify: política de conteúdo](https://kiwify.com.br/politica-de-conteudo/).
- [LGPD, Lei 13.709/2018](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).

- [Sociedade Brasileira de Diabetes — contribuição técnico-científica sobre manejo nutricional em uso de análogos GLP-1 e demais incretinas](https://diabetes.org.br/contribuicao-tecnico-cientifica-sobre-manejo-nutricional-empacientes-em-uso-de-analogos-de-glp-1-e-demais-incretinas/).
- [Consenso multidisciplinar sobre eventos adversos gastrointestinais](https://pmc.ncbi.nlm.nih.gov/articles/PMC9821052/).
- [NCCIH — gengibre, evidências e segurança](https://www.nccih.nih.gov/health/ginger).
- [Anvisa — alerta de pancreatite](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-emite-alerta-para-risco-de-pancreatite-aguda-associada-ao-uso-indevido-de-canetas-emagrecedoras).
