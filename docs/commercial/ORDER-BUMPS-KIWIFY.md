# Fichas de Order Bumps Kiwify · Coleção Rotina (`MyFitPenPal`)

Data: 2026-12-27  
Entrega automática: **Plataforma externa** (`satortenet-account` + bucket privado `satortenet-downloads-prod`)  
Webhook já ativo em produção: `https://account.satortenet.com/api/v1/webhooks/kiwify`

> **Compliance obrigatório:** nenhum título ou descrição cita marcas comerciais de medicamentos nem faz promessas clínicas. Todos os textos são educativos, focados em organização prática e conforto na rotina com canetas sob acompanhamento profissional.

---

## Order Bump 1 — PRONTO E ENVIADO AO R2 (`published`)
- **Slug no banco (`digital_products`):** `10-cafes-da-manha-rotina-canetas`
- **Arquivo privado R2:** `myfitpenpal/pdfs/myfitpenpal-10-cafes-da-manha-rotina-canetas.pdf` (13 páginas A4, 2,50 MB / 2.498.456 bytes)
- **Capa pronta para upload (1200×1200 PNG):** `docs/commercial/order-bump-covers/order-bump-1-cafes-da-manha.png`
- **Título no checkout:** `10 Cafés da Manhã Práticos (Rotina com Canetas)`
- **Headline curta (Order Bump):** `Acorda com pouco apetite? Comece o dia com mais proteína em menos volume.`
- **Descrição curta:** `Guia ilustrado em PDF (13 páginas) com 10 receitas brasileiras rápidas de frigideira, forno, frias e líquidas. Traz gramaturas base, calorias, proteína, guia de escolha pelo apetite e orientações de rotina.`
- **Preço sugerido:** **R$ 14,90** (pagamento único, vitalício na conta Satortenet)
- **Status:** Arquivo enviado ao `satortenet-downloads-prod` e cadastrado como `published` no Neon.

---

## Order Bump 2 — PRONTO E ENVIADO AO R2 (`published`)
- **Slug no banco (`digital_products`):** `10-almocos-e-jantares-leves-rotina-canetas`
- **Arquivo privado R2:** `myfitpenpal/pdfs/myfitpenpal-10-almocos-e-jantares-leves-rotina-canetas.pdf` (13 páginas A4, 1,28 MB / 1.277.838 bytes)
- **Capa pronta para upload (1200×1200 PNG):** `docs/commercial/order-bump-covers/order-bump-2-almocos-e-jantares.png`
- **Título no checkout:** `10 Almoços e Jantares Leves (Proteína em Baixo Volume)`
- **Headline curta (Order Bump):** `Pratos brasileiros macios e leves para manter proteína sem pesar no estômago.`
- **Descrição curta:** `Guia ilustrado em PDF (13 páginas) com 10 opções entre 200 g e 290 g usando frango, peixe, carne magra e tofu. Inclui passo a passo simples, porção base, macros estimados e dicas para noites mais sensíveis.`
- **Preço sugerido:** **R$ 14,90** (pagamento único, vitalício na conta Satortenet)
- **Status:** Arquivo enviado ao `satortenet-downloads-prod` e cadastrado como `published` no Neon.

---

## Order Bump 3 — PRONTO E ENVIADO AO R2 (`published`)
- **Slug no banco (`digital_products`):** `10-lanches-shakes-doces-leves-rotina-canetas`
- **Arquivo privado R2:** `myfitpenpal/pdfs/myfitpenpal-10-lanches-shakes-doces-leves-rotina-canetas.pdf` (13 páginas A4, 1,18 MB / 1.179.967 bytes)
- **Capa pronta para upload (1200×1200 PNG):** `docs/commercial/order-bump-covers/order-bump-3-lanches-shakes-doces.png`
- **Título no checkout:** `10 Lanches, Shakes e Doces Leves (Pouco Apetite)`
- **Headline curta (Order Bump):** `Ideias frias, líquidas e doces equilibrados para tardes de estômago sensível.`
- **Descrição curta:** `Guia ilustrado em PDF (13 páginas) com 10 preparações rápidas entre shakes gelados, cremes, salgados práticos e doces moderados. Ideal para dias de pouco apetite e vontade de doce sem exageros.`
- **Preço sugerido:** **R$ 14,90** (pagamento único, vitalício na conta Satortenet)
- **Status:** Arquivo enviado ao `satortenet-downloads-prod` e cadastrado como `published` no Neon.

---

## Configuração do `KIWIFY_PRODUCT_MAP` após cadastrar na Kiwify

Assim que você criar os produtos na Kiwify, me envie os **`product_id`** gerados. Vou atualizar `c:\projetos\7venbox\apps\account\wrangler.jsonc` seguindo o modelo abaixo e publicar o Worker `satortenet-account`:

```json
{
  "1abd3450-0177-11f2-a2d8-7b71613b4382": {
    "kind": "app",
    "productId": "myfitpenpal",
    "durationDays": 365
  },
  "SUBSTITUIR_ID_BUMP_1_CAFES": {
    "kind": "digital_pdf",
    "productId": "myfitpenpal",
    "digitalSlug": "10-cafes-da-manha-rotina-canetas"
  },
  "SUBSTITUIR_ID_BUMP_2_ALMOCOS": {
    "kind": "digital_pdf",
    "productId": "myfitpenpal",
    "digitalSlug": "10-almocos-e-jantares-leves-rotina-canetas"
  },
  "SUBSTITUIR_ID_BUMP_3_LANCHES": {
    "kind": "digital_pdf",
    "productId": "myfitpenpal",
    "digitalSlug": "10-lanches-shakes-doces-leves-rotina-canetas"
  }
}
```
