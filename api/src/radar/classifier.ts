import { COMPETITOR_MAP } from './competitors.config.js';
import type {
  AgroSegment,
  CompetitorId,
  ImpactLevel,
  SignalCategory,
} from './radar.types.js';

export interface ClassificationResult {
  isRelevant: boolean;
  segments: AgroSegment[];
  category: SignalCategory;
  isProductLaunch: boolean;
  impact: ImpactLevel;
  relevanceScore: number;
  controlsoftModules: string[];
  tags: string[];
}

const SEGMENT_KEYWORDS: Record<AgroSegment, string[]> = {
  armazem: [
    'armazem',
    'armazens',
    'armazenagem',
    'silo',
    'silos',
    'cerealista',
    'cerealistas',
    'balanca',
    'rodoviaria',
    'classificacao',
    'umidade',
    'impureza',
    'secagem',
    'limpeza',
    'warrant',
    'cda',
    'deposito',
    'depositante',
    'quebra tecnica',
    'recepcao de graos',
    'expedicao',
    'patio',
  ],
  fazenda: [
    'fazenda',
    'fazendas',
    'produtor rural',
    'talhao',
    'talhoes',
    'lavoura',
    'plantio',
    'colheita',
    'safra',
    'maquinario',
    'frota',
    'telemetria',
    'agricultura de precisao',
    'custo de producao',
    'custeio',
    'lcdpr',
    'apontamento',
    'pluviometria',
    'manejo',
    'algodao',
    'fardinho',
  ],
  revenda: [
    'revenda',
    'revendas',
    'distribuidor',
    'distribuidores',
    'insumos',
    'varejo agro',
    'defensivos',
    'fertilizantes',
    'sementes',
    'receituario agronomico',
    'estoque ideal',
    'credito rural',
    'inadimplencia',
    'venda a prazo',
    'crm agro',
    'cooperativa',
    'tbdc',
    'agrometrika',
  ],
  comercializacao: [
    'comercializacao',
    'barter',
    'commodities',
    'commodity',
    'trading',
    'tradings',
    'contrato',
    'contratos',
    'fixacao',
    'marcacao a mercado',
    'bolsa',
    'futuros',
    'originacao',
    'exportacao',
    'cotacoes',
    'hvi',
    'ifrs',
    'hedge',
    'frete',
    'logistica de graos',
  ],
};

const CONTROLSOFT_MODULE_LABELS: Record<AgroSegment, string> = {
  armazem: 'CS Armazéns',
  fazenda: 'CS Fazenda',
  revenda: 'CS Revenda',
  comercializacao: 'CS Comercialização',
};

const AGRO_OR_PRODUCT_CONTEXT = [
  'agro',
  'agricola',
  'agronegocio',
  'fazenda',
  'lavoura',
  'safra',
  'graos',
  'cerealista',
  'armazem',
  'silo',
  'revenda',
  'insumo',
  'barter',
  'commodit',
  'cooperativa',
  'produtor',
  'erp',
  'software',
  'sistema',
  'plataforma',
  'maxys',
  'siagri',
  'aliare',
  'aegro',
  'plantae',
  'totvs agro',
  'agrometrika',
  'tbdc',
  'agrosys',
  'ibs',
  'cbs',
  'lcdpr',
  'nfe',
  'nf-e',
];

const STRONG_TOOL_LAUNCH_PATTERNS: RegExp[] = [
  /\baegrozap\b/,
  /\bwhatsapp\b/,
  /\bnova ferramenta\b/,
  /\bferramenta leva\b/,
  /\bnovo modulo\b/,
  /\bnova funcionalidade\b/,
  /\bnovo recurso\b/,
  /\bnovo aplicativo\b/,
  /\bnovo app\b/,
  /\bnova versao\b/,
  /\brelease versao\b/,
  /\bagentes? de ia\b/,
  /\bassistente de ia\b/,
  /\bcopiloto\b/,
  /\bcomparador\b/,
  /\bapp offline\b/,
  /\bsincronizacao offline\b/,
  /\bmarcacao a mercado\b/,
  /\bhvi\b/,
  /\bmaxys xml\b/,
  /\bmaxys analytics\b/,
  /\bsiagri web\b/,
  /\bportal do\b/,
  /\bintegracao nativa\b/,
  /\bbalanca rodoviaria\b/,
  /\blcdpr\b/,
  /\breceituario agronomico\b/,
  /\brpa\b/,
  /\bapuracao assistida\b/,
  /\b(?:lanca|lancou|lancamento de)\s+(?:novo|nova|ferramenta|modulo|funcionalidade|recurso|app|aplicativo|plataforma|agente|copiloto|integracao|sistema)/,
];

const NON_TOOL_NEWS_PATTERNS: RegExp[] = [
  /\bcresce \d+%/,
  /\bfranquias\b/,
  /\bfaturamento\b/,
  /\baporte\b/,
  /\brodada\b/,
  /\binvestimento\b/,
  /\blive gratuita\b/,
  /\bfaz live\b/,
  /\blive\b/,
  /\bwebinar\b/,
  /\bpodcast\b/,
  /\bentrevista\b/,
  /\bcongresso\b/,
  /\bagrishow\b/,
  /\bshow rural\b/,
  /\borientac/,
  /\balertas?\b/,
  /\bnotas? tecnicas?\b/,
  /\bsaiba como\b/,
  /\bentenda\b/,
  /\bcomo fazer\b/,
  /\bguia\b/,
  /\bdicas\b/,
  /\bo que e\b/,
  /\btudo sobre\b/,
  /\bregras especificas\b/,
  /\bimpactos fiscais\b/,
  /\bimpacto no erp\b/,
  /\bcomprada pela\b/,
  /\bcompra\b/,
  /\badquire\b/,
  /\baquisicao\b/,
  /\bexpande no agronegocio\b/,
  /\bconsolida lideranca\b/,
  /\bnossas vagas\b/,
  /\btrabalhe conosco\b/,
];

const LAUNCH_KEYWORDS = [
  'lancamento',
  'lanca',
  'lancou',
  'novo modulo',
  'nova ferramenta',
  'nova funcionalidade',
  'novidades',
  'novidade',
  'release',
  'atualizacao',
  'atualizou',
  'versao',
  'recurso',
  'integracao',
  'integra',
  'conector',
  'api',
  'agente de ia',
  'agentes de ia',
  'inteligencia artificial',
  'copiloto',
  'aplicativo',
  'app offline',
  'dashboard',
  'comparador',
  'apuracao assistida',
  'aquisicao',
  'adquire',
  'incorporacao',
  'incorpora',
  'parceria',
  'expande',
  'cloud',
  '100% web',
];

const CATEGORY_RULES: Array<{ category: SignalCategory; keywords: string[] }> = [
  {
    category: 'aquisicao_mercado',
    keywords: [
      'aquisicao',
      'adquire',
      'adquirida',
      'compra da',
      'comprou',
      'fusao',
      'incorporacao',
      'incorpora',
      'canopy',
      'agrosys',
      'agrometrika',
      'tbdc',
      'ecossistema',
    ],
  },
  {
    category: 'ia_automacao',
    keywords: [
      'inteligencia artificial',
      'agente de ia',
      'agentes de ia',
      ' ia ',
      'copiloto',
      'machine learning',
      'preditiva',
      'automacao',
      'automatiz',
      'ocr',
      'analytics',
    ],
  },
  {
    category: 'fiscal_tributario',
    keywords: [
      'reforma tributaria',
      'ibs',
      'cbs',
      'apuracao assistida',
      'lcdpr',
      'nf-e',
      'nfe',
      'mdf-e',
      'mdfe',
      'cte',
      'ct-e',
      'fiscal',
      'tributar',
      'receituario agronomico',
      'ifrs',
      'warrant',
      'cda',
    ],
  },
  {
    category: 'mobile_campo',
    keywords: [
      'aplicativo',
      'app',
      'mobile',
      'offline',
      'celular',
      'campo',
      'sincronizacao',
      'georreferenciamento',
      'telemetria',
    ],
  },
  {
    category: 'integracao_api',
    keywords: [
      'integracao',
      'integrado',
      'integra',
      'api',
      'webhook',
      'balanca',
      'xml',
      'hvi',
      'erp',
      'conecta',
      'conexao',
    ],
  },
  {
    category: 'lancamento',
    keywords: [
      'lancamento',
      'lanca',
      'lancou',
      'novo modulo',
      'nova ferramenta',
      'nova funcionalidade',
      'novidade',
      'release',
      'atualizacao',
      'versao',
      'recurso',
      'comparador',
      'portal',
      'funcionalidade',
    ],
  },
];

const NAMED_HTML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&ndash;': '–',
  '&mdash;': '—',
  '&hellip;': '...',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&aacute;': 'á',
  '&agrave;': 'à',
  '&acirc;': 'â',
  '&atilde;': 'ã',
  '&eacute;': 'é',
  '&ecirc;': 'ê',
  '&iacute;': 'í',
  '&oacute;': 'ó',
  '&ocirc;': 'ô',
  '&otilde;': 'õ',
  '&uacute;': 'ú',
  '&uuml;': 'ü',
  '&ccedil;': 'ç',
  '&Aacute;': 'Á',
  '&Acirc;': 'Â',
  '&Atilde;': 'Ã',
  '&Eacute;': 'É',
  '&Ecirc;': 'Ê',
  '&Iacute;': 'Í',
  '&Oacute;': 'Ó',
  '&Ocirc;': 'Ô',
  '&Otilde;': 'Õ',
  '&Uacute;': 'Ú',
  '&Ccedil;': 'Ç',
};

function decodeHtmlEntitiesOnce(input: string): string {
  return input
    .replace(
      /&[a-z]+;/gi,
      (m) => NAMED_HTML_ENTITIES[m] ?? NAMED_HTML_ENTITIES[m.toLowerCase()] ?? m,
    )
    .replace(/&#(\d+);/g, (_, code) => {
      const num = Number(code);
      return Number.isFinite(num) && num > 0 ? String.fromCodePoint(num) : ' ';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const num = Number.parseInt(hex, 16);
      return Number.isFinite(num) && num > 0 ? String.fromCodePoint(num) : ' ';
    });
}

function stripTagsPass(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

export function stripHtmlAndEntities(raw: string): string {
  if (!raw) return '';
  let text = stripTagsPass(raw);
  text = decodeHtmlEntitiesOnce(text);
  text = stripTagsPass(text);
  text = decodeHtmlEntitiesOnce(text);
  text = stripTagsPass(text);
  // Remove truncated/unclosed HTML tag fragments left over from clipped feeds
  text = text.replace(/<\s*a\b[^>]*$/gi, ' ').replace(/<[^>]*$/g, ' ');
  return text.replace(/\s+/g, ' ').trim();
}

export function normalizeText(text: string): string {
  return stripHtmlAndEntities(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function classifySignal(
  competitorId: CompetitorId,
  rawTitle: string,
  rawSummary: string,
): ClassificationResult {
  const titleNorm = normalizeText(rawTitle);
  const summaryNorm = normalizeText(rawSummary);
  const combined = ` ${titleNorm} ${summaryNorm} `;

  const contextHits = AGRO_OR_PRODUCT_CONTEXT.filter((kw) =>
    combined.includes(kw),
  ).length;

  const matchedSegments: AgroSegment[] = [];
  const segmentScores: Record<AgroSegment, number> = {
    armazem: 0,
    fazenda: 0,
    revenda: 0,
    comercializacao: 0,
  };

  (Object.keys(SEGMENT_KEYWORDS) as AgroSegment[]).forEach((segment) => {
    for (const kw of SEGMENT_KEYWORDS[segment]) {
      if (titleNorm.includes(kw)) {
        segmentScores[segment] += 3;
      } else if (summaryNorm.includes(kw)) {
        segmentScores[segment] += 1;
      }
    }
    if (segmentScores[segment] > 0) {
      matchedSegments.push(segment);
    }
  });

  const isRelevant = contextHits >= 1 || matchedSegments.length >= 1;

  const competitor = COMPETITOR_MAP[competitorId];
  const segments: AgroSegment[] =
    matchedSegments.length > 0
      ? matchedSegments.sort((a, b) => segmentScores[b] - segmentScores[a])
      : [competitor.primarySegments[0]];

  let category: SignalCategory = 'conteudo_tendencia';
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => combined.includes(kw))) {
      category = rule.category;
      break;
    }
  }

  const launchHits = LAUNCH_KEYWORDS.filter((kw) =>
    combined.includes(kw),
  ).length;
  const hasStrongToolSignal = STRONG_TOOL_LAUNCH_PATTERNS.some((rx) =>
    rx.test(combined),
  );
  const hasNonToolNewsSignal = NON_TOOL_NEWS_PATTERNS.some((rx) =>
    rx.test(titleNorm) || rx.test(combined),
  );
  const isProductLaunch = hasStrongToolSignal && !hasNonToolNewsSignal;

  let relevanceScore = 28;
  relevanceScore += Math.min(28, matchedSegments.length * 10);
  relevanceScore += Math.min(22, launchHits * 8);
  if (category !== 'conteudo_tendencia') relevanceScore += 14;
  if (
    category === 'ia_automacao' ||
    category === 'fiscal_tributario' ||
    category === 'aquisicao_mercado'
  ) {
    relevanceScore += 8;
  }
  relevanceScore = Math.max(10, Math.min(99, relevanceScore));

  let impact: ImpactLevel = 'baixo';
  if (relevanceScore >= 82) {
    impact = 'critico';
  } else if (relevanceScore >= 64) {
    impact = 'alto';
  } else if (relevanceScore >= 44) {
    impact = 'medio';
  }

  const controlsoftModules = segments.map(
    (seg) => CONTROLSOFT_MODULE_LABELS[seg],
  );

  const tags = extractTags(combined, category, segments);

  return {
    isRelevant,
    segments,
    category,
    isProductLaunch,
    impact,
    relevanceScore,
    controlsoftModules,
    tags,
  };
}

function extractTags(
  combined: string,
  category: SignalCategory,
  segments: AgroSegment[],
): string[] {
  const candidates: Array<[string, string]> = [
    ['inteligencia artificial', 'IA'],
    ['agentes de ia', 'Agentes de IA'],
    ['reforma tributaria', 'Reforma Tributária'],
    ['ibs', 'IBS/CBS'],
    ['cbs', 'IBS/CBS'],
    ['barter', 'Barter'],
    ['offline', 'App Offline'],
    ['balanca', 'Balança'],
    ['lcdpr', 'LCDPR'],
    ['nf-e', 'NF-e'],
    ['nfe', 'NF-e'],
    ['marcacao a mercado', 'MtM'],
    ['commodities', 'Commodities'],
    ['credito rural', 'Crédito Rural'],
    ['api', 'API'],
    ['algodao', 'Algodão'],
    ['silo', 'Silos'],
    ['receituario', 'Receituário'],
  ];

  const found = new Set<string>();
  for (const [needle, label] of candidates) {
    if (combined.includes(needle)) {
      found.add(label);
    }
    if (found.size >= 4) break;
  }

  if (found.size === 0) {
    const fallbackByCategory: Record<SignalCategory, string> = {
      lancamento: 'Lançamento',
      ia_automacao: 'IA & Automação',
      fiscal_tributario: 'Fiscal',
      mobile_campo: 'Mobile Campo',
      integracao_api: 'Integração',
      aquisicao_mercado: 'M&A / Mercado',
      conteudo_tendencia: 'Tendência Agro',
    };
    found.add(fallbackByCategory[category]);
    if (segments[0]) {
      found.add(CONTROLSOFT_MODULE_LABELS[segments[0]]);
    }
  }

  return Array.from(found).slice(0, 4);
}
