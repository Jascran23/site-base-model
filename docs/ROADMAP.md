# Mapa das etapas restantes (4 a 10)

Como usar com o Codex: **uma etapa por vez, uma branch por etapa** (`etapa-04-imagens`). Cole o prompt da etapa, revise o diff, rode os critérios de aceite e só então faça merge. Leia sempre `AGENTS.md` antes (o Codex o lê sozinho).

Estado atual: Etapas 1 a 9 implementadas e build/typechecks verificados; Lighthouse da Etapa 8 pulado por decisão do usuário. Etapa 10: hardening, testes, CI e guias operacionais implementados localmente; o workflow com MySQL descartável foi criado, mas ainda não executado.

Decisão D1: `packages/shared` foi criado na Etapa 5 com o schema genérico de rascunho e tipos de página compartilhados entre API e web. O registry foi concluído na Etapa 6.

Implementação da Etapa 6: `packages/shared/src/sections` mantém as seções-base, descritores de campos e registry; seções novas ficam em `packages/shared/src/sections/custom/` e o registry usa `import.meta.glob` via `scripts/build-section-registry.mjs`, compartilhado pelo cliente, SSR, API e seed. O PUT do rascunho valida tipo, versão e props, verifica permissões e exige `baseVersionId`; a interface usa autosave e `@dnd-kit`; `modules/templates` oferece CRUD protegido e cópia de rascunho para modelo. Seeds criam modelos genéricos de páginas para advocacia, saúde e institucional. Nenhuma migration foi necessária. Para aplicar permissões/modelos em uma instalação existente, rode `npm run seed`.

Contrato de seção custom: exportar `type`, `label`, `schemaVersion`, `propsSchema`, `defaultProps`, `fields`, `clientCanHide` e `PublicSection`. Todo campo informa `editableByClient`; listas informam `itemSchema`, `min`, `max`, `clientCanAdd`, `clientCanRemove` e `clientCanReorder`. Seção e item de lista recebem UUID estável. Conteúdo legado sem IDs é normalizado de modo determinístico durante a leitura, sem regravar versões publicadas. A seção custom `services` substitui a implementação-base desse tipo e mantém conteúdo antigo convertendo `intro` em `subtitle`, adicionando ícone, IDs e `imageId` nulo.

Para reduzir o trabalho de transformar layouts em seções, `packages/shared/src/sections/define-section.tsx` gera schema Zod, defaults e descritores a partir de slots, e `SectionImage` resolve mídia com `srcset` e lazy loading. `services` usa esse helper sem casos especiais no editor ou no SSR. O passo a passo e o template estão em `docs/CRIAR-SECAO.md`.

Permissões de rascunho: clientes não podem adicionar, remover ou reordenar seções; só podem mudar visibilidade quando `clientCanHide` for verdadeiro. Alterações de itens exigem `items.manage` e as flags correspondentes da lista. O servidor compara itens por ID, audita rejeições e aplica min/max também ao master. `syncMediaUsages` percorre as propriedades aninhadas, incluindo imagens em listas. O seed remove concessões antigas de `sections.manage` e registra `items.manage` para aparecer na tela de usuários.

Implementação da Etapa 7: `packages/shared/theme.ts` define tokens, schema Zod e `themeToCssVars`; `modules/theme` salva rascunho, publica, restaura padrão e deixa o master definir grupos liberados ao cliente. Assets registram uso de mídia. O preview do painel e a página inicial aplicam as variáveis do tema publicado. O seed registra `theme_client_groups` vazio por padrão; rode `npm run seed` em instalações existentes.

Implementação da Etapa 8: `modules/public` entrega site e páginas pela API pública; só consulta `pages.status='published'` e `published_version_id`. `public-ssr.ts` integra Vite SSR ao Express em desenvolvimento e carrega o bundle SSR compilado em produção; `/preview/:token` renderiza rascunho somente com token assinado válido. O HTML inicial inclui título, descrição, CSS vars e dados para hidratação. O mesmo Express serve assets e o painel; em desenvolvimento o Vite do painel segue disponível em 5173 e o SSR/API em 3001.

Verificação da Etapa 8: `npm run typecheck -w apps/api`, `npm run typecheck -w apps/web` e `npm run build` passaram. Verificação manual no MySQL criou registros temporários: página publicada retornou HTTP 200 com o conteúdo já no HTML; rascunho retornou 404 sem conteúdo; os registros foram removidos. O bundle de produção SSR, a rota pública e o asset JS responderam no servidor compilado. A nota Lighthouse ainda não foi medida.

Verificação da Etapa 4: typecheck da API e da web e `npm run build` passam. Aceites manuais passaram: arquivo falso rejeitado (400), arquivo acima do limite (413), exclusão de imagem em uso bloqueada (409), exclusão sem uso remove imagem e miniatura, substituição preserva o ID e remove os arquivos antigos, e usuário sem `media.upload` recebe 403. Os registros e arquivos temporários do teste foram removidos.

Verificação da Etapa 5: typecheck da API e da web e `npm run build` passam. Aceites manuais passaram: slug reservado (400) e duplicado (409); publicar preserva o rascunho e salvar novo rascunho não altera a versão publicada; definir página inicial desmarca a anterior; usuário sem `pages.publish` salva rascunho mas recebe 403 ao publicar; exclusão limpa usos de mídia. Preview assinado expira em 15 minutos, cópia inicia como rascunho independente, e SEO exige `seo.edit` e `media.select` para associar imagem. As contas e registros temporários foram removidos.

## Decisões a tomar antes de começar

| # | Decisão | Recomendação | Afeta |
|---|---|---|---|
| D1 | Pacote `packages/shared` (schemas Zod das seções, tipos, gerador de CSS vars) | ✅ Criado na Etapa 5; registry concluído na Etapa 6 e `themeToCssVars` na Etapa 7 | 5, 6, 7, 8 |
| D2 | Renderização do site público | ✅ SSR com Vite SSR dentro do mesmo processo Node da API | 8, 9 |
| D3 | Header e rodapé: por página ou globais? | Globais, guardados em `site_settings` (`layout`) | 6, 8 |
| D4 | Drag-and-drop do editor | `@dnd-kit` (acessível, sem dependência externa em runtime) | 6 |
| D5 | Fontes | Lista curta de fontes do sistema + opção de fonte self-hosted (sem Google Fonts, por LGPD e independência) | 7 |
| D6 | Envio de e-mail | `nodemailer` com SMTP configurável por `.env`; opcional | 9 |

---

## Etapa 4. Biblioteca de imagens (≈ 1,5 semana)

**Objetivo:** upload seguro, organização, uso rastreado, seletor reutilizável.

**Back-end (`modules/media`)**
- Deps: `multer` (memória), `file-type` (magic bytes), `sharp`.
- `POST /api/media` upload: valida MIME real (jpeg, png, webp, gif, svg só se sanitizado, ou bloquear svg na v1), limite `MAX_UPLOAD_MB`, nome `uuid.ext`, reprocessa com sharp (remove EXIF, gera WebP e miniatura 400px), grava em `STORAGE_DIR`, registra width/height em `media`.
- `GET /api/media` (busca `q`, `category_id`, paginação), `GET /api/media/:id`, `PATCH /api/media/:id` (alt, categoria).
- `POST /api/media/:id/replace`: troca o arquivo mantendo o mesmo `id` (as páginas que usam não quebram).
- `DELETE /api/media/:id`: **409** se existir em `media_usages`.
- `GET /api/media/:id/usages`: onde a imagem é usada.
- CRUD de `media_categories`.
- Servir arquivos: rota estática só para `STORAGE_DIR`, com `X-Content-Type-Options: nosniff`, sem listar diretório, sem executar nada.
- Util `syncMediaUsages(entityType, entityId, mediaIds[])` (usado nas etapas 5 a 7).

**Permissões:** `media.view`, `media.select`, `media.upload`, `media.delete`.

**Front:** tela Biblioteca (grade, busca, categorias, arrastar para enviar, detalhes com "usada em"), e componente `MediaPicker` (modal) reutilizado por todo campo de imagem.

**Aceite**
- `.php` renomeado para `.jpg` é rejeitado; arquivo acima do limite retorna 413.
- Excluir imagem em uso retorna 409; sem uso, exclui arquivo e miniatura do disco.
- Substituir imagem mantém o id e atualiza o arquivo.
- Cliente sem `media.upload` recebe 403 no upload.

**Prompt para o Codex**
> Leia AGENTS.md e docs/ROADMAP.md. Implemente a Etapa 4 (biblioteca de imagens) em `apps/api/src/modules/media` e `apps/web/src/admin/pages/Media.tsx` + `MediaPicker`. Siga os endpoints e critérios de aceite do roadmap. Não altere a migration 001. Rode typecheck e teste manualmente os critérios.

---

## Etapa 5. Gerenciamento de páginas (≈ 1,5 semana)

**Objetivo:** CRUD de páginas com rascunho x publicado, SEO por página e preview.

**Back-end (`modules/pages`)**
- `GET/POST /api/pages`, `PATCH /api/pages/:id` (título, slug, SEO), `DELETE`, `POST /:id/duplicate`.
- `GET/PUT /api/pages/:id/draft`: conteúdo `{ sections: [...] }` validado por schema (na Etapa 5 aceita seções genéricas; a Etapa 6 endurece por tipo). Cada PUT cria `page_versions` kind `draft`.
- `POST /:id/publish` (cria versão `published`, atualiza `published_version_id`, `status`), `POST /:id/unpublish`, `POST /:id/set-home` (transação: só uma home).
- `POST /:id/preview-token` (token HMAC com expiração de 15 min); `GET /api/preview/:token` devolve o rascunho.
- Slug: único, minúsculo, sem acentos, **reservados** (`admin`, `api`, `uploads`, `sitemap.xml`, `robots.txt`).
- Ao salvar/publicar: `syncMediaUsages` com as imagens do conteúdo e do SEO.
- Auditoria de tudo (`audit()`).

**Permissões:** `pages.view/create/edit/delete/publish`, `seo.edit`.

**Front:** lista (filtro por status, busca, ações rápidas), formulário de criar (em branco ou de modelo, quando existirem), tela de configurações da página (slug, SEO), botão Visualizar.

**Aceite**
- Slug duplicado ou reservado retorna 409/400.
- Publicar não altera o rascunho; editar rascunho não altera o publicado.
- Definir home desmarca a anterior.
- Cliente sem `pages.publish` salva rascunho mas não publica (403).
- Excluir página remove usos de mídia associados.

**Prompt**
> Implemente a Etapa 5 (páginas) conforme docs/ROADMAP.md. Crie `modules/pages` na API e as telas Pages/PageSettings no painel. Rascunho e publicado vivem em `page_versions`. Use transações para publish e set-home. Reaproveite `syncMediaUsages`.

---

## Etapa 6. Editor de seções e modelos — ✅ implementada (4 seções de referência)

**Objetivo:** editor por componentes reutilizáveis, extensível sem reescrever o editor.

**Registry de seções (`packages/shared/sections/*`)** — um arquivo por seção exportando:
`type`, `label`, `schemaVersion`, `propsSchema` (Zod), `defaultProps`, `fields` (descritor para gerar o formulário: texto, textarea, imagem, link, botão, cor, lista repetível, toggle) e `editableByClient` (quais campos o cliente pode mexer).
Componentes iniciais: header, hero, about, services, specialties, team, differentials, gallery, testimonials, reviews, faq, cta, contact, footer. Header e footer são globais (D3).

**Editor (front)**
- Painel de seções: adicionar (catálogo), remover, duplicar, reordenar (D4), ocultar.
- Formulário lateral gerado a partir de `fields`; campos de imagem usam `MediaPicker`.
- Preview ao vivo reutilizando os mesmos componentes públicos num iframe/área isolada.
- Autosave do rascunho com debounce e controle de concorrência (enviar `baseVersionId`; se mudou, avisar).

**Back-end:** o PUT do rascunho passa a validar cada seção pelo `propsSchema` do seu tipo e `schemaVersion`; seção desconhecida ou props inválidos retornam 400 com o caminho do erro. Sanitizar HTML de campos de texto rico (`sanitize-html`).

**Modelos (`modules/templates`, master)**
- CRUD de `templates` (página e seção); "salvar página como modelo"; criar página a partir de modelo.
- Seeds de modelos por segmento: advocacia (Início, Sobre, Áreas de atuação, Equipe, Contato), saúde (Início, Sobre, Especialidades, Profissionais, Estrutura, Contato), institucional (Início, Sobre, Serviços, Diferenciais, Portfólio, Contato). Texto genérico, sem nome de cliente.

**Aceite**
- Adicionar um 15º tipo de seção = criar um arquivo no registry e registrar; nenhum arquivo do editor muda.
- Cliente só vê/edita os campos marcados `editableByClient`, e o back-end rejeita alteração dos demais.
- Props inválidos são rejeitados na API, não só na tela.
- Criar página de modelo gera conteúdo editável independente do modelo.

**Prompt**
> Implemente a Etapa 6. Primeiro crie `packages/shared` com o registry de seções (Zod + descritor de campos) e só depois o editor. Implemente 4 seções (hero, about, services, contact) completas como referência e deixe as demais para eu validar o padrão antes de replicar.

*(Dica: peça ao Codex para fechar o padrão em 4 seções antes das 14. Reduz retrabalho.)*

---

## Etapa 7. Personalização de tema — ✅ implementada

**Objetivo:** aparência por variáveis CSS, com rascunho, preview e publicação.

- `GET/PUT /api/theme/draft`, `POST /api/theme/publish` (tabela `theme_settings`, linhas `draft` e `published`), `POST /api/theme/reset`.
- Validação Zod dos tokens (cores em hex, tamanhos com limites, fonte da lista permitida).
- Util compartilhado `themeToCssVars(tokens)` gera `--color-primary`, `--font-heading`, `--radius-md`, `--shadow-md`, `--space-section` etc.
- Logotipo e favicon via `MediaPicker` (registrar em `media_usages` tipo `theme`).
- Cliente edita só os grupos liberados pelo master (guardar em `site_settings.theme_client_groups`).
- Front: tela Aparência com seletores de cor, tipografia, botões, bordas, sombras, espaçamento; preview ao vivo; aviso de contraste baixo (WCAG).
- Tailwind do site público usa as variáveis (`bg-[var(--color-primary)]` ou classes mapeadas no config).

**Aceite:** trocar a cor primária no rascunho muda só o preview; publicar muda o site; resetar volta ao padrão; cliente sem grupo liberado recebe 403 ao tentar alterá-lo.

**Prompt**
> Implemente a Etapa 7 (tema). Tokens em `theme_settings`, util `themeToCssVars` em packages/shared, tela Aparência com preview ao vivo. Fontes apenas da lista do sistema, sem Google Fonts.

---

## Etapa 8. Site público dinâmico — SSR implementado (Lighthouse pendente)

**Objetivo:** servir as páginas publicadas, com HTML já renderizado para SEO.

- SSR (D2): entrada `entry-server.tsx` renderiza a árvore de seções; o Express responde o HTML completo, depois o React hidrata.
- `GET /api/public/site` (tema publicado, header/footer, configurações comerciais) e `GET /api/public/pages/:slug` (só `published`; rascunho nunca vaza).
- Rotas públicas: `/` (página home), `/:slug`, 404 amigável.
- Variáveis CSS do tema injetadas no `<head>` do HTML (sem flash).
- Cache: ETag/`Cache-Control` curto, invalidado ao publicar.
- Imagens com `width/height`, `loading="lazy"` e `srcset` com as miniaturas.
- Preview autenticado por token (da Etapa 5) renderiza o rascunho.

**Aceite:** `curl` da URL pública já mostra o texto da página no HTML; página em rascunho retorna 404; publicar reflete em segundos; Lighthouse acima de 90 em SEO e acessibilidade na página de exemplo.

**Prompt**
> Implemente a Etapa 8 com Vite SSR integrado ao Express (um único processo). O site público só lê dados publicados. Injete as variáveis CSS do tema no head e garanta que `curl` retorne o conteúdo da página no HTML.

---

## Etapa 9. SEO, formulários e configurações (≈ 2 semanas)

**SEO**
- Meta tags por página no SSR: title, description, canonical, Open Graph, imagem de compartilhamento, `noindex`.
- `GET /sitemap.xml` (só páginas publicadas e indexáveis) e `GET /robots.txt` (usa `SITE_URL`).
- JSON-LD por segmento (`LegalService`, `MedicalBusiness`/`Physician`, `Organization`) a partir das configurações comerciais.
- Tela SEO no painel (visão geral das páginas com title/description faltando).

**Formulários**
- `POST /api/public/forms/:id/submit`: campos dinâmicos validados por Zod gerado de `form_definitions.fields`, honeypot, rate limit por IP, checkbox de consentimento LGPD obrigatório.
- Salva em `form_submissions` (IP só em hash); e-mail ao destinatário via SMTP (D6), com falha de e-mail não perdendo a mensagem.
- Caixa de entrada no painel (`forms.view`), com exportação e exclusão.
- Preparar botão/link de WhatsApp (`https://wa.me/...`) vindo das configurações.

**Configurações**
- Informações comerciais (`settings.business`: nome, telefones, endereço, horários, redes) e parâmetros técnicos (`settings.technical`, só master: SMTP, retenção de mensagens, limites).

**Aceite:** sitemap lista só publicadas; página `noindex` fora do sitemap; envio sem consentimento falha; spam por honeypot é descartado em silêncio; e-mail fora do ar ainda grava a mensagem.

**Prompt**
> Implemente a Etapa 9: SEO no SSR, sitemap/robots, JSON-LD, formulários públicos com honeypot, rate limit e consentimento LGPD, caixa de entrada no painel e telas de configurações. E-mail via nodemailer opcional.

---

## Etapa 10. Segurança, testes e hospedagem — implementação concluída; validação CI/alvo pendente

- **Segurança:** CSP via Helmet ajustada a SSR/HMR, auditoria de escrita, validação estrita e payload de 1 MB; endpoint autenticado de troca de senha encerra outras sessões; TTL validado e revogação mantidos.
- **Testes:** Vitest + Supertest na API para validação de login, permissão, CSRF e consentimento; CI roda testes, typechecks, build e verificação limpa.
- **Backup:** `scripts/backup.sh` inclui dump consistente MySQL e uploads, retenção configurável, credenciais temporárias protegidas e instrução de cron/restauração em `docs/OPERACAO.md`.
- **LGPD:** expurgo em lotes via `npm run purge:submissions`, prazo configurável, consentimento persistido e modelo de política em `docs/OPERACAO.md`.
- **Operação:** PM2, exemplo Nginx HTTPS, healthcheck com conexão ao banco e logs estruturados Pino em JSON.
- **Duplicação limpa:** `npm run verify:clean` confere arquivos de ambiente, uploads e padrões de credenciais em arquivos versionados, permitindo `.env.example` e `site-import/`.

**Aceite:** localmente, build, typechecks, 9 testes, `npm audit` (0 vulnerabilidades) e `verify:clean` passaram. O CI foi configurado para migrar MySQL 8 descartável e testar backup/restauração em outro schema vazio; falta executar o workflow e repetir o ensaio no ambiente de implantação antes do go-live.

**Prompt**
> Implemente a Etapa 10 conforme docs/ROADMAP.md. Comece por uma auditoria: liste toda rota de escrita e confirme auth, permissão e validação; reporte as lacunas antes de corrigir.

---

## Riscos que atravessam as etapas
- **Schema das seções muda** com o tempo: sempre incrementar `schemaVersion` e escrever migração de conteúdo.
- **SSR + hidratação** geram diferenças difíceis de depurar: manter componentes públicos puros (sem `window` no render).
- **Concorrência de edição** entre master e cliente: usar `baseVersionId` no autosave.
- **Escopo do editor** cresce fácil: nada de construtor livre na v1.
- **Atualizar instalações antigas:** migrations idempotentes e documentadas.

## Registro de andamento — Etapa 9 (2026-11-20)

A Etapa 8 segue com o Lighthouse pulado a pedido do usuário; nenhuma nota foi atribuída. A Etapa 9 foi implementada sem nova migration, pois as tabelas necessárias já existem. Foram adicionados SEO no SSR, sitemap e robots, JSON-LD por segmento, gestão de configurações, construtor master de formulários, formulário público com consentimento obrigatório, honeypot, limite por IP e hash de IP, além da caixa de entrada com exportação CSV e exclusão protegida. As definições de formulário são master-only; leitura da caixa usa `forms.view`. O envio SMTP opcional ainda não foi ativado; mensagens são salvas no banco.

Verificações: typecheck da API e da web, seed, build completo e aceitação manual passaram. A falha anterior ao carregar o config Vite foi resolvida importando a configuração como módulo e usando a API programática do Vite com `configFile:false`. Aceites: consentimento obrigatório (400), honeypot silencioso sem salvar (200), envio válido salvo (201), rotas privadas (401), sitemap/robots e dados temporários removidos.

## Complemento — registry custom e permissões de lista (2026-11-20)

O build agora gera `packages/shared/dist/custom-registry.vite.js` com Vite antes da API, do SSR, do cliente e do seed. O glob descobre arquivos de `packages/shared/src/sections/custom/`; a seção `services` é a implementação de referência com título, subtítulo, lista de ícone/título/descrição e imagem opcional. Nenhum componente do editor ou SSR precisa ser alterado ao adicionar outro arquivo custom.

O teste isolado do normalizador confirmou IDs determinísticos para seções e itens antigos de `services`/`about`, preservação de texto e visibilidade e nenhuma mutação do conteúdo de origem.

Aceites executados contra API e MySQL temporários:

| Caso | Resultado |
|---|---|
| (a) cliente com `items.manage` adiciona e remove serviço | passou: HTTP 200 nas duas gravações |
| (b) cliente sem `items.manage` altera a lista estruturalmente | passou: HTTP 403 |
| (c) cliente altera campo travado | passou: HTTP 403 |
| (d) cliente adiciona, remove ou reordena seções | passou: HTTP 403 em cada tentativa |
| (e) master altera campos e estrutura | passou: HTTP 200 |
| (f) SSR, visibilidade, SEO/JSON-LD e entry cliente | SSR passou; seção invisível omitida e entry `main.tsx` entregue. O teste headless do navegador não concluiu, então warnings de hidratação não foram verificados em navegador nesta sessão. |
| (g) imagem em item da lista não pode ser excluída | passou: HTTP 409 |
| (h) `max=12` para master | passou: HTTP 400 para 13 itens |

As seções custom passaram a incluir campos rich text. O PUT e o importador aplicam o normalizador compartilhado, que remove markup e conteúdo ativo antes de persistir; a renderização segue como texto escapado pelo React, sem HTML cru. JSON-LD e metas SEO foram conferidos no HTML SSR. Os dados temporários dos testes foram removidos.

## Complemento — importação local de sites

A instalação pode importar páginas e imagens pela CLI `npm run import:site -- --dir site-import/<nome> [--dry-run] [--publish]` ou pelo painel master, usando um pacote JSON portátil com manifesto e assets em Base64. O painel permite baixar o modelo Vasconcelos, validar/visualizar o pacote e importar sem acesso ao terminal. O manifesto é validado com Zod; cada props passa pelo schema da seção no registry; imagens são resolvidas somente em slots declarados como imagem e enviadas ao serviço compartilhado de mídia. SHA-256 deduplica os assets. Páginas são atualizadas por slug, com rascunho idempotente; a publicação requer a flag global e `publish: true` no manifesto. As gravações usam transação e limpam os arquivos gerados no rollback. A pasta `site-import/` pode ser versionada e é permitida pelo `verify:clean`.

Referência operacional e exemplo: `docs/IMPORTAR-SITE.md`.

## Privacidade e rastreamento (módulo adicional)

Implementado em `apps/api/src/modules/tracking`, desligado por padrão e master-only (`modules.manage`). As categorias analytics e marketing têm consentimentos separados; o SSR não injeta scripts de rastreamento. As rotas de direitos do titular exigem `forms.view` + `privacy.manage`, registram auditoria em exportação/exclusão e operam sobre mensagens por e-mail. O job diário compartilha a rotina de `npm run purge:submissions` para remover mensagens, logs de consentimento e auditoria vencidos. `/privacidade` e `/cookies` são modelos preenchidos com as configurações locais, identificados como pendentes de revisão jurídica. A migration `004_privacy_tracking.sql` e o seed precisam ser aplicados em cada instalação antes da validação funcional.

## Registro de andamento — preparação para hospedagem Node compartilhada (2026-12-02)

Foram adicionados comandos de produção que executam JavaScript compilado, cópia das migrations SQL no build, automações opcionais de migration/bootstrap, configuração `PORT`/`HOST`, validação de `STORAGE_DIR` e `npm run smoke:prod`. Os itens estão detalhados em `docs/DEPLOY-HOSPEDAGEM.md`. Os commits desta entrega são separados por item. Typecheck API/web, build, 18 testes e verify:clean passaram. O smoke test foi exercitado com respostas simuladas; sua execução contra o domínio real depende da URL e das credenciais da instalação de destino.

## Registro de andamento — corrigir CI e validar build de produção (2026-12-09)

O workspace da API agora executa `pretest`, que compila `@cms/shared` e gera o registry Vite antes do Vitest; `npm test` passa em checkout sem depender de build prévio. O workflow usa `actions/checkout@v7` e `actions/setup-node@v7`, com runtime das actions atualizado para Node 24 enquanto a matriz da aplicação continua em Node 20. Foi adicionado `npm run preview:prod` para compilar e iniciar o SSR/assets reais sob `NODE_ENV=production`. Testes: 18 passaram; o build terminou. A inicialização de preview local falhou na autenticação do MySQL configurado no `.env`; para validar as rotas em produção local, configure credenciais de uma base descartável/local. Não imprimir nem versionar esse `.env`.

## Revisão do fluxo dev/prod e entrada Hostinger (2026-12-09)

O comando raiz `npm start` agora usa o `server.js` raiz, que carrega `apps/api/dist/server.js`; a documentação esclarece que o build deixa o template HTML em `apps/web/dist/index.html` e que o site precisa ser encaminhado à aplicação Node/Passenger, sem apontar o Apache para `public_html` como se fosse um site estático. Verificações: `npm test` (18 testes), typecheck da API e web, build e `verify:clean` passaram; Vite de desenvolvimento respondeu HTTP 200 em `localhost:5173`. Após o MySQL local ficar disponível, o servidor compilado com `NODE_ENV=development` e o `npm start` com `NODE_ENV=production` responderam HTTP 200 em `/api/health`, `/`, `/sitemap.xml` e `/robots.txt`; a Home retornou HTML SSR com CSS. O modo `npm run dev:api` com watcher ainda não pôde ser exercitado neste runner: Node 22.18.0 falha em `os.userInfo()` dentro do `tsx` (`uv_os_get_passwd ENOMEM`) antes do código da aplicação; repetir o comando no terminal de desenvolvimento com Node 20.

## Correção do acesso master e importação pelo painel (2026-12-10)

O perfil master agora recebe as permissões do catálogo do código, mesmo que a instalação ainda não tenha executado o seed; clientes continuam recebendo somente permissões atribuídas. Isso evita o painel master mostrar apenas Dashboard quando `BOOTSTRAP_MASTER` criou o usuário, mas o seed de permissões ficou pendente. A tela **Importar projeto** é exclusiva ao master e baixa um pacote JSON editável do exemplo Vasconcelos (manifesto + assets Base64); o usuário pode validá-lo em dry-run antes de importar. A importação reaproveita o serviço transacional do CLI, registra auditoria e mantém as páginas como rascunho por padrão. Endpoints `/api/site-import/template`, `/preview` e `POST /` exigem `site.import` (master-only), sessão e CSRF para escrita. Testes de controle de acesso e traversal do pacote foram adicionados.


## Animacao de entrada nas secoes publicas (2026-12-10)

O helper `Reveal` usa `IntersectionObserver` com variantes `fade-up`, `fade` e `stagger`, disparo unico, `threshold` e `rootMargin` configuraveis. Foi aplicado a titulos, cards e listas nas secoes custom de advocacia. O HTML SSR e a primeira renderizacao hidratada mantem o conteudo visivel; o painel nao ativa o provider; `prefers-reduced-motion` desliga deslocamento e transicao. Duracao e easing usam `--motion-duration` e `--motion-easing`. Testes SSR verificam conteudo visivel antes da hidratacao e ausencia do efeito fora do provider.

Correcao: o provider publico agora e exportado pelo mesmo bundle do registry que contem as secoes custom. Isso garante que o provider e os componentes `Reveal` compartilhem uma unica instancia de contexto tanto no HMR do Vite quanto no bundle SSR.

A hero da advocacia usa as duas imagens como fundo integral do banner: horizontal (1900 × 750) em telas médias e grandes e vertical (750 × 1900) no mobile. O texto se sobrepõe à área limpa da arte, sem faixa sólida separada ou gradiente. Conteúdo anterior é normalizado para a nova versão sem perder a imagem horizontal.

Correção do CI do Dependabot: o teste de restauração cria/remove o banco com identificador gerado sem crases interpretadas pelo Bash; os grupos automáticos do Dependabot ficam restritos a updates minor/patch para isolar migrações major; o ícone do Instagram da seção de rodapé é SVG local e não depende de export de terceiro.
