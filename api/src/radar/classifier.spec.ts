import { describe, expect, it } from 'vitest';
import { classifySignal, stripHtmlAndEntities } from './classifier.js';

describe('classifier', () => {
  it('strips HTML tags and decodes named and numeric entities', () => {
    const clean = stripHtmlAndEntities(
      '<p>Novo m&oacute;dulo &#8211; <strong>Balan&ccedil;a &amp; Silos</strong></p>',
    );
    expect(clean).toContain('Balança & Silos');
    expect(clean).toContain('–');
  });

  it('strips entity-encoded anchor tags from Google News RSS descriptions', () => {
    const clean = stripHtmlAndEntities(
      '&lt;a href="https://news.google.com/rss/articles/CBMi3wFBVV95cUxQ" target="_blank"&gt;TOTVS consolida liderança&lt;/a&gt;&amp;nbsp;&lt;font color="#6f6f6f"&gt;AgFeed&lt;/font&gt;',
    );
    expect(clean).not.toContain('<a');
    expect(clean).not.toContain('href=');
    expect(clean).toContain('TOTVS consolida liderança');
  });

  it('classifies TOTVS AI + commodities launch across expected segments and modules', () => {
    const res = classifySignal(
      'totvs',
      'TOTVS Agro lança agentes de IA para comercialização de commodities e barter',
      'Nova ferramenta integra marcação a mercado e estoque para revendas e cerealistas.',
    );

    expect(res.isRelevant).toBe(true);
    expect(res.isProductLaunch).toBe(true);
    expect(res.category).toBe('ia_automacao');
    expect(res.segments).toContain('comercializacao');
    expect(res.segments).toContain('revenda');
    expect(res.controlsoftModules).toContain('CS Comercialização');
    expect(res.impact === 'critico' || res.impact === 'alto').toBe(true);
  });

  it('classifies Siagri Reforma Tributária IBS/CBS into fiscal_tributario', () => {
    const res = classifySignal(
      'siagri',
      'Siagri Web recebe apuração assistida de IBS e CBS da Reforma Tributária',
      'Atualização fiscal atende distribuidores de insumos e armazéns gerais.',
    );

    expect(res.isRelevant).toBe(true);
    expect(res.isProductLaunch).toBe(true);
    expect(res.category).toBe('fiscal_tributario');
    expect(res.segments).toContain('revenda');
    expect(res.segments).toContain('armazem');
    expect(res.tags).toContain('IBS/CBS');
  });

  it('flags unrelated off-topic news as not relevant', () => {
    const res = classifySignal(
      'plantae',
      'Receita de bolo de chocolate fofinho para o café da tarde',
      'Modo de preparo rápido usando ingredientes de cozinha.',
    );

    expect(res.isRelevant).toBe(false);
  });
});
