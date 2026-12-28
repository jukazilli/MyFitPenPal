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
- **Worker `satortenet-myfitpenpal`:** versão `f414840a-5e6d-4179-a1c3-8bad3f0483be` (`https://myfitpenpal.satortenet.com/`).

### Onda 3 — Kiwify Multi-Oferta (365 dias) e Downloads Privados (`7venbox@09f6178`)
- **Banco central (`7venbox`):** migration `013_digital_downloads_and_offers.sql` (`digital_products` e `user_digital_entitlements` com `FORCE ROW LEVEL SECURITY`) aplicada em `staging`, `test` e `production` (`6/6 PASS` RLS em cada ambiente).
- **Cloudflare R2 privado:** buckets `satortenet-downloads-test` e `satortenet-downloads-prod` vinculados como `DOWNLOADS_BUCKET` em `apps/account` e `apps/painel`.
- **Webhook Kiwify multi-oferta (`packages/auth-core/src/kiwify.ts` + `apps/account/worker/index.ts`):** `parseKiwifyProductMap`, `resolveKiwifyOffer` (fallback padrão de `365 dias` para MyFitPenPal) e `computeEntitlementExpiryIso` (extensão a partir de `MAX(atual, agora) + durationDays`), tudo dentro de transação `SET LOCAL ROLE satortenet_app` com `app.current_user_id`.
- **Entrega segura na área do cliente (`account.satortenet.com`):** `GET /api/v1/account/downloads` e `GET /api/v1/account/downloads/:slug` servindo PDF privado com `Cache-Control: private, no-store` e `noindex`, exibidos na seção **Materiais complementares (PDF)** em `Assinaturas`.
- **Validação em produção:** `GET https://account.satortenet.com/api/v1/health` → `200` (`downloadsBucketBound: true`, `db: "connected"`, `resendConfigured: true`, `kiwifyWebhookConfigured: true`); `GET /api/v1/account/downloads` sem sessão → `401`.
- **Workers publicados (`7venbox`):** `satortenet-account` (`2b915208-50bc-43d3-bbef-a7b6f1f1f414`) e `satortenet-painel` (`4a14deb1-9245-4bd7-bbef-a7b6f1f1f414`).

### Onda 4 — Landing Page Pública e Kit Meta/Muse (`landing/` + `docs/commercial/`)
- **Página de vendas independente (`c:\projetos\MyFitPenPal\landing`):** build Vite + Worker Cloudflare com assets reais mobile (`390×844` @2x em `public/screens/`), Poppins local, SEO técnico (`canonical`, `og:url`, `robots.txt`, `sitemap.xml`, JSON-LD) e copy transparente sem promessas clínicas e sem pixels no app autenticado.
- **E2E da LP (`landing/scripts/run-e2e.mjs`):** PASS (imagens OK, JSON-LD OK, compliance OK, zero overflow em `320/360/1280px`, zero violações Axe severas).
- **Domínio definitivo publicado:** `https://sellmyfitpenpal.satortenet.com/` (custom domain, `workers_dev: false`) com botão de compra oficial apontando para a Kiwify.
- **Produto Kiwify ativo:** `MyFitPenPal - Acesso Anual (365 dias)` · ID `1abd3450-0177-11f2-a2d8-7b71613b4382` · Pagamento único `R$ 24,90` (entrega externa, categoria `Apps & Software`) · Checkout `https://pay.kiwify.com.br/Ebt41AG` (`HTTP 200`).
- **Webhook Kiwify ativo:** `Satortenet Account - MyFitPenPal` → `https://account.satortenet.com/api/v1/webhooks/kiwify` (6 eventos: `compra_aprovada`, `compra_reembolsada`, `chargeback`, `subscription_canceled`, `subscription_late`, `subscription_renewed`), `KIWIFY_WEBHOOK_SECRET` gravado no Cloudflare e `KIWIFY_PRODUCT_MAP` configurado em `apps/account/wrangler.jsonc`.
- **Kit comercial:** `docs/commercial/KIT-COMERCIAL-META-MUSE.md` com ficha da Kiwify, URL do webhook, exemplo de `KIWIFY_PRODUCT_MAP`, 4 roteiros A/B/C/D para o Muse (Meta), checklist de conformidade e texto de instalação PWA para pós-compra.

### Curadoria GLP-1 e Expansão TBCA (`RD04-E` + `migration 004`)
- **Catálogo expandido (`200` → `203` alimentos):** `app/db/004_catalog_tbca_glp1.sql` (`TBCA BRC0906B` tapioca, `BRC0044G` leite integral UHT e `BRC0070G` leite desnatado UHT) + sinônimos de busca (`mussarela`, `goma de tapioca`, `iogurt`, `leite liquido`). Aplicado no Neon produção com `6/6 PASS` RLS (`rows=203`).
- **10/10 fichas GLP-1 (`app/src/editorial-recipes.mjs`):** `CM01`–`CM10` completas com cálculos TACO/TBCA reais, foco em rotina de usuários de canetas emagrecedoras (baixo volume, prioridade proteica, odor suave, fibras e opções frias/líquidas/portáteis) e trava `draft_test` preservada.
- **PDF de revisão e dossiê:** `docs/commercial/rascunho-revisao-10-cafes-da-manha-glp1.pdf` (`220 KB`, gerado via `app/scripts/generate-editorial-pdf.mjs`) e `docs/discovery/RD04E-curadoria-glp1-cm01-cm10.md`.

### Onda 5 — Blog Editorial BBC SSR, SEO Estruturado e Integração Painel/MCP (`landing/worker/blog.mjs` + `7venbox@82aebd9`)
- **Arquitetura centralizada (`7venbox`):** migration `014_editorial_seo_ads.sql` aplicada em `staging`, `test` e `production` (`6/6 PASS` RLS), publicação direta no banco (`published_manifests`) via Painel (**Publicar agora** + Cron a cada 15 min), API pública (`/api/v1/public/editorial/:productId/articles`), proxy público de mídia R2 (`/api/v1/public/media/*`) e upgrade do **MCP Editorial** (`mcp.satortenet.com/editorial/mcp`, 12 tools incluindo `diagnosticar_seo_artigo`, suporte técnico a cadência `safe_ymyl | daily | hourly` com aviso YMYL/Scaled Content Abuse e CORS `OPTIONS`).
- **Blog BBC SSR na landing (`sellmyfitpenpal.satortenet.com/blog`):**
  - Worker `myfitpenpal-lp` conectado ao `satortenet-painel` via Cloudflare Service Binding (`PAINEL_SERVICE`), sem expor credenciais.
  - Rotas dinâmicas: `/blog` (grid BBC + filtros por categoria), `/blog/<slug>` (HTML completo SSR, índice clicável por H2, FAQ em `<details>`, fontes verificadas, aviso E-E-A-T, artigos relacionados e `<picture>` AVIF/WebP com capas SVG de fallback em `public/blog-covers/`), `/sitemap.xml` dinâmico, `/blog/rss.xml`, `/media/*` (proxy com cache imutável) e `404` `noindex` para slugs inexistentes.
  - SEO estruturado: `CollectionPage` + `BreadcrumbList` no índice; `Article` + `BreadcrumbList` + `FAQPage` nos artigos; `X-Robots-Tag: index, follow, max-image-preview:large`.
  - **Google AdSense (pronto para ativar):** controlado pela var `ADSENSE_CLIENT_ID` em `landing/wrangler.jsonc` (vazia por padrão até aprovação no AdSense). Quando configurada, exibe slots reservados com `min-height` (`90px` / `250px` para CLS `< 0.1`), respeitando `ad_policy` e sem nunca renderizar anúncios adjacentes ao aviso de saúde ou dentro de `myfitpenpal.satortenet.com`.
- **4 artigos iniciais publicados no Neon produção:** `como-organizar-alimentacao-emagrecimento-rotina`, `o-que-priorizar-alimentacao-apetite-reduzido-canetas`, `como-escolher-app-de-emagrecimento-e-rotina-no-brasil`, `treinos-de-forca-no-emagrecimento-como-manter-constancia`.
- **Validação E2E + Auditoria live:** `LP V3 E2E PASS` na landing; auditoria Playwright + Axe em produção no `/blog` e no artigo (0 erros, 0 overflow `320px–1440px`, 0 violações WCAG 2.2 AA críticas/sérias).

### Onda 6 — Fechamento de Produção do App: Biblioteca 50 Exercícios (R2 WebP), Web Push Real e Limpeza Total de Copy
- **Acervo `C:\gifs` → Cloudflare R2 (`scripts/process-exercise-gifs.mjs`):** selecionados **50 exercícios essenciais** cobrindo 7 grupos musculares (`Pernas e Glúteos`, `Costas`, `Peito`, `Ombros`, `Braços`, `Abdômen e Core`, `Cardio e Mobilidade`) para casa e academia, preservando os 6 IDs legados (`chair`, `arms`, `mobility`, `row`, `leg`, `press`).
  - Conversão via Sharp para **WebP animado** (`360px`, loop infinito, `quality: 66`): **70,10 MB → 3,67 MB (95% de redução)**.
  - Enviados **100 objetos** (`50` prod + `50` test) em `satortenet-media-prod` e `satortenet-media-test` sob `myfitpenpal/exercises/<id>.webp` com cache imutável.
  - Rota autenticada `/exercises-media/<slug>.webp` no Worker `satortenet-myfitpenpal` (servida via `MEDIA_BUCKET`, protegida por sessão + licença).
- **UI de Exercícios (`src/training.mjs`, `src/workout-view.mjs`, `src/style.css`):** nova aba **Biblioteca** com busca instantânea e filtros por grupo muscular, seletor de exercícios com busca/filtros, modal de demonstração animada com tags e dica de execução, e 3 sugestões completas (Treino em casa A/B/C, Academia A/B, Saúde muscular A/B).
- **Web Push real padrão Jinbbe (`db/005_push_notifications.sql`, `worker/web-push.mjs`, `worker/push-scheduler.mjs`, `scripts/precache.mjs`, `src/routine-notifications.mjs`):**
  - Migration `005_push_notifications.sql` aplicada em Neon produção (`push_subscriptions` e `push_deliveries` com `FORCE ROW LEVEL SECURITY`, `6/6 PASS` RLS).
  - Criptografia RFC 8291 (`aes128gcm`) e assinatura VAPID ES256 JWT sobre Web Crypto API (zero dependências), `VAPID_PUBLIC_KEY` em `wrangler.jsonc` e `VAPID_PRIVATE_KEY` em Cloudflare Secret.
  - Cron Trigger **`*/5 * * * *`** verificando pendências por fuso horário, deduplicando via `push_deliveries`, respeitando **Modo silêncio (22:00–07:00)** e **privacidade LGPD por padrão** (nunca expõe nome de medicamento ou dose na tela bloqueada).
  - Rotas autenticadas com CSRF/RLS: `GET /api/v1/me/push/status`, `POST /api/v1/me/push/subscriptions`, `DELETE /api/v1/me/push/subscriptions/:id`, `POST /api/v1/me/push/test` (além da limpeza automática em `DELETE /api/v1/me/data`).
- **Remoção total de copy provisória:** zero ocorrências de `curadoria`, `discovery`, `piloto`, `demonstrativ`, `em breve`, `lote de teste`, `em teste` ou `nesta versão` em `app/src/*` e `app/worker/*`. Guias práticos adicionados em **Alimentação → Sugestões** e **Cuidados**.
- **Validação & Deploy:** `78/78` testes PASS (`web-push`, `db` 005 RLS, `worker` R2 + push + LGPD, `training` 50 exercícios), `npm run build` OK, `audit-mfp-app.mjs` PASS (0 erros JS, 0 overflow `390px`, 0 copy proibida). Worker `satortenet-myfitpenpal` publicado (`f53bd711-4a70-4064-a15c-e30a75b21aa0`) com health `pushConfigured: true`, `dbConfigured: true`, `checkoutConfigured: true`.

### Onda 7 — Polimento UI/UX, Datas BR, Descanso 01:30 e Biblioteca 147 Exercícios / 6 Fichas
- **Onda A (`598606e`) — Zero pisque, ícones Lucide inline, datas `dd/mm/aaaa` e preload editorial:**
  - `app/src/icons.mjs`: renderização SVG inline memoizada (`ic(name, size)`), eliminando mutação pós-paint de `<i data-lucide>`.
  - `app/src/br-date-input.mjs`: máscara e validação estrita no padrão brasileiro `dd/mm/aaaa` (`isoToBrDate`, `brToIsoDate`, `brDateField`, `brDateTimeFields`, `wireBrDateInputs`) aplicada em todo o app.
  - Navegação inferior montada uma única vez (toggle de `aria-current="page"` sem reescrever `innerHTML`), animação `screen--enter` restrita a troca de rota, preload/decode das 4 imagens `/editorial/*.webp` com `Cache-Control: immutable`, frame centralizado desktop (`max-width: 520px`) e zero `:hover` mobile.
- **Onda B (`a35615e`) — Descanso padrão `01:30` e popup flutuante auto-fechável:**
  - `DEFAULT_REST_SECONDS = 90` (`01:30`) em `app/src/training.mjs` com `adjustRest` e `clearExpiredRest`.
  - Popup flutuante `.rest-popup` (`.rest-popup__clock`, barra de progresso, `-15s`, `+15s`, `Pular`) que atualiza no lugar e fecha automaticamente ao zerar com som e vibração suave.
- **Onda C — Biblioteca expandida e 6 fichas estruturadas:**
  - `app/scripts/expand-exercise-gifs.mjs`: conversão incremental de `C:\gifs\*.zip` via Sharp para WebP animado (`360px`, loop infinito), totalizando **148 WebPs otimizados no R2** (`satortenet-media-prod` e `satortenet-media-test`; 98 novos convertidos: `244,31 MB -> 11,10 MB`, 95% de redução).
  - `app/src/training.mjs`: **147 exercícios únicos** catalogados e conferidos com suas animações em **10 grupos** (`Peito`, `Costas`, `Quadríceps`, `Glúteos e Posteriores`, `Panturrilha`, `Ombros`, `Bíceps`, `Tríceps`, `Abdômen e Core`, `Cardio e Mobilidade`) + **6 fichas coerentes** (`Treino em casa A/B/C`, `Academia A/B`, `Academia A/B/C Push/Pull/Legs`, `Foco Glúteos e Pernas`, `Iniciante Corpo Inteiro`, `Cardio e Mobilidade`).
  - Filtros de ambiente (`Todos os locais | Academia | Casa`) na Biblioteca e no seletor de exercícios, pluralização natural (`1 treino` / `N treinos`) e correção de centralização do `.rest-popup` (`left: 0; right: 0; margin-inline: auto;`, evitando conflito com o `transform` da animação `mfp-enter`).
- **Validação & Deploy:** `81/81` testes PASS, `npm run build` OK (`Offline shell: 22 paths; version e55572733d9330f2`), `POLISH_AUDIT_PASS` (Playwright `320–1280px`, 0 overflow, 0 `<i data-lucide>`, 0 `···`, 0 erros JS). Worker `satortenet-myfitpenpal` publicado (`6863e065-71c1-4467-b8f1-5fa97c763927`).

### Onda 8 — Redesign Editorial do PDF `10 cafés da manhã práticos`
- **Publicação A4 de 13 páginas (`app/scripts/generate-editorial-pdf.mjs`):** redesign completo abandonando aparência de relatório/tabela genérica em favor de estética editorial minimalista (Poppins WOFF2 embutido em base64 — pesos `300`–`700` + itálico, paleta `#FFFFFF` / `#F6F7F9` / `#0D1526` / `#1E4ED8` e fios de `0,75pt`).
- **Estrutura:** Capa sangrada (`landing/public/editorial-morning.webp`) + Sumário editorial com guia rápido por perfil de apetite (p. `02`) + 10 páginas de receita assimétricas (p. `03`–`12`, com foto 4:3, faixa de macros em números tabulares, ingredientes em linguagem culinária humana sem jargão `TACO/TBCA`, modo de preparo numerado e painel *Na sua rotina*) + Colofão técnico com ponte para o app, aviso de segurança, rastreabilidade integral `CM01`–`CM10` e checklist pré-venda (p. `13`).
- **Direção fotográfica coesa (`app/scripts/editorial-pdf-assets/cm01.jpg`–`cm10.jpg`):** 10 fotografias ilustrativas geradas sob direção de arte unificada (mesa de carvalho claro, louça off-white fosca, linho azul-ardósia, luz matinal lateral) otimizadas com Sharp (`960×720`, JPEG progressivo, `805 KB` total). Suporte automático a fotos reais em `docs/commercial/photos/<ID>.{jpg,jpeg,png,webp}` que removem automaticamente o rótulo *Imagem ilustrativa editorial*.
- **Arquivo gerado:** `docs/commercial/rascunho-revisao-10-cafes-da-manha-glp1.pdf` (`2450 KB`, 13 páginas verificadas visualmente uma a uma, `allApproved=false` e travas `draft_test` mantidas intactas).

### Onda 9 — Posicionamento Canetas Emagrecedoras (PDF Capa + Página de Vendas V4)
- **PDF editorial (`95df000`):** capa atualizada para comunicar explicitamente o público (*Guia prático · Para quem usa canetas emagrecedoras* / *Pensados para a rotina com canetas emagrecedoras*), mantendo fontes técnicas isoladas no Colofão (p. `13`) e zero marcas comerciais de medicamentos.
- **Novas capturas reais `390×844` @2x (`landing/public/screens/`):** 7 telas atualizadas (`home.png`, `doses.png`, `measures.png` com mapa corporal interativo, `diet.png`, `recipes.png`, `library.png` com 6 fichas prontas e `exercise.png` com popup flutuante de descanso `01:30`).
- **Página de vendas V4 (`landing/index.html`, `landing/src/style.css`, `landing/src/main.js`):**
  - Hero direto para quem usa canetas emagrecedoras + pílula de ancoragem (`De R$ 129,90 · 81% OFF · R$ 24,90`) + mockup com 5 abas em linha única (`Rotina`, `Doses`, `Treinos`, `Medidas`, `Diário`).
  - Nova seção **Destaques do App (`#funcionalidades`)** em layout alternado apresentando controle de doses com push discreto, 147 exercícios com GIF + 6 fichas prontas + descanso `01:30`, 203 alimentos brasileiros e mapa corporal de medidas + diário de sintomas.
  - Remoção de menções a *tabelas oficiais* e fontes técnicas no corpo da página (`<main>` 100% humano; aviso obrigatório mantido de forma enxuta no rodapé e FAQ `01`).
  - Monólito da oferta com empilhamento de valor, ancoragem CDC-compliant (`Valor de referência anual: De R$ 129,90` → `81% OFF · Economize R$ 105,00` → **`Por R$ 24,90`**), selo visual de **Garantia de 7 dias Kiwify** e sticky bar mobile atualizada.
- **Validação & Deploy:** `LP V4 E2E PASS` (`12` imagens OK, `6` links Kiwify, `0` jargões técnicos em `<main>`, `0` termos proibidos, `0` overflow `320px–1440px`, `0` violações Axe WCAG 2.2 AA críticas/sérias). Worker `myfitpenpal-lp` publicado (`26d02d08-f362-4917-aad5-0cd21e95441a`) em `https://sellmyfitpenpal.satortenet.com/` com `/blog` preservado (`HTTP 200`).

### Onda 10 — Redesign Editorial V5 da Página de Vendas (Q&A + Zero Sobreposição)
- **Correção de bug de sobreposição (`.hair-list li`):** todo o texto (incluindo `<strong>`) foi encapsulado em `<div>` único dentro da segunda coluna da grade (`22px minmax(0, 1fr)`), eliminando a quebra de `<strong>` em células sobrepostas.
- **Alinhamento editorial com PDF, Blog e App:** paleta contida (`#FFFFFF` papel, `#F6F7F9` alabaster, `#0D1526` tinta, `#526075` ardósia WCAG AA, `#1E4ED8` cobalto único e fios de `1px solid #DCE3EE`), sem fundo escuro pesado, marquee animado, marca d'água, faixas neon ou selos verdes concorrentes.
- **Arquitetura de rolagem em Perguntas & Respostas:**
  - Hero: *O app para acompanhar sua rotina com canetas emagrecedoras.* + ancoragem limpa (`De R$ 129,90 por R$ 24,90 · 81% OFF`) + mockup claro com 5 abas (`Rotina`, `Doses`, `Treinos`, `Medidas`, `Diário`).
  - `01` *Para quem é o MyFitPenPal?* (foto editorial `editorial-morning.webp` + lista sem sobreposição).
  - `02` *O que estou levando no pacote?* (4 blocos alternados numerados com telas reais `doses`, `exercise`, `diet`, `measures`).
  - `03` *Dê uma olhada no app* (galeria das 6 telas em `aspect-ratio: 390/844` + simulador editorial claro sem jargão técnico).
  - `04` *Por que usar o app em vez de notas soltas ou apps mensais?*
  - `05` *Quanto custa?* (oferta ancorada CDC-compliant `De R$ 129,90` → `81% OFF · Economize R$ 105,00` → **`Por R$ 24,90`**, garantia 7 dias Kiwify + *Como recebo meu acesso?* / *Como instalo o app?*).
  - `06` *Ainda ficou alguma dúvida?* (FAQ editorial + links de suporte).
- **Polimento pós-inspeção:** fundo sólido `#FFFFFF` no cabeçalho e barra fixa mobile, além da correção do escopo `.sticky-mob__price > span:last-child` (mantendo a seta branca no botão azul mobile).
- **Validação & Deploy:** `LP V5 E2E PASS` (`12` imagens OK, `6` links Kiwify, `0` overlap em `320–1440px`, `0` distorção de aspect-ratio, `0` jargões em `<main>`, `0` overflow, `0` violações Axe WCAG 2.2 AA críticas/sérias). Worker `myfitpenpal-lp` publicado (`9f25e7a9-0459-47d8-8656-dad7a7127e93`) em `https://sellmyfitpenpal.satortenet.com/` com `/blog` preservado (`HTTP 200`).

## 5. Pendências exclusivas do proprietário

1. Revisar na aba **Geral** do produto na Kiwify (opcional/recomendado): preencher **E-mail de suporte**, **Nome de exibição do produtor** e enviar uma **imagem de capa** (`300×250`).
2. Executar teste físico em cozinha, fotos próprias e revisão/assinatura CRN das 10 fichas `CM01`–`CM10`, regerar o PDF final sem selo de rascunho e subir em `satortenet-downloads-prod`.
3. Executar testes manuais ponta a ponta e validar com usuários reais antes do piloto de mídia paga (Meta/Muse).
