# Importar um site pronto

Um master pode importar pelo painel (`/admin/importar`) ou usar o CLI local. A tela permite baixar o modelo Vasconcelos como um JSON portátil com manifesto e imagens em Base64, editar esse arquivo fora do CMS, validar sem gravar e depois importar. O backend reutiliza os schemas do registry, o processamento de mídia, as tabelas de versões/usos e a auditoria. A rota do painel exige sessão master, CSRF nas gravações e a permissão `site.import` (`masterOnly`).

O pacote portátil segue este formato:

```json
{
  "format": "cms-site-package",
  "version": 1,
  "manifest": { "pages": [] },
  "assets": [
    { "path": "banner.png", "dataBase64": "iVBORw0KGgo..." }
  ]
}
```

As referências no manifesto continuam como `asset:banner.png`; `assets[].path` não pode conter caminhos absolutos, `..`, barras invertidas ou nomes de arquivo inválidos. O arquivo enviado tem limite de 20 MB, e cada imagem continua sujeita a `MAX_UPLOAD_MB`, magic bytes e reprocessamento. O dry-run mostra as páginas, slugs, seções e imagens que serão criados/atualizados sem alterar dados.

## Preparação

1. Para importar pelo painel, entre como master e abra **Importar projeto**.
2. Baixe `vasconcelos-advocacia-modelo.json`, edite o `manifest` e, se necessário, substitua os dados dos assets mantendo os nomes referenciados.
3. Envie o JSON e clique **Validar modelo**. Corrija os erros apontados antes de continuar.
4. Clique **Importar páginas** para gravar. Por padrão, o conteúdo entra como rascunho. Marque a opção de publicação antes de validar se deseja publicar as páginas que têm `publish: true`.

Para usar o CLI, coloque `manifest.json` e `assets/` em `site-import/<nome>/`, confira o `.env` e o banco e execute `npm run import:site -- --dir site-import/<nome> --dry-run`. Depois, rode o mesmo comando sem `--dry-run`; use `--publish` para permitir publicar páginas que também estejam marcadas com `publish: true` no manifesto.

Sem `--publish`, o importador só grava rascunhos. Com a flag, uma página só é publicada quando seu `publish` também for `true` (padrão). `isHome` só define página inicial quando a publicação está autorizada.

## Estrutura

```text
site-import/cliente/
├── manifest.json
└── assets/
    ├── banner.jpg
    ├── service-1.png
    └── service-2.webp
```

Exemplo mínimo com duas seções e três imagens:

```json
{
  "pages": [{
    "title": "Início",
    "slug": "inicio",
    "isHome": true,
    "publish": true,
    "seo": { "title": "Minha empresa", "description": "Atendimento especializado." },
    "sections": [
      {
        "type": "hero-cliente",
        "visible": true,
        "props": {
          "title": "Bem-vindo",
          "subtitle": "Soluções para sua empresa.",
          "buttonText": "Fale conosco",
          "buttonLink": "/contato",
          "backgroundImageId": "asset:banner.jpg"
        }
      },
      {
        "type": "services",
        "visible": true,
        "props": {
          "eyebrow": "Como ajudamos",
          "title": "Serviços",
          "subtitle": "Conheça nossas soluções.",
          "items": [
            { "title": "Consultoria", "description": "Planejamento sob medida.", "icon": "briefcase", "imageId": "asset:service-1.png" },
            { "title": "Suporte", "description": "Acompanhamento contínuo.", "icon": "heart", "imageId": "asset:service-2.webp" }
          ],
          "backgroundColor": "#f4f6fa"
        }
      }
    ]
  }]
}
```

O manifesto é estrito: campos desconhecidos e propriedades incompatíveis com `propsSchema` interrompem a validação antes de qualquer gravação. Cada seção deve fornecer as propriedades aceitas pelo schema daquele tipo. Listas seguem os `min`/`max` declarados no registry e recebem IDs estáveis quando omitidos. Em `asset:arquivo`, use caminho relativo a `assets/`; a referência só é interpretada em slots declarados como imagem. Paths absolutos, `..` e links simbólicos para fora da pasta são rejeitados.

Os arquivos passam pela checagem de magic bytes, limite configurado em `MAX_UPLOAD_MB`, reprocessamento e miniaturas iguais aos uploads da API. SHA-256 evita criar outra mídia quando o mesmo arquivo é importado novamente. Uma falha durante a transação reverte as páginas, versões, relações e registros de mídia, além de limpar os arquivos recém-processados.

O slug torna a operação idempotente: uma execução seguinte cria uma nova versão de rascunho para a página existente, em vez de duplicá-la. Assets existentes permanecem na biblioteca. A auditoria registra o resultado como ação do master.

`site-import/` não está ignorada pelo Git e pode ser versionada por cada instalação. O script `verify:clean` permite essa pasta, pois ela é conteúdo intencional do projeto, e continua validando a ausência de segredos e uploads indevidos.
