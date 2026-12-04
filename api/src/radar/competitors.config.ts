import type { CompetitorId, CompetitorProfile } from './radar.types.js';

export const COMPETITORS: CompetitorProfile[] = [
  {
    id: 'maxicon',
    name: 'Maxicon Sistemas',
    shortName: 'Maxicon',
    flagshipProduct: 'ERP Maxys (Grupo Canopy)',
    website: 'https://www.maxiconsystems.com.br',
    accentColor: '#D97706',
    primarySegments: ['armazem', 'comercializacao'],
    description:
      'ERP especializado em cerealistas, armazéns de grãos, cooperativas, tradings e agroindústrias.',
    sources: [
      {
        id: 'maxicon-blog',
        competitorId: 'maxicon',
        label: 'Blog Oficial Maxicon',
        kind: 'html_blog',
        url: 'https://www.maxiconsystems.com.br/blog/',
        enabled: true,
      },
      {
        id: 'maxicon-news',
        competitorId: 'maxicon',
        label: 'Google News · Maxicon / Maxys',
        kind: 'rss',
        url: 'https://news.google.com/rss/search?q=(%22Maxicon%22+OR+%22Maxys%22)+(agro+OR+graos+OR+ERP+OR+cerealista)&hl=pt-BR&gl=BR&ceid=BR:pt-419',
        enabled: true,
      },
    ],
  },
  {
    id: 'siagri',
    name: 'Siagri / Aliare',
    shortName: 'Siagri / Aliare',
    flagshipProduct: 'Siagri Agribusiness · Siagri Web · Agrometrika',
    website: 'https://www.aliare.co',
    accentColor: '#0284C7',
    primarySegments: ['revenda', 'armazem', 'comercializacao'],
    description:
      'Plataforma líder em distribuição de insumos, revendas agrícolas, cooperativas e armazenagem sob o grupo Aliare.',
    sources: [
      {
        id: 'siagri-aliare-wp',
        competitorId: 'siagri',
        label: 'Blog Aliare (WP API)',
        kind: 'wp_api',
        url: 'https://aliare.co/wp-json/wp/v2/posts?per_page=15',
        enabled: true,
      },
      {
        id: 'siagri-news',
        competitorId: 'siagri',
        label: 'Google News · Siagri / Aliare',
        kind: 'rss',
        url: 'https://news.google.com/rss/search?q=(%22Siagri%22+OR+%22Aliare%22)+(agro+OR+armazem+OR+revenda+OR+ERP)&hl=pt-BR&gl=BR&ceid=BR:pt-419',
        enabled: true,
      },
    ],
  },
  {
    id: 'aegro',
    name: 'Aegro',
    shortName: 'Aegro',
    flagshipProduct: 'Aegro Gestão Rural + App Campo Offline',
    website: 'https://aegro.com.br',
    accentColor: '#16A34A',
    primarySegments: ['fazenda', 'comercializacao'],
    description:
      'Software de gestão agrícola focado em fazendas, custeio por talhão, máquinas, NF-e e operações offline.',
    sources: [
      {
        id: 'aegro-sitemap',
        competitorId: 'aegro',
        label: 'Sitemap Blog Aegro',
        kind: 'sitemap',
        url: 'https://aegro.com.br/sitemap-blog.xml',
        enabled: true,
      },
      {
        id: 'aegro-news',
        competitorId: 'aegro',
        label: 'Google News · Aegro',
        kind: 'rss',
        url: 'https://news.google.com/rss/search?q=%22Aegro%22+(lancamento+OR+novidade+OR+ferramenta+OR+gestao+OR+agro)&hl=pt-BR&gl=BR&ceid=BR:pt-419',
        enabled: true,
      },
    ],
  },
  {
    id: 'plantae',
    name: 'Plantae',
    shortName: 'Plantae',
    flagshipProduct: 'Plantae Gestão Agrícola & Silos',
    website: 'https://plantae.agr.br',
    accentColor: '#0D9488',
    primarySegments: ['fazenda', 'armazem'],
    description:
      'ERP agrícola para produtores rurais, controle de silos com balança rodoviária, LCDPR, NF-e/MDF-e e campo.',
    sources: [
      {
        id: 'plantae-wp',
        competitorId: 'plantae',
        label: 'Blog Plantae (WP API)',
        kind: 'wp_api',
        url: 'https://plantae.agr.br/wp-json/wp/v2/posts?per_page=15',
        enabled: true,
      },
      {
        id: 'plantae-news',
        competitorId: 'plantae',
        label: 'Google News · Plantae',
        kind: 'rss',
        url: 'https://news.google.com/rss/search?q=%22Plantae%22+(agro+OR+%22gestao+agricola%22+OR+fazenda+OR+ERP)&hl=pt-BR&gl=BR&ceid=BR:pt-419',
        enabled: true,
      },
    ],
  },
  {
    id: 'totvs',
    name: 'TOTVS Agro',
    shortName: 'TOTVS Agro',
    flagshipProduct: 'TOTVS Agro · Commodities · TBDC',
    website: 'https://www.totvs.com/agro/',
    accentColor: '#2563EB',
    primarySegments: ['fazenda', 'armazem', 'revenda', 'comercializacao'],
    description:
      'Suíte corporativa para agronegócio com agentes de IA, comercialização de commodities, bioenergia e rede TBDC.',
    sources: [
      {
        id: 'totvs-wp-agro',
        competitorId: 'totvs',
        label: 'Blog TOTVS · Gestão Agrícola (WP API)',
        kind: 'wp_api',
        url: 'https://www.totvs.com/wp-json/wp/v2/posts?categories=138&per_page=15',
        enabled: true,
      },
      {
        id: 'totvs-wp-search',
        competitorId: 'totvs',
        label: 'Blog TOTVS · Busca TOTVS Agro',
        kind: 'wp_api',
        url: 'https://www.totvs.com/wp-json/wp/v2/posts?search=TOTVS+Agro&per_page=12',
        enabled: true,
      },
      {
        id: 'totvs-news',
        competitorId: 'totvs',
        label: 'Google News · TOTVS Agro',
        kind: 'rss',
        url: 'https://news.google.com/rss/search?q=%22TOTVS+Agro%22&hl=pt-BR&gl=BR&ceid=BR:pt-419',
        enabled: true,
      },
    ],
  },
];

export const COMPETITOR_MAP: Record<CompetitorId, CompetitorProfile> = Object.fromEntries(
  COMPETITORS.map((c) => [c.id, c]),
) as Record<CompetitorId, CompetitorProfile>;
