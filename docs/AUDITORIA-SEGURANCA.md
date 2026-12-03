# Auditoria de segurança — somente leitura

**Auditoria original:** 1 de dezembro de 2026 — somente leitura.  
**Atualização:** 2 de dezembro de 2026 — itens de preparação para deploy foram implementados após autorização explícita; demais achados seguem pendentes.  
**Escopo:** `apps/api`, `apps/web`, `packages/shared`, `site-import`, configuração de deploy, scripts e documentação.

## Resumo executivo

Não confirmei falha crítica ou alta nas rotas administrativas. Permanecem achados médios no dashboard, auditoria de leitura/exportação, retenção de IP/sessões, integridade do consentimento e backup sem criptografia. O bind do Node, antes listado como risco médio, agora usa loopback por padrão em produção e permite configuração por `HOST`; a exposição final ainda depende do provedor e do firewall. As dependências foram atualizadas para `mysql2` 3.26.1 e `express-rate-limit` 8.7.5, e `npm audit` retornou zero vulnerabilidades nos três workspaces em 2 de dezembro de 2026. A aplicação também verifica `@@sql_mode` e recusa `NO_BACKSLASH_ESCAPES` em produção.

A enumeração completa abaixo cobre todas as rotas Express encontradas nos módulos, API operacional, arquivos públicos e SSR. `CSRF global` significa `attachSession` + `csrfProtection` montados em `/api` (exceto `/api/health`, que é GET); o middleware exige token para escrita se a requisição tiver sessão. Em requisições anônimas ele deliberadamente passa adiante, ficando a proteção dos endpoints públicos dependente do formato JSON, SameSite e rate limit.

## 1. Inventário de rotas

### API

| Método e caminho | Autenticação / permissão | Validação Zod | CSRF | `audit()` |
|---|---|---|---|---|
| `GET /api/health` | Pública | Nenhuma entrada | N/A (GET; antes do middleware global) | Não |
| `POST /api/auth/login` | Pública; rate limit 20/15 min | `loginSchema` estrito | Global para sessão existente | Sucesso e falha de usuário existente; e-mail desconhecido não gera evento de auditoria |
| `GET /api/auth/me` | `requireAuth` | Sem entrada | N/A | Não |
| `POST /api/auth/logout` | `requireAuth`, somente a própria sessão | Sem body | Global | Sim |
| `POST /api/auth/password` | `requireAuth`, somente a própria conta | Schema estrito de senha atual/nova | Global | Sim |
| `GET /api/users/permissions` | Router exige `requireAuth` + `users.manage` (master-only) | Sem entrada | N/A | Não |
| `GET /api/users` | Router exige `requireAuth` + `users.manage` | Sem entrada | N/A | Não |
| `POST /api/users` | Router exige `requireAuth` + `users.manage` | `createSchema` estrito | Global | Sim |
| `PATCH /api/users/:id` | Router exige `requireAuth` + `users.manage` | ID positivo e `updateSchema` estrito | Global | Sim; senha mascarada |
| `GET /api/dashboard` | `requireAuth`; sem permissão adicional | Sem entrada | N/A | Não |
| `GET /api/media/categories` | Router `requireAuth` + `media.view` **ou** `media.select` | Sem entrada | N/A | Não |
| `POST /api/media/categories` | Router `requireAuth` + `media.upload` | `categorySchema` estrito | Global | Sim |
| `PATCH /api/media/categories/:id` | Router `requireAuth` + `media.upload` | ID positivo + `categorySchema` | Global | Sim |
| `DELETE /api/media/categories/:id` | Router `requireAuth` + `media.upload` | ID positivo | Global | Sim |
| `GET /api/media` | Router `requireAuth` + `media.view` **ou** `media.select` | Query de busca/categoria/paginação | N/A | Não |
| `POST /api/media` | Router `requireAuth` + `media.upload` | Multer com 1 arquivo/limite; campos Zod estritos; magic bytes | Global | Sim |
| `GET /api/media/:id/usages` | Router `requireAuth` + `media.view` | ID positivo | N/A | Não |
| `GET /api/media/:id` | Router `requireAuth` + `media.view` **ou** `media.select` | ID positivo | N/A | Não |
| `PATCH /api/media/:id` | Router `requireAuth` + `media.upload` | ID positivo + `metadataSchema` estrito | Global | Sim |
| `POST /api/media/:id/replace` | Router `requireAuth` + `media.upload` | ID positivo; arquivo limitado e validado por magic bytes | Global | Sim |
| `DELETE /api/media/:id` | Router `requireAuth` + `media.delete` | ID positivo | Global | Sim |
| `GET /api/pages` | Router exige `requireAuth` + `pages.view` | Query `listSchema` | N/A | Não |
| `POST /api/pages` | Router exige `requireAuth` + `pages.create` | `createSchema` estrito | Global | Sim |
| `GET /api/pages/:id/draft` | Router exige `requireAuth` + `pages.view` | ID positivo | N/A | Não |
| `PUT /api/pages/:id/draft` | Router exige `requireAuth` + `pages.edit`; imagens também exigem `media.select` | ID e `{baseVersionId, content}` estritos, `pageDraftSchema` | Global | Sim; rejeições de permissão também auditadas |
| `PATCH /api/pages/:id` | Router exige `requireAuth`; `pages.edit` para título/slug; `seo.edit` para SEO; mudar imagem SEO também requer `media.select` | ID + `updateSchema` estrito | Global | Sim |
| `POST /api/pages/:id/duplicate` | Router exige `requireAuth` + `pages.create`; reuso de imagens requer `media.select` | ID positivo | Global | Sim |
| `POST /api/pages/:id/publish` | Router exige `requireAuth` + `pages.publish` | ID positivo; sem body | Global | Sim |
| `POST /api/pages/:id/unpublish` | Router exige `requireAuth` + `pages.publish` | ID positivo; sem body | Global | Sim |
| `POST /api/pages/:id/set-home` | Router exige `requireAuth` + `pages.publish` | ID positivo; sem body | Global | Sim |
| `POST /api/pages/:id/preview-token` | Router exige `requireAuth` + `pages.view` | ID positivo | Global | Sim |
| `DELETE /api/pages/:id` | Router exige `requireAuth` + `pages.delete` | ID positivo | Global | Sim |
| `GET /api/preview/:token` | Token HMAC bearer, 15 min; sem sessão obrigatória | Token validado e assinado; payload Zod | N/A | Criação do token auditada na rota de emissão |
| `GET /api/templates/available` | Router exige `requireAuth` + `pages.create` | Segmento enum | N/A | Não |
| `GET /api/templates` | Router exige `requireAuth` + `templates.manage` | Sem entrada | N/A | Não |
| `POST /api/templates` | Router exige `requireAuth` + `templates.manage` | Schema estrito + schema de conteúdo da seção/página | Global | Sim |
| `PATCH /api/templates/:id` | Router exige `requireAuth` + `templates.manage` | ID + body estrito; conteúdo validado | Global | Sim |
| `DELETE /api/templates/:id` | Router exige `requireAuth` + `templates.manage` | ID positivo | Global | Sim |
| `POST /api/templates/from-page/:id` | Router exige `requireAuth` + `templates.manage` | ID + body estrito | Global | Sim |
| `GET /api/theme/draft` | `theme.edit` (middleware exige login) | Sem entrada | N/A | Não |
| `GET /api/theme/public` | Pública | Nenhuma entrada | N/A | Não |
| `PUT /api/theme/draft` | `theme.edit` | Body estrito + `themeSchema` | Global | Sim |
| `POST /api/theme/publish` | `theme.edit` | Sem body | Global | Sim |
| `POST /api/theme/reset` | `theme.edit` | Sem body | Global | Sim |
| `GET /api/theme/client-groups` | `requireMaster` | Sem entrada | N/A | Não |
| `PUT /api/theme/client-groups` | `requireMaster` | Lista `themeClientGroupsSchema`; objeto externo não é estrito, mas só lê `groups` | Global | Sim |
| `GET /api/public/site` | Pública | Nenhuma entrada | N/A | Não |
| `GET /api/public/home` | Pública; somente versão publicada | Nenhuma entrada | N/A | Não |
| `GET /api/public/pages/:slug` | Pública; somente versão publicada | `slugSchema` | N/A | Não |
| `GET /api/public/forms/:id` | Pública; retorna definição pública do formulário | ID positivo | N/A | Não |
| `POST /api/public/forms/:id/submit` | Pública; rate limit 5/15 min por IP; honeypot | Body estrito, ID e schema gerado pelos campos do formulário | Global quando autenticado; anônimo passa | Não (mensagem não é ação administrativa) |
| `GET /api/forms/inbox` | `forms.view` | Query estrita de paginação/formulário | N/A | Não |
| `GET /api/forms/inbox/export.csv` | `forms.view` | Sem entrada | N/A | **Não** |
| `GET /api/forms/inbox/subject?email=...` | `forms.view` + `privacy.manage` | E-mail válido | N/A | **Não** |
| `GET /api/forms/inbox/subject/export.json?email=...` | `forms.view` + `privacy.manage` | E-mail válido | N/A | Sim; somente hash do e-mail e contagem |
| `DELETE /api/forms/inbox/subject?email=...` | `forms.view` + `privacy.manage` | E-mail válido | Global | Sim; hash do e-mail e contagem |
| `DELETE /api/forms/inbox/:id` | `forms.manage` | ID positivo | Global | Sim |
| `GET /api/forms/definitions` | `forms.manage` | Sem entrada | N/A | Não |
| `POST /api/forms/definitions` | `forms.manage` | `definitionInput` estrito | Global | Sim |
| `PATCH /api/forms/definitions/:id` | `forms.manage` | ID + schema parcial estrito/não vazio | Global | Sim |
| `DELETE /api/forms/definitions/:id` | `forms.manage` | ID positivo | Global | Sim |
| `GET /api/seo/pages` | `seo.edit` | Sem entrada | N/A | Não |
| `GET /api/settings/business` | `settings.business` | Sem entrada | N/A | Não |
| `PUT /api/settings/business` | `settings.business` | `businessSchema` + `socialSchema`, estritos | Global | Sim |
| `GET /api/settings/privacy` | `settings.business` | Sem entrada | N/A | Não |
| `PUT /api/settings/privacy` | `settings.business` | `privacySchema` estrito | Global | Sim |
| `GET /api/settings/technical` | `settings.technical` + `requireMaster` | Sem entrada | N/A | Não |
| `PUT /api/settings/technical` | `settings.technical` + `requireMaster` | `technicalSchema` estrito | Global | Sim |
| `GET /api/tracking/settings` | `modules.manage` + `requireMaster` | Sem entrada | N/A | Não |
| `PUT /api/tracking/settings` | `modules.manage` + `requireMaster` | IDs e flags validados por schema estrito | Global | Sim |
| `GET /api/public/tracking/consent` | Pública | Cookie assinado; sem entrada de usuário | N/A | Log não; apenas leitura |
| `POST /api/public/tracking/consent` | Pública; rate limit 12/h | Body estrito `{analytics, marketing}` | Global quando autenticado; anônimo passa | Log anônimo separado em `cookie_consent_logs` |

### HTTP público, assets e SSR

| Método e caminho | Proteção / validação | CSRF | Auditoria |
|---|---|---|---|
| `GET /uploads/:filename` | Regex UUID + extensões geradas; `sendFile` sob `STORAGE_DIR` | N/A | Não |
| `GET /sitemap.xml` | Pública; consulta páginas publicadas e indexáveis; XML escapado | N/A | Não |
| `GET /robots.txt` | Pública; conteúdo baseado em `SITE_URL` | N/A | Não |
| `GET /admin`, `GET /admin/*` | Entrega shell; `AdminLayout` redireciona usuário sem sessão ao login. API segue protegida | N/A | Não |
| `GET /preview/:token` | SSR com token HMAC assinado/expirável; bearer | N/A | Token emitido auditado na API |
| `GET /privacidade`, `GET /cookies` | Páginas legais públicas geradas das configurações | N/A | Não |
| `GET /`, `GET /:slug` | SSR somente da versão publicada; slug consultado por igualdade no banco | N/A | Não |

**Observação sobre Zod:** rotas sem Zod acima não recebem body/query do usuário, ou validam o caminho com regex/validador dedicado. Escritas de logout/publicação/reset não têm payload de entrada. O middleware global limita JSON a 1 MiB. Os endpoints de envio de formulário e consentimento são intencionalmente públicos; não são rotas privadas sem autenticação.

## 2. Roteiro dos 14 ataques

| # | Vetor | Veredito | Evidência e observação |
|---:|---|---|---|
| 1 | Acesso direto a endpoint administrativo sem login | **OK** | `requirePermission` devolve 401 sem sessão; `users`, `pages`, `media` e `templates` ainda aplicam `requireAuth` no router. `apps/api/src/middleware/auth.ts:47-66`; `pages.routes.ts:16`; `users.routes.ts:12`; `media.routes.ts:15`; `templates.routes.ts:12`. |
| 2 | Abrir URL de tela administrativa sem login ou sem permissão | **OK com ressalva de UI** | `/admin` serve o shell e `AdminLayout` redireciona se não houver usuário (`public-ssr.ts:68-69`, `AdminLayout.tsx:27-30`). As rotas React filhas não têm guard por permissão; a tela pode montar para cliente autenticado, mas chamadas protegidas retornam 403. A autorização real permanece no back-end. |
| 3 | Trocar IDs de página, mídia, usuário ou mensagem | **OK no modelo de instalação única** | IDs são validados; páginas usam `pages.*`, mídia `media.*`, usuários `users.manage`, mensagens `forms.*`/direitos. Não há isolamento por proprietário porque cada instalação tem um único conjunto de clientes e não é multi-tenant. Evidências: `pages.routes.ts:125-181,212-253,298-388`; `media.routes.ts:14-15,43-169`; `users.routes.ts:12,66-89`; `forms.routes.ts:64-80`. |
| 4 | Buscar rascunho pelo site público ou preview sem token | **OK** | Serviço público junta `published_version_id` e `kind='published'` (`public.service.ts:60-78`). Preview valida assinatura HMAC e expiração de 15 min (`pages.service.ts:143-177`) antes de buscar a versão draft (`public-ssr.ts:82-84`). O token é bearer e pode ser reutilizado até expirar. |
| 5 | Extrair segredo do código, bundle ou `site-import` | **OK na varredura executada** | `.env` é ignorado por Git (`.gitignore:4`); `git log --all --full-history -- .env` não retornou commits; padrões de chaves privadas/AWS/tokens e atribuições de credencial não tiveram correspondência em código, `site-import` ou `apps/web/dist`. `.env.example` contém placeholders. Não li o conteúdo do `.env` local. |
| 6 | Mass assignment (`role`, `is_active`, IDs de outros usuários) | **OK** | Schemas de usuário são estritos e não aceitam `role`/ID em body; criação fixa `role='client_admin'`. `users.routes.ts:20-31,53-64,66-89`. Os demais bodies administrativos também usam schemas Zod com campos explícitos. Não encontrei rota que copie `req.body` inteiro para SQL. |
| 7 | Alterar campo travado, estrutura/ordem/quantidade de seções ou lista sem permissão | **OK** | O PUT exige permissão, compara a sequência de IDs das seções e conteúdo anterior, valida flags/`items.manage`, valida `propsSchema`, audita rejeições e executa tudo em transação. `pages.routes.ts:58-122,181-210`. |
| 8 | Spam/repetição/formulário e honeypot | **OK com limite operacional** | Envio público tem 5 tentativas/15 min/IP, honeypot, consentimento literal, campos gerados do schema e payload global de 1 MiB (`forms.routes.ts:21-42`; `app.ts:57,59`). Rate limit é em memória por processo e pode ser contornado com rotação de IPs ou reinício; é mitigação, não prevenção completa de spam distribuído. |
| 9 | SQL injection, enumeração e bloqueio no login | **OK para SQLi; lacuna baixa para enumeração** | Login usa `?`, Argon2id, comparação dummy para e-mail inexistente, limite 20/15 min e bloqueio após 5 falhas (`auth.routes.ts:16-19,23-24,32-55`). Mensagem para senha errada/desconhecido é uniforme, mas conta já bloqueada responde 429 “Conta temporariamente bloqueada”, distinguindo conta existente/bloqueada. |
| 10 | Fixação/revogação de sessão e troca de senha | **OK com ressalva de retenção** | Token aleatório de 32 bytes; banco recebe HMAC/hash; cookie `HttpOnly`, `SameSite=Lax`, `Secure` em produção; logout remove a sessão. Senha/desativação em administração revoga todas; troca própria revoga as outras e conserva a sessão atual (`auth.routes.ts:24-29,56-68,75-95`; `users.routes.ts:87`). Sessões vencidas só são apagadas no próximo login bem-sucedido. |
| 11 | Roubo de cookie/CSRF em escrita | **OK** | `attachSession` calcula HMAC do token, CSRF exige `X-CSRF-Token` em toda escrita autenticada; token comparado em tempo constante. `app.ts:66-80`; `auth.ts:27-44,91-101`. As escritas anônimas públicas são exceção intencional e recebem validação/rate limit. |
| 12 | XSS em rich text, nomes/títulos, metas, JSON-LD ou hidratação SSR | **OK na leitura do código** | Não encontrei `dangerouslySetInnerHTML`/sink `innerHTML`. Rich text é despojado de marcação em `normalizePageRichText` e renderizado como texto; React escapa texto. SSR escapa atributos/texto e `safeJson` troca `<`, U+2028/U+2029 antes de JSON-LD e `data-public` (`pages.service.ts:24-44`; `public-ssr.ts:16-19,34-45,77`). |
| 13 | Upload de arquivo executável, SVG, path traversal ou exclusão em uso | **OK com limite de recursos** | Aceita somente JPEG/PNG/WebP/GIF por magic bytes, limite de upload, `sharp`/pixel limit, nomes UUID WebP, armazenamento configurável e fora do webroot por padrão; SVG não aceito. `/uploads` exige UUID/extensão e `nosniff`; exclusão verifica `media_usages` transacionalmente (409). `media.service.ts:12-15,25-63,66-87,103-145`; `media.routes.ts:16-23,159-171`; `app.ts:84-90`. Limite de 40 MP merece monitoramento de memória em hospedagem pequena. |
| 14 | Instruções maliciosas em manifest/conteúdo importado executarem código | **Não se aplica ao executor; conteúdo continua não confiável** | `import:site` lê JSON e arquivos locais, valida Zod/registry/assets e grava no banco; não usa `eval`, shell, `exec`, import dinâmico derivado do manifest ou execução de scripts. Caminhos são restringidos por `realpath`/`assets` (`import-site.ts:1-11,28-44,120-132`). Texto importado deve continuar tratado como dado caso seja futuramente fornecido a um LLM. |

## 3. Achados e complementos

Tabela em ordem de severidade; linhas `OK`/não aplicável ficam no roteiro acima. Severidade é o impacto potencial no contexto de uma instalação independente, sem presumir exposição de rede que não foi inspecionada.

| Item | Severidade | Evidência | Risco | Correção sugerida (não aplicada) |
|---|---|---|---|---|
| Bind do servidor Node | **Resolvido no código; host a confirmar** | `apps/api/src/config/server-binding.ts` escolhe `127.0.0.1` por padrão em produção; `PORT` tem prioridade sobre `API_PORT` e `HOST` permite configuração explícita. `apps/api/src/server.ts` usa ambos os valores. | O bind padrão evita exposição direta; uma configuração explícita de `HOST=0.0.0.0` ainda depende do firewall/proxy do provedor. | No go-live, confirmar a interface exigida pela hospedagem e restringir as portas no painel/firewall. |
| Dashboard sem autorização por capacidade | **Média** | `apps/api/src/modules/dashboard/dashboard.routes.ts:9-28`: só `requireAuth`; sempre consulta totais e 5 páginas recentes (título, slug, estado), inclusive rascunhos. | Cliente autenticado sem `pages.view` consegue descobrir metadados de páginas. | Exigir `pages.view` para os dados de páginas, ou condicionar cada bloco à permissão. |
| Leitura/exportação de mensagens sem auditoria | **Média** | `apps/api/src/modules/forms/forms.routes.ts:44-60` lista mensagens e exporta CSV sem `audit()`; `:64-65` pesquisa por e-mail sem audit. Export JSON e exclusão têm audit (`:67-75`). | Acesso a PII por usuário autorizado não deixa trilha; não é possível atribuir leitura/CSV a uma conta em investigação. | Auditar leitura/exportação com contagens e identificador pseudonimizado; não gravar e-mail ou conteúdo integral. |
| Consentimento de formulário provado pelo cliente | **Média** | `forms.routes.ts:33,40`: servidor aceita `consentText` fornecido pelo browser e grava seu SHA-256, além de `consent=true`. | Requisição direta pode inventar qualquer texto e produzir hash válido; hash comprova integridade do texto recebido, não que a versão foi exibida/aceita pela instalação. | Versão/texto sob autoridade do servidor (ou token assinado de versão) e associação ao formulário/configuração publicada. |
| IP pessoal em auditoria e sessões sem expurgo próprio | **Média** | `apps/api/src/lib/audit.ts:5-15` grava `req.ip` em claro; `auth.routes.ts:56-64` grava IP e user-agent em sessão. `privacy-retention.ts` expurga mensagens, consentimentos e audit logs, mas não a tabela `sessions`; limpeza de sessões expiradas só ocorre durante login bem-sucedido (`auth.routes.ts:58`). | A tabela de sessões pode reter IP/user-agent expirados indefinidamente se não houver novos logins; audit log também contém identificador de rede até sua retenção. | Excluir sessões expiradas em job/limpeza periódica e documentar prazo; reduzir/anomizar IP de auditoria se não houver finalidade de segurança definida. |
| Backup local sem criptografia | **Média** | `scripts/backup.sh:24-36` gera `database.sql` + uploads em `.tar.gz` no diretório `backups`; aplica `umask 077`/`chmod 700`, mas não cifra. `docs/OPERACAO.md:11-13` recomenda cópia externa criptografada. | Cópia local/roubo de disco dá acesso a banco e imagens; permissões de arquivo não protegem contra comprometimento do host/conta. | Criptografar no destino com gestão de chave separada, inclusive cópia local se ela permanecer no host; ensaiar restauração. |
| Auditoria é best-effort | **Média** | `apps/api/src/lib/audit.ts:5-17` captura falha de INSERT, só escreve erro no logger e retorna normalmente; handlers respondem sucesso depois. | Ação privilegiada pode ser confirmada sem trilha persistida se a tabela/banco de auditoria falhar. | Tornar auditoria transacional para operações críticas ou falhar a ação quando auditoria obrigatória não puder ser persistida. |
| Enumeração de contas bloqueadas | **Baixa** | `apps/api/src/modules/auth/auth.routes.ts:45-46` retorna 429 específico para conta bloqueada; usuário desconhecido e senha incorreta recebem 401 uniforme (`:48-54`). | Atacante pode confirmar e-mails existentes que estão bloqueados. | Resposta externa uniforme; manter distinção só em logs/telemetria protegida. |
| Sem limitador específico de troca de senha | **Baixa** | `auth.routes.ts:82-95` valida senha atual e executa Argon2; aplica-se apenas limite geral de 300 req/min em `app.ts:59`, não um rate limit menor para esse endpoint. | Um cliente com sessão válida pode realizar muitas tentativas online de senha atual por minuto. | Rate limit por usuário/IP e registro de falhas sem registrar valores de senha. |
| `masterOnly` não é revalidado por papel em todos os handlers | **Baixa** | `GRANTABLE_KEYS` filtra permissões master-only (`lib/permissions.ts:22-31`) e a API de usuários impede concedê-las; porém `usersRouter` e handlers de `templates.manage`/`forms.manage` usam somente `requirePermission` (`users.routes.ts:12`; `templates.routes.ts:25-41`; `forms.routes.ts:78-98`). O seed remove apenas `sections.manage` de clientes (`db/seed.ts:14`). | Uma concessão antiga/manual indevida de chave master-only em `user_permissions` seria aceita por esses handlers, embora não possa ser criada pela UI/API normal. | Aplicar `requireMaster` também às rotas efetivamente master-only e limpar no seed todas as chaves `MASTER_ONLY_KEYS` de usuários cliente. |
| Privilégio/bind do MySQL não verificável no repositório | **Baixa / operacional** | `apps/api/src/db/pool.ts:4-14` conecta com `DB_USER`; `.env.example:8-11` usa `127.0.0.1`. Não há script de `GRANT`/criação de usuário restrito nem configuração `bind-address` versionada. `docs/OPERACAO.md` checklist recomenda privilégio mínimo; Nginx não encaminha porta MySQL. | Configuração real pode usar `root`, rede ampla ou porta exposta apesar dos exemplos; o código não permite concluir. | No go-live, verificar grants efetivos (`SHOW GRANTS`), bind/firewall 3306 e negar acesso externo; documentar comandos de instalação segura. |

### Dependências (`npm audit`)

Na auditoria original, as consultas falharam por indisponibilidade do endpoint. Em 2 de dezembro de 2026, após atualizar `mysql2` para 3.26.1 e `express-rate-limit` para 8.7.5, executei `npm audit -w apps/api`, `npm audit -w apps/web` e `npm audit -w packages/shared`; cada workspace retornou `found 0 vulnerabilities`. O `esbuild` não foi alterado.

### Cabeçalhos, CSP e CORS

- Helmet é aplicado por request; `default-src`, `object-src 'none'`, `frame-ancestors 'none'`, `script-src-attr 'none'` estão ativos. `unsafe-inline` para script só no desenvolvimento; estilos inline são permitidos para tema/SSR. Domínios Google/Meta entram apenas se módulo e ID correspondentes estão ativos (`apps/api/src/app.ts:35-45`).
- `X-Content-Type-Options: nosniff` no handler de upload público (`app.ts:84-90`). Helmet também fornece outros cabeçalhos padrão.
- Não encontrei middleware/pacote CORS nem `Access-Control-Allow-Origin` na API. O browser usa mesma origem/proxy Vite; não há allowlist cross-origin. Confirmar isso caso o painel/site seja separado em outro domínio.
- CSP ainda permite `'unsafe-inline'` para `style-src`; nonce/hash poderia reduzir a política, mas não registrei como lacuna explorável nesta leitura.

### Logs, erros e SQL

- Pino serializa método/caminho (sem query string) e redige `Cookie`/`Authorization` (`apps/api/src/app.ts:46-56`; `lib/logger.ts:4-10`). Não encontrei logging de body nem senha. Erros inesperados são genéricos em produção e detalhados somente fora de produção (`middleware/error.ts:8-20`).
- `audit()` armazena IP em claro; ver achado acima. Falhas do INSERT são absorvidas.
- Não encontrei concatenação de dado controlado pelo usuário em SQL. Fragmentos dinâmicos estão limitados a predicados fixos (`pages.routes.ts:132-139`), nomes de colunas construídos a partir de chaves Zod allowlisted (`pages.routes.ts:218-240`, `media.routes.ts:130-135`, `forms.routes.ts:91-94`) e placeholders `?`. Pool desativa `multipleStatements` (`db/pool.ts:13`).

### Git, arquivos e importador

- `.env` local existe, está em `.gitignore`, não foi lido e não aparece em `git log --all --full-history -- .env`. `git status` estava limpo no início da auditoria.
- Não encontrei arquivo `.env`, upload de `storage/uploads`, chave privada ou arquivo versionado acima de 5 MiB. Há arquivos de imagem de conteúdo em `site-import/`; são assets importáveis esperados e menores que o limiar medido. O diretório local `storage/uploads` contém arquivos ignorados pelo Git.
- Busca de padrões de segredos em código, bundle `apps/web/dist` e `site-import` não encontrou correspondência. A conclusão é limitada aos padrões varridos, não substitui secret scanning do provedor Git.
- `import:site` valida manifest e imagens, restringe assets por `realpath`, usa registry/schema e serviços existentes; não executa comandos, scripts, HTML ou imports especificados pelo manifest (`apps/api/src/scripts/import-site.ts:1-44,120-132`). Prompt injection só passa a ser risco se conteúdo importado for futuramente enviado a um agente como instrução.

### Backup e retenção

- A retenção de mensagens, consentimentos e auditoria roda no startup e diariamente (`apps/api/src/lib/privacy-retention.ts:14-37`); `npm run purge:submissions` compartilha essa rotina (`apps/api/src/scripts/purge-submissions.ts`). A limpeza de sessões expiradas não participa dessa rotina, conforme achado.
- Backup inclui banco e arquivos e aplica retenção local. A restauração é documentada em banco descartável; não validei a restauração durante esta auditoria somente leitura. Veja `docs/OPERACAO.md`.

## 4. Plano de correção em ordem

### Atualização após preparação para deploy (2 de dezembro de 2026)

- Dependências mínimas solicitadas foram atualizadas: `express-rate-limit` 8.7.5 e `mysql2` 3.26.1. A migração para rate-limit v8 conserva a opção `limit`; o comportamento IPv6 agora agrupa a sub-rede `/56`. Testes de rota confirmam os limites de login, formulário e consentimento; os três audits retornaram zero vulnerabilidades. `esbuild` permaneceu inalterado.
- O startup executa `SELECT @@sql_mode` e recusa iniciar em produção com `NO_BACKSLASH_ESCAPES`.
- O build copia SQL para `dist`; comandos de produção executam JavaScript compilado. `AUTO_MIGRATE` e `BOOTSTRAP_MASTER` são falsos por padrão; migrations automáticas usam `GET_LOCK` e o bootstrap só cria master quando não existe um.
- A API usa `PORT` com fallback para `API_PORT`; `HOST` padrão em produção é loopback. Em produção, `STORAGE_DIR` é criado se necessário e validado como diretório gravável; caminho interno ao app gera aviso.
- O smoke test foi exercitado com respostas simuladas e rejeita HTTP. Ainda precisa ser executado no domínio real com uma conta de teste da hospedagem.
- Guia criado: `docs/DEPLOY-HOSPEDAGEM.md`. A instalação `NODE_ENV=production npm install --include=dev && npm run build` passou neste ambiente.
- Verificação final: typecheck da API e da web, build, 18 testes e `verify:clean` passaram. O smoke remoto permanece pendente até haver domínio e credenciais de teste do host.

1. **Parcialmente resolvido:** o listener Node agora usa loopback por padrão em produção. No host, confirmar bind/firewall e verificar MySQL em loopback e usuário com grants mínimos.
2. Fechar o vazamento de metadados do dashboard com `pages.view` (ou filtros por bloco/permissão).
3. Revalidar por papel as permissões `masterOnly` também nas rotas e remover concessões antigas no seed.
4. Auditar consultas e CSV de mensagens sem incluir PII; tornar persistência da auditoria confiável em ações críticas.
5. Tornar o texto/versão de consentimento de formulário verificável pelo servidor.
6. Incluir sessões expiradas no job de retenção e definir prazo explícito para IP/user-agent de sessão e IP de auditoria.
7. Criptografar backups em repouso no servidor/destino e ensaiar restore.
8. Uniformizar resposta de conta bloqueada e limitar tentativas em troca de senha.
9. **Concluído nesta atualização:** `npm audit` dos três workspaces retornou zero vulnerabilidades após atualização das dependências.
10. Confirmar os itens operacionais não verificáveis no host: `SHOW GRANTS`, bind/firewall de MySQL, portas expostas, permissões de backups e restauração.

**Estado:** os itens explicitamente autorizados para preparação de hospedagem foram corrigidos e commitados em alterações separadas. Os achados ainda pendentes acima não foram modificados; itens dependentes do ambiente devem ser confirmados no host de destino.
