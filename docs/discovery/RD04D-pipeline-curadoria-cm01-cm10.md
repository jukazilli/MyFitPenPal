# RD04-D — Pipeline de Curadoria `CM01`–`CM10` e Auditoria do Catálogo TACO

Data: 2026-12-26
Status: Prontidão técnica concluída; **execução física de cozinha e revisão nutricional pendentes**

## 1. Trava técnica de publicação implementada

O arquivo `app/src/editorial-recipes.mjs` impõe bloqueio automático por código:

- `getPublishedEditorialRecipes()` **retorna somente** fichas que satisfaçam simultaneamente:
  1. `status === 'approved'`
  2. `testedInKitchen === true`
  3. `yieldPortions > 0`
  4. `reviewedBy` preenchido (nome/registro do profissional revisor)
- `computeRecipeNutrition(recipe)` calcula os nutrientes diretamente de `app/src/diet-food-catalog.mjs` via `calculate()`/`totals()`.
- Teste automatizado (`app/tests/editorial-recipes.test.mjs`) comprova:
  - hoje `getPublishedEditorialRecipes()` retorna `0` receitas (nenhum conteúdo não testado publicado);
  - `CM01` (`80 g banana prata + 50 g ovo + 20 g aveia`) reproduz exatamente `RD04-C` (~`228,7 kcal`, `10,32 g` proteína, `34,92 g` carboidrato, `6,23 g` gordura).

## 2. Cruzamento real `CM01`–`CM10` vs. catálogo local (`200` alimentos TACO/TBCA)

Auditoria executada em `app/src/diet-food-catalog.mjs`:

| ID | Candidato | Itens já disponíveis no catálogo | Lacuna / ação antes de publicar |
|---|---|---|---|
| **CM01** | Panqueca de banana com aveia | `182` Banana prata crua, `489` Ovo inteiro cru, `7` Aveia flocos crua | Cadastrada em `editorial-recipes.mjs` (`draft_test`); falta teste físico de cozinha, rendimento e revisão |
| **CM02** | Crepioca recheada de queijo | `489` Ovo, `461` Minas frescal / `462` Minas meia cura / `463` Mozarela | **Falta goma de tapioca** no catálogo de 200 itens |
| **CM03** | Omelete com legumes | `489` Ovo, `70/71/72` Abobrinha, `109/110` Cenoura, `157` Tomate | OK no catálogo; definir proporções exatas e cozinhar |
| **CM04** | Cuscuz com ovo | `533` Cuscuz de milho cozido com sal, `489` Ovo | OK no catálogo; testar preparo real e rendimento |
| **CM05** | Sanduíche de pão integral e queijo | `52` Pão trigo forma integral, `461` Queijo minas frescal / `469` Ricota | OK no catálogo; confirmar gramatura das fatias |
| **CM06** | Tapioca recheada | `461` Queijo minas frescal / `469` Ricota / `408` Peito de frango cozido | **Falta goma de tapioca hidratada** no catálogo |
| **CM07** | Iogurte natural com fruta | `448` Iogurte natural / `449` desnatado, `182` Banana prata | OK no catálogo; testar fruta adicional e lactose |
| **CM08** | Vitamina caseira de fruta e leite | `182` Banana prata (`459` é leite integral **em pó**) | **Falta leite de vaca fluido integral/desnatado** (ou usar `459` reconstituído com peso/rótulo explícito) |
| **CM09** | Mingau de aveia e banana | `7` Aveia flocos, `182` Banana prata | Mesma atenção de **leite fluido** acima |
| **CM10** | Muffin salgado de ricota e legumes | `469` Ricota, `489` Ovo, `70/71/72` Abobrinha, `109/110` Cenoura | OK no catálogo; testar assamento, rendimento e conservação |

> **Observação de busca:** no catálogo atual, o termo TACO é **`mozarela`** (`463`). Em uma próxima melhoria de busca vale incluir sinônimo `"mussarela"` -> `"mozarela"` para reduzir atrito de usuários brasileiros.

## 3. Checklist operacional por ficha (execução humana / profissional)

Para liberar cada ficha (`CM01`–`CM10`) para o catálogo pago e o PDF opcional **"10 cafés da manhã práticos"**:

1. [ ] Importar códigos TACO oficiais faltantes (`goma de tapioca` e `leite de vaca fluido integral/desnatado`) direto da TACO 4ª ed. ou TBCA com fonte registrada.
2. [ ] Cozinhar fisicamente a receita e pesar: ingredientes crus, eventual óleo/untamento, **peso final pronto** e **número exato de porções**.
3. [ ] Registrar tempo real de preparo, textura, sabor e conservação/refrigeração.
4. [ ] Fotografar o preparo real (foto própria, sem banco de imagem que não corresponda à receita).
5. [ ] Conferir alergênicos obrigatórios (ovo, leite/lactose, glúten, etc.).
6. [ ] Submeter à revisão nutricional profissional e preencher `reviewedBy` + `reviewedAt` + `status: 'approved'` em `editorial-recipes.mjs`.
7. [ ] Somente após as **10 fichas aprovadas**, diagramar o PDF final (sem capítulos de copy/SEO — exatamente 10 fichas objetivas) e subir no bucket privado `satortenet-downloads-prod`.
