# RD02 — Mercado, concorrência, dificuldades e critérios de curadoria

**Data:** 25/12/2026. **Status:** concluída a rodada documental exploratória; avançar a validação com usuários, experimentos de oferta e curadoria culinária. Não é aprovação clínica, teste de vendas ou demonstração de eficácia. Poppins aprovada no Motion Lab V01.

## 1. Pergunta de produto

Há um público adulto brasileiro que já usa medicamentos prescritos GLP-1/GIP e necessita reorganizar alimentação, cuidados, movimento e compromissos? Qual problema é suficientemente relevante para gerar compra de um PDF enxuto e uso recorrente de um app?

Hipótese: um material culinário de entrega imediata, com alimentos brasileiros e preparo simples, resolve a decisão cotidiana de o que preparar. Um aplicativo integrado facilita repetir esse comportamento, sem transformar o medicamento em produto de consumo.

## 2. Demanda observável

| Indicador | Valor observado | Limite |
|---|---:|---|
| Similarweb: buscas mensais GLP-1/GIP, Brasil, ago/25→ago/26 | 943 mil → 2,25 milhões (+138,5%) | Estimativas amplas da categoria, não usuários únicos nem compras |
| Drogaria Venancio via Exame: Mounjaro, média mensal ago/25–jul/26 | 1.872.500 (69,7% das buscas no universo fixo analisado) | Busca pelo medicamento, não pelo PDF |
| Ozempic / Wegovy, mesmo levantamento | 337.333 / 257.917 | Mesma limitação |
| Levantamento de consumo apresentado na APAS Show 2026, reportagem Times Brasil | 61% relataram forte queda do apetite; 49% escolhas mais saudáveis; 47% maior consumo de proteína | Reportagem secundária; base amostral e metodologia detalhada não verificadas; não extrapolar para toda população |
| Hotmart | Ofertas diretamente voltadas a café da manhã, receitas e organização de refeições | Listagem não comprova volume de vendas, receita ou publicidade rentável |

Fontes consultadas:
- [Similarweb, análise de mercado GLP-1 no Brasil](https://www.similarweb.com/blog/pt/insights/glp-1-no-brasil-buscas-mais-que-dobram-em-um-ano-mas-farmacias-online-nao-aproveitam-interesse-na-mesma-proporcao/)
- [Exame, ranking de interesse em canetas, set/2026](https://exame.com/ciencia/mounjaro-ozempic-ou-wegovy-ranking-revela-as-canetas-emagrecedoras-mais-buscadas-no-brasil/)
- [Times Brasil, APAS Show 2026](https://timesbrasil.com.br/empresas-e-negocios/servicos-e-varejo/canetas-emagrecedoras-apas/)

Conclusão: interesse amplo e alteração relatada do comportamento alimentar, mas TAM pagante, CAC, preço e volume das palavras de intenção de comida ainda não estimados de forma confiável.

## 3. Evidência qualitativa

Foram codificadas 36 avaliações públicas substantivas de quatro aplicativos (Shotsy 17, MeAgain 10, Pep 6, GlucoPal 3), sem duplicar avaliações repetidas pelo site. Uma categoria primária por avaliação. Ver [matriz de evidências](RD02-matriz-avaliacoes.md).

| Tema | n / 36 | Tradução para UX |
|---|---:|---|
| Nutrição, hidratação, registro | 12 | Proteína/fibra/água e macros visíveis; alimentos brasileiros; unidades, porções e receita própria; reaproveitamento rápido |
| Registro de aplicação e lembretes | 9 | Widget próxima aplicação, histórico e calendário configurável segundo prescrição; confirmação explícita |
| Preço/acesso | 7 | Oferta e periodicidade transparentes; acesso de valor antes de cobrar extras; não esconder limitações |
| Histórico, notas e consulta | 4 | Timeline/exportação, navegação entre medidas/sintomas e compromisso |
| Usabilidade e confiabilidade | 4 | Poucas ações, lembretes confiáveis, reduzir alternância entre apps |

Contagem de temas na amostra selecionada, não taxa populacional nem pesquisa clínica. Avaliações incluem elogios e solicitações, não apenas reclamações. A amostra tem 10 registros de vitrines BR e 26 US, predominância de usuários de apps; entrevistas brasileiras ainda são necessárias para confirmar motivos de compra e frequência das dificuldades.

## 4. Benchmark funcional — listagens públicas

| App | Funções informadas pelo fornecedor | Implicação |
|---|---|---|
| [Shotsy](https://apps.apple.com/br/app/shotsy-monitor-glp-1/id6499510249) | Registro de aplicações, progresso, nutrição e sintomas; compras internas | Lembretes/registro são requisitos básicos, não diferenciais |
| [MeAgain](https://apps.apple.com/br/app/meagain-controle-de-glp-1/id6744178534?platform=ipad) | Medicamento, sintomas, macros, fibras, hidratação, receitas/alimentos próprios, refeições frequentes, widgets; [Android](https://play.google.com/store/apps/details?id=app.meagain.app) informa relatórios e assinatura opcional | Concorrente forte em integração. Só criar receitas/diário não diferencia |
| [Pep](https://apps.apple.com/us/app/glp-1-tracker-pep-weight-loss/id6504788281) | Doses, lembretes, sintomas, alimentos, medidas; informa Pep Strength como app parceiro de força | Exercício também tem concorrência; focar integração e acessibilidade |
| [GlucoPal](https://apps.apple.com/us/app/glucopal-glp-1-tracker/id6670317407) | Registros de aplicações, medidas e alimentação | Atenção a detalhe nutricional e unidades |
| [Cinturinha](https://apps.apple.com/br/app/cinturinha-emagrecer-com-glp1/id6828225720) | PT-BR: lembretes, aplicação, alimentação com IA, sintomas, medidas e atividade | Nacionalização não basta sozinha; alimentação localizada e conveniência são hipóteses |
| [Glapp](https://apps.apple.com/br/app/rastreador-glp-1-glapp/id6756984097) | Home personalizável, estoque, orientações nutricionais/estilo de vida, relatório e assistente | Dashboard modular e cuidado baseado em orientação já aparecem no mercado |
| [GLP-1 Tracker: Caneta e Dose](https://apps.apple.com/br/app/glp-1-tracker-caneta-e-dose/id6844905744) | Português, lembretes e registro, import/export e relatórios | Exportação, histórico e privacidade têm valor |

As listagens não substituem teste instalado (pago/grátis, fluxo real, acurácia, relatórios); não foi verificado faturamento. Não afirmamos que concorrentes não possuem coleções prontas. Nossa tese diferenciadora deve ser testada: **curadoria brasileira de refeições por momento do dia/contexto e uso real da receita no diário, com poucas ações**, integrada a cuidados e atividade.

### Ofertas culinárias concorrentes no Brasil

| Produto (Hotmart) | Entregável anunciado | Aprendizado |
|---|---|---|
| [Café-da-manhã possível](https://hotmart.com/pt-br/marketplace/produtos/cafe-da-manha-possivel/Y104354695U) | Ideias de café da manhã para público que já usa Mounjaro, foco em apetite e praticidade | Concorrente direto; não somos primeiros |
| [Receitas Leves para Quem Usa Mounjaro](https://hotmart.com/pt-br/marketplace/produtos/receitas-leves-para-quem-usa-mounjaro/T106760217Y) | 10 almoços, 10 jantares, 5 lanches; estimativas nutricionais | Formato específico por refeição e macros já é comercializado |
| [Comendo bem na caneta](https://hotmart.com/pt-br/marketplace/produtos/comendo-bem-na-caneta-guia-de-receitas/J106899030S) | 22 receitas, preparo, porção | Simplicidade e preparo são argumentos observáveis |
| [Sabor Leve](https://hotmart.com/pt-br/marketplace/produtos/sabor-leve-receitas-praticas-para-quem-esta-em-tratamento-com-mounjaro/N107414815N) | Mais de 22 receitas, opções para dias difíceis, cardápio semanal | A dor de escolher o que preparar está presente no mercado |
| [Sabor & Equilíbrio](https://hotmart.com/pt-br/marketplace/produtos/sabor-equilibrio-para-quem-usa-tirzepatida-e-mounjaro/V108881881B) | 50 receitas e inspiração de refeições para 30 dias | Volume não deve ditar escopo; valor por problema resolvido |
| [Mounjaro - Erros e Acertos + Receitas Fit](https://hotmart.com/pt-br/marketplace/produtos/mounjaro-erros-e-acertos-receitas-fit/S108887375G) | Guia + 10 receitas, preço anunciado R$19,90 | Âncora exploratória, não preço validado do nosso PDF |

Não compramos nem copiamos conteúdos. Não tomamos copy comercial como referência científica. Nenhum dado público confiável de número de compradores/faturamento encontrado.

## 5. Evidência clínica → funcionalidades

A contribuição da SBD (17/12/2026) relaciona menor apetite e saciedade a risco de ingestão inadequada; descreve desconfortos gastrointestinais e necessidade de manejo individualizado. A alimentação e atividade física são parte do cuidado. O documento de quatro sociedades científicas publicado em 2025 fundamenta a importância de qualidade nutricional e saúde muscular. Não confundir o achado clínico com eficácia de nosso app.

| Dor/necessidade | Recurso proposto | Limite |
|---|---|---|
| Incerteza sobre como se alimentar com menor apetite | Coleções de preparações nutritivas de uso flexível, refeições planejadas versus registradas; favoritos | Não prescrever déficit, restringir porções nem prometer ingestão adequada para todos |
| Enjoo / saciedade precoce | Coleção editorial para dias de maior sensibilidade, explorar textura, aromas e preparos; substituições | Não dizer “trata enjoo”; não oferecer como tratamento de sintoma persistente |
| Constipação | Coleção separada, hidratação e fibra visíveis; curadoria individualizável | Não fornecer uso automático de fibras/laxantes/suplementos; revisão profissional |
| Diarreia ou refluxo | Contextos distintos, opções conforme tolerância e fontes | Não reaproveitar as mesmas recomendações para sintomas diferentes; revisão |
| Adequação nutricional e saúde muscular | Registro de macros/fibra/água, categorias de proteína em alimentos, atividade de força e funcionalidade | Sem metas universais; metas voluntárias definidas com equipe profissional; sem “anti-flacidez” garantido |
| Vômitos persistentes, dificuldade de manter líquidos, dor abdominal intensa e persistente | Entrada de orientação de procurar cuidado, sem travar atrás de paywall | Sem tentar resolver por receita ou rotina; Anvisa orienta atendimento imediato para dor abdominal intensa persistente |

Fontes:
- [SBD, manejo nutricional em GLP-1 e incretinas, 17/12/2026](https://profissional.diabetes.org.br/contribuicao-tecnico-cientifica-sobre-manejo-nutricional-empacientes-em-uso-de-analogos-de-glp-1-e-demais-incretinas/)
- [Mozaffarian et al., Nutritional priorities to support GLP-1 therapy for obesity, AJCN, 2025, DOI 10.1016/j.ajcnut.2025.04.023](https://pubmed.ncbi.nlm.nih.gov/40450457/)
- [Anvisa, alerta sobre pancreatite associada aos agonistas GLP-1, 2026](https://www.gov.br/anvisa/pt-br/assuntos/noticias-anvisa/2026/anvisa-emite-alerta-para-risco-de-pancreatite-aguda-associada-ao-uso-indevido-de-canetas-emagrecedoras)
- [Ministério da Saúde, Guia Alimentar da População Brasileira](https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_populacao_brasileira_2ed.pdf)

## 6. Primeiro PDF: candidatos pesquisados, ainda não receitas finalizadas

Oferta hipotética: **10 cafés da manhã práticos para quem usa canetas em tratamento prescrito**. Capa + 10 fichas de preparo + referências/segurança condensadas se necessário, sem capítulos de SEO. A fonte de inspiração culinária não comprova benefício de uma receita em GLP-1. Adaptação com método próprio, teste de rendimento e foto própria/licenciada.

| Nº | Preparação culinária candidata | Referência verificável | Quando pesquisar/testar |
|---:|---|---|---|
| 1 | Panqueca de banana e aveia | [Alece, Célula de Nutrição, 20 receitas, p. 14 do PDF](https://www.al.ce.gov.br/edicoes-inesp/download/220#page=14) | Tempo, textura e rendimento |
| 2 | Crepioca de queijo | [Alece, p. 17](https://www.al.ce.gov.br/edicoes-inesp/download/220#page=17) | Recheio, alergênicos, porções |
| 3 | Omelete de legumes | [Alece, p. 20](https://www.al.ce.gov.br/edicoes-inesp/download/220#page=20) | Legumes cozidos/alternativas de tolerância |
| 4 | Cuscuz com ovo | [Guia Alimentar, café da manhã, p. 58 do PDF](https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_para_a_pop_brasiliera_miolo_internet.pdf#page=58) | Preparação típica e variações |
| 5 | Pão integral com queijo | [Guia Alimentar, p. 58 do PDF](https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_para_a_pop_brasiliera_miolo_internet.pdf#page=58) | Opção rápida, composição/recheio |
| 6 | Tapioca com acompanhamento | [Guia Alimentar, p. 58 do PDF](https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_para_a_pop_brasiliera_miolo_internet.pdf#page=58) | Definir recheio e rendimento |
| 7 | Iogurte natural com frutas | [Guia Alimentar, pequenas refeições, p. 65 do PDF](https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_populacao_brasileira_2ed.pdf#page=65) | Alternativa sem lactose conforme preferência/necessidade |
| 8 | Vitamina de fruta com leite | [Guia Alimentar, p. 65 do PDF](https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_populacao_brasileira_2ed.pdf#page=65) | Consistência, alternativa culinária |
| 9 | Mingau de aveia | [Instituto Nacional de Cardiologia, 50 receitas, p. 56 do PDF](https://inc.saude.gov.br/download/50_receitas.pdf#page=56) | Base culinária; validar versão própria e equilíbrio geral |
| 10 | Bolo de milho com acompanhamento | [Guia Alimentar, p. 58 do PDF](https://bvsms.saude.gov.br/bvs/publicacoes/guia_alimentar_para_a_pop_brasiliera_miolo_internet.pdf#page=58) | Testar composição do café e praticidade; substituir se não passar critérios |

São referências de culinária para curar, não cópia de receitas e não cardápio terapêutico. A versão definitiva pode substituir candidatos que não atendam critérios. Critérios de aceitação para cada ficha: receita reproduzível e tempo real observado; pesos/medidas, rendimento medido, composição e nutrientes calculados com TACO/dados de rótulo; alergênicos e alternativas quando verificadas; foto própria; custo acessível; variação entre quente/frio, doce/salgado, alimentos familiares; fonte e versão. Evitar alegação “rico em” sem conferir critério aplicável; não usar suplemento/infusão medicinal como obrigação. Não contar nutrientes de acompanhamento sem declará-lo. Antes de publicar coleções explicitamente dirigidas a sintomas, revisão técnica por nutricionista; treinos estruturados por profissional habilitado. Não parar discovery por isso.

## 7. Buscas e teste de oferta

Lista de hipóteses de palavras-chave para Keyword Planner/Trends (não volumes apurados). Investigar PT-BR, Brasil, 12 meses, grupos de intenção, variações ortográficas (Mounjaro/Monjaro) sem usar erro como nome oficial. Não fazer anúncio de compra de medicamento.

- Refeições: o que comer tomando mounjaro; alimentação para quem toma mounjaro; cardápio mounjaro; receitas para quem usa mounjaro; café da manhã mounjaro; café da manhã tirzepatida; almoço mounjaro; jantar mounjaro; lanche mounjaro; receitas wegovy; receitas ozempic; alimentação caneta emagrecedora.
- Tolerância: enjoo mounjaro alimentação; o que comer com enjoo mounjaro; pouco apetite mounjaro; saciedade mounjaro; prisão de ventre mounjaro alimentação; refluxo mounjaro alimentação; diarreia mounjaro alimentação; hidratação tirzepatida; o que comer sem apetite.
- Nutrição: proteína mounjaro; alimentos com proteína mounjaro; fibras mounjaro; massa muscular mounjaro; alimentação equilibrada tirzepatida; receitas rápidas com proteína; café da manhã proteico simples.
- App e organização: app mounjaro; app controle glp1; app lembrete caneta; diário aplicação mounjaro; registro efeitos colaterais; app alimentação glp1; app acompanhamento tirzepatida; controle medidas corporais.
- Movimento: treino em casa mounjaro; musculação mounjaro; fortalecimento muscular tirzepatida; exercícios para iniciantes em casa; saúde muscular emagrecimento.

Coletar volume, intervalo, sazonalidade, competição publicitária e CPC estimado; usar SERP para distinguir sites educativos x intenção de compra. Nenhuma campanha ou compra nesta rodada. Não usar dados de busca de marca como denominador para conversão de PDF.

### Kiwify — economia de oferta (hipótese)

[Taxas oficiais](https://ajuda.kiwify.com.br/pt-br/article/quais-sao-as-taxas-da-plataforma-1ems3wq/): 8,99% + R$2,49 por venda aprovada, consulta 25/12/2026. Cenários sem impostos, reembolso, afiliados, anúncios e outros custos:

| Preço teste | Após taxa por venda (aprox.) |
|---:|---:|
| R$19,90 | R$15,62 |
| R$29,90 | R$24,72 |
| R$39,90 | R$33,82 |

Não são preços aprovados. Primeiro testar valor percebido; taxa fixa pesa em preço muito baixo. [Política de conteúdo](https://kiwify.com.br/politica-de-conteudo/) restringe promessas de perda rápida de peso, cura sem respaldo e informações enganosas. [Termos](https://kiwify.com.br/termos-de-uso/) exigem titularidade ou autorização do conteúdo. A marca MyFitPenPal permanece independente de fabricantes; página comercial não promove medicamento. Não lançar antes de produto pronto e termos conferidos.

### RD03: experimento de validação real, sem cobrar antes de entrega pronta

1. Entrevistar 12–15 adultos do público-alvo voluntários (sem coletar prontuário, detalhes de dose, fotos ou identificadores sensíveis; apenas consentimento e temas agregados). Perguntas de fatos recentes: qual refeição gerou dúvida, o que aconteceu, qual solução tentada, o que custou, o que faltou, que apps já utiliza, como registra.
2. Apresentar três ofertas com entregas diferentes e linguagem neutra: A dez cafés da manhã; B dez almoços/jantares práticos; C um catálogo de sugestões para diferentes contextos, sem promessa clínica e apenas após curadoria técnica. Mostrar preço experimental e captar interesse voluntário com consentimento e informação de que é pré-lançamento. Sem checkout fictício ou cobrar por material inexistente.
3. Critérios operacionais propostos, não benchmarks de mercado: 8/12 entrevistados relatam problema alimentar recorrente sem ser induzidos; pelo menos 5 descrevem uma solução que já tentaram; pelo menos 5 selecionam a oferta no preço mostrado. Se não passar, reformular ou variar a oferta. Depois, comparar conversão de uma página A/B com audiência similar, medir visitas, intenção, custo por lead quando houver investimento autorizado e, após entrega pronta, vendas, reembolsos e satisfação.
4. Protótipo: cinco testes moderados em fluxos de registrar aplicação prescrita, adicionar receita, planejar sugestão sem marcá-la como consumida, registrar medida e criar lembrete. Meta proposta: pelo menos 4/5 concluem cada tarefa sem ajuda. Registrar pontos de atrito e iterar. Não construir IA de orientação nem estimador farmacológico como requisito inicial.
5. Antes do lançamento: validar receitas com testadores de preparo, checar nutrientes e revisão proporcional; autorização/licença dos dados/imagens/mídia; verificar termos, privacidade, entrega e suporte. Quando houver vendas reais, observar contribuição após custos variáveis, não só faturamento.

## 8. Decisões de prioridade e pendências

- P0: PDF pequeno, curadoria de cafés da manhã; diário de alimentos/receitas e porções, lembretes e histórico, home bento e navegação de cinco destinos; ação direta de receita para refeição. Poppins.
- P1: coleções por contexto com revisão proporcional, rotinas de atividade com vídeos adequados/licenciados, relatório consultável/exportável, cuidados/anotações. Não remover do escopo final; ordem é hipótese de construção.
- P2: IA, leitura de rótulos e integrações; apenas se testes indicarem ganho claro. Não desenvolver diagnóstico, prescrição, cálculo de doses, recomendação de reposição/compensação ou metas de emagrecimento automáticas.
- Pendências: volumes das buscas específicas (sem login/Keyword Planner nesta rodada), teste instalado das aplicações, entrevistas, preço/conversão e dados de vendas; avaliação das fontes culinárias, cálculo e execução/teste de receitas; revisão técnica do conteúdo sintoma-específico e dos treinos.

**Decisão recomendada:** prosseguir à RD03. Há relevância clínica, interesse de mercado e ofertas concorrentes reais. Ainda não existe evidência suficiente para afirmar viabilidade comercial, prometer resultados ou declarar um vencedor de mercado.
