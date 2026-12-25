# RD03 — Demanda verificável, concorrência, posicionamento e decisão de teste

> **Atualização RD04 — hipótese comercial histórica.** Usar a [diretriz comercial vigente](RD04-app-first-tese-comercial-e-criativos.md): app como produto principal (meta R$20 após taxa; candidato R$24,90) e PDF opcional, faixa R$5–10 somente para adicionais. As ofertas PDF-first e preços R$14,90/R$19,90 abaixo ficam preservados como histórico e NÃO devem ser executados. Continuam úteis as evidências, perguntas abertas, limites de segurança e metodologia de teste.

Data da coleta: 26/12/2026 (fuso America/Sao_Paulo). Rodada documental concluída. Validação com pessoas, preço pago e conversão: **pendentes, não simulados como resultados**. Continuação de RD01/RD02.

## 1. O que mudou com evidência adicional?

### Pesquisas de mercado primárias

| Fonte | Resultado publicado | Implicação de produto |
|---|---|---|
| Worldpanel by Numerator (28/10/2026) | Penetração GLP-1 de 2,4% dos domicílios em março para 7,5% em setembro/outubro, mais de 4,5 milhões de lares | Público existente e crescente; não equivale a compradores, indivíduos nem uso exclusivamente para perda de peso |
| Worldpanel by Numerator | Compra de iogurte em volume cerca de 27% acima da média da população; 31% pretendem ampliar consumo de iogurte proteico | Testar receitas com iogurte natural e alternativas acessíveis; não confundir intenção e compra real, nem afirmar benefício clínico |
| Worldpanel by Numerator | 43% relatam observar frequentemente composição/rótulos, vs. 30% do total; 62% dos usuários consideram ingerir líquidos suficientes, vs. 69% do total | Valorizar ficha nutricional clara e registro opcional de água; percepções não são avaliação clínica |
| Worldpanel by Numerator | 40,5% relatam conforto financeiro; 33,3% planejam/controlam despesas; 26,3% relatam dificuldades | Não pressupor renda alta. Preparações de mercado comum; testar preço acessível |
| NielsenIQ, análise 2026 | 84% dos lares que compram injetáveis GLP-1 relatam impacto moderado a alto no orçamento; 62,2% despriorizam outros gastos; 84,4% dos respondentes relatam maior consumo de proteína animal, 67,6% maior compra de verduras/legumes | Conveniência, ingredientes acessíveis e evitar assinatura obrigatória; comportamento declarado, não consumo medido |
| Ipsos Health Service Report 2026, p. 29 (Brasil, N=915 reportado na tabela, levantamento online jan–mar/2026, dados de usuários atuais) | 83% relatam porções menores; 78% relatam comer de modo mais saudável | Necessidade de adaptar alimentação; nenhum incentivo a restrição ou comer insuficientemente |

Fontes originais:
- https://worldpanelbynumerator.com/insights/glp-1-brasil-2026-habitos-consumo-cesta-compras
- https://nielseniq.com/global/pt/insights/analysis/2026/como-as-canetas-emagrecedoras-estao-redesenhando-o-consumo-no-brasil/
- https://resources.ipsos.com/rs/297-CXJ-795/images/IpsosHealthServiceReport2026.pdf#page=29

As fontes têm métodos, bases, definições e janelas distintas. Não multiplicar percentuais entre estudos para fabricar TAM/SAM/SOM. Não afirmar que todos os usuários estão tratando obesidade, de forma supervisionada ou procurando um PDF.

## 2. Google Trends — dados diretamente observados no navegador

Consulta: Brasil, **últimos 12 meses**, pesquisa na web, todas as categorias, **termos de pesquisa** (não tópicos) comparados simultaneamente, dez/2026. URL reproduzível: https://trends.google.com/trends/explore?geo=BR&q=mounjaro%20alimenta%C3%A7%C3%A3o,mounjaro%20receitas,mounjaro%20enjoo,mounjaro%20prote%C3%ADna,mounjaro%20card%C3%A1pio&hl=pt-BR

| Termo literal | Média exibida pelo Trends (0–100) | Decisão |
|---|---:|---|
| mounjaro enjoo | 49 | Contexto prioritário para UX e educação, com alerta assistencial e sem promessa terapêutica |
| mounjaro alimentação | 4 | Pesquisar conteúdo orientado à decisão de refeição e educação |
| mounjaro proteína | 3 | Testar interesse pelo valor nutricional e matrícula de receita |
| mounjaro cardápio | 2 | Investigar coleção de refeições planejáveis |
| mounjaro receitas | 1 | Testar o formato exato do produto e variações de busca |

Consulta relacionada ascendente sob mounjaro cardápio: **cardápio para quem toma mounjaro**, +50% exibido. Em termos específicos, o Trends retornou insuficiência de dados para certas pesquisas relacionadas. A série tem semanas com zero em termos raros: não significa zero buscas; baixo volume e amostragem podem reduzir sinal. A referência 100 é o pico relativo do conjunto; não são porcentagens, volumes nem números absolutos. A comparação é restrita aos cinco termos, grafia/escopo/janela do filtro; não é ranking de todos os efeitos adversos. O interesse em enjoo pode indicar procura de informação médica e não intenção de adquirir receita. [FAQ do Google Trends](https://support.google.com/trends/answer/4365533?hl=pt-br).

### Dados de volume absoluto ainda faltantes

Busca pública e catálogo de plugins não entregaram volume mensal/CPC confiável dos termos específicos. Google Trends acessado diretamente sem login. Não criamos campanha nem acessamos conta Google Ads pessoal. A rodada de Keyword Planner deverá receber números por país/idioma, período, tipo de consulta e unidade; dados não obtidos constam como N/D, nunca zero. Referências anteriores RD02 amplas de marca não podem ser usadas para calcular conversão do PDF.

Termos prioritários para complementação:
- o que comer tomando mounjaro; alimentação para quem usa mounjaro; receitas para quem usa mounjaro; cardápio para quem toma mounjaro;
- café da manhã mounjaro; café da manhã para quem toma mounjaro; almoço mounjaro; jantar mounjaro; lanche mounjaro;
- enjoo mounjaro alimentação; pouco apetite mounjaro; proteína mounjaro; hidratação glp1; intestino preso mounjaro alimentação;
- app glp1; diário alimentar para usuários de caneta; receitas tirzepatida; receitas semaglutida.
Consultar variações ortográficas sem considerar erros como marca própria. Verificar intenção de informação (inclusive necessidade de assistência), culinária ou ferramenta, não direcionar compra de medicamento.

## 3. Sinais públicos de interesse por conteúdo (YouTube)

Capturas dos resultados públicos, não dados de busca mensal nem compradores:

| Tema do conteúdo | Publicação | Views encontradas | Likes encontrados |
|---|---|---:|---:|
| Alimentação durante tratamento com Mounjaro, Dr. Danilo Matsunaga | 02/09/2025 | 728.406 | 40.000 |
| Nutrição durante tratamento com Mounjaro, Daiana Parisato | 20/01/2026 | 45.671 | 1.900 |
| Café da manhã para usuários de canetas, Felipe Caggiano | 07/07/2026 | 14.920 | 1.300 |

URLs: https://www.youtube.com/watch?v=ZiBxnIMWWkM ; https://www.youtube.com/watch?v=CUyUg-NDsy0 ; https://www.youtube.com/watch?v=u3kMSkY55FY .

Engajamento muda com o tempo; visualizações são acumuladas, podem ter promoção, repetição e públicos distintos. Não somar resultados como pessoas únicas nem comparar performance sem normalizar idade, distribuição e base de inscritos. Os vídeos foram identificados pela temática da página, não utilizados como respaldo terapêutico ou material a reproduzir. Assuntos e perguntas públicas são sinais de interesse por conteúdo, não evidência de validação da nossa oferta.

## 4. Nova concorrência crítica — preços públicos

| Oferta | Formato e escopo anunciado | Preço observado | Fonte |
|---|---|---:|---|
| Clínica VILE | Ebook 102 páginas, 52 preparos, amostra de páginas, informações nutricionais | R$19,90 único | https://www.clinicavile.com/ebook |
| Mounjaro — Erros e Acertos + Receitas Fit | Guia + dez receitas | R$19,90 único | https://hotmart.com/pt-br/marketplace/produtos/mounjaro-erros-e-acertos-receitas-fit/S108887375G |
| Além da Caneta | PDF de 34 páginas, receitas, cardápio, conteúdo de exercícios/hábitos | R$27,90 único | https://hotmart.com/pt-br/marketplace/produtos/alem-da-caneta-o-potencializador-para-quem-usa-caneta-glp-1-tizerpartida/V108615497Q |
| Cardápio Mounjaro 30 Dias | Sugestões para várias refeições; lista de compras | Não exibido na captura; nota 2,5/5 em 2 avaliações | https://hotmart.com/pt-br/marketplace/produtos/cardapio-mounjaro-30-dias/V106234215G?sck=HOTMART_PRODUCT_PAGE |
| LEVIA | Plataforma web com 21 dias de refeições, receitas, lista de compras, medidas, histórico de tratamento, água, treinos e relatório | R$29,90/mês pela Kiwify | https://www.levia.club/index.html |

Preços são anúncios/landing pages consultados, não compras realizadas nem receita comprovada. Em Cardápio Mounjaro 30 Dias, duas avaliações são sinal de interação da plataforma com produto, não número total de vendas nem base para explicar a nota. Não foram verificados relatos detalhados ou métricas de faturamento. Não inferir que a LEVIA não possui funcionalidade que não aparece na landing page; nenhuma conta criada, assinatura ou interface proprietária copiada.

### Implicação

O formato "app + receitas + lembretes + treino" já existe. Só ser integrado, brasileiro ou ter cardápio não é uma vantagem exclusiva. O preço de R$19,90 é âncora competitiva, pois inclui ofertas extensas. Não competir por número de páginas ou vender um livro longo.

Hipótese de diferenciação testável: **resolver uma ocasião de refeição com poucas escolhas e oferecer fichas de preparo confiáveis, visualmente claras e adaptáveis a contexto**, com seleção de receitas, porções e cálculo TACO direto no diário. Mostrar uma receita completa de amostra e referências transparentes na página de venda. A interface Poppins e bento continua conforme aprovada.

## 5. Decisão de produto proposta (não decisão de preço aprovada)

Produto A (primeiro candidato): **10 cafés da manhã práticos**. PDF enxuto, dez alternativas realmente preparadas, rendimento, ingredientes, modo de preparo, duração real, valor nutricional estimado por porção, possíveis substituições quando verificadas; foto própria. A escolha é por escopo de execução e clareza, concorrência direta e sinal de vídeo específico, não pelo maior volume de busca. Evitar as expressões "café ideal", "coma menos", "anti-flacidez", "elimine enjoos". Título de marca neutro e descrição direcionada a adultos que já estão em tratamento prescrito independente do fabricante.

Produto B (comparador): **10 almoços e jantares práticos** — dez receitas totais, explicitar 5 + 5 se escolhido.
Produto C (hipótese de dor/contexto): **10 opções de refeições para dias de estômago sensível** — dez preparações com notas culinárias e alternativas, sem alegação de aliviar sintoma; somente publicar após revisão técnica, segurança individual e sinais para procurar assistência. Não prometer adequação para todos.

No app: a primeira coleção pública pode ser A; contexto "Dias com enjoo" na aba Sugestões deve avançar editorialmente sob revisão especializada, sem atrasar o PDF culinário geral e sem substituir cuidados. O domínio do app será mais amplo que o PDF; não condicionar segurança ou informações de alerta à compra.

## 6. Economia do primeiro teste (sem gasto efetivado)

Kiwify taxa publicada na RD02: 8,99% + R$2,49 por venda aprovada. Fonte: https://ajuda.kiwify.com.br/pt-br/article/quais-sao-as-taxas-da-plataforma-1ems3wq/

| Preço hipotético | Receita por venda após taxa, antes de todos os demais custos | CAC máximo teórico sem outros custos | CPC de equilíbrio teórico com 2% de conversão |
|---:|---:|---:|---:|
| R$14,90 | R$11,07 | R$11,07 | R$0,22 |
| R$19,90 | R$15,62 | R$15,62 | R$0,31 |

Fórmula: receita líquida de taxa = p × (1 − 0,0899) − 2,49. CAC = gasto de aquisição / vendas atribuídas. CPC de equilíbrio teórico = receita líquida de taxa × conversão de clique em venda. Todos os valores ignoram impostos, devoluções, comissão de afiliado, produção, suporte e infraestrutura. Conversão de 2% é cenário de cálculo, não previsão/benchmark. O CAC realmente aceitável é menor e depende dos custos/objetivos. Para testar preferência, primeiro comparar as 3 ofertas a R$19,90; depois testar R$14,90 versus R$19,90 na vencedora, sem falso desconto, urgência ou checkout para conteúdo inexistente. Não comprometer orçamento sem autorização; não lançar campanha.

## 7. Segurança de mercado e privacidade

A Anvisa restringe publicidade ao público geral de medicamentos sujeitos a prescrição. MyFitPenPal comercializa exclusivamente material educativo, não promove, oferece ou recomenda medicamentos; não usar embalagem, logotipo de fabricantes, linguagem de endosso ou promessa terapêutica. Verificar revisão jurídica de copy e marca antes de campanhas. O Google Ads restringe segmentação personalizada para temas sensíveis de saúde; não criar audiências de pessoas identificadas por uso de medicamento, sintomas ou histórico do app; não enviar dados sensíveis a plataformas de anúncio. Políticas e conformidade precisam ser verificadas para campanha específica; não garantimos aprovação.

- https://www.gov.br/anvisa/pt-br/assuntos/fiscalizacao-e-monitoramento/propaganda/propaganda
- https://support.google.com/adspolicy/answer/16701855?hl=pt-BR
- https://kiwify.com.br/politica-de-conteudo/
- Lei 13.709/2018 (LGPD): tratar qualquer informação de saúde como sensível e minimizar coleta. Separar e-mail opcional de lista de espera de feedback; consentimento informado, transparência, exclusão e instrumentação mínima; não associar identidade a sintomas, dose, peso ou histórico. Não coletar ou enviar dados de pessoas em repositório público.

## 8. Validação real e próxima rodada

[Kit de execução RD03](RD03-kit-teste-oferta.md) contém roteiro, conceitos, critérios, copy da amostra e medição. Não houve entrevista, pagamento, inscrição, anúncio, tráfego nem taxa de conversão observada. Não declarar o produto validado por sinais secundários. A produção de primeira amostra culinária e revisão técnica podem avançar enquanto se prepara o teste; RD04 é curar, testar e calcular 10 receitas reais, não criar dieta restritiva individual ou copiar e-book de concorrente.

Decisão documental: **prosseguir com escopo A como primeiro candidato, mantendo B/C para validação; priorizar a experiência de Sugestões no app como diferencial orientado à praticidade; validar preço e compra real antes de escalar.**
