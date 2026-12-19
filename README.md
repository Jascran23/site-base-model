# CMS Base — site institucional dinâmico

Projeto-base reutilizável: **uma instalação independente por cliente** (site, painel, banco MySQL, usuários, imagens e tema próprios). Não é SaaS nem multi-tenant.

**Stack:** React + Vite + TypeScript + Tailwind + React Router + Lucide · Node + Express + TypeScript · MySQL.

## Status por etapa
| Etapa | Escopo | Status |
|---|---|---|
| 1 | Arquitetura, estrutura, banco (migrations + seeds) | ✅ pronta e testada |
| 2 | Autenticação e permissões | ✅ pronta e testada |
| 3 | Dashboard administrativo | ✅ base pronta (contagens, recentes, atividades) |
| 4 | Biblioteca de imagens | ✅ pronta e testada |
| 5 | Páginas | ✅ pronta e testada |
| 6 | Editor de seções e modelos | ✅ implementada; seções custom em `packages/shared/src/sections/custom/` |
| 7 | Personalização de tema | ✅ implementada |
| 8 | Site público dinâmico | ✅ SSR implementado; Lighthouse pulado por decisão do usuário |
| 9 | SEO, formulários, configurações | ✅ implementada; typechecks, build e aceitação manual passaram |
| 10 | Segurança, testes e operação | 🟨 preparação para hospedagem compartilhada implementada; CI e smoke test no domínio de destino pendentes |
| Importação de site | ✅ CLI local e painel master; consulte `docs/IMPORTAR-SITE.md` |

## Estrutura
```
apps/api/src
  config/env.ts        variáveis de ambiente validadas (Zod)
  db/                  pool, migrate.ts, seed.ts, migrations/*.sql
  lib/                 permissions.ts (catálogo), password, audit, errors, defaults
  middleware/          auth (sessão, permissões, CSRF), error
  modules/             auth · users · dashboard · media · pages · templates · theme · public · forms · seo · settings
  scripts/create-master.ts
apps/web/src
  admin/               layout, páginas do painel e biblioteca de imagens
  public/              componentes públicos e hidratação SSR
  lib/                 api (fetch + CSRF), auth (contexto)
packages/shared        schemas e tipos compartilhados entre API e web
  src/sections/custom/ seções custom detectadas pelo registry Vite
storage/uploads        arquivos enviados (fora do webroot)
docs/INSTALACAO.md
```

Etapa 6: registry extensível com schemas Zod, editor com autosave concorrente e modelos por segmento. As seções implementadas como referência são hero, sobre, serviços e contato; as demais do roadmap aguardam validação do padrão.

Para criar uma nova seção custom, siga [docs/CRIAR-SECAO.md](docs/CRIAR-SECAO.md). `defineSection()` gera schema, defaults e descritores de campos a partir de `slots`.

Para importar páginas e imagens de um front pronto, o master pode usar **Importar projeto** no painel para baixar/editar/enviar um pacote JSON; o CLI local também continua disponível com `npm run import:site -- --dir site-import/<nome> --dry-run`. A pasta `site-import/` pode ser versionada e suas seções custom devem estar em `packages/shared/src/sections/custom/`. Veja [docs/IMPORTAR-SITE.md](docs/IMPORTAR-SITE.md).

Etapa 7: tema em rascunho/publicado, CSS vars compartilhadas, controles de cores, tipografia, botões, bordas, sombras e espaçamento, preview ao vivo, contraste e logotipo/favicon via biblioteca. O master configura os grupos que cada cliente pode editar.

Etapa 8: o Express serve o site com SSR usando os mesmos componentes React e hidrata no navegador. O processo também serve o painel e os assets compilados; em desenvolvimento, `localhost:3001` entrega SSR e `localhost:5173` mantém HMR do painel.

Em produção, `npm run build` gera `apps/web/dist/index.html`, os assets e o bundle SSR. O servidor Node (`npm start`, arquivo de entrada `server.js`) usa esses artefatos; não é um site estático para apontar diretamente o Apache para `public_html`.

Nas secoes publicas da advocacia, `Reveal` revela titulos, cards e listas durante a rolagem. O painel nao ativa o efeito e a preferencia por movimento reduzido e respeitada. Veja [docs/CRIAR-SECAO.md](docs/CRIAR-SECAO.md).

A hero da advocacia aceita duas imagens da biblioteca como fundo integral do banner: horizontal (1900 × 750) em telas médias e grandes e vertical (750 × 1900) no mobile. O texto fica sobre a área limpa preparada na arte; não há faixa sólida separada nem gradiente sobre as imagens.

## Rodar em desenvolvimento
Veja `docs/INSTALACAO.md`. Resumo: `cp .env.example .env` → editar → `npm install` → `npm run setup` → `npm run dev:api` e `npm run dev:web`.

## Etapa 10 e operação
Rode `npm run test`, `npm run build` e `npm run verify:clean`. `npm test` compila o pacote compartilhado e registry antes dos testes, como no CI. Use `npm run preview:prod` com banco e uploads locais de teste para validar SSR/arquivos compilados com `NODE_ENV=production`. Para expurgar mensagens conforme a retenção configurada pelo master, agende `npm run purge:submissions`. O passo a passo de hospedagem Node compartilhada está em [docs/DEPLOY-HOSPEDAGEM.md](docs/DEPLOY-HOSPEDAGEM.md); backup/restore, cron, PM2, Nginx e checklist de go-live estão em [docs/OPERACAO.md](docs/OPERACAO.md). A restauração real em MySQL vazio e o smoke test no domínio devem ser ensaiados no ambiente de implantação antes de publicar.

## Privacidade e rastreamento

O módulo `tracking` começa desligado e só o master pode ativá-lo. Google Analytics 4 e Meta Pixel usam IDs validados; scripts oficiais só carregam no navegador após consentimento explícito por categoria, e nunca são incluídos no HTML do SSR. As páginas `/privacidade` e `/cookies` são modelos para revisão jurídica. O job diário e `npm run purge:submissions` aplicam a retenção configurada a mensagens, logs de consentimento e auditoria. Solicitações do titular exigem `forms.view` e `privacy.manage`.
