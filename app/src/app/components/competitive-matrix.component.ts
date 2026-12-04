import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  AgroSegment,
  CATEGORY_META,
  CompetitorId,
  RadarSignal,
  SEGMENT_META,
  SignalCategory,
} from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

interface MatrixCell {
  competitorId: CompetitorId;
  segment: AgroSegment;
  count: number;
  gaps: number;
  topTitle: string | null;
}

@Component({
  selector: 'app-competitive-matrix',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="space-y-6">
      <!-- Heatmap Matrix -->
      <section class="card-elevated rounded-2xl p-5 sm:p-6">
        <div class="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="display-tight text-base font-semibold text-slate-900">
              Matriz Concorrentes × Segmentos ControlSoft
            </h2>
            <p class="text-xs text-slate-500">
              Clique em qualquer célula para filtrar os lançamentos e ferramentas daquela interseção.
            </p>
          </div>
          <span class="font-mono text-[11px] text-slate-400">
            5 concorrentes · 4 módulos CS
          </span>
        </div>

        <div class="mt-5 overflow-x-auto">
          <table class="w-full min-w-[740px] border-separate border-spacing-2 text-left">
            <thead>
              <tr>
                <th class="w-48 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Concorrente
                </th>
                @for (seg of segments; track seg) {
                  <th class="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <div>{{ segmentMeta[seg].short }}</div>
                    <div class="font-mono text-[10px] font-normal text-slate-400">
                      {{ segmentMeta[seg].module }}
                    </div>
                  </th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of matrixRows(); track row.competitorId) {
                <tr>
                  <td class="rounded-xl bg-[#F8F8F6] px-3 py-3 align-top">
                    <div class="flex items-center gap-2">
                      <span
                        class="h-2.5 w-2.5 shrink-0 rounded-full"
                        [style.background-color]="row.accentColor"
                      ></span>
                      <span class="text-xs font-semibold text-slate-900">{{ row.name }}</span>
                    </div>
                    <div class="mt-1 text-[11px] text-slate-500 leading-snug">
                      {{ row.flagshipProduct }}
                    </div>
                  </td>

                  @for (cell of row.cells; track cell.segment) {
                    <td class="p-0 align-stretch">
                      <button
                        type="button"
                        (click)="store.drillDown(cell.competitorId, cell.segment)"
                        class="btn-press flex h-full w-full flex-col justify-between rounded-xl p-3 text-left ring-1 ring-inset transition-colors"
                        [class]="cellClass(cell.count, cell.gaps)"
                      >
                        <div class="flex items-center justify-between gap-2 w-full">
                          <span class="tabular-nums font-mono text-sm font-semibold text-slate-900">
                            {{ cell.count }}
                            <span class="font-sans text-[11px] font-normal text-slate-500">
                              {{ cell.count === 1 ? 'ferramenta' : 'ferramentas' }}
                            </span>
                          </span>

                          @if (cell.gaps > 0) {
                            <span class="tabular-nums rounded-md bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-800">
                              {{ cell.gaps }} gap
                            </span>
                          }
                        </div>

                        <p class="mt-2 line-clamp-2 text-[11px] leading-snug text-slate-600">
                          {{ cell.topTitle ?? 'Sem lançamentos registrados neste segmento.' }}
                        </p>
                      </button>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Hot Themes Breakdown -->
      <section class="card-elevated rounded-2xl p-5 sm:p-6">
        <h3 class="display-tight text-sm font-semibold text-slate-900">
          Distribuição por Frente Tecnológica (Onde os concorrentes estão investindo)
        </h3>
        <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          @for (cat of categoryBreakdown(); track cat.id) {
            <button
              type="button"
              (click)="openCategory(cat.id)"
              class="btn-press flex items-center justify-between rounded-xl border border-slate-900/8 bg-[#F8F8F6] px-4 py-3 text-left hover:bg-white"
            >
              <div class="min-w-0 pr-3">
                <span
                  class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset"
                  [class]="cat.badgeClass"
                >
                  {{ cat.label }}
                </span>
                <p class="mt-1.5 truncate text-[11px] text-slate-500">
                  {{ cat.topExample }}
                </p>
              </div>
              <span class="tabular-nums font-mono text-lg font-semibold text-slate-900">
                {{ cat.count }}
              </span>
            </button>
          }
        </div>
      </section>
    </div>
  `,
})
export class CompetitiveMatrixComponent {
  readonly store = inject(RadarStore);
  readonly segmentMeta = SEGMENT_META;
  readonly segments: AgroSegment[] = [
    'armazem',
    'fazenda',
    'revenda',
    'comercializacao',
  ];

  readonly matrixRows = computed(() => {
    const signals = this.store.signals().filter((s) => s.isProductLaunch);
    return this.store.competitors().map((comp) => {
      const compSignals = signals.filter((s) => s.competitorId === comp.id);
      const cells: MatrixCell[] = this.segments.map((seg) => {
        const matched = compSignals
          .filter((s) => s.segments.includes(seg))
          .sort((a, b) => b.relevanceScore - a.relevanceScore);
        return {
          competitorId: comp.id,
          segment: seg,
          count: matched.length,
          gaps: matched.filter((m) => m.controlsoftParity === 'gap').length,
          topTitle: matched[0]?.title ?? null,
        };
      });

      return {
        competitorId: comp.id,
        name: comp.shortName,
        flagshipProduct: comp.flagshipProduct,
        accentColor: comp.accentColor,
        cells,
      };
    });
  });

  readonly categoryBreakdown = computed(() => {
    const signals = this.store.signals();
    const cats = Object.keys(CATEGORY_META) as SignalCategory[];
    return cats
      .map((id) => {
        const items: RadarSignal[] = signals.filter((s) => s.category === id);
        return {
          id,
          label: CATEGORY_META[id].label,
          badgeClass: CATEGORY_META[id].badgeClass,
          count: items.length,
          topExample: items[0]?.title ?? 'Nenhum registro ainda',
        };
      })
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count);
  });

  cellClass(count: number, gaps: number): string {
    if (gaps > 0) {
      return 'bg-rose-50/55 ring-rose-600/20 hover:bg-rose-50';
    }
    if (count >= 2) {
      return 'bg-emerald-50/55 ring-emerald-700/20 hover:bg-emerald-50';
    }
    if (count === 1) {
      return 'bg-white ring-slate-900/10 hover:bg-slate-50';
    }
    return 'bg-slate-50/60 ring-slate-900/6 hover:bg-slate-100/60';
  }

  openCategory(cat: SignalCategory): void {
    this.store.resetFilters();
    this.store.selectedCategory.set(cat);
    this.store.onlyTools.set(cat !== 'conteudo_tendencia');
    this.store.activeTab.set('radar');
  }
}
