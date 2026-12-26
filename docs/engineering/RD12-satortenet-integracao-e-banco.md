# RD12 — Integração Satortenet, Banco Neon Dedicado e Plano por Ondas

Data: 2026-12-26
Status: **Onda 1 implementada, testada (69/69) e publicada em produção**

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
   - **Onda 2 (próxima):** suíte E2E completa (`320px`/`360px`, WCAG 2.2 AA), guia de instalação PWA iOS/Android e curadoria editorial de receitas (`RD04-C`).
   - **Onda 3:** integração Kiwify multi-oferta (`KIWIFY_PRODUCT_MAP`, validade padrão de 365 dias para compra única, entrega privada de PDFs via R2 e conciliação no `painel.satortenet.com`).
   - **Onda 4:** subdomínio público da página de vendas + PDFs revisados + kit de criativos Meta/Muse.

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

## 4. Próxima etapa (Onda 2)

- Executar suíte E2E completa (`320px`/`360px`, WCAG 2.2 AA) contra o app sincronizado.
- Aprimorar instruções/detecção de instalação PWA iOS e Android.
- Iniciar curadoria editorial das receitas (`RD04-C`) com revisão nutricional antes da abertura comercial (Onda 3/4).
