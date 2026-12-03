# Operação, backup e entrega

## Comandos compilados para produção

Depois de `npm run build`, use `npm run migrate:prod`, `npm run seed:prod` e `npm run install:master:prod`. Esses comandos executam os arquivos JavaScript em `apps/api/dist`; não dependem do `tsx`. O build também copia os arquivos `.sql` para `apps/api/dist/db/migrations`, que é o diretório lido pelo migrador compilado. Configure `.env` antes de executar os comandos.

O servidor usa `PORT` se fornecido pela hospedagem e, caso contrário, `API_PORT`. `HOST` pode ser configurado; o padrão é `127.0.0.1` em produção e `0.0.0.0` fora dela. Configure `HOST=0.0.0.0` somente quando a plataforma precisar acessar diretamente o processo Node.

Em produção, o startup cria `STORAGE_DIR` se necessário, testa a gravação e falha com mensagem clara se o usuário do Node não puder gravar. Configure o caminho absoluto em diretório persistente fora da pasta de releases, por exemplo `/home/usuario/cms-data/uploads`; o log avisa se ele estiver dentro do aplicativo.

Para hospedagens sem terminal, `AUTO_MIGRATE=true` aplica migrations pendentes na inicialização e usa `GET_LOCK` para serializar instâncias. `BOOTSTRAP_MASTER=true` cria a conta indicada no `.env` somente quando ainda não existe master. Ambos começam desligados; desative `AUTO_MIGRATE` após as migrations e remova `BOOTSTRAP_MASTER`, `MASTER_NAME`, `MASTER_EMAIL` e `MASTER_PASSWORD` depois do primeiro início, conforme os avisos do log.

## Instalação das dependências em produção

Mantenha as dependências de desenvolvimento durante o build: Vite, TypeScript e as ferramentas de registry são necessárias para compilar. Em hospedagem Linux com o `package-lock.json` enviado, use `npm ci --include=dev` e depois `npm run build`, com `NODE_ENV=production` definido no ambiente da hospedagem. Se precisar instalar via npm em vez de usar o lockfile, `NODE_ENV=production npm install --include=dev && npm run build` também foi verificado.

## Smoke test após o deploy

Defina `SMOKE_LOGIN_EMAIL` e `SMOKE_LOGIN_PASSWORD` para uma conta de teste válida e execute `npm run smoke:prod -- --url https://dominio`. O comando requer HTTPS e verifica os endpoints públicos, caminhos privados, headers de segurança e cookie `sid` com `Secure`; ele não imprime as credenciais. Prefira uma conta própria de smoke test e não use uma senha no argumento do comando.

## Backup

Em Linux, configure no ambiente do serviço `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e, opcionalmente, `BACKUP_DIR`, `UPLOADS_DIR` e `BACKUP_RETENTION_DAYS` (padrão: 30 dias). Execute:

```sh
chmod +x scripts/backup.sh
./scripts/backup.sh
```

O arquivo `backups/site-<UTC>.tar.gz` contém `database.sql` e `storage/uploads/`. O diretório de backups tem permissão restrita; mantenha outra cópia criptografada fora do servidor. Exemplo diário às 02:30:

```cron
30 2 * * * cd /srv/cms && set -a && . ./.env && set +a && ./scripts/backup.sh >> /var/log/cms-backup.log 2>&1
```

## Testar restauração em banco vazio

Faça este ensaio em uma instância MySQL descartável, nunca sobre o banco ativo. Substitua o arquivo e as credenciais:

```sh
mkdir -p /tmp/cms-restore
tar -xzf backups/site-<UTC>.tar.gz -C /tmp/cms-restore
mysql -h 127.0.0.1 -u root -p -e 'CREATE DATABASE cms_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
mysql -h 127.0.0.1 -u root -p cms_restore < /tmp/cms-restore/database.sql
mkdir -p /tmp/cms-restore/uploads
tar -xzf backups/site-<UTC>.tar.gz -C /tmp/cms-restore uploads
```

Compare `SHOW TABLES` e `SELECT COUNT(*) FROM media` no banco restaurado com o original. Confirme que cada `stored_name` existe em `uploads/`. Em produção, sirva `STORAGE_DIR` fora do webroot e restrinja acesso aos backups.

## Expurgo LGPD

O período é configurado pelo master em **Configurações → Retenção de mensagens** (30 a 3650 dias; padrão 365). Configure um cron diário:

```cron
15 3 * * * cd /srv/cms && npm run purge:submissions >> /var/log/cms-retention.log 2>&1
```

O comando remove mensagens em lotes, registra somente quantas foram removidas e não apaga definições de formulário nem dados de páginas.

## PM2 e Nginx

Compile o projeto, configure `.env` (`NODE_ENV=production`, `SITE_URL` HTTPS, segredo aleatório e banco dedicado), então execute `pm2 start ecosystem.config.cjs` e `pm2 save`. Use [deploy/nginx-site.conf.example](../deploy/nginx-site.conf.example) com certificados TLS válidos. Atualize `server_name` e caminhos dos certificados; o exemplo encaminha IP/protocolo para os logs e para os redirects seguros.

`GET /api/health` verifica a conexão com MySQL e responde 200 apenas quando ela está disponível. Pino gera logs JSON por requisição; defina `LOG_LEVEL` conforme o ambiente. Cookies de sessão usam `Secure` em produção; a CSP usa scripts da própria origem e admite estilos inline porque tema/SSR entregam variáveis CSS no HTML. Não coloque fontes ou scripts de terceiros sem revisar a política.

## Modelo de privacidade e retenção

Texto base, para revisão jurídica antes da publicação:

> Usaremos os dados enviados neste formulário exclusivamente para responder à solicitação e prestar o atendimento pedido. O acesso é limitado às pessoas autorizadas. As mensagens são eliminadas conforme o prazo de retenção configurado pelo responsável pelo site. Para solicitar acesso, correção ou exclusão, utilize os canais de contato publicados neste site. O envio depende do seu consentimento, que fica registrado junto à mensagem.

O formulário registra o consentimento booleano, conteúdo enviado, data e hora e hash do IP (não o IP original). O responsável pela instalação define finalidade, base legal, canal do titular e prazo adequado; este modelo não substitui revisão jurídica.

## Checklist de go-live

- [ ] `.env` exclusivo da instalação, fora do Git; credenciais de banco com privilégio mínimo e segredo de sessão aleatório.
- [ ] `NODE_ENV=production`, `SITE_URL` HTTPS e certificado TLS renovável.
- [ ] `npm ci`, `npm run typecheck -w apps/api`, `npm run typecheck -w apps/web`, `npm run test`, `npm run build`, `npm run verify:clean` e `npm audit` revisados.
- [ ] Migrations e seed executados; master inicial criado e senha de instalação removida do ambiente.
- [ ] Página, login, permissões de cliente, upload, formulário, sitemap, robots e healthcheck verificados.
- [ ] Política de privacidade revisada e publicada; consentimento e prazo de retenção configurados.
- [ ] Backup diário externo configurado e restauração ensaiada em banco vazio; uploads restaurados conferidos.
- [ ] PM2 reinicia após reboot, Nginx força HTTPS, porta Node não é pública e logs/alertas têm responsável.
- [ ] Nenhuma mensagem, usuário, sessão ou imagem de teste permanece no banco de produção.
