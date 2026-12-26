# RD12 — Integração Satortenet, Banco Neon Dedicado e Plano por Ondas

Data: 2026-12-26
Status: **Ondas 1, 2, 3 e 4 implementadas, testadas e publicadas**

## 1. Decisões aprovadas

1. **Banco Neon PostgreSQL dedicado ao MyFitPenPal (isolamento físico / LGPD):**
   - Dados de rotina e saúde permanecem em um projeto Neon fisicamente separado do banco central da Satortenet (`7venbox`).
   - Hostname Neon produção (`sa-east-1`): `ep-empty-silence-b6r9ukb9.c-2.sa-east-1.aws.neon.tech` (PostgreSQL 18.7).
   - O vínculo entre os dois bancos usa apenas o `user_id` (UUID imutável emitido pelo `account.satortenet.com` via `ACCOUNT_SERVICE`), sem chave estrangeira entre bancos.
   - Acesso de runtime protegido por `FORCE ROW LEVEL SECURITY` e role restrita `myfitpenpal_app` (`NOBYPASSRLS`).
2. **Modelo comercial principal — acesso anual (365 dias):**
   - Pagamento único com acesso de **1 ano (`365 dias`)** ao aplicativo, diferenciando-se de assinaturas mensais recorrentes.
   - Preço de referência em avaliação na Kiwify: R$ 24,90 (~R$ 20,17 líquidos após taxa padrão `8,99% + R$ 2,49`, antes de impostos, mídia paga e infraestrutura).
   - Materiais complementares objetivos em PDF (R$ 5–10) como order bumps/upsells opcionais.
3. **Página de vendas pública dedicada em subdomínio próprio:**
   - Separação estrita entre aquisição/SEO/anúncios e o aplicativo autenticado.
   - **Proibido** carregar Google AdSense ou pixels de mídia dentro de `myfitpenpal.satortenet.com` (telas privadas de saúde).
4. **Execução incremental em ondas:**
   - **Pré-Onda 1 (concluída):** fundação de banco, CLI seguro e templates `.env` locais.
   - **Onda 1 (concluída e publicada):** migração real no Neon (`001`, `002`, `003`), prova RLS `6/6 PASS`, Cloudflare Hyperdrive `myfitpenpal-neon-prod`, APIs `/api/v1/me/state`, `/api/v1/me/export`, `/api/v1/me/data`, sincronização offline-first e migração opt-in de dados locais.
   - **Onda 2 (concluída e publicada — `453eadf`):** suíte E2E completa (`320px`/`360px`, WCAG 2.2 AA), remoção do aviso de dev, guia de instalação PWA iOS/Android, gate de curadoria editorial de receitas (`RD04-C`/`RD04D`) e capturas reais mobile.
   - **Onda 3 (concluída e publicada — `7venbox@09f6178`):** migration `013_digital_downloads_and_offers.sql` aplicada nos 3 bancos Neon (`staging`, `test`, `production`), integração Kiwify multi-oferta (`KIWIFY_PRODUCT_MAP`, validade padrão de `365 dias` com extensão justa a partir de `MAX(atual, agora)`) e entrega privada de PDFs via Cloudflare R2 (`satortenet-downloads-test` e `satortenet-downloads-prod`).
   - **Onda 4 (concluída e publicada em prévia `workers.dev`):** landing page pública dedicada (`landing/`), SEO técnico (`robots.txt`, `sitemap.xml`, JSON-LD), compliance sem pixels dentro do app autenticado e kit comercial Meta/Muse (`docs/commercial/KIT-COMERCIAL-META-MUSE.md`).

## 2. Infraestrutura validada em produção

- **Neon PostgreSQL dedicado:**
  - `001_foundation.sql`, `002_seed_catalog.sql` (200 alimentos TACO/TBCA) e `003_satortenet_sync_and_app_role.sql` aplicadas (`pendentes: 0`).
  - Role `myfitpenpal_app`: `OK`.
  - Prova `npm run db:verify-rls:prod`: `6/6 PASS` (`anonymous_sees_zero_states`, `owner_sees_only_own_state`, `cross_user_insert_blocked`, `cross_user_update_blocked`, `catalog_readable_by_app_role`, `journal_entries_rls_isolated`).
- **Cloudflare Hyperdrive:**
  - Nome: `myfitpenpal-neon-prod`
  - ID: `3bdf4e0c016647d19598547124603cf1`
  - Caching: **desabilitado** (`disabled`, obrigatório para transações RLS com dados sensíveis).
  - Binding no Worker (`env.production`): `HYPERDRIVE` com `compatibility_flags: ["nodejs_compat"]`.

## 3. Entregas da Onda 1

- **`app/worker/db.mjs`:**
  - `withUserTransaction(env, userId, fn)`: abre transação `BEGIN`, executa `SET LOCAL ROLE myfitpenpal_app` e `set_config('app.current_user_id', userId, true)` para garantir isolamento RLS em todas as queries.
  - `withCatalogRead(env, fn)`: leitura do catálogo nutricional sob `myfitpenpal_app`.
- **`app/worker/index.mjs`:**
  - `GET /api/v1/health`: agora reporta `version: "1.0.0"`, `sync`, `dbConfigured` e `authMode`.
  - `GET /api/v1/me`: inclui `syncEnabled`, `accountUrl` e `hubUrl`.
  - `GET /api/v1/me/state`: retorna estado sincronizado + `revision` + `updatedAt`.
  - `PUT /api/v1/me/state`: valida CSRF (`assertSameOrigin`), limite de `1 MB` (`413`), sanitização por lista branca (`sanitizePersistedState`), controle otimista de concorrência (`409` se `expectedRevision` divergir) e `force: true` explícito.
  - `GET /api/v1/me/export`: exportação LGPD em JSON para download (`Cache-Control: private, no-store`).
  - `DELETE /api/v1/me/data`: exclusão permanente LGPD exigindo `{ confirm: "EXCLUIR" }`.
  - `GET /api/v1/catalog`: lê os 200 alimentos direto do Neon via Hyperdrive quando autenticado.
- **`app/src/cloud-sync.mjs` + `app/src/app.js` + `app/src/style.css`:**
  - Sincronização offline-first com debounce (`1200ms`), retry ao reconectar (`online`) e flush ao ocultar aba (`visibilitychange`).
  - Proteção anti-vazamento entre contas: se `myfitpenpal:owner` diferir do usuário atual, limpa os dados locais antes de hidratar.
  - Migração opt-in: registros locais legados só sobem para a nuvem após escolha explícita do usuário ("Enviar para minha conta" ou "Começar zerado").
  - Resolução de conflito `409` preservando escolha explícita ("Usar versão da nuvem" ou "Manter este aparelho").
  - Seção `Conta e sincronização` em `Configurações` + página `Privacidade e dados` com exportação, sincronização manual, limpeza local e subpágina dedicada de exclusão LGPD (`EXCLUIR`).
- **Testes:** `69/69 PASS` incluindo PGlite real exercitando RLS, CSRF, `409`, `413` e LGPD através do Worker (`tests/worker.test.mjs`) e suíte completa do controlador offline-first (`tests/cloud-sync.test.mjs`).

## 4. Entregas das Ondas 2, 3 e 4

### Onda 2 — Qualidade, PWA e Curadoria (`MyFitPenPal@453eadf`)
- **Remoção de avisos de desenvolvimento** em `app/index.html` e inclusão de meta tags PWA para iOS Safari.
- **Guia de instalação PWA** em `Configurações → Instalar aplicativo`, com detecção de plataforma (`standalone`, `iOS`, `Android`), passo a passo numerado e card de instalação nativa.
- **Curadoria editorial protegida (`app/src/editorial-recipes.mjs` + `docs/discovery/RD04D-pipeline-curadoria-cm01-cm10.md`):** gate `getPublishedEditorialRecipes()` retorna `[]` até teste físico de cozinha e revisão profissional; auditoria TACO identificou lacunas de `goma de tapioca` (`CM02`/`CM06`) e `leite de vaca` fluido (`CM08`/`CM09`), além da grafia `mozarela` (`#463`).
- **Qualidade e acessibilidade:** `72/72` testes unitários + E2E Playwright/Axe (`app/scripts/run-e2e.mjs`) sem overflow em `320px`/`360px` e zero violações críticas/sérias de contraste/ARIA após ajustes em `.blue-soft .meta`, `.tabs button[aria-selected="false"]` e `aria-label` dos botões de data.
- **Worker `satortenet-myfitpenpal`:** versão `441c04d0-86e2-4a27-aae7-7468d4b0550d` (`https://myfitpenpal.satortenet.com/`).

### Onda 3 — Kiwify Multi-Oferta (365 dias) e Downloads Privados (`7venbox@09f6178`)
- **Banco central (`7venbox`):** migration `013_digital_downloads_and_offers.sql` (`digital_products` e `user_digital_entitlements` com `FORCE ROW LEVEL SECURITY`) aplicada em `staging`, `test` e `production` (`6/6 PASS` RLS em cada ambiente).
- **Cloudflare R2 privado:** buckets `satortenet-downloads-test` e `satortenet-downloads-prod` vinculados como `DOWNLOADS_BUCKET` em `apps/account` e `apps/painel`.
- **Webhook Kiwify multi-oferta (`packages/auth-core/src/kiwify.ts` + `apps/account/worker/index.ts`):** `parseKiwifyProductMap`, `resolveKiwifyOffer` (fallback padrão de `365 dias` para MyFitPenPal) e `computeEntitlementExpiryIso` (extensão a partir de `MAX(atual, agora) + durationDays`), tudo dentro de transação `SET LOCAL ROLE satortenet_app` com `app.current_user_id`.
- **Entrega segura na área do cliente (`account.satortenet.com`):** `GET /api/v1/account/downloads` e `GET /api/v1/account/downloads/:slug` servindo PDF privado com `Cache-Control: private, no-store` e `noindex`, exibidos na seção **Materiais complementares (PDF)** em `Assinaturas`.
- **Validação em produção:** `GET https://account.satortenet.com/api/v1/health` → `200` (`downloadsBucketBound: true`, `db: "connected"`, `resendConfigured: true`, `kiwifyWebhookConfigured: false` aguardando cadastro na Kiwify); `GET /api/v1/account/downloads` sem sessão → `401`.
- **Workers publicados (`7venbox`):** `satortenet-account` (`2b915208-50bc-43d3-bbef-a7b6f1f1f414`) e `satortenet-painel` (`4a14deb1-9245-4bd7-bbef-a7b6f1f1f414`).

### Onda 4 — Landing Page Pública e Kit Meta/Muse (`landing/` + `docs/commercial/`)
- **Página de vendas independente (`c:\projetos\MyFitPenPal\landing`):** build Vite + Worker Cloudflare com assets reais mobile (`390×844` @2x em `public/screens/`), Poppins local, SEO técnico (`robots.txt`, `sitemap.xml`, JSON-LD) e copy transparente sem promessas clínicas e sem pixels no app autenticado.
- **E2E da LP (`landing/scripts/run-e2e.mjs`):** PASS (imagens OK, JSON-LD OK, compliance OK, zero overflow em `320/360/1280px`, zero violações Axe severas).
- **Prévia publicada (`workers.dev`):** `https://myfitpenpal-lp.smkahrun01.workers.dev` (versão `b3d31dcb-4d66-4dcb-894d-c66db53467bd`) — `/`, `/api/v1/health`, `/robots.txt` e `/sitemap.xml` respondendo `HTTP 200`.
- **Subdomínio definitivo:** pendente de escolha pelo proprietário em **3º nível** (`*.satortenet.com`, ex.: `fit.satortenet.com`), pois o SSL Universal gratuito da Cloudflare não cobre 4º nível (`*.myfitpenpal.satortenet.com`).
- **Kit comercial:** `docs/commercial/KIT-COMERCIAL-META-MUSE.md` com ficha da Kiwify, URL do webhook, exemplo de `KIWIFY_PRODUCT_MAP`, 4 roteiros A/B/C/D para o Muse (Meta), checklist de conformidade e texto de instalação PWA para pós-compra.

## 5. Pendências exclusivas do proprietário

1. Cadastrar o produto na Kiwify (`R$ 24,90`, pagamento único, acesso anual), configurar `KIWIFY_WEBHOOK_SECRET` (e `KIWIFY_PRODUCT_MAP` / URL de checkout).
2. Aprovar o subdomínio final de 3º nível em `*.satortenet.com` para apontar o Worker `myfitpenpal-lp`.
3. Incluir no catálogo TACO os itens ausentes (`goma de tapioca`, `leite de vaca` fluido), testar/revisar fisicamente as receitas `CM01`–`CM10` e subir os PDFs finais revisados em `satortenet-downloads-prod`.
4. Executar testes manuais ponta a ponta e validar com usuários reais antes do piloto de mídia paga (Meta/Muse).
