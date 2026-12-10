# AGENTS.md — regras do projeto


Projeto-base de site institucional com CMS próprio. **Uma instalação independente por cliente.** Não é SaaS nem multi-tenant: não implemente nada disso.

## Antes de começar qualquer tarefa
1. Leia `README.md` e `docs/ROADMAP.md`.
2. Trabalhe em **uma etapa por vez**, na ordem do roadmap. Não antecipe etapas futuras.
3. Se algo no roadmap for ambíguo, proponha a decisão em poucas linhas antes de implementar.

## Stack
- Front: React, Vite, TypeScript, Tailwind (v3), React Router, Lucide.
- Back: Node 20, Express, TypeScript (ESM, imports com extensão `.js`), API REST.
- Banco: MySQL 8 via `mysql2` (queries parametrizadas, sempre).
- Validação: Zod.
- Monorepo npm workspaces: `apps/api`, `apps/web` (e `packages/shared` quando criado).

## Comandos
- `npm run setup` migrations + seeds + master (usa `.env`)
- `npm run dev:api` / `npm run dev:web`
- `npm run typecheck -w apps/api` e `-w apps/web`
- `npm run build`
- `npm run test` e `npm run verify:clean`
- `npm run preview:prod` compila e inicia o build real com `NODE_ENV=production`; use uma base e um `STORAGE_DIR` locais de teste.
- `npm run purge:submissions` aplica a retenção configurada às mensagens dos formulários.
- Importar conteúdo local: `npm run import:site -- --dir site-import/<nome> [--dry-run] [--publish]` (consulte `docs/IMPORTAR-SITE.md`).

## Regras de segurança (inegociáveis)
- Toda rota que lê dado privado ou altera algo usa `requireAuth` + `requirePermission(...)` **no back-end**. Esconder botão no front não conta.
- Rotas que alteram dados já passam por `csrfProtection` (header `X-CSRF-Token`). Não desligue.
- Nunca concatene valores em SQL. Use `?`.
- Todo input passa por schema Zod. Falha vira 400 com `fields`.
- Ações relevantes chamam `audit()`.
- Sem credenciais, `.env` ou dados de cliente no repositório. Seeds são genéricos.
- Uploads ficam fora do webroot, validados por magic bytes, com nome gerado.
- Permissões novas entram **só** em `apps/api/src/lib/permissions.ts`; as `masterOnly` nunca são concedidas a clientes.

## Convenções de código
- Um diretório por módulo em `apps/api/src/modules/<nome>` (`<nome>.routes.ts`, e `service`/`repository` quando houver regra de negócio).
- Regra de negócio fora dos componentes React. Componentes só apresentam.
- Dados de página (títulos, textos, imagens) **nunca** fixos no código: vêm do banco.
- Arquivos pequenos e focados; sem código duplicado.
- Mudança de schema = nova migration `NNN_nome.sql` em `apps/api/src/db/migrations`. **Nunca edite migrations já aplicadas.**
- Respostas de erro em português, sem vazar detalhes internos em produção.
- Evite dependências externas em runtime (CDNs, fontes remotas).
- Seções custom ficam em `packages/shared/src/sections/custom/`. Prefira `defineSection()` para gerar `propsSchema`, `defaultProps`, `fields` e `PublicSection` a partir de `slots`; exporte também `type`, `label`, `schemaVersion` e `clientCanHide`. Consulte `docs/CRIAR-SECAO.md`. O registry descobre os módulos com `import.meta.glob`; não use `fs` para enumerar ou ler a pasta.
- Conteúdo de sites para importação local pode ficar versionado em `site-import/<nome>/`; assets de imagem são referenciados como `asset:arquivo` nos slots de imagem. O CLI local e a tela master **Importar projeto** validam com o registry e gravam via os serviços compartilhados de mídia e páginas. A rota da tela exige sessão master e CSRF nas gravações.
- Listas descrevem `itemSchema`, `min`, `max`, `clientCanAdd`, `clientCanRemove` e `clientCanReorder`. Cada seção e item tem ID estável; IDs antigos são normalizados na leitura.
- Clientes não alteram a estrutura das seções. `items.manage` controla mudanças estruturais das listas, sempre respeitando as flags da lista. `editableByClient` é validado no back-end.

## Definição de pronto de uma etapa
- `typecheck` e `build` passam.
- Critérios de aceite da etapa no `docs/ROADMAP.md` verificados manualmente ou por teste.
- `README.md` (tabela de status) e `docs/` atualizados.
- Nenhum segredo ou arquivo de upload no diff.

## Estado atual
Etapas 1 a 9 implementadas; Etapa 10 implementa hardening, suíte automatizada e operação. Antes do typecheck/build da API, gere o registry compilado com `npm run build:section-registry -w apps/api`; os comandos `dev:api`, `dev:web`, `seed` e `build` fazem isso automaticamente. Backup/restauração deve ser ensaiado em banco descartável antes do go-live; veja `docs/OPERACAO.md`.

Para produção, use `migrate:prod`, `seed:prod` e `install:master:prod` após `npm run build`; esse build copia as migrations SQL para `apps/api/dist/db/migrations`. `AUTO_MIGRATE` e `BOOTSTRAP_MASTER` são opcionais e desligados por padrão. O servidor prioriza `PORT`, usa `API_PORT` como fallback e aceita `HOST`; em produção o padrão é `127.0.0.1`. `STORAGE_DIR` precisa ser persistente, absoluto e externo à pasta de release. Consulte `docs/DEPLOY-HOSPEDAGEM.md` e rode `npm run smoke:prod -- --url https://dominio` após configurar credenciais de smoke.

## Privacidade e rastreamento
- O módulo `tracking` começa desligado e só o master pode ativá-lo (`modules.manage`, `masterOnly`). Nunca injete scripts de analytics/marketing no SSR; scripts oficiais só podem carregar após consentimento explícito por categoria. Não envie dados pessoais a rastreadores.
- Solicitações de titular exigem simultaneamente `forms.view` e `privacy.manage`; exportação/exclusão deve chamar `audit()`. A retenção configurada é aplicada pelo job diário e por `npm run purge:submissions`.
- `/privacidade` e `/cookies` são modelos e precisam ser identificados como pendentes de revisão jurídica.
