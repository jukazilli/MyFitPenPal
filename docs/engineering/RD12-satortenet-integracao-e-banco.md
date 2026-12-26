# RD12 — Integração Satortenet, Banco Neon Dedicado e Plano por Ondas

Data: 2026-12-26
Status: Pré-Onda 1 implementada localmente (aguardando URL Neon local para migração)

## 1. Decisões aprovadas

1. **Banco Neon PostgreSQL dedicado ao MyFitPenPal (isolamento físico / LGPD):**
   - Dados de rotina e saúde permanecem em um projeto Neon fisicamente separado do banco central da Satortenet (`7venbox`).
   - O vínculo entre os dois bancos usa apenas o `user_id` (UUID imutável emitido pelo `account.satortenet.com` via `ACCOUNT_SERVICE`), sem chave estrangeira entre bancos.
   - Acesso de runtime protegido por `FORCE ROW LEVEL SECURITY` e role restrita `myfitpenpal_app` (`NOBYPASSRLS`).
2. **Modelo comercial principal — acesso anual (365 dias):**
   - Pagamento único com acesso de **1 ano (`365 dias`)** ao aplicativo, diferenciando-se de assinaturas mensais recorrentes.
   - Preço de referência em avaliação na Kiwify: R$ 24,90 (~R$ 20,17 líquidos após taxa padrão `8,99% + R$ 2,49`, antes de impostos, mídia paga e infraestrutura).
   - Materiais complementares objetivos em PDF (R$ 5–10) como order bumps/upsells opcionais.
3. **Página de vendas pública dedicada em subdomínio próprio:**
   - Separação estrita entre aquisição/SEO/anúncios e o aplicativo autenticado.
   - **Proibido** carregar Google AdSense ou pixels de mídia dentro de `myfitpenpal.satortenet.com` (telas privadas de saúde).
4. **Execução incremental em ondas (Pré-Onda 1 → Onda 4):**
   - **Pré-Onda 1 (concluída localmente):** fundação de banco, CLI seguro e templates `.env` locais.
   - **Onda 1:** migração real no Neon + Cloudflare Hyperdrive + API `/api/v1/me/state` (`GET`/`PUT` com controle otimista `revision`) + exportação/exclusão LGPD + sincronização offline-first e migração opt-in dos dados locais.
   - **Onda 2:** suíte E2E completa (`320px`/`360px`, WCAG 2.2 AA), guia de instalação PWA iOS/Android e curadoria editorial de receitas (`RD04-C`).
   - **Onda 3:** integração Kiwify multi-oferta (`KIWIFY_PRODUCT_MAP`, validade padrão de 365 dias para compra única, entrega privada de PDFs via R2 e conciliação no `painel.satortenet.com`).
   - **Onda 4:** subdomínio público da página de vendas + PDFs revisados + kit de criativos Meta/Muse.

## 2. Fundação de banco preparada na Pré-Onda 1

- `app/db/001_foundation.sql` e `app/db/002_seed_catalog.sql`: preservados integralmente (zero quebra nos testes anteriores).
- `app/db/003_satortenet_sync_and_app_role.sql`:
  - função `set_updated_at()` e trigger `trg_user_app_states_updated_at`;
  - tabela `user_app_states (user_id uuid PRIMARY KEY, schema_version, revision, state jsonb, created_at, updated_at)`;
  - `ENABLE` + `FORCE ROW LEVEL SECURITY` com política `user_app_states_owner_policy` vinculada a `app.current_user_id`;
  - role `myfitpenpal_app` (`NOLOGIN NOBYPASSRLS NOSUPERUSER NOCREATEDB NOCREATEROLE`) com `SELECT` em `food_catalog` e CRUD nas tabelas de domínio.
- `app/scripts/db-lib.mjs` e `app/scripts/db-cli.mjs`:
  - suporta `status`, `up` e `verify-rls` com `--env=dev|staging|test|production`;
  - normaliza connection strings Neon (remove `channel_binding`, exige `sslmode=verify-full`), deriva endpoint direto (sem `-pooler`) para DDL e mascara senhas nos logs;
  - remove `BEGIN;`/`COMMIT;` externos apenas em tempo de execução para aplicar cada migration + registro em `schema_migrations` atomicamente;
  - `verify-rls` roda dentro de `BEGIN ... ROLLBACK`, sem deixar resíduos no banco real.
- Arquivos de ambiente:
  - `app/.env.example`: versionado no Git (sem segredos).
  - `app/.env` e `app/.env.production`: locais e protegidos pelo `.gitignore` (`.env*` com exceção explícita `!.env.example`).

## 3. Comandos disponíveis (`app/`)

- `npm run db:status` / `npm run db:status:prod`
- `npm run db:migrate` / `npm run db:migrate:prod`
- `npm run db:verify-rls` / `npm run db:verify-rls:prod`

## 4. Próximo passo imediato

Preencher `DATABASE_URL` no arquivo local `app/.env.production` (e opcionalmente em `app/.env`), executar `npm run db:migrate:prod` e `npm run db:verify-rls:prod`, provisionar o Cloudflare Hyperdrive do MyFitPenPal e iniciar a **Onda 1**.
