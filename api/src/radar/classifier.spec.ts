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

  it('strictly separates software tool launches from agro news, lives, guides, and M&A', () => {
    const aegroZap = classifySignal(
      'aegro',
      'Mandou, registrou: nova ferramenta leva a fazenda para dentro do WhatsApp - Notícias Agrícolas',
      'AegroZap permite registrar apontamentos da fazenda pelo WhatsApp.',
    );
    expect(aegroZap.isProductLaunch).toBe(true);

    const growthNews = classifySignal(
      'aegro',
      'Empresa do agro cresce 16% e aposta em IA e franquias para escalar - Exame',
      'Matéria sobre crescimento e expansão de franquias no agronegócio.',
    );
    expect(growthNews.isProductLaunch).toBe(false);

    const liveEvent = classifySignal(
      'aegro',
      'Reforma Tributária: Aegro faz live gratuita para o produtor se regularizar antes de agosto',
      'Evento online tira dúvidas sobre obrigações fiscais.',
    );
    expect(liveEvent.isProductLaunch).toBe(false);

    const mAndA = classifySignal(
      'maxicon',
      'Maxicon comprada pela Canopy expande no agronegócio - Acia Araçatuba',
      'Movimentação societária e investimentos no mercado de software.',
    );
    expect(mAndA.isProductLaunch).toBe(false);

    const guideNote = classifySignal(
      'siagri',
      'Notas Técnicas da Apuração Assistida e o Impacto no ERP',
      'Orientações sobre notas técnicas de NF-e, NFS-e e split payment.',
    );
    expect(guideNote.isProductLaunch).toBe(false);
  });
});
