import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  AgroSegment,
  AiDigest,
  CompetitorId,
  CompetitorProfile,
  ControlsoftCatalog,
  CreateSignalPayload,
  ImpactLevel,
  ProbeRun,
  RadarOverview,
  RadarSignal,
  SignalCategory,
  ToastMessage,
  TriageStatus,
  UpdateSignalPayload,
  WorkspaceTab,
} from './radar.models';

const IMPACT_ORDER: Record<ImpactLevel, number> = {
  critico: 4,
  alto: 3,
  medio: 2,
  baixo: 1,
};

@Injectable({ providedIn: 'root' })
export class RadarStore {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '/api/radar';

  // Server state
  readonly overview = signal<RadarOverview | null>(null);
  readonly competitors = signal<CompetitorProfile[]>([]);
  readonly controlsoftCatalog = signal<ControlsoftCatalog | null>(null);
  readonly signals = signal<RadarSignal[]>([]);
  readonly runs = signal<ProbeRun[]>([]);
  readonly loading = signal<boolean>(false);
  readonly probing = signal<boolean>(false);
  readonly curatingAi = signal<boolean>(false);
  readonly analyzingSignalId = signal<string | null>(null);
  readonly probingCompetitorId = signal<CompetitorId | 'all' | null>(null);
  readonly apiOffline = signal<boolean>(false);
  readonly error = signal<string | null>(null);

  // Filter & navigation state
  readonly activeTab = signal<WorkspaceTab>('radar');
  readonly selectedCompetitor = signal<CompetitorId | 'all'>('all');
  readonly selectedSegment = signal<AgroSegment | 'all'>('all');
  readonly selectedCategory = signal<SignalCategory | 'all'>('all');
  readonly selectedStatus = signal<TriageStatus | 'all'>('all');
  readonly starredOnly = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly sortBy = signal<'recent' | 'impact' | 'relevance'>('recent');

  // UI state
  readonly selectedSignalId = signal<string | null>(null);
  readonly addModalOpen = signal<boolean>(false);
  readonly toasts = signal<ToastMessage[]>([]);

  readonly selectedSignal = computed(() => {
    const id = this.selectedSignalId();
    if (!id) return null;
    return this.signals().find((s) => s.id === id) ?? null;
  });

  readonly toolsCount = computed(
    () => this.signals().filter((s) => s.isProductLaunch).length,
  );

  readonly newsCount = computed(
    () => this.signals().filter((s) => !s.isProductLaunch).length,
  );

  readonly filteredSignals = computed(() => {
    const tab = this.activeTab();
    const wantTools = tab !== 'noticias';
    const comp = this.selectedCompetitor();
    const seg = this.selectedSegment();
    const cat = this.selectedCategory();
    const st = this.selectedStatus();
    const starred = this.starredOnly();
    const q = normalizeSearch(this.searchQuery());
    const sort = this.sortBy();

    const list = this.signals().filter((item) => {
      if (wantTools && !item.isProductLaunch) return false;
      if (!wantTools && item.isProductLaunch) return false;
      if (comp !== 'all' && item.competitorId !== comp) return false;
      if (seg !== 'all' && !item.segments.includes(seg)) return false;
      if (cat !== 'all' && item.category !== cat) return false;
      if (st !== 'all' && item.status !== st) return false;
      if (starred && !item.starred) return false;
      if (q) {
        const hay = normalizeSearch(
          `${item.title} ${item.summary} ${item.notes} ${item.tags.join(' ')} ${item.sourceLabel}`,
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === 'impact') {
        const diff = IMPACT_ORDER[b.impact] - IMPACT_ORDER[a.impact];
        if (diff !== 0) return diff;
        return b.relevanceScore - a.relevanceScore;
      }
      if (sort === 'relevance') {
        const diff = b.relevanceScore - a.relevanceScore;
        if (diff !== 0) return diff;
      }
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  });

  readonly competitorCounts = computed(() => {
    const wantTools = this.activeTab() !== 'noticias';
    const counts: Record<CompetitorId | 'all', number> = {
      all: 0,
      maxicon: 0,
      siagri: 0,
      aegro: 0,
      plantae: 0,
      totvs: 0,
    };
    for (const s of this.signals()) {
      if (wantTools && !s.isProductLaunch) continue;
      if (!wantTools && s.isProductLaunch) continue;
      counts.all += 1;
      counts[s.competitorId] += 1;
    }
    return counts;
  });

  readonly segmentCounts = computed(() => {
    const wantTools = this.activeTab() !== 'noticias';
    const counts: Record<AgroSegment | 'all', number> = {
      all: 0,
      armazem: 0,
      fazenda: 0,
      revenda: 0,
      comercializacao: 0,
    };
    for (const s of this.signals()) {
      if (wantTools && !s.isProductLaunch) continue;
      if (!wantTools && s.isProductLaunch) continue;
      counts.all += 1;
      for (const seg of s.segments) {
        counts[seg] += 1;
      }
    }
    return counts;
  });

  async loadAll(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [overview, competitors, catalog, signals, runs] = await Promise.all([
        firstValueFrom(this.http.get<RadarOverview>(`${this.apiBase}/overview`)),
        firstValueFrom(
          this.http.get<CompetitorProfile[]>(`${this.apiBase}/competitors`),
        ),
        firstValueFrom(
          this.http.get<ControlsoftCatalog>(
            `${this.apiBase}/controlsoft-catalog`,
          ),
        ),
        firstValueFrom(this.http.get<RadarSignal[]>(`${this.apiBase}/items`)),
        firstValueFrom(this.http.get<ProbeRun[]>(`${this.apiBase}/runs`)),
      ]);
      this.overview.set(overview);
      this.competitors.set(competitors);
      this.controlsoftCatalog.set(catalog);
      this.signals.set(signals);
      this.runs.set(runs);
      this.apiOffline.set(false);
    } catch {
      this.apiOffline.set(true);
      this.error.set(
        'Não foi possível conectar na API do Sonda Agro (porta 3000).',
      );
    } finally {
      this.loading.set(false);
    }
  }

  async runProbe(competitorId?: CompetitorId, useAi = true): Promise<void> {
    if (this.probing()) return;
    this.probing.set(true);
    this.probingCompetitorId.set(competitorId ?? 'all');

    try {
      const result = await firstValueFrom(
        this.http.post<{
          run: ProbeRun;
          addedSignals: RadarSignal[];
          aiDigest: AiDigest | null;
        }>(
          `${this.apiBase}/probe`,
          competitorId ? { competitorId, useAi } : { useAi },
        ),
      );
      await this.loadAll();

      const added = result.run.totalAdded;
      const cleaned = result.run.aiCleanedCount ?? 0;
      const providerLabel = this.overview()?.aiProviderLabel || 'IA';
      const parts: string[] = [];
      parts.push(
        added > 0
          ? `${added} novo(s) registro(s)`
          : `${result.run.totalFetched} itens verificados`,
      );
      if (cleaned > 0) parts.push(`${cleaned} ruído(s) removido(s)`);

      if (result.run.aiError) {
        this.showToast(
          `Sonda concluída (${parts.join(' · ')}), mas ${providerLabel} falhou: ${result.run.aiError}`,
          'error',
        );
      } else {
        this.showToast(
          `Sonda concluída: ${parts.join(' · ')}.`,
          added > 0 || cleaned > 0 ? 'success' : 'info',
        );
      }
    } catch {
      this.showToast('Falha ao executar a sonda ao vivo.', 'error');
    } finally {
      this.probing.set(false);
      this.probingCompetitorId.set(null);
    }
  }

  async curateWithAi(reevaluateAll = false): Promise<void> {
    if (this.curatingAi() || this.probing()) return;
    this.curatingAi.set(true);
    const providerLabel = this.overview()?.aiProviderLabel || 'IA';
    try {
      const res = await firstValueFrom(
        this.http.post<{
          removedCount: number;
          enrichedCount: number;
          aiDigest: AiDigest | null;
        }>(`${this.apiBase}/ai-curate`, { reevaluateAll }),
      );
      await this.loadAll();
      this.showToast(
        `${providerLabel} atualizou o radar: ${res.enrichedCount} analisado(s), ${res.removedCount} ruído(s) removido(s).`,
        'success',
      );
    } catch (err: unknown) {
      const msg =
        (err as { error?: { message?: string } })?.error?.message ||
        `Falha ao executar leitura com ${providerLabel}.`;
      this.showToast(msg, 'error');
    } finally {
      this.curatingAi.set(false);
    }
  }

  async analyzeSignalWithAi(id: string): Promise<void> {
    if (this.analyzingSignalId()) return;
    this.analyzingSignalId.set(id);
    const providerLabel = this.overview()?.aiProviderLabel || 'IA';
    try {
      const updated = await firstValueFrom(
        this.http.post<RadarSignal>(`${this.apiBase}/items/${id}/analyze`, {}),
      );
      this.signals.update((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      const overview = await firstValueFrom(
        this.http.get<RadarOverview>(`${this.apiBase}/overview`),
      );
      this.overview.set(overview);
      this.showToast(`Análise aprofundada (${providerLabel}) concluída.`, 'success');
    } catch (err: unknown) {
      const msg =
        (err as { error?: { message?: string } })?.error?.message ||
        `Erro ao analisar item com ${providerLabel}.`;
      this.showToast(msg, 'error');
    } finally {
      this.analyzingSignalId.set(null);
    }
  }

  async updateSignal(id: string, patch: UpdateSignalPayload): Promise<void> {
    const snapshot = this.signals();
    this.signals.update((items) =>
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );

    try {
      const updated = await firstValueFrom(
        this.http.patch<RadarSignal>(`${this.apiBase}/items/${id}`, patch),
      );
      this.signals.update((items) =>
        items.map((item) => (item.id === id ? updated : item)),
      );
      const overview = await firstValueFrom(
        this.http.get<RadarOverview>(`${this.apiBase}/overview`),
      );
      this.overview.set(overview);
    } catch {
      this.signals.set(snapshot);
      this.showToast('Não foi possível salvar alteração no item.', 'error');
    }
  }

  async createSignal(payload: CreateSignalPayload): Promise<boolean> {
    try {
      const created = await firstValueFrom(
        this.http.post<RadarSignal>(`${this.apiBase}/items`, payload),
      );
      this.signals.update((items) => [created, ...items]);
      const overview = await firstValueFrom(
        this.http.get<RadarOverview>(`${this.apiBase}/overview`),
      );
      this.overview.set(overview);
      this.addModalOpen.set(false);
      this.selectedSignalId.set(created.id);
      this.showToast('Lançamento registrado no Sonda Agro.', 'success');
      return true;
    } catch {
      this.showToast('Erro ao registrar lançamento. Verifique os campos.', 'error');
      return false;
    }
  }

  async deleteSignal(id: string): Promise<void> {
    const snapshot = this.signals();
    this.signals.update((items) => items.filter((s) => s.id !== id));
    if (this.selectedSignalId() === id) {
      this.selectedSignalId.set(null);
    }

    try {
      await firstValueFrom(this.http.delete(`${this.apiBase}/items/${id}`));
      const overview = await firstValueFrom(
        this.http.get<RadarOverview>(`${this.apiBase}/overview`),
      );
      this.overview.set(overview);
      this.showToast('Registro removido.', 'info');
    } catch {
      this.signals.set(snapshot);
      this.showToast('Falha ao remover registro.', 'error');
    }
  }

  async exportBriefing(format: 'md' | 'csv'): Promise<void> {
    let params = new HttpParams().set('format', format);
    if (this.selectedCompetitor() !== 'all') {
      params = params.set('competitor', this.selectedCompetitor());
    }
    if (this.selectedSegment() !== 'all') {
      params = params.set('segment', this.selectedSegment());
    }
    if (this.selectedCategory() !== 'all') {
      params = params.set('category', this.selectedCategory());
    }
    if (this.selectedStatus() !== 'all') {
      params = params.set('status', this.selectedStatus());
    }
    if (this.activeTab() !== 'noticias') {
      params = params.set('onlyTools', 'true');
    }
    if (this.starredOnly()) {
      params = params.set('starredOnly', 'true');
    }
    if (this.searchQuery().trim()) {
      params = params.set('q', this.searchQuery().trim());
    }

    try {
      const content = await firstValueFrom(
        this.http.get(`${this.apiBase}/export`, {
          params,
          responseType: 'text',
        }),
      );
      const blob = new Blob([content], {
        type:
          format === 'csv'
            ? 'text/csv;charset=utf-8;'
            : 'text/markdown;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sonda-agro-briefing.${format}`;
      link.click();
      URL.revokeObjectURL(url);
      this.showToast(
        `Briefing exportado em ${format.toUpperCase()}.`,
        'success',
      );
    } catch {
      this.showToast('Erro ao exportar briefing.', 'error');
    }
  }

  drillDown(competitor: CompetitorId | 'all', segment: AgroSegment | 'all'): void {
    this.selectedCompetitor.set(competitor);
    this.selectedSegment.set(segment);
    this.activeTab.set('radar');
  }

  resetFilters(): void {
    this.selectedCompetitor.set('all');
    this.selectedSegment.set('all');
    this.selectedCategory.set('all');
    this.selectedStatus.set('all');
    this.starredOnly.set(false);
    this.searchQuery.set('');
  }

  showToast(message: string, tone: 'success' | 'info' | 'error' = 'info'): void {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.toasts.update((list) => [...list.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      this.toasts.update((list) => list.filter((t) => t.id !== id));
    }, 4200);
  }

  dismissToast(id: string): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
