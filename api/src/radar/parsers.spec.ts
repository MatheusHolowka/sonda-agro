import { describe, expect, it } from 'vitest';
import {
  parseAegroSitemap,
  parseMaxiconBlogHtml,
  parseRssXml,
  parseWpPosts,
} from './parsers.js';

describe('parsers', () => {
  it('parses WordPress REST API posts cleanly', () => {
    const posts = parseWpPosts([
      {
        title: { rendered: 'Novo m&#243;dulo de balan&#231;a &amp; silos' },
        excerpt: { rendered: '<p>Integração direta com <strong>pesagem</strong> rodoviária.</p>' },
        link: 'https://plantae.agr.br/blog/balanca-silos/',
        date_gmt: '2026-10-10T14:00:00',
      },
    ]);

    expect(posts).toHaveLength(1);
    expect(posts[0].title).toBe('Novo módulo de balança & silos');
    expect(posts[0].summary).toBe('Integração direta com pesagem rodoviária.');
    expect(posts[0].url).toBe('https://plantae.agr.br/blog/balanca-silos/');
  });

  it('parses Google News RSS XML items with CDATA', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss><channel>
        <item>
          <title><![CDATA[TOTVS Agro lança agente de IA para safra - Canal Rural]]></title>
          <link>https://news.google.com/articles/123</link>
          <pubDate>Tue, 20 Oct 2026 10:00:00 GMT</pubDate>
          <description><![CDATA[<a href="https://example.com">TOTVS Agro</a> apresenta nova ferramenta para produtores.]]></description>
        </item>
      </channel></rss>`;

    const items = parseRssXml(xml);
    expect(items).toHaveLength(1);
    expect(items[0].title).toContain('TOTVS Agro lança agente de IA');
    expect(items[0].summary).toContain('apresenta nova ferramenta');
  });

  it('parses Aegro blog sitemap sorted by newest lastmod', () => {
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
      <urlset>
        <url>
          <loc>https://aegro.com.br/blog/controle-de-talhoes/</loc>
          <lastmod>2026-01-10T10:00:00+00:00</lastmod>
        </url>
        <url>
          <loc>https://aegro.com.br/blog/comparador-nfe-inteligencia-artificial/</loc>
          <lastmod>2026-11-15T10:00:00+00:00</lastmod>
        </url>
      </urlset>`;

    const items = parseAegroSitemap(sitemap);
    expect(items).toHaveLength(2);
    expect(items[0].url).toContain('comparador-nfe');
    expect(items[0].title).toBe('Comparador Nfe Inteligencia Artificial');
  });

  it('extracts articles from Maxicon blog HTML', () => {
    const html = `
      <main>
        <article>
          <h2><a href="/blog/maxys-armazem-classificacao/">Maxys automatiza classificação de grãos no armazém</a></h2>
          <p>Nova rotina agiliza a entrada de caminhões e emissão de romaneio.</p>
        </article>
      </main>`;

    const items = parseMaxiconBlogHtml(html, 'https://www.maxiconsystems.com.br');
    expect(items).toHaveLength(1);
    expect(items[0].url).toBe('https://www.maxiconsystems.com.br/blog/maxys-armazem-classificacao/');
    expect(items[0].title).toContain('Maxys automatiza classificação');
  });
});
