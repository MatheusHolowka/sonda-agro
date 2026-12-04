import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  AgroSegment,
  CompetitorId,
  SEGMENT_META,
  STATUS_META,
  TriageStatus,
} from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="card-elevated rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5" aria-label="Filtros do radar">
      <!-- Row 1: Segments + Search -->
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Segmentos ControlSoft">
          <button
            type="button"
            (click)="store.selectedSegment.set('all')"
            class="btn-press inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset"
            [class]="
              store.selectedSegment() === 'all'
                ? 'bg-slate-900 text-white ring-slate-900'
                : 'bg-slate-50 text-slate-700 ring-slate-900/8 hover:bg-slate-100'
            "
          >
            <span>Todos os segmentos</span>
            <span class="tabular-nums font-mono text-[11px] opacity-75">
              {{ store.segmentCounts().all }}
            </span>
          </button>

          @for (seg of segments; track seg) {
            <button
              type="button"
              (click)="store.selectedSegment.set(seg)"
              class="btn-press inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset"
              [class]="
                store.selectedSegment() === seg
                  ? 'bg-emerald-700 text-white ring-emerald-700'
                  : 'bg-white text-slate-700 ring-slate-900/10 hover:bg-slate-50'
              "
            >
              <span>{{ segmentMeta[seg].short }}</span>
              <span class="tabular-nums font-mono text-[11px] opacity-75">
                {{ store.segmentCounts()[seg] }}
              </span>
            </button>
          }
        </div>

        <div class="relative w-full lg:w-72">
          <svg
            class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fill-rule="evenodd"
              d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
              clip-rule="evenodd"
            />
          </svg>
          <input
            type="search"
            [value]="store.searchQuery()"
            (input)="onSearch($event)"
            placeholder="Buscar ferramenta, IA, IBS/CBS, barter…"
            class="w-full rounded-xl border border-slate-900/10 bg-[#F8F8F6] py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
          />
        </div>
      </div>

      <!-- Row 2: Competitors + Quick Controls -->
      <div class="flex flex-col gap-3 border-t border-slate-900/6 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Concorrentes">
          <button
            type="button"
            (click)="store.selectedCompetitor.set('all')"
            class="btn-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium"
            [class]="
              store.selectedCompetitor() === 'all'
                ? 'bg-slate-900/8 text-slate-900'
                : 'text-slate-600 hover:bg-slate-900/4'
            "
          >
            <span>Todos</span>
            <span class="tabular-nums font-mono text-[11px] text-slate-500">
              {{ store.competitorCounts().all }}
            </span>
          </button>

          @for (comp of store.competitors(); track comp.id) {
            <button
              type="button"
              (click)="toggleCompetitor(comp.id)"
              class="btn-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium"
              [class]="
                store.selectedCompetitor() === comp.id
                  ? 'bg-slate-900/8 text-slate-900 ring-1 ring-inset ring-slate-900/15'
                  : 'text-slate-600 hover:bg-slate-900/4'
              "
            >
              <span
                class="h-2 w-2 rounded-full"
                [style.background-color]="comp.accentColor"
              ></span>
              <span>{{ comp.shortName }}</span>
              <span class="tabular-nums font-mono text-[11px] text-slate-500">
                {{ store.competitorCounts()[comp.id] }}
              </span>
            </button>
          }
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="store.onlyTools.set(!store.onlyTools())"
            class="btn-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-inset"
            [class]="
              store.onlyTools()
                ? 'bg-emerald-50 text-emerald-800 ring-emerald-600/25'
                : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
            "
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              [class]="store.onlyTools() ? 'bg-emerald-600' : 'bg-slate-400'"
            ></span>
            <span>Só lançamentos & ferramentas</span>
          </button>

          <button
            type="button"
            (click)="store.starredOnly.set(!store.starredOnly())"
            class="btn-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-inset"
            [class]="
              store.starredOnly()
                ? 'bg-amber-50 text-amber-800 ring-amber-600/25'
                : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
            "
          >
            <span>★ Favoritos</span>
          </button>

          <select
            aria-label="Filtrar por status de triagem"
            [value]="store.selectedStatus()"
            (change)="onStatusChange($event)"
            class="rounded-lg border border-slate-900/10 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
          >
            <option value="all">Todos os status</option>
            @for (st of statuses; track st) {
              <option [value]="st">{{ statusMeta[st].label }}</option>
            }
          </select>

          <select
            aria-label="Ordenar resultados"
            [value]="store.sortBy()"
            (change)="onSortChange($event)"
            class="rounded-lg border border-slate-900/10 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-emerald-700 focus:outline-none"
          >
            <option value="recent">Mais recentes</option>
            <option value="impact">Maior impacto</option>
            <option value="relevance">Maior relevância</option>
          </select>
        </div>
      </div>
    </section>
  `,
})
export class FilterBarComponent {
  readonly store = inject(RadarStore);
  readonly segmentMeta = SEGMENT_META;
  readonly statusMeta = STATUS_META;
  readonly segments: AgroSegment[] = [
    'armazem',
    'fazenda',
    'revenda',
    'comercializacao',
  ];
  readonly statuses: TriageStatus[] = [
    'novo',
    'em_analise',
    'roadmap',
    'monitorando',
    'descartado',
  ];

  toggleCompetitor(id: CompetitorId): void {
    this.store.selectedCompetitor.set(
      this.store.selectedCompetitor() === id ? 'all' : id,
    );
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.store.searchQuery.set(input.value);
  }

  onStatusChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.store.selectedStatus.set(select.value as TriageStatus | 'all');
  }

  onSortChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.store.sortBy.set(
      select.value as 'recent' | 'impact' | 'relevance',
    );
  }
}
