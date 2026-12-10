# Deploy em hospedagem Node compartilhada

Este roteiro considera uma instalação independente do CMS, com MySQL próprio e um processo Node persistente. A hospedagem precisa oferecer Node.js 20, npm workspaces, processo de longa duração, HTTPS e armazenamento persistente gravável. O domínio deve encaminhar as requisições para a porta informada pela plataforma.

## 1. Crie o banco e o usuário

No painel da hospedagem, crie um banco MySQL 8 (ou MariaDB compatível) com charset `utf8mb4` e um usuário exclusivo para esta instalação. Conceda acesso somente a esse banco, com os privilégios necessários para migrations e uso da aplicação (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `CREATE`, `ALTER`, `INDEX` e `REFERENCES`). O privilégio `REFERENCES` é obrigatório para criar as chaves estrangeiras da migration `001`; sem ele, a migration falha no primeiro `FOREIGN KEY` e deixa o banco incompleto. Não use `root` nem exponha a porta MySQL à internet. Anote host, porta, nome do banco, usuário e senha.

Confirme com o suporte da hospedagem que `sql_mode` não contém `NO_BACKSLASH_ESCAPES`. A API consulta `@@sql_mode` na inicialização e recusa iniciar em produção se esse modo estiver ativo.

## 2. Prepare arquivos e diretórios

Envie o repositório por Git ou um arquivo de release. Não inclua `.env`, `node_modules`, uploads, backups ou arquivos de dados do cliente no ZIP. Extraia o app em uma pasta de release sob sua conta, por exemplo `/home/usuario/apps/site-cliente`.

Crie um diretório persistente fora da pasta do app para imagens e miniaturas, por exemplo `/home/usuario/cms-data/uploads`. Garanta que o usuário do processo Node possa gravar nele. Configure esse caminho absoluto como `STORAGE_DIR`; o startup verifica a pasta e avisa se ela ficar dentro da pasta do app.

## 3. Configure o ambiente

Cadastre as variáveis no painel Node da hospedagem ou em um `.env` na raiz do app, fora do Git e com permissões restritas:

```dotenv
NODE_ENV=production
SITE_URL=https://www.seudominio.com.br
DB_HOST=localhost
DB_PORT=3306
DB_NAME=usuario_banco
DB_USER=usuario_mysql
DB_PASSWORD=alterar
SESSION_SECRET=alterar
STORAGE_DIR=/home/usuario/cms-data/uploads
LOG_LEVEL=info
```

Substitua os dois valores de exemplo: `DB_PASSWORD` pela senha real do usuário MySQL e `SESSION_SECRET` por um valor aleatório gerado criptograficamente com pelo menos 32 caracteres. Se a hospedagem definir `PORT`, a aplicação usa esse valor; caso contrário usa `API_PORT` (padrão `3001`). `HOST` pode ser configurado e, em produção, assume `127.0.0.1`. Use `HOST=0.0.0.0` somente quando o painel da hospedagem exigir que o processo aceite conexões pela interface de rede. Não coloque segredos em argumentos de comandos.

## 4. Instale e compile

Na raiz que contém o `package-lock.json`, use Node.js 20 e mantenha as dependências de desenvolvimento até terminar a compilação:

```sh
NODE_ENV=production npm ci --include=dev
npm run build
```

O build compila API, painel e SSR, gera o registry de seções e copia os arquivos SQL para `apps/api/dist/db/migrations`. `--include=dev` é necessário porque TypeScript, Vite e o gerador do registry são ferramentas de build.

## 5. Inicialize o banco e a conta master

Com o `.env` configurado e após o build, execute na raiz do projeto:

```sh
npm run migrate:prod
npm run seed:prod
npm run install:master:prod
```

Defina `MASTER_NAME`, `MASTER_EMAIL` e `MASTER_PASSWORD` no ambiente antes de criar a conta. Use uma senha forte e exclusiva. Depois da criação, remova `MASTER_PASSWORD` do painel de variáveis ou do `.env`.

Se `npm run migrate:prod` falhar com `REFERENCES command denied`, conceda o privilégio `REFERENCES` ao usuário do banco e tente de novo. As migrations não são idempotentes: se a `001` parou no meio, remova as tabelas parciais (ou recrie o banco, quando ainda não houver dados) antes de repetir. O sintoma de banco incompleto em produção é o log `Falha na limpeza automática de dados vencidos` seguido de `{"error":"Erro interno."}` em todas as páginas.

Se não houver terminal no servidor, a alternativa opcional é definir `AUTO_MIGRATE=true` e/ou `BOOTSTRAP_MASTER=true` no painel. `AUTO_MIGRATE` aplica migrations pendentes na inicialização usando `GET_LOCK` para serializar instâncias. `BOOTSTRAP_MASTER` só cria a conta quando ainda não existe master. Ambos são `false` por padrão. Essas flags não executam o seed: rode `npm run seed:prod` de uma estação administrativa com acesso ao banco ou use a ferramenta de comando único oferecida pela hospedagem. Após a primeira inicialização, desative `AUTO_MIGRATE` e remova `BOOTSTRAP_MASTER`, `MASTER_NAME`, `MASTER_EMAIL` e `MASTER_PASSWORD`; os avisos aparecem no log. Não mantenha o bootstrap habilitado depois da instalação.

## 6. Configure o processo Node

Configure a raiz da aplicação como a pasta do projeto, onde ficam `package.json`, `server.js`, `apps/` e `package-lock.json`. Depois de instalar e compilar, use `npm start`. O arquivo raiz `server.js` carrega `apps/api/dist/server.js`, que inicia a API e o SSR.

Na Hostinger/hPanel, selecione uma aplicação Node.js, configure o arquivo de inicialização como `server.js` e mantenha a raiz da aplicação na pasta do projeto. Se o painel aceitar um comando npm, use `npm start`. O painel deve manter o processo ativo e encaminhar o domínio HTTPS para a porta `PORT` que ele fornecer. Para aplicações Node com backend, a Hostinger mantém o build fora de `public_html` e cria o `.htaccess` de roteamento nessa pasta; não substitua esse arquivo gerado pelo painel. Consulte [a estrutura de arquivos de aplicações Node da Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/).

O build gera o template em `apps/web/dist/index.html`; ele não copia um `index.html` para a raiz do repositório nem para `public_html`. Isso é intencional: o Express usa esse template para renderizar o site e também serve os assets compilados. A regra `RewriteRule . /index.html [L]` do trecho enviado é fallback de SPA estática: reescreve caminhos inexistentes para um `index.html` público. Ela não inicia o processo Node, não encaminha requisições para `server.js` e pode impedir o SSR de decidir qual página publicada responder. Não configure `apps/web/dist` como raiz pública do Apache nem substitua a regra de encaminhamento da Hostinger por esse fallback. Hospedagem que oferece somente Apache estático não executa este CMS, pois não inicia o SSR nem a API Node.

O comando alternativo `npm run start -w apps/api` executa diretamente `apps/api/dist/server.js`. Se a hospedagem não fornecer proxy local e exigir escuta pública, defina `HOST=0.0.0.0` e restrinja o acesso pela configuração de rede do provedor.

## Teste local em modo production

Para testar o mesmo SSR e os assets compilados usados na hospedagem, use uma base e diretório de uploads de teste (nunca a base nem os uploads do site em produção). Na raiz do projeto, execute:

```powershell
$env:NODE_ENV='production'
$env:HOST='127.0.0.1'
$env:PORT='3002'
npm run preview:prod
```

`preview:prod` compila API, painel e SSR, depois inicia `apps/api/dist/server.js` com `NODE_ENV=production`. Em outro terminal, verifique:

```powershell
curl.exe -i http://127.0.0.1:3002/api/health
curl.exe -i http://127.0.0.1:3002/
curl.exe -i http://127.0.0.1:3002/sitemap.xml
curl.exe -i http://127.0.0.1:3002/robots.txt
```

Health, Home, sitemap e robots devem responder `200`; a Home deve retornar HTML SSR e os cabeçalhos de segurança. O terminal do servidor deve mostrar que está ouvindo em `127.0.0.1:3002`. Encerre com `Ctrl+C`. Em Linux, a forma equivalente é `NODE_ENV=production HOST=127.0.0.1 PORT=3002 npm run preview:prod`.

## 7. Rode o smoke test

Crie ou escolha uma conta de teste válida e defina temporariamente `SMOKE_LOGIN_EMAIL` e `SMOKE_LOGIN_PASSWORD` no terminal de deploy. Execute:

```sh
npm run smoke:prod -- --url https://www.seudominio.com.br
```

O smoke test consulta `/api/health`, `/`, `/sitemap.xml` e `/robots.txt`; verifica 404 para `/.env`, `/package.json`, `/apps/api/src/server.ts` e traversal em `/uploads`; confere CSP, `nosniff` e o cookie `sid` com `Secure` após login. Ele exige HTTPS e não imprime as credenciais. Remova as variáveis do terminal ao terminar e não use a senha como argumento de linha de comando.

## Checklist de segurança

- [ ] `.env` e credenciais ficam apenas no painel seguro ou no servidor; nunca em Git, ZIP compartilhado, WhatsApp ou ticket.
- [ ] `MASTER_PASSWORD` foi removida depois da criação do master; `BOOTSTRAP_MASTER` está desligado.
- [ ] `AUTO_MIGRATE` está desligado após a aplicação das migrations, salvo uma necessidade operacional temporária.
- [ ] `STORAGE_DIR` é absoluto, persistente, gravável e fica fora da pasta de release.
- [ ] O usuário MySQL é exclusivo, tem acesso somente ao banco do site e não é `root`; a porta do banco não está exposta publicamente.
- [ ] `SITE_URL` usa HTTPS, `SESSION_SECRET` é aleatório e `HOST`/firewall permitem apenas os acessos esperados.
- [ ] Smoke test passou; conta de teste e variáveis `SMOKE_LOGIN_*` foram removidas/desativadas.
- [ ] Backup fica fora do diretório público, tem acesso restrito e cópia protegida em outro destino; a restauração foi ensaiada em banco descartável.
- [ ] A política de privacidade foi revisada, a retenção foi configurada e os logs têm monitoramento.

Para backup, expurgo de mensagens, restore e proxy reverso, consulte [OPERACAO.md](OPERACAO.md). Para configurar as variáveis iniciais e desenvolver localmente, consulte [INSTALACAO.md](INSTALACAO.md).
