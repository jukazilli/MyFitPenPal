# RD05 — Engenharia e validação | MyFitPenPal

**25/12/2026 • v0.1 prévia técnica • produto antes do comercial**

## 1. Decisão de arquitetura (ADR-001)

Cloudflare e Neon foram consultados nas contas conectadas. Conta Cloudflare já tem outros Workers; usar nome separado `myfitpenpal-dev`, sem alterar projetos existentes. Neon organização Free verificada, sem projeto MyFitPenPal localizado. Banco remoto depende da seleção/autorização de provisionamento; nesta rodada migrações e políticas foram exercitadas em PGlite, PostgreSQL local, com dados sintéticos. Não habilitar plano pago automaticamente.

| Camada | Decisão | Motivo |
|---|---|---|
| Interface | PWA Vite/JS modular, CSS do Motion aprovado, ícones Lucide e Poppins hospedada localmente | Sem duplicar app iOS/Android; rápida entrega; preserva investimento em UX. |
| Offline | Service worker versionado por hash e catálogo empacotado | Funciona após primeiro carregamento; só estáticos em cache. API privada nunca entra no cache. |
| Prévia | Cloudflare Workers Static Assets, HTTPS, noindex, sem API de saúde pessoal | Arquivos gratuitos no modelo de cobrança estática; não exige backend para validar UX. Separados dos Workers atuais. |
| API candidata | Worker, `/api/v1`, secrets apenas no servidor | Cloudflare controla acesso, validação/limites e roteamento. Catálogo público somente leitura; API privada nega acesso até autenticar. |
| PostgreSQL | Neon; branch de dev/test e produção separadas; schema versionado | SQL, integridade, isolamento e histórico; usar credenciais restritas. |
| Conexão | Neon serverless HTTP em consultas independentes do catálogo (implementado em código, não conectado remotamente); avaliar Hyperdrive + pg para transações e carga real | Evitar recurso adicional antes de medir; Cloudflare recomenda Hyperdrive para menor latência. |
| Identidade | Neon Auth candidato, validar sessão na API, associar identidade a account_id pelo servidor | Nunca enviar senha/chave DB ao frontend, nunca confiar em account_id recebido. |
| Compra | Kiwify futuramente -> webhook autenticado -> evento deduplicado -> entitlement -> autorização de conta | Reembolso/revogação e reprocessamento idempotente; sem cobrança ou anúncio nesta rodada. |
| Push | Web Push + consentimento, opt-out, mensagem genérica, relógio/fuso IANA America/Sao_Paulo configurável | Notificações não podem divulgar medicamento/condição em tela bloqueada. iOS exige validar instalação e permissão em aparelho real. |
| Privacidade | Não coletar dados reais na prévia. Antes de produção: modelo de ameaças, minimização, base legal adequada, retenção, exclusão/exportação, segurança, política de privacidade e revisão LGPD | Dados de saúde são sensíveis. Sem Meta Pixel/analytics de terceiros nas telas privadas, sem levar dados de sintomas/dose à publicidade. |

Fluxo produção proposto (não implementado):
```
PWA instalada / navegador
  ├─ Cloudflare Static Assets → interface + catálogo cacheável
  └─ API Worker (autentica e autoriza)
     ├─ Neon Auth (identidade/sessão verificada)
     └─ Neon PostgreSQL (RLS, role restrita, transações)
Kiwify webhook → Worker separado/rota protegida → eventos idempotentes → acesso
Agendador → Web Push (somente mensagens genéricas, consentidas)
```

### Custos e capacidade
- Workers Free: 100 mil invocações de script/dia, 10 ms CPU/invocação; entrega de assets estáticos tem regra própria de gratuidade. Hyperdrive Free: 100 mil consultas/dia, caso utilizado. Não interpretar como capacidade garantida do app; medir volume e latência. Consultar quotas atuais da organização Neon e validar uso em dashboard.
- Faixa de preço comercial anterior R$24,90 é hipótese: R$20,17 após a tarifa padrão estimada do checkout, não lucro após infra, aquisição, reembolso e tributos. Sem configurar cobrança. Se acesso for vitalício, estimar retenção e custo cumulativo; recorrência não definida.
- PWA evita download pela loja, mas usa armazenamento para cache, ícones e dados locais. Nunca anunciar "zero espaço".
- Sem criar infraestrutura paga. Sem cobrança/Meta/Kiwify.

## 2. Requisitos funcionais
Legenda: **I** implementado local na prévia; **P** parcial/estrutura, não liberado para produção; **A** a implementar/revisar.

| ID | Requisito / aceite | Estado |
|---|---|---|
| RF01 | Home bento, próxima aplicação configurada, agenda e gates para ações. Sem dados falsos pré-carregados. | I |
| RF02 | Registrar aplicação realizada e consultar histórico; não calcular doses/esquemas/atrasos. editar/excluir. | I |
| RF03 | Lembretes: criar/editar/excluir, agenda local; recorrência, desativar, push em background, consentimento e fuso. | P: agenda local |
| RF04 | Compromissos: criar/editar/excluir, mostrar próximos; agenda do usuário sem integração externa. | I |
| RF05 | Medidas: peso em kg e medidas por cm, data e histórico. Comparações neutras, tendência opcional. | P: registro/histórico; lado e gráfico pendentes |
| RF06 | Sintomas: diário local, intensidade e anotação; sinalização de segurança, sem diagnóstico. | I |
| RF07 | Cuidados: anotações pessoais; biblioteca curta com fontes e revisão. | P: notas; conteúdo em curadoria |
| RF08 | Alimentação: tabs Dieta e Sugestões, dia selecionável, sete refeições, planejado vs consumido, editar quantidades e excluir sem duplicar. | I |
| RF09 | Resumo de kcal, P/C/G estimados por quantidade; fibra/hidratação apenas após fonte adequada, metas voluntárias definidas com profissional (nunca automáticas). | P: P/C/G/kcal; fibra, água, metas pendentes |
| RF10 | Receitas/Alimentos: busca insensível a acentos, seleção múltipla, gramas e porção, criar receita com rendimento e instruções, adicionar à refeição. | I: 200 registros derivados, receita pessoal |
| RF11 | Fichas de receitas curadas, teste físico, rendimento/pesos, fonte, alergênicos, detalhes e publicação. | P: ficha piloto CM01 não vendável; demais em RD04-C |
| RF12 | Sugestões por contexto (enjoo, pouco apetite, intestino, alimentação, saúde muscular, hidratação) com referências, sem prescrição universal; planos revisados com adaptação e inclusão no diário. | P: navegação e bloqueio de conteúdo não validado |
| RF13 | Exercícios: categorias, lista, registro de séries realizadas e histórico, finalizar; calibrar planos por perfil, pausa/retomada robusta, vídeos curtos curados e autorizados. | P: funções de registro/histórico; mídia/planos e persistência de treino ativo pendentes |
| RF14 | Configurações: instrução de instalação, exportação JSON, exclusão total com confirmação. | I |
| RF15 | Autenticação, sessão, sync multidispositivo, importação/restauração, autorização individual e acesso pago. | A |
| RF16 | PWA instalável e offline após primeiro carregamento; tutorial iPhone/Android; validação em aparelhos reais. | P: manifest, SW e teste Chromium desktop mobile-view |
| RF17 | Integração checkout webhook, reembolso, acesso e recuperação, teste sandbox. | A (após produto, não comercial nesta etapa) |

## 3. Requisitos não funcionais
| ID | Critério | Estado |
|---|---|---|
| RNF01 | Poppins, paleta aprovada, cinco destinos, safe area, labels visíveis e áreas de toque amplas. Sem imitar app proprietário. | Teste viewport 390×844; validar 320px e iOS |
| RNF02 | Build reproduzível npm ci, arquivos estáticos versionados, sem CDN externo. | Build passa; lockfile versionado |
| RNF03 | Offline app shell e catálogo; sem cache de API; perda de storage explicitada, exportação. | Teste Chromium offline passa |
| RNF04 | Sem segredos no Git, logs/caches sem saúde, CSP/noindex prévia, TLS Cloudflare. | Prévia local sem coleta; revisar produção |
| RNF05 | Isolamento por conta e menor privilégio; recusar acesso sem sessão, testes cross-account. | Política RLS testada em PGlite com role NÃO-owner; integração Auth ainda não |
| RNF06 | LGPD: finalidade, base legal específica para saúde, transparência, consentimento onde aplicável, não reusar dados para publicidade; portabilidade/exclusão efetiva no servidor, retenção e suboperadores. | Pendente revisão e implementação cloud |
| RNF07 | Acessibilidade: teclado, foco, contrastes, navegação sem depender de cor, font scale, leitor de tela, movimento reduzido. | Parcial, precisa auditoria |
| RNF08 | Consistência: cálculos por 100g, sem arredondar intermediários, snapshot preservado no diário; entradas > 0. | Testes unitários |
| RNF09 | Segurança clínica: nenhum ajuste de medicamento, alerta para sintomas graves, nenhuma meta alimentar universal, nenhum plano sintomático ou exercício publicado antes da curadoria adequada. | Guardrails na prévia; revisão de conteúdo pendente |
| RNF10 | Observabilidade: erros sem payload pessoal, métricas agregadas, alarmes de disponibilidade e custo, backup/restore testado. | API local controlada; produção pendente |
| RNF11 | Idempotência de pagamento, webhook verificado, revogação no reembolso; nenhuma informação de saúde no checkout. | Deduplicação SQL testada; processamento pendente |
| RNF12 | Performance: asset JS minificado ~61 KB (gzip ~21 KB), fontes locais ~30 KB; monitorar LCP e payload total real em rede móvel; sem prometer 0 armazenamento. | Verificado build inicial; medição em telefone pendente |

## 4. Testes realizados
- Prévia estática publicada em https://myfitpenpal-dev.smkahrun01.workers.dev/ (noindex, dados fictícios). Confirmação de home e catálogo pelo navegador remoto. O Worker de API permanece somente no código local, não vinculado ao preview.
- `npm run build`: sucesso, Vite gera assets versionados e SW.
- `npm test`: 8 testes passaram (quantidades, busca, cálculo da ficha piloto com valores precisos da base importada, soma, persistência, API, RLS, unicidade de eventos e seed de 200 entradas executado duas vezes sem duplicar).
- Chromium headless com viewport 390×844: home e ícones, busca de 3 alimentos, criação de receita, registro consumido, total 229 kcal arredondado, recarregar e manter registro, alteração de quantidade e diferença entre planejado e consumido, aplicação fictícia, medidas, compromisso, lembrete e nota, finalizar série e sessão, recarregar offline e ler o diário, sem erro JS ou overflow horizontal no cenário.
- Limites: não houve teste clínico, teste físico das receitas, teste em iPhone/Android reais, notificação push, login/sync em Neon remoto, webhook ou pagamento reais. Testes não equivalem a homologação comercial.
- Catálogo importado usa valores de maior precisão que as tabelas arredondadas do RD04-C; comparação tolera diferença de arredondamento, não é mudança do alimento.

## 5. Próximas sprints e gates
1. **Infra de desenvolvimento:** criar projeto Neon Free dedicado após autorização, aplicar 001/002 em branch de dev, credenciais de leitura separadas, conectar Worker, testar /api/v1/catalog. Revisar versão PWA em iOS/Android.
2. **Conta e dados:** Neon Auth, sessão segura, autorização por compra interna (sem checkout real), API CRUD, validações, transações e testes 401/403/isolation, sync offline e recuperação com conflitos. Exportação/exclusão e revisão de segurança.
3. **Conteúdo e produto:** preparar e testar 10 fichas, porções e rendimento; revisão nutricional quando conteúdo voltado a sintomas; revisar exercícios e seleção de mídia curta licenciada/embutível. Implementar sugestões completas, hidratação e metas voluntárias, lembretes reais e notificações.
4. **Homologação:** teste físico em dispositivos, acessibilidade, auditoria de dados, cenários de falha, piloto voluntário com dados fictícios antes de coleta real.
5. **Comercial (somente após gates):** PDF de receitas entregue exatamente conforme promessa; oferta app-first; página de vendas, instrução de instalação, criativos e checklist para Muse; checkout teste e Meta sem alegações clínicas nem dados sensíveis. Aprovado pelo proprietário antes de publicar campanha.

## 6. Referências técnicas consultadas
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- https://developers.cloudflare.com/workers/static-assets/direct-upload/
- https://developers.cloudflare.com/workers/static-assets/binding/
- https://developers.cloudflare.com/workers/databases/third-party-integrations/neon/
- https://developers.cloudflare.com/hyperdrive/platform/pricing/
- https://neon.com/docs/serverless/serverless-driver
- https://nepa.unicamp.br/tabela-brasileira-de-composicao-de-alimentos-4a-edicao/
- Discovery RD01–RD04-B/C e briefing aprovado no repositório.
