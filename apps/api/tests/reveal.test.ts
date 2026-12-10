import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Reveal, RevealProvider } from '@cms/shared/sections/reveal';

describe('Reveal SSR', () => {
  it('keeps public content visible in the server HTML until hydration', () => {
    const html = renderToStaticMarkup(React.createElement(
      RevealProvider,
      null,
      React.createElement(Reveal, { variant: 'stagger', className: 'cards' },
        React.createElement('article', null, 'Primeiro serviço'),
        React.createElement('article', null, 'Segundo serviço'),
      ),
    ));

    expect(html).toContain('data-reveal-state="idle"');
    expect(html).not.toContain('data-reveal-state="hidden"');
    expect(html).toContain('Primeiro serviço');
    expect(html).toContain('Segundo serviço');
    expect((html.match(/data-reveal-item=""/g) ?? [])).toHaveLength(2);
  });

  it('does not activate reveals outside the public provider', () => {
    const html = renderToStaticMarkup(React.createElement(Reveal, null, 'Prévia do painel'));

    expect(html).not.toContain('data-reveal=');
    expect(html).toContain('Prévia do painel');
  });
});
