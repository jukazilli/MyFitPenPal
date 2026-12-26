# RD04-E — Curadoria GLP-1 `CM01`–`CM10` e Expansão TBCA (`200` → `203` itens)

Data: 2026-12-26  
Status: **10/10 fichas estruturadas com cálculos TACO/TBCA reais e PDF de revisão gerado** (`draft_test`, aguardando teste físico em cozinha e assinatura CRN antes da venda).

## 1. Expansão do catálogo nutricional (`migration 004`)

Para eliminar as lacunas identificadas em [RD04D-pipeline-curadoria-cm01-cm10.md](file:///c:/projetos/MyFitPenPal/docs/discovery/RD04D-pipeline-curadoria-cm01-cm10.md), criamos `app/db/004_catalog_tbca_glp1.sql` (sem alterar o checksum da `002`) e sincronizamos `app/src/diet-food-catalog.mjs`:

| Código | Alimento | Categoria | Preparo | kcal/100 g | Prot. (g) | Carb. (g) | Gord. (g) | Fonte |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| `602` | Tapioca, sem manteiga, sem recheio | Cereais e pães | `prepared` | 289,0 | 0,36 | 71,90 | 0,00 | TBCA `BRC0906B` |
| `603` | Leite, de vaca, integral, fluido (UHT) | Leites e derivados | `packaged` | 65,0 | 2,35 | 7,16 | 3,04 | TBCA `BRC0044G` |
| `604` | Leite, de vaca, desnatado, fluido (UHT) | Leites e derivados | `packaged` | 38,0 | 2,98 | 5,95 | 0,36 | TBCA `BRC0070G` |

**Sinônimos de busca adicionados:** `mussarela → mozarela`, `goma de tapioca → tapioca`, `iogurt → iogurte` e `leite liquido → leite fluido`.

**Aplicado no Neon produção:** `004_catalog_tbca_glp1.sql` aplicada e validada com `npm run db:verify-rls:prod` (`6/6 PASS`, `catalog_readable_by_app_role: rows=203`).

## 2. Tabela consolidada das 10 fichas GLP-1 (`cafe-da-manha-10`)

Valores calculados diretamente por `computeRecipeNutrition()` em `app/src/editorial-recipes.mjs` (soma dos ingredientes antes do preparo, sem gordura de untamento não pesada):

| ID | Preparação | Peso bruto | kcal | Proteína | Carboidrato | Gordura | Foco prático na rotina GLP-1 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| **CM01** | Panqueca de banana com aveia | 150 g | 228,9 | 10,3 g | 34,9 g | 6,2 g | Baixo volume, fibra natural, preparo suave, doce natural |
| **CM02** | Crepioca proteica de queijo minas frescal | 160 g | 309,1 | 18,4 g | 24,2 g | 15,0 g | Prioridade proteica, baixo volume, textura macia |
| **CM03** | Omelete leve com abobrinha, cenoura e tomate | 200 g | 164,7 | 14,2 g | 6,4 g | 9,1 g | Prioridade proteica, vegetais suaves, baixa gordura adicionada |
| **CM04** | Cuscuz macio com ovo cozido | 200 g | 259,2 | 15,5 g | 25,9 g | 10,2 g | Regional brasileiro, proteína familiar, odor suave, sem fritura |
| **CM05** | Sanduíche leve de pão integral com ricota e tomate | 130 g | 201,1 | 11,3 g | 27,8 g | 5,9 g | Montagem rápida, baixa gordura, sem cheiro de cozinha |
| **CM06** | Tapioca leve de frango desfiado com ricota | 125 g | 248,3 | 22,2 g | 29,7 g | 3,9 g | Alta proteína magra, sem ovo na massa, baixo volume |
| **CM07** | Iogurte natural desnatado com mamão papaia e aveia | 285 g | 169,8 | 9,1 g | 30,3 g | 1,9 g | Opção fria, sem cheiro de cozinha, fibras naturais |
| **CM08** | Vitamina suave de morango, banana e leite desnatado | 345 g | 208,3 | 9,4 g | 40,3 g | 2,3 g | Opção líquida gelada, baixo odor, fácil de fracionar |
| **CM09** | Mingau cremoso de aveia com leite desnatado e banana | 270 g | 245,5 | 10,3 g | 46,3 g | 3,2 g | Textura cremosa, fibra solúvel, conforto térmico, sem açúcar |
| **CM10** | Muffin salgado portátil de ricota, ovo e legumes | 285 g | 373,2 | 27,6 g | 25,8 g | 17,6 g | Preparo antecipado, fácil de fracionar em pequenas unidades |

## 3. Critérios de segurança e conformidade aplicados

Base documental: SBD (contribuição técnico-científica GLP-1), Mozaffarian et al. (2025, PubMed `40450457`), Guia Alimentar MS (2014) e alerta Anvisa (2026).

- **Prioridade prática:** densidade proteica em volume reduzido (saciedade precoce), opções frias/líquidas/odor suave para dias de menor apetite, fibras reais e opção antecipável para fracionamento.
- **Limites éticos garantidos por teste automatizado (`editorial-recipes.test.mjs`):** zero marcas comerciais de medicamentos, zero promessas de emagrecimento/cura de enjoo/prevenção de flacidez, zero prescrição de dose ou interrupção de medicação.
- **Trava técnica preservada:** todas as 10 fichas seguem com `status: 'draft_test'`, `testedInKitchen: false`, `yieldPortions: null`, `reviewedBy: null`. `getPublishedEditorialRecipes()` retorna `[]` até validação real.

## 4. PDF de revisão gerado

- Arquivo: `docs/commercial/rascunho-revisao-10-cafes-da-manha-glp1.pdf` (`220 KB`, gerado por `app/scripts/generate-editorial-pdf.mjs`).
- O PDF traz selo explícito **RASCUNHO DE REVISÃO** na capa e nas 10 fichas. Quando todas as fichas forem testadas em cozinha, pesadas, fotografadas e aprovadas com `reviewedBy` (CRN) + `yieldPortions`, basta rodar novamente `node app/scripts/generate-editorial-pdf.mjs` para gerar a versão final limpa para o bucket privado `satortenet-downloads-prod`.

## 5. Checklist final para liberar a venda do PDF

1. [ ] Cozinhar e pesar `CM01`–`CM10` (peso bruto, óleo de untamento se houver, peso final pronto e número de porções).
2. [ ] Fotografar cada preparo real (foto própria).
3. [ ] Revisão e assinatura de nutricionista (`CRN`) para preencher `reviewedBy`, `reviewedAt`, `yieldPortions`, `testedInKitchen: true` e `status: 'approved'` em `app/src/editorial-recipes.mjs`.
4. [ ] Regerar PDF final (selo de rascunho removido automaticamente) e subir em `satortenet-downloads-prod`.
