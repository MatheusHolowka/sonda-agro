export type CompetitorId = 'maxicon' | 'siagri' | 'aegro' | 'plantae' | 'totvs';

export type AgroSegment = 'armazem' | 'fazenda' | 'revenda' | 'comercializacao';

export type SignalCategory =
  | 'lancamento'
  | 'ia_automacao'
  | 'fiscal_tributario'
  | 'mobile_campo'
  | 'integracao_api'
  | 'aquisicao_mercado'
  | 'conteudo_tendencia';

export type ImpactLevel = 'critico' | 'alto' | 'medio' | 'baixo';

export type TriageStatus = 'novo' | 'em_analise' | 'roadmap' | 'monitorando' | 'descartado';

export type ControlsoftParity = 'nao_avaliado' | 'gap' | 'parcial' | 'temos';

export type SourceKind = 'wp_api' | 'rss' | 'sitemap' | 'html_blog' | 'openai_web';

export type WorkspaceTab = 'radar' | 'noticias' | 'matriz' | 'fontes';

export interface CompetitorSource {
  id: string;
  competitorId: CompetitorId;
  label: string;
  kind: SourceKind;
  url: string;
  enabled: boolean;
}

export interface CompetitorProfile {
  id: CompetitorId;
  name: string;
  shortName: string;
  flagshipProduct: string;
  website: string;
  accentColor: string;
  primarySegments: AgroSegment[];
  description: string;
  sources: CompetitorSource[];
}

export interface RadarSignal {
  id: string;
  competitorId: CompetitorId;
  title: string;
  summary: string;
  url: string;
  sourceLabel: string;
  sourceKind: SourceKind | 'manual';
  publishedAt: string;
  discoveredAt: string;
  segments: AgroSegment[];
  category: SignalCategory;
  isProductLaunch: boolean;
  impact: ImpactLevel;
  relevanceScore: number;
  controlsoftModules: string[];
  status: TriageStatus;
  controlsoftParity: ControlsoftParity;
  starred: boolean;
  notes: string;
  tags: string[];
  isManual: boolean;
  isNewFromLastProbe: boolean;
  controlsoftInsight?: string;
  aiAnalyzed?: boolean;
  aiAnalyzedAt?: string;
}

export interface AiDigest {
  headline: string;
  highlights: string[];
  recommendedActions: string[];
  generatedAt: string;
  model: string;
  analyzedCount: number;
  removedNoiseCount: number;
  provider?: 'gemini' | 'openai';
  providerLabel?: string;
}

export interface SourceRunResult {
  sourceId: string;
  competitorId: CompetitorId;
  label: string;
  ok: boolean;
  durationMs: number;
  fetchedCount: number;
  addedCount: number;
  error?: string;
}

export interface ProbeRun {
  id: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  competitorFilter: CompetitorId | 'all';
  totalFetched: number;
  totalAdded: number;
  sources: SourceRunResult[];
  aiUsed?: boolean;
  aiDiscoveredCount?: number;
  aiCleanedCount?: number;
  aiError?: string;
}

export interface RadarOverview {
  lastProbeAt: string | null;
  totalSignals: number;
  totalLaunches: number;
  highImpactCount: number;
  gapsCount: number;
  partialCount: number;
  roadmapCount: number;
  newlyDiscoveredCount: number;
  totalSources: number;
  lastRun: ProbeRun | null;
  aiEnabled: boolean;
  aiProvider?: 'gemini' | 'openai' | null;
  aiProviderLabel?: string;
  aiModel: string;
  aiDigest: AiDigest | null;
  aiAnalyzedCount: number;
  byCompetitor: Record<
    CompetitorId,
    { total: number; launches: number; gaps: number; criticalOrHigh: number }
  >;
  bySegment: Record<
    AgroSegment,
    { total: number; launches: number; gaps: number }
  >;
  byCategory: Record<SignalCategory, number>;
}

export interface CreateSignalPayload {
  competitorId: CompetitorId;
  title: string;
  summary: string;
  url: string;
  publishedAt?: string;
  segments: AgroSegment[];
  category: SignalCategory;
  impact: ImpactLevel;
  controlsoftParity?: ControlsoftParity;
  status?: TriageStatus;
  notes?: string;
  tags?: string[];
  isProductLaunch?: boolean;
}

export interface UpdateSignalPayload {
  status?: TriageStatus;
  controlsoftParity?: ControlsoftParity;
  impact?: ImpactLevel;
  starred?: boolean;
  notes?: string;
  segments?: AgroSegment[];
  category?: SignalCategory;
  isProductLaunch?: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

export interface ControlsoftModuleCatalog {
  key: AgroSegment | 'plataforma_fiscal';
  moduleName: string;
  tagline: string;
  sourceUrl: string;
  capabilities: string[];
}

export interface ControlsoftCatalog {
  company: string;
  updatedAt: string;
  sources: Array<{ label: string; url: string }>;
  modules: ControlsoftModuleCatalog[];
  knownGaps: string[];
}

export const SEGMENT_META: Record<
  AgroSegment,
  { label: string; module: string; short: string }
> = {
  armazem: { label: 'Armazém & Silos', module: 'CS Armazéns', short: 'Armazém' },
  fazenda: { label: 'Fazenda & Safra', module: 'CS Fazenda', short: 'Fazenda' },
  revenda: { label: 'Revenda & Insumos', module: 'CS Revenda', short: 'Revenda' },
  comercializacao: {
    label: 'Comercialização & Barter',
    module: 'CS Comercialização',
    short: 'Comercialização',
  },
};

export const CATEGORY_META: Record<
  SignalCategory,
  { label: string; badgeClass: string }
> = {
  lancamento: {
    label: 'Lançamento / Módulo',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  ia_automacao: {
    label: 'IA & Automação',
    badgeClass: 'bg-violet-50 text-violet-800 ring-violet-600/20',
  },
  fiscal_tributario: {
    label: 'Fiscal / IBS·CBS',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  mobile_campo: {
    label: 'Mobile & Campo',
    badgeClass: 'bg-teal-50 text-teal-800 ring-teal-600/20',
  },
  integracao_api: {
    label: 'Integração & Hardware',
    badgeClass: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  },
  aquisicao_mercado: {
    label: 'M&A / Ecossistema',
    badgeClass: 'bg-rose-50 text-rose-800 ring-rose-600/20',
  },
  conteudo_tendencia: {
    label: 'Conteúdo / Mercado',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
};

export const IMPACT_META: Record<
  ImpactLevel,
  { label: string; badgeClass: string; dotClass: string }
> = {
  critico: {
    label: 'Crítico',
    badgeClass: 'bg-rose-50 text-rose-800 ring-rose-600/20',
    dotClass: 'bg-rose-600',
  },
  alto: {
    label: 'Alto',
    badgeClass: 'bg-orange-50 text-orange-800 ring-orange-600/20',
    dotClass: 'bg-orange-500',
  },
  medio: {
    label: 'Médio',
    badgeClass: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    dotClass: 'bg-slate-400',
  },
  baixo: {
    label: 'Baixo',
    badgeClass: 'bg-slate-50 text-slate-500 ring-slate-400/20',
    dotClass: 'bg-slate-300',
  },
};

export const STATUS_META: Record<
  TriageStatus,
  { label: string; pillClass: string }
> = {
  novo: { label: 'Novo', pillClass: 'bg-sky-50 text-sky-800 ring-sky-600/20' },
  em_analise: {
    label: 'Em Análise',
    pillClass: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  roadmap: {
    label: 'No Roadmap',
    pillClass: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
  monitorando: {
    label: 'Monitorando',
    pillClass: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  },
  descartado: {
    label: 'Descartado',
    pillClass: 'bg-slate-50 text-slate-400 ring-slate-300/40',
  },
};

export const PARITY_META: Record<
  ControlsoftParity,
  { label: string; badgeClass: string }
> = {
  nao_avaliado: {
    label: 'Não avaliado',
    badgeClass: 'bg-slate-100 text-slate-600 ring-slate-400/20',
  },
  gap: {
    label: 'Gap ControlSoft',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  },
  parcial: {
    label: 'Parcial no CS',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  },
  temos: {
    label: 'ControlSoft já tem',
    badgeClass: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  },
};

export const COMPETITOR_FALLBACK_COLORS: Record<CompetitorId, string> = {
  maxicon: '#D97706',
  siagri: '#0284C7',
  aegro: '#16A34A',
  plantae: '#0D9488',
  totvs: '#2563EB',
};

export const COMPETITOR_FALLBACK_NAMES: Record<CompetitorId, string> = {
  maxicon: 'Maxicon',
  siagri: 'Siagri / Aliare',
  aegro: 'Aegro',
  plantae: 'Plantae',
  totvs: 'TOTVS Agro',
};

export function formatRelativePt(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Nunca';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'agora';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `há ${diffHrs}h`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) return `há ${diffDays}d`;

  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
