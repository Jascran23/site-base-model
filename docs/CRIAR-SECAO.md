# Criar uma seção customizada

Seções custom ficam em `packages/shared/src/sections/custom/`. O registry detecta arquivos `.tsx` dessa pasta pelo Vite; não é necessário editar o editor, a renderização pública ou uma lista de registro.

## Passo a passo

1. Crie `packages/shared/src/sections/custom/nome-da-secao.tsx`.
2. Declare cada ponto editável em `slots`. Todo slot informa `type`, `label`, `default` e `editableByClient`.
3. Para uma lista, declare `item`, `min`, `max` e as três flags de alteração. Os slots do item também têm seus próprios defaults e permissões.
4. Escreva o componente `Component` com liberdade de layout. Use as variáveis de tema, por exemplo `var(--color-primary)`, `var(--font-heading)` e `var(--button-radius)`.
5. Chame `defineSection` e exporte os campos gerados pelo helper. Mantenha `schemaVersion` ao evoluir uma seção já usada por páginas.
6. Rode `npm run build:section-registry -w apps/api` para validar o registry. O comando `npm run build` também o gera.

## Tipos de slot

| Tipo | Valor e validação | Campo no editor atual |
|---|---|---|
| `text` | string; aceita `minLength`, `maxLength` e `trim` | texto |
| `richText` | string multiline; não interpreta HTML | textarea |
| `image` | ID positivo de mídia ou `null` | seletor da biblioteca |
| `link` | URL http(s), `mailto:`, `tel:`, caminho local ou âncora | texto, validado pelo schema |
| `button` | `{ label, url }` | campos de texto e URL |
| `color` | cor hexadecimal `#RRGGBB` | seletor de cor |
| `select` | um dos valores de `options` | texto com opções informadas; o schema rejeita valores fora da lista |
| `toggle` | boolean | checkbox |
| `list` | array de itens com ID estável | editor de lista, limites e permissões |

`richText` é texto simples com quebras de linha; React o escapa normalmente. O helper não habilita HTML arbitrário. `select` usa o campo de texto que o editor já oferece, mas o schema Zod limita os valores válidos.

Para imagens customizadas, use `SectionImage`. O componente resolve o ID para URL, usa `srcset` quando metadados estão disponíveis e carrega a imagem com lazy loading por padrão. O identificador deve terminar em `imageId` (por exemplo `imageId` ou `backgroundImageId`) para entrar no rastreamento de uso e na proteção contra exclusão.

Use `Reveal` para revelar titulos, grupos de cards e itens de lista ao rolar a pagina. Importe de `../reveal.js` e escolha `variant="fade-up"`, `"fade"` ou `"stagger"`; em `stagger`, filhos diretos entram em sequencia. O `RevealProvider` da pagina publica e exportado pelo mesmo registry que carrega as secoes, para compartilhar o contexto. O SSR, o painel e usuarios com movimento reduzido mantem o conteudo visivel. Cada instancia aceita `threshold` e `rootMargin`. O helper serve para revelacoes curtas; nao implementa pinning nem animacao ligada ao progresso da rolagem.

## Template

```tsx
import { defineSection, type SectionMediaProps, type SectionSlots, type SlotValues } from '../define-section.js';
import { SectionImage } from '../section-image.js';

const slots = {
  title: {
    type: 'text', label: 'Título', default: 'Título da seção',
    editableByClient: true, minLength: 1, maxLength: 120, trim: true,
  },
  photoId: {
    type: 'image', label: 'Foto', default: null, editableByClient: true,
  },
  button: {
    type: 'button', label: 'Botão', default: { label: 'Saiba mais', url: '#contato' },
    editableByClient: true,
  },
  points: {
    type: 'list', label: 'Pontos', itemLabel: 'Ponto', default: [{ id: 'a8c5ec8d-8771-4b70-a251-6a65fa244b20' }],
    min: 1, max: 6, clientCanAdd: true, clientCanRemove: true, clientCanReorder: true,
    editableByClient: true,
    item: {
      heading: { type: 'text', label: 'Nome', default: 'Novo ponto', editableByClient: true, maxLength: 80 },
      description: { type: 'richText', label: 'Descrição', default: '', editableByClient: true, maxLength: 300 },
    },
  },
} as const satisfies SectionSlots;

type Props = SlotValues<typeof slots> & SectionMediaProps;

function Front({ title, photoId, button, points, mediaUrls, mediaMeta }: Props) {
  return <section className="grid gap-6 px-6 py-12 md:grid-cols-2">
    <div>
      <h2 className="text-3xl" style={{ color: 'var(--color-primary)', fontFamily: 'var(--font-heading)' }}>{title}</h2>
      {points.map((point) => <article key={point.id} className="mt-4">
        <h3>{point.heading}</h3><p>{point.description}</p>
      </article>)}
      <a href={button.url} className="mt-6 inline-block px-5 py-3" style={{ backgroundColor: 'var(--color-accent)', borderRadius: 'var(--button-radius)' }}>{button.label}</a>
    </div>
    <SectionImage mediaId={photoId} mediaUrls={mediaUrls} mediaMeta={mediaMeta} alt="" className="w-full rounded-xl object-cover" />
  </section>;
}

const definition = defineSection({
  type: 'destaque', label: 'Destaque', slots, Component: Front, clientCanHide: true,
});

export const { type, label, schemaVersion, propsSchema, defaultProps, fields, clientCanHide, PublicSection } = definition;
```

O helper usa `schemaVersion: 1` quando omitido. Ao atualizar props de uma seção existente, passe a versão atual explicitamente para não invalidar conteúdo salvo. O helper gera o schema Zod estrito, `defaultProps`, os descritores que o editor já entende e o adaptador `PublicSection` esperado pelo SSR.
