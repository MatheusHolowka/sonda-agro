import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  COMPETITOR_FALLBACK_NAMES,
  SEGMENT_META,
  SourceRunResult,
  formatRelativePt,
} from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-probe-sources',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="space-y-6">
      <!-- Motor OpenAI Card -->
      <section class="card-elevated rounded-2xl border border-emerald-700/15 bg-gradient-to-br from-white to-emerald-50/35 p-5 sm:p-6">
        <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="display-tight text-base font-semibold text-slate-900">
                Motor de IA ({{ store.overview()?.aiProviderLabel || 'IA' }}) + Fontes dos Concorrentes
              </h2>
              @if (store.overview()?.aiEnabled) {
                <span class="rounded-full bg-emerald-700 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                  ATIVO · {{ store.overview()?.aiModel }}
                </span>
              } @else {
                <span class="rounded-full bg-slate-200 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                  DESATIVADO
                </span>
              }
            </div>
            <p class="mt-1 text-xs text-slate-600">
              A IA lê as publicações coletadas dos concorrentes, limpa duplicatas/vagas da base e gera insights específicos para os módulos da ControlSoft.
              <span class="tabular-nums font-mono text-slate-500">
                ({{ store.overview()?.aiAnalyzedCount ?? 0 }} itens analisados pela IA)
              </span>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            @if (store.overview()?.aiEnabled) {
              <button
                type="button"
                [disabled]="store.curatingAi() || store.probing()"
                (click)="store.curateWithAi()"
                class="btn-press rounded-xl border border-emerald-700/25 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
              >
                {{ store.curatingAi() ? 'Limpando e lendo…' : 'Limpar ruídos & ler com IA' }}
              </button>
            }

            <button
              type="button"
              [disabled]="store.probing()"
              (click)="store.runProbe()"
              class="btn-press rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {{ store.probing() ? 'Sondando com IA…' : 'Sondar fontes + IA agora' }}
            </button>
          </div>
        </div>
      </section>

      <!-- Per Competitor Cards -->
      <section class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        @for (comp of store.competitors(); track comp.id) {
          <article class="card-elevated rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div class="flex items-start justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span
                      class="h-3 w-3 rounded-full"
                      [style.background-color]="comp.accentColor"
                    ></span>
                    <h3 class="text-sm font-semibold text-slate-900">{{ comp.name }}</h3>
                  </div>
                  <p class="mt-0.5 font-mono text-[11px] text-slate-500">
                    {{ comp.flagshipProduct }}
                  </p>
                </div>

                <button
                  type="button"
                  [disabled]="store.probing()"
                  (click)="store.runProbe(comp.id)"
                  class="btn-press rounded-lg border border-slate-900/10 bg-[#F8F8F6] px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                >
                  @if (store.probing() && store.probingCompetitorId() === comp.id) {
                    Sondando…
                  } @else {
                    Sondar {{ comp.shortName }}
                  }
                </button>
              </div>

              <p class="mt-2.5 text-xs leading-relaxed text-slate-600">
                {{ comp.description }}
              </p>

              <div class="mt-2.5 flex flex-wrap gap-1.5">
                @for (seg of comp.primarySegments; track seg) {
                  <span class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {{ segmentMeta[seg].module }}
                  </span>
                }
              </div>
            </div>

            <!-- Sources List -->
            <div class="space-y-1.5 border-t border-slate-900/6 pt-3">
              @for (src of comp.sources; track src.id) {
                @let lastResult = lastSourceResult(src.id);
                <div class="flex items-center justify-between gap-2 rounded-lg bg-[#F8F8F6] px-3 py-2 text-xs">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-medium text-slate-800 truncate">{{ src.label }}</span>
                      <span class="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-500 ring-1 ring-slate-900/8">
                        {{ src.kind }}
                      </span>
                    </div>
                  </div>

                  <div class="shrink-0 flex items-center gap-2 font-mono text-[11px]">
                    @if (lastResult) {
                      @if (lastResult.ok) {
                        <span class="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-800">
                          OK · {{ lastResult.fetchedCount }} lidos · +{{ lastResult.addedCount }}
                        </span>
                      } @else {
                        <span
                          class="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700"
                          [title]="lastResult.error ?? 'Erro'"
                        >
                          Falha
                        </span>
                      }
                      <span class="tabular-nums text-slate-400">{{ lastResult.durationMs }}ms</span>
                    } @else {
                      <span class="text-slate-400">Aguardando sonda</span>
                    }
                  </div>
                </div>
              }
            </div>
          </article>
        }
      </section>

      <!-- Execution History -->
      <section class="card-elevated rounded-2xl p-5 sm:p-6">
        <h3 class="display-tight text-sm font-semibold text-slate-900">
          Histórico de Execuções da Sonda
        </h3>

        @if (store.runs().length === 0) {
          <p class="mt-3 text-xs text-slate-500">
            Nenhuma sonda ao vivo executada ainda nesta base. Clique em <strong>Executar Sonda</strong> no topo para buscar atualizações reais agora.
          </p>
        } @else {
          <div class="mt-3 overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-slate-900/8 text-[11px] uppercase tracking-wider text-slate-400">
                  <th class="py-2 pr-4">Quando</th>
                  <th class="py-2 pr-4">Escopo</th>
                  <th class="py-2 pr-4">Analisados</th>
                  <th class="py-2 pr-4">Novos salvos</th>
                  <th class="py-2 pr-4">Fontes OK</th>
                  <th class="py-2">Duração</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-900/6">
                @for (run of store.runs(); track run.id) {
                  <tr>
                    <td class="py-2.5 pr-4 text-slate-700">{{ formatDate(run.finishedAt) }}</td>
                    <td class="py-2.5 pr-4 font-medium text-slate-900">
                      {{ scopeLabel(run.competitorFilter) }}
                      @if (run.aiUsed) {
                        <span class="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-800">
                          IA +{{ run.aiDiscoveredCount ?? 0 }} / -{{ run.aiCleanedCount ?? 0 }}
                        </span>
                      }
                    </td>
                    <td class="tabular-nums py-2.5 pr-4 font-mono text-slate-600">{{ run.totalFetched }}</td>
                    <td class="tabular-nums py-2.5 pr-4 font-mono font-semibold text-emerald-700">
                      +{{ run.totalAdded }}
                    </td>
                    <td class="tabular-nums py-2.5 pr-4 font-mono text-slate-600">
                      {{ okSources(run.sources) }}/{{ run.sources.length }}
                    </td>
                    <td class="tabular-nums py-2.5 font-mono text-slate-500">
                      {{ (run.durationMs / 1000).toFixed(1) }}s
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `,
})
export class ProbeSourcesComponent {
  readonly store = inject(RadarStore);
  readonly segmentMeta = SEGMENT_META;

  private readonly latestBySourceId = computed(() => {
    const map = new Map<string, SourceRunResult>();
    const runs = this.store.runs();
    for (let i = runs.length - 1; i >= 0; i -= 1) {
      for (const s of runs[i].sources) {
        map.set(s.sourceId, s);
      }
    }
    return map;
  });

  lastSourceResult(sourceId: string): SourceRunResult | undefined {
    return this.latestBySourceId().get(sourceId);
  }

  okSources(sources: SourceRunResult[]): number {
    return sources.filter((s) => s.ok).length;
  }

  scopeLabel(filter: string): string {
    if (filter === 'all') return 'Todos os 5 concorrentes';
    return COMPETITOR_FALLBACK_NAMES[filter as keyof typeof COMPETITOR_FALLBACK_NAMES] ?? filter;
  }

  formatDate(iso: string): string {
    return formatRelativePt(iso);
  }
}
