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

export type AiProvider = 'gemini' | 'openai';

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
  provider?: AiProvider;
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

export interface RadarStoreData {
  version: number;
  lastProbeAt: string | null;
  signals: RadarSignal[];
  runs: ProbeRun[];
  aiDigest: AiDigest | null;
}

export interface SignalFilters {
  competitor?: string;
  segment?: string;
  category?: string;
  status?: string;
  parity?: string;
  onlyTools?: boolean;
  starredOnly?: boolean;
  q?: string;
  sort?: 'recent' | 'impact' | 'relevance';
}

export interface CreateSignalInput {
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

export interface UpdateSignalInput {
  status?: TriageStatus;
  controlsoftParity?: ControlsoftParity;
  impact?: ImpactLevel;
  starred?: boolean;
  notes?: string;
  segments?: AgroSegment[];
  category?: SignalCategory;
  isProductLaunch?: boolean;
}

export interface RawFeedEntry {
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
}
