# Importar um site pronto

O comando importa páginas e imagens pelo backend local, sem rota HTTP. Ele usa o primeiro usuário master ativo, os schemas e componentes do registry, o processamento de mídia da API e as tabelas de versões/usos de mídia.

## Preparação

1. Coloque o conteúdo em uma pasta `site-import/<nome>/`.
2. Confira que o `.env` aponta para o banco e que o master já foi criado.
3. Rode `npm run migrate` para aplicar a coluna SHA-256 da mídia.
4. Rode `npm run import:site -- --dir site-import/<nome> --dry-run` para validar sem gravar.
5. Importe com `npm run import:site -- --dir site-import/<nome>`. Para publicar páginas marcadas com `publish: true`, acrescente `--publish`.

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

`site-import/` não está ignorada pelo Git e pode ser versionada por cada instalação. O repositório não possui atualmente um script `verify:clean`; portanto, não foi necessário alterar essa verificação.
