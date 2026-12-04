import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AiRadarService } from './ai-radar.service.js';
import {
  classifySignal,
  normalizeText,
  stripHtmlAndEntities,
} from './classifier.js';
import { COMPETITORS, COMPETITOR_MAP } from './competitors.config.js';
import { CONTROLSOFT_CATALOG } from './controlsoft-catalog.js';
import { buildCleanRssSummary } from './parsers.js';
import { ProbeService } from './probe.service.js';
import { RadarStorageService } from './radar-storage.service.js';
import type {
  AgroSegment,
  AiDigest,
  CompetitorId,
  ControlsoftParity,
  CreateSignalInput,
  ImpactLevel,
  ProbeRun,
  RadarSignal,
  RadarStoreData,
  SignalCategory,
  SignalFilters,
  TriageStatus,
  UpdateSignalInput,
} from './radar.types.js';
import { SEED_SIGNALS } from './seed-signals.js';

const VALID_COMPETITORS = new Set<CompetitorId>([
  'maxicon',
  'siagri',
  'aegro',
  'plantae',
  'totvs',
]);

const VALID_SEGMENTS = new Set<AgroSegment>([
  'armazem',
  'fazenda',
  'revenda',
  'comercializacao',
]);

const VALID_IMPACTS = new Set<ImpactLevel>([
  'critico',
  'alto',
  'medio',
  'baixo',
]);

const VALID_STATUSES = new Set<TriageStatus>([
  'novo',
  'em_analise',
  'roadmap',
  'monitorando',
  'descartado',
]);

const VALID_PARITIES = new Set<ControlsoftParity>([
  'nao_avaliado',
  'gap',
  'parcial',
  'temos',
]);

const VALID_CATEGORIES = new Set<SignalCategory>([
  'lancamento',
  'ia_automacao',
  'fiscal_tributario',
  'mobile_campo',
  'integracao_api',
  'aquisicao_mercado',
  'conteudo_tendencia',
]);

const SEGMENT_MODULE_MAP: Record<AgroSegment, string> = {
  armazem: 'CS Armazéns',
  fazenda: 'CS Fazenda',
  revenda: 'CS Revenda',
  comercializacao: 'CS Comercialização',
};

const IMPACT_RANK: Record<ImpactLevel, number> = {
  critico: 4,
  alto: 3,
  medio: 2,
  baixo: 1,
};

@Injectable()
export class RadarService {
  private readonly storage: RadarStorageService;
  private cache: RadarStoreData | null = null;

  constructor(
    private readonly probeService: ProbeService,
    @Optional() private readonly aiRadar?: AiRadarService,
    @Optional() storageOrPath?: RadarStorageService | string,
  ) {
    this.storage =
      typeof storageOrPath === 'string'
        ? new RadarStorageService(storageOrPath)
        : (storageOrPath ?? new RadarStorageService());
  }

  getCompetitors() {
    return COMPETITORS;
  }

  getControlsoftCatalog() {
    return CONTROLSOFT_CATALOG;
  }

  async getOverview() {
    const store = await this.loadStore();
    const signals = store.signals;

    const launches = signals.filter((s) => s.isProductLaunch);
    const highImpact = signals.filter(
      (s) => s.impact === 'critico' || s.impact === 'alto',
    );
    const gaps = signals.filter((s) => s.controlsoftParity === 'gap');
    const partial = signals.filter((s) => s.controlsoftParity === 'parcial');
    const roadmap = signals.filter((s) => s.status === 'roadmap');
    const newlyDiscovered = signals.filter((s) => s.isNewFromLastProbe);

    const byCompetitor: Record<
      CompetitorId,
      { total: number; launches: number; gaps: number; criticalOrHigh: number }
    > = {
      maxicon: { total: 0, launches: 0, gaps: 0, criticalOrHigh: 0 },
      siagri: { total: 0, launches: 0, gaps: 0, criticalOrHigh: 0 },
      aegro: { total: 0, launches: 0, gaps: 0, criticalOrHigh: 0 },
      plantae: { total: 0, launches: 0, gaps: 0, criticalOrHigh: 0 },
      totvs: { total: 0, launches: 0, gaps: 0, criticalOrHigh: 0 },
    };

    const bySegment: Record<
      AgroSegment,
      { total: number; launches: number; gaps: number }
    > = {
      armazem: { total: 0, launches: 0, gaps: 0 },
      fazenda: { total: 0, launches: 0, gaps: 0 },
      revenda: { total: 0, launches: 0, gaps: 0 },
      comercializacao: { total: 0, launches: 0, gaps: 0 },
    };

    const byCategory: Record<SignalCategory, number> = {
      lancamento: 0,
      ia_automacao: 0,
      fiscal_tributario: 0,
      mobile_campo: 0,
      integracao_api: 0,
      aquisicao_mercado: 0,
      conteudo_tendencia: 0,
    };

    for (const signal of signals) {
      const compBucket = byCompetitor[signal.competitorId];
      if (compBucket) {
        compBucket.total += 1;
        if (signal.isProductLaunch) compBucket.launches += 1;
        if (signal.controlsoftParity === 'gap') compBucket.gaps += 1;
        if (signal.impact === 'critico' || signal.impact === 'alto') {
          compBucket.criticalOrHigh += 1;
        }
      }

      for (const seg of signal.segments) {
        const segBucket = bySegment[seg];
        if (segBucket) {
          segBucket.total += 1;
          if (signal.isProductLaunch) segBucket.launches += 1;
          if (signal.controlsoftParity === 'gap') segBucket.gaps += 1;
        }
      }

      byCategory[signal.category] = (byCategory[signal.category] ?? 0) + 1;
    }

    const totalSources = COMPETITORS.reduce(
      (acc, c) => acc + c.sources.filter((s) => s.enabled).length,
      0,
    );

    const lastRun = store.runs[0] ?? null;

    return {
      lastProbeAt: store.lastProbeAt,
      totalSignals: signals.length,
      totalLaunches: launches.length,
      highImpactCount: highImpact.length,
      gapsCount: gaps.length,
      partialCount: partial.length,
      roadmapCount: roadmap.length,
      newlyDiscoveredCount: newlyDiscovered.length,
      totalSources,
      lastRun,
      aiEnabled: this.aiRadar?.isEnabled() ?? false,
      aiProvider: this.aiRadar?.getProvider() ?? null,
      aiProviderLabel: this.aiRadar?.getProviderLabel() ?? 'Desativada',
      aiModel: this.aiRadar?.getModel() ?? 'gemini-flash-lite-latest',
      aiDigest: store.aiDigest ?? null,
      aiAnalyzedCount: signals.filter((s) => s.aiAnalyzed).length,
      storageMode: this.storage.getStorageMode(),
      byCompetitor,
      bySegment,
      byCategory,
    };
  }

  async listSignals(filters: SignalFilters = {}): Promise<RadarSignal[]> {
    const store = await this.loadStore();
    let result = [...store.signals];

    if (filters.competitor && filters.competitor !== 'all') {
      result = result.filter((s) => s.competitorId === filters.competitor);
    }

    if (filters.segment && filters.segment !== 'all') {
      const seg = filters.segment as AgroSegment;
      result = result.filter((s) => s.segments.includes(seg));
    }

    if (filters.category && filters.category !== 'all') {
      result = result.filter((s) => s.category === filters.category);
    }

    if (filters.status && filters.status !== 'all') {
      result = result.filter((s) => s.status === filters.status);
    }

    if (filters.parity && filters.parity !== 'all') {
      result = result.filter((s) => s.controlsoftParity === filters.parity);
    }

    if (filters.onlyTools) {
      result = result.filter((s) => s.isProductLaunch);
    }

    if (filters.starredOnly) {
      result = result.filter((s) => s.starred);
    }

    if (filters.q && filters.q.trim().length > 0) {
      const qNorm = normalizeText(filters.q.trim());
      result = result.filter((s) => {
        const hay = normalizeText(
          `${s.title} ${s.summary} ${s.notes} ${s.tags.join(' ')} ${COMPETITOR_MAP[s.competitorId].name}`,
        );
        return hay.includes(qNorm);
      });
    }

    const sortBy = filters.sort ?? 'recent';
    result.sort((a, b) => {
      if (sortBy === 'impact') {
        const diff = IMPACT_RANK[b.impact] - IMPACT_RANK[a.impact];
        if (diff !== 0) return diff;
        return b.relevanceScore - a.relevanceScore;
      }
      if (sortBy === 'relevance') {
        const diff = b.relevanceScore - a.relevanceScore;
        if (diff !== 0) return diff;
      }
      return b.publishedAt.localeCompare(a.publishedAt);
    });

    return result;
  }

  async getSignal(id: string): Promise<RadarSignal> {
    const store = await this.loadStore();
    const found = store.signals.find((s) => s.id === id);
    if (!found) {
      throw new NotFoundException(`Sinal "${id}" não encontrado.`);
    }
    return found;
  }

  async createManualSignal(input: CreateSignalInput): Promise<RadarSignal> {
    if (!VALID_COMPETITORS.has(input.competitorId)) {
      throw new BadRequestException('Concorrente inválido.');
    }
    const title = input.title?.trim();
    const summary = input.summary?.trim();
    const url = input.url?.trim();
    if (!title || !summary || !url) {
      throw new BadRequestException(
        'Título, resumo e URL são obrigatórios.',
      );
    }

    const segments = (input.segments ?? []).filter((s) =>
      VALID_SEGMENTS.has(s),
    );
    if (segments.length === 0) {
      throw new BadRequestException('Selecione ao menos um segmento agro.');
    }

    const category: SignalCategory = VALID_CATEGORIES.has(input.category)
      ? input.category
      : 'lancamento';
    const impact: ImpactLevel = VALID_IMPACTS.has(input.impact)
      ? input.impact
      : 'alto';
    const parity: ControlsoftParity =
      input.controlsoftParity && VALID_PARITIES.has(input.controlsoftParity)
        ? input.controlsoftParity
        : 'nao_avaliado';
    const status: TriageStatus =
      input.status && VALID_STATUSES.has(input.status) ? input.status : 'novo';

    const nowIso = new Date().toISOString();
    const publishedAt = input.publishedAt
      ? new Date(input.publishedAt).toISOString()
      : nowIso;

    const scoreByImpact: Record<ImpactLevel, number> = {
      critico: 94,
      alto: 80,
      medio: 60,
      baixo: 38,
    };

    const signal: RadarSignal = {
      id: `manual-${randomUUID().slice(0, 10)}`,
      competitorId: input.competitorId,
      title,
      summary,
      url,
      sourceLabel: 'Registro Manual · ControlSoft',
      sourceKind: 'manual',
      publishedAt: Number.isNaN(Date.parse(publishedAt)) ? nowIso : publishedAt,
      discoveredAt: nowIso,
      segments,
      category,
      isProductLaunch: input.isProductLaunch ?? true,
      impact,
      relevanceScore: scoreByImpact[impact],
      controlsoftModules: segments.map((s) => SEGMENT_MODULE_MAP[s]),
      status,
      controlsoftParity: parity,
      starred: false,
      notes: input.notes?.trim() ?? '',
      tags:
        input.tags && input.tags.length > 0
          ? input.tags.slice(0, 4)
          : ['Manual', ...segments.map((s) => SEGMENT_MODULE_MAP[s])].slice(0, 3),
      isManual: true,
      isNewFromLastProbe: false,
    };

    const store = await this.loadStore();
    store.signals.unshift(signal);
    await this.saveStore(store);
    return signal;
  }

  async updateSignal(
    id: string,
    patch: UpdateSignalInput,
  ): Promise<RadarSignal> {
    const store = await this.loadStore();
    const index = store.signals.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new NotFoundException(`Sinal "${id}" não encontrado.`);
    }

    const current = store.signals[index];

    if (patch.status !== undefined && !VALID_STATUSES.has(patch.status)) {
      throw new BadRequestException('Status de triagem inválido.');
    }
    if (
      patch.controlsoftParity !== undefined &&
      !VALID_PARITIES.has(patch.controlsoftParity)
    ) {
      throw new BadRequestException('Paridade ControlSoft inválida.');
    }
    if (patch.impact !== undefined && !VALID_IMPACTS.has(patch.impact)) {
      throw new BadRequestException('Nível de impacto inválido.');
    }
    if (
      patch.category !== undefined &&
      !VALID_CATEGORIES.has(patch.category)
    ) {
      throw new BadRequestException('Categoria inválida.');
    }

    const nextSegments =
      patch.segments && patch.segments.length > 0
        ? patch.segments.filter((s) => VALID_SEGMENTS.has(s))
        : current.segments;

    const updated: RadarSignal = {
      ...current,
      status: patch.status ?? current.status,
      controlsoftParity: patch.controlsoftParity ?? current.controlsoftParity,
      impact: patch.impact ?? current.impact,
      starred: patch.starred ?? current.starred,
      notes: patch.notes !== undefined ? patch.notes : current.notes,
      category: patch.category ?? current.category,
      isProductLaunch: patch.isProductLaunch ?? current.isProductLaunch,
      segments: nextSegments,
      controlsoftModules: nextSegments.map((s) => SEGMENT_MODULE_MAP[s]),
    };

    store.signals[index] = updated;
    await this.saveStore(store);
    return updated;
  }

  async deleteSignal(id: string): Promise<{ deleted: true; id: string }> {
    const store = await this.loadStore();
    const index = store.signals.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new NotFoundException(`Sinal "${id}" não encontrado.`);
    }
    store.signals.splice(index, 1);
    await this.saveStore(store);
    return { deleted: true, id };
  }

  async runProbe(
    competitorId?: string,
    useAi?: boolean,
  ): Promise<{
    run: ProbeRun;
    addedSignals: RadarSignal[];
    aiDigest: AiDigest | null;
  }> {
    let filter: CompetitorId | undefined;
    if (competitorId && competitorId !== 'all') {
      if (!VALID_COMPETITORS.has(competitorId as CompetitorId)) {
        throw new BadRequestException(
          `Concorrente inválido: "${competitorId}".`,
        );
      }
      filter = competitorId as CompetitorId;
    }

    const shouldUseAi =
      (useAi ?? true) && Boolean(this.aiRadar?.isEnabled());
    const startedAt = new Date().toISOString();
    const startMs = Date.now();

    const batch = await this.probeService.executeProbe(filter);

    const store = await this.loadStore();

    // Clear previous "new from last probe" flags before marking the new batch
    for (const existing of store.signals) {
      existing.isNewFromLastProbe = false;
    }

    const existingUrlSet = new Set(
      store.signals.map((s) => canonicalUrlKey(s.url)),
    );
    const existingTitleSet = new Set(
      store.signals.map((s) => `${s.competitorId}:${normalizeText(s.title)}`),
    );

    const addedSignals: RadarSignal[] = [];
    const addedPerSource = new Map<string, number>();

    for (const candidate of batch.candidates) {
      const urlKey = canonicalUrlKey(candidate.url);
      const titleKey = `${candidate.competitorId}:${normalizeText(candidate.title)}`;
      if (existingUrlSet.has(urlKey) || existingTitleSet.has(titleKey)) {
        continue;
      }
      existingUrlSet.add(urlKey);
      existingTitleSet.add(titleKey);
      addedSignals.push(candidate);
      addedPerSource.set(
        candidate.sourceLabel,
        (addedPerSource.get(candidate.sourceLabel) ?? 0) + 1,
      );
    }

    if (addedSignals.length > 0) {
      store.signals = [...addedSignals, ...store.signals];
    }

    let aiCleanedCount = 0;
    let aiError: string | undefined;
    if (shouldUseAi && this.aiRadar) {
      try {
        const curation = await this.aiRadar.curateSignalsAndBuildDigest(
          store.signals,
        );
        if (curation) {
          aiCleanedCount = this.applyCuration(store, curation);
        }
      } catch (err) {
        aiError = err instanceof Error ? err.message : String(err);
      }
    }

    const sourcesWithAdds = batch.sourceResults.map((sr) => ({
      ...sr,
      addedCount: addedPerSource.get(sr.label) ?? 0,
    }));

    const finishedAt = new Date().toISOString();
    const run: ProbeRun = {
      id: `run-${randomUUID().slice(0, 8)}`,
      startedAt,
      finishedAt,
      durationMs: Date.now() - startMs,
      competitorFilter: filter ?? 'all',
      totalFetched: batch.candidates.length,
      totalAdded: addedSignals.length,
      sources: sourcesWithAdds,
      aiUsed: shouldUseAi,
      aiDiscoveredCount: 0,
      aiCleanedCount,
      ...(aiError ? { aiError } : {}),
    };

    store.lastProbeAt = finishedAt;
    store.runs = [run, ...store.runs].slice(0, 25);
    await this.saveStore(store);

    return { run, addedSignals, aiDigest: store.aiDigest };
  }

  async curateWithAi(reevaluateAll = false): Promise<{
    removedCount: number;
    enrichedCount: number;
    aiDigest: AiDigest | null;
  }> {
    if (!this.aiRadar?.isEnabled()) {
      throw new BadRequestException(
        'Nenhuma chave de IA configurada no servidor (GEMINI_API_KEY ou OPENAI_API_KEY).',
      );
    }
    const store = await this.loadStore();
    try {
      const curation = await this.aiRadar.curateSignalsAndBuildDigest(
        store.signals,
        reevaluateAll,
      );
      if (!curation) {
        return {
          removedCount: 0,
          enrichedCount: 0,
          aiDigest: store.aiDigest,
        };
      }

      const removedCount = this.applyCuration(
        store,
        curation,
        reevaluateAll,
      );
      await this.saveStore(store);
      return {
        removedCount,
        enrichedCount: curation.enrichments.length,
        aiDigest: store.aiDigest,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new BadGatewayException(`Erro na IA: ${msg}`);
    }
  }

  async analyzeSignalWithAi(id: string): Promise<RadarSignal> {
    if (!this.aiRadar?.isEnabled()) {
      throw new BadRequestException(
        'Nenhuma chave de IA configurada no servidor (GEMINI_API_KEY ou OPENAI_API_KEY).',
      );
    }
    const store = await this.loadStore();
    const index = store.signals.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new NotFoundException(`Sinal "${id}" não encontrado.`);
    }

    const current = store.signals[index];
    try {
      const analysis = await this.aiRadar.analyzeSingleSignal(current);
      const nowIso = new Date().toISOString();

      const updated: RadarSignal = {
        ...current,
        summary: analysis.summary,
        controlsoftInsight: analysis.controlsoftInsight,
        impact: analysis.impact,
        segments: analysis.segments,
        controlsoftModules: analysis.segments.map((s) => SEGMENT_MODULE_MAP[s]),
        category: analysis.category,
        tags: analysis.tags.length > 0 ? analysis.tags : current.tags,
        controlsoftParity:
          current.controlsoftParity === 'nao_avaliado'
            ? analysis.suggestedParity
            : current.controlsoftParity,
        aiAnalyzed: true,
        aiAnalyzedAt: nowIso,
      };

      store.signals[index] = updated;
      await this.saveStore(store);
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new BadGatewayException(`Erro ao analisar com IA: ${msg}`);
    }
  }

  private applyCuration(
    store: RadarStoreData,
    curation: {
      dropIds: string[];
      enrichments: Array<{
        id: string;
        title: string;
        summary: string;
        controlsoftInsight: string;
        isProductLaunch: boolean;
        segments: AgroSegment[];
        category: SignalCategory;
        impact: ImpactLevel;
        relevanceScore: number;
        suggestedParity: ControlsoftParity;
        tags: string[];
      }>;
      digest: AiDigest;
    },
    allowParityRefresh = false,
  ): number {
    const dropSet = new Set(curation.dropIds);
    const beforeLen = store.signals.length;

    store.signals = store.signals.filter((s) => {
      if (!dropSet.has(s.id)) return true;
      const isProtected =
        s.isManual ||
        s.id.startsWith('seed-') ||
        s.starred ||
        s.status !== 'novo' ||
        s.notes.length > 0;
      return isProtected;
    });
    const removedCount = beforeLen - store.signals.length;

    const enrichMap = new Map(curation.enrichments.map((e) => [e.id, e]));
    const nowIso = new Date().toISOString();

    store.signals = store.signals.map((s) => {
      const enr = enrichMap.get(s.id);
      if (!enr) return s;
      const isUserCurated =
        s.isManual || s.starred || s.status !== 'novo' || s.notes.length > 0;
      const canUpdateParity =
        s.controlsoftParity === 'nao_avaliado' ||
        (allowParityRefresh && !isUserCurated && !s.id.startsWith('seed-'));

      return {
        ...s,
        title: enr.title || s.title,
        summary: enr.summary || s.summary,
        controlsoftInsight: enr.controlsoftInsight || s.controlsoftInsight,
        isProductLaunch: enr.isProductLaunch,
        segments: enr.segments.length > 0 ? enr.segments : s.segments,
        controlsoftModules: (enr.segments.length > 0
          ? enr.segments
          : s.segments
        ).map((seg) => SEGMENT_MODULE_MAP[seg]),
        category: enr.category,
        impact: enr.impact,
        relevanceScore: enr.relevanceScore,
        tags: enr.tags.length > 0 ? enr.tags : s.tags,
        controlsoftParity: canUpdateParity
          ? enr.suggestedParity
          : s.controlsoftParity,
        aiAnalyzed: true,
        aiAnalyzedAt: nowIso,
      };
    });

    store.aiDigest = {
      ...curation.digest,
      removedNoiseCount: removedCount,
    };

    return removedCount;
  }

  async getRuns(): Promise<ProbeRun[]> {
    const store = await this.loadStore();
    return store.runs;
  }

  async exportBriefing(
    filters: SignalFilters,
    format: 'md' | 'csv' = 'md',
  ): Promise<string> {
    const items = await this.listSignals(filters);

    if (format === 'csv') {
      const header = [
        'Concorrente',
        'Titulo',
        'Categoria',
        'Lancamento',
        'Segmentos',
        'Modulos ControlSoft',
        'Impacto',
        'Paridade ControlSoft',
        'Status',
        'Data Publicacao',
        'URL',
        'Notas',
      ].join(';');

      const rows = items.map((s) =>
        [
          csvCell(COMPETITOR_MAP[s.competitorId].shortName),
          csvCell(s.title),
          csvCell(s.category),
          csvCell(s.isProductLaunch ? 'Sim' : 'Nao'),
          csvCell(s.segments.join(', ')),
          csvCell(s.controlsoftModules.join(', ')),
          csvCell(s.impact),
          csvCell(s.controlsoftParity),
          csvCell(s.status),
          csvCell(s.publishedAt.slice(0, 10)),
          csvCell(s.url),
          csvCell(s.notes),
        ].join(';'),
      );

      return `\uFEFF${[header, ...rows].join('\n')}`;
    }

    const dateStr = new Date().toLocaleDateString('pt-BR');
    const lines: string[] = [
      `# Sonda Agro — Briefing Competitivo ControlSoft`,
      `Gerado em ${dateStr} · ${items.length} itens selecionados`,
      '',
    ];

    for (const comp of COMPETITORS) {
      const group = items.filter((s) => s.competitorId === comp.id);
      if (group.length === 0) continue;

      lines.push(`## ${comp.name} (${comp.flagshipProduct})`);
      lines.push('');
      for (const s of group) {
        lines.push(`### ${s.title}`);
        lines.push(
          `- **Impacto:** ${s.impact.toUpperCase()} | **Paridade CS:** ${s.controlsoftParity} | **Status:** ${s.status} | **Data:** ${s.publishedAt.slice(0, 10)}`,
        );
        lines.push(
          `- **Módulos ControlSoft:** ${s.controlsoftModules.join(', ')}`,
        );
        lines.push(`- **Resumo:** ${s.summary}`);
        if (s.notes) {
          lines.push(`- **Notas do setor:** ${s.notes}`);
        }
        lines.push(`- **Fonte:** ${s.url}`);
        lines.push('');
      }
    }

    return lines.join('\n');
  }

  private async loadStore(): Promise<RadarStoreData> {
    if (this.cache) return this.cache;

    const loaded = await this.storage.load();
    if (loaded && Array.isArray(loaded.signals)) {
      const { signals: sanitized, changed: cleanChanged } =
        sanitizeStoredSignals(loaded.signals);
      const currentVersion = loaded.version ?? 1;
      const { signals: migratedSignals, changed: migrateChanged } =
        currentVersion < 2
          ? reclassifyProbedSignals(sanitized)
          : { signals: sanitized, changed: false };

      this.cache = {
        version: 2,
        lastProbeAt: loaded.lastProbeAt ?? null,
        signals: migratedSignals,
        runs: Array.isArray(loaded.runs) ? loaded.runs : [],
        aiDigest: loaded.aiDigest ?? null,
      };
      if (cleanChanged || migrateChanged || currentVersion < 2) {
        await this.saveStore(this.cache);
      }
      return this.cache;
    }

    const initial: RadarStoreData = {
      version: 2,
      lastProbeAt: null,
      signals: structuredClone(SEED_SIGNALS),
      runs: [],
      aiDigest: null,
    };
    this.cache = initial;
    await this.saveStore(initial);
    return initial;
  }

  private async saveStore(data: RadarStoreData): Promise<void> {
    this.cache = data;
    await this.storage.save(data);
  }
}

function sanitizeStoredSignals(signals: RadarSignal[]): {
  signals: RadarSignal[];
  changed: boolean;
} {
  let changed = false;
  const dirtyPattern = /(<a\b|href=|&lt;|&gt;|news\.google\.com\/rss\/articles\/)/i;

  const cleaned = signals.map((s) => {
    const needsClean =
      dirtyPattern.test(s.title ?? '') || dirtyPattern.test(s.summary ?? '');
    if (!needsClean) return s;

    changed = true;
    const nextTitle = stripHtmlAndEntities(s.title ?? '') || s.title;
    const rawCleanSummary = stripHtmlAndEntities(s.summary ?? '');
    const nextSummary = buildCleanRssSummary(nextTitle, rawCleanSummary);

    return {
      ...s,
      title: nextTitle,
      summary: nextSummary,
    };
  });

  return { signals: cleaned, changed };
}

function reclassifyProbedSignals(signals: RadarSignal[]): {
  signals: RadarSignal[];
  changed: boolean;
} {
  let changed = false;
  const next = signals.map((s) => {
    if (s.isManual) return s;
    if (s.id === 'seed-maxicon-canopy-expansao' && s.isProductLaunch) {
      changed = true;
      return { ...s, isProductLaunch: false };
    }
    if (s.id.startsWith('seed-')) return s;

    const strict = classifySignal(s.competitorId, s.title, s.summary);
    if (strict.isProductLaunch !== s.isProductLaunch) {
      changed = true;
      return { ...s, isProductLaunch: strict.isProductLaunch };
    }
    return s;
  });
  return { signals: next, changed };
}

function canonicalUrlKey(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim());
    u.hash = '';
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}${u.search}`.toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

function csvCell(value: string): string {
  const safe = (value ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${safe}"`;
}
