# Kit Comercial — Kiwify, Meta Ads (Muse) e Pós-Compra (`MyFitPenPal`)

Data: 2026-12-26
Status: Pronto para publicação assim que o proprietário cadastrar o produto na Kiwify

---

## 1. Ficha pronta para cadastro na Kiwify

### Produto principal
- **Nome:** MyFitPenPal — Acesso Anual (365 dias)
- **Categoria:** Saúde e Esportes / Bem-estar (sem alegação clínica ou terapêutica)
- **Tipo de cobrança:** Pagamento único (sem recorrência automática)
- **Preço sugerido:** **R$ 24,90** (~R$ 20,17 líquidos após taxa padrão Kiwify `8,99% + R$ 2,49`, antes de impostos, mídia e suporte)
- **Garantia:** 7 dias (legal)
- **Entrega:** Plataforma externa (via Satortenet Account + Webhook)
- **URL de acesso entregue ao comprador:** `https://myfitpenpal.satortenet.com/`

### Webhook (já implementado e ativo em produção!)
- **URL do Webhook:** `https://account.satortenet.com/api/v1/webhooks/kiwify`
- **Eventos para marcar na Kiwify:**
  - `compra_aprovada` (`order_approved`)
  - `compra_reembolsada` (`order_refunded`)
  - `chargeback`
  - `subscription_renewed` (caso futuro)
  - `subscription_canceled` (caso futuro)
  - `subscription_late` (caso futuro)

### Secrets e variáveis no Worker `satortenet-account` (`7venbox`)
Execute no terminal (sem colar segredos no chat!):
```powershell
cd c:\projetos\7venbox\apps\account
$env:NODE_USE_SYSTEM_CA = "1"
$env:CLOUDFLARE_ACCOUNT_ID = "6ca2864905349d134e36feff229ca022"
npx wrangler secret put KIWIFY_WEBHOOK_SECRET --env production
```
Para multi-oferta (App anual 365 dias + PDFs opcionais), configure `KIWIFY_PRODUCT_MAP` (JSON):
```json
{
  "ID_PRODUTO_APP_KIWIFY": {
    "kind": "app",
    "productId": "myfitpenpal",
    "durationDays": 365
  },
  "ID_PDF_CAFES_KIWIFY": {
    "kind": "digital_pdf",
    "productId": "myfitpenpal",
    "digitalSlug": "10-cafes-da-manha-praticos"
  }
}
```
> **Importante:** só publique e vincule cada PDF no `KIWIFY_PRODUCT_MAP` depois de concluir o teste físico de cozinha e revisão profissional descritos em `docs/discovery/RD04D-pipeline-curadoria-cm01-cm10.md` e fazer upload do arquivo no bucket privado `satortenet-downloads-prod`.

---

## 2. Roteiros de criativos para o **Muse (Meta)** — 10 a 15 s

> Grave telas reais do app em `390×844` (com dados fictícios). Use apenas **área pública/landing** como destino do anúncio. Nunca use pixels dentro de `myfitpenpal.satortenet.com`.

### Conceito A — Decisão alimentar
- **Hook (0–3 s):** *"O que preparar quando o apetite muda?"*
- **Demonstração (3–11 s):** Abrir `Alimentação` → selecionar café da manhã → consultar ingredientes TACO e ajustar porção → registrar como consumido.
- **Fechamento (11–15 s):** *"MyFitPenPal. Seu app de rotina por 1 ano."*
- **Texto principal:** Organize refeições, ingredientes TACO e receitas pessoais em um só lugar, sem anúncios. Acesso anual por R$ 24,90.
- **Título:** App de rotina e alimentação · 1 ano

### Conceito B — Rotina e organização
- **Hook (0–3 s):** *"Receitas, refeições e lembretes em um só lugar."*
- **Demonstração (3–11 s):** Navegação rápida `Home` → `Lembretes` → `Medidas` → `Alimentação`.
- **Fechamento (11–15 s):** *"Conheça o MyFitPenPal."*
- **Texto principal:** Pare de espalhar anotações entre blocos, planilhas e PDFs. Reúna sua rotina no celular com privacidade.
- **Título:** Organize sua rotina no celular

### Conceito C — Além do PDF
- **Hook (0–3 s):** *"Chega de PDF parado na galeria."*
- **Demonstração (3–11 s):** Mostrar ficha de receita → ajustar quantidade → cálculo automático na dieta diária.
- **Fechamento (11–15 s):** *"Um app completo com acesso por 365 dias."*
- **Texto principal:** Use uma ferramenta prática todos os dias, com sincronização segura e sem mensalidade recorrente automática.
- **Título:** Mais prático que um PDF avulso

### Conceito D — Clareza de preço
- **Hook (0–3 s):** *"Acesso anual sem mensalidade escondida."*
- **Demonstração (3–11 s):** Mostrar as 5 abas reais do app (`Home`, `Alimentação`, `Exercícios`, `Receitas`, `Config.`).
- **Fechamento (11–15 s):** *"R$ 24,90 por 365 dias. Veja o que está incluído."*
- **Texto principal:** Pagamento único para 1 ano de acesso completo ao MyFitPenPal. Zero anúncios dentro do app e garantia legal de 7 dias.
- **Título:** MyFitPenPal · R$ 24,90 por 1 ano

---

## 3. Checklist de conformidade (Meta Ads / Google Ads / Anvisa / Kiwify)

- [x] Não afirmar ou inferir característica médica pessoal do espectador (*"Você usa caneta..."* → **proibido**).
- [x] Não citar marcas/embalagens de medicamentos na promoção.
- [x] Não usar fotos de antes/depois, promessa de emagrecimento, cura de enjoo ou prevenção de flacidez.
- [x] Não usar depoimentos fictícios ou resultados não comprovados.
- [x] Não carregar Meta Pixel ou Google AdSense dentro do app autenticado (`myfitpenpal.satortenet.com`).
- [x] Destino do anúncio é exclusivamente a página pública de vendas (com aviso claro de que não substitui médico/nutricionista).

---

## 4. Texto pronto de instalação PWA (e-mail pós-compra / área Kiwify)

**Como instalar o MyFitPenPal no celular (sem loja de aplicativos):**
- **No iPhone (Safari):** abra `https://myfitpenpal.satortenet.com/`, toque em **Compartilhar** na barra inferior e escolha **Adicionar à Tela de Início**.
- **No Android (Chrome):** abra `https://myfitpenpal.satortenet.com/`, toque no menu **três pontos** (canto superior direito) e selecione **Instalar aplicativo** ou **Adicionar à tela inicial**.
- **Dúvidas de acesso:** entre com o mesmo e-mail da compra em `https://account.satortenet.com/`. Caso seja seu primeiro acesso, use **Esqueci minha senha** para definir sua senha com o código de 6 dígitos enviado por e-mail.
