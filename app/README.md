# MyFitPenPal — PWA 0.2 (prévia técnica)

Aplicativo acompanhante de rotina para adultos em tratamento prescrito. Esta versão é **somente para validação com dados fictícios**. Não é lançamento comercial. Não fornece prescrição nem ajustes de medicamento.

## Executar
Node 24 recomendado. `npm ci`, `npm run dev` para trabalhar; `npm run build` e `npm run preview` para testar a PWA/Service Worker. `npm test` executa testes de domínio, API e migração PostgreSQL via PGlite. Para o teste real em Chromium: instalar Playwright Python e Chromium (`python -m playwright install chromium`), iniciar preview em 4175 e executar `python tests/browser.py`. Variável opcional CHROMIUM_PATH permite informar binário.

## Estado da versão
- Interface aprovada (Motion V01), Poppins local, 5 destinos, home bento e fluxos de operação.
- Agenda local, histórico de aplicações informadas, medidas, sintomas, notas, edição e remoção.
- 200 entradas importadas do catálogo Bulbulks (TACO/TBCA), peso em gramas **comestível** e receita por porções; cálculo de kcal/proteína/carboidrato/gordura; planejado e consumido separados. Fibra indisponível neste recorte; não confundir com zero. Não estima metas ou porções a partir do peso do usuário.
- V0.2: mapa corporal com registros bilaterais e histórico; plano pessoal recorrente com revisões futuras e exceções pontuais; inputs padronizados e fotos editoriais WebP.
- Sugestões por contexto e ficha piloto CM01 em curadoria; exercícios com rotinas pessoais, treinos, execução de séries, descanso, histórico e retomada. Sugestões demonstrativas, sem prescrição; GIFs ainda em curadoria.
- Offline: após primeira abertura e instalação do service worker, app e catálogo funcionam sem conexão. Registros ficam no navegador (localStorage), não são enviados ao servidor. Exportação JSON e remoção total. Sem sincronização, autenticação, garantia de backup ou push. Não use informações sensíveis reais na prévia.
- O Worker em `worker/index.mjs` tem API pública de saúde técnica e catálogo; endpoints pessoais falham fechados. Migrações em `db/` preparadas para Neon e testadas localmente; seed contém somente catálogo público, sem dados de usuários.
- `wrangler.jsonc` é configuração candidata para Worker + assets. Para deploy integrado, provisionar ambiente isolado, segredo DATABASE_URL de role restrita somente leitura, validar ambiente antes; não executar contra produção. A autenticação e o backend de sincronização não foram implementados.
- TACO 4ª ed. NEPA/UNICAMP, brolesi/taco MIT e TBCA BRC0065J. Licenças em public/licenses e src.

Veja `../docs/engineering/RD05-arquitetura-requisitos-validacao.md` (estrutura do repositório) e `../docs/engineering/RD06-revisao-v02.md` para escopo, critérios de aceite e próximas entregas.
