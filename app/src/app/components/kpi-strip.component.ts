import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { formatRelativePt } from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-kpi-strip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Indicadores do radar">
      <div class="card-elevated rounded-2xl p-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-500">Ferramentas & Lançamentos</span>
          <span class="inline-flex h-2 w-2 rounded-full bg-emerald-600"></span>
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="tabular-nums display-tight text-2xl font-semibold text-slate-900">
            {{ store.overview()?.totalLaunches ?? 0 }}
          </span>
          <span class="tabular-nums text-xs text-slate-500">
            de {{ store.overview()?.totalSignals ?? 0 }} sinais
          </span>
        </div>
      </div>

      <div class="card-elevated rounded-2xl p-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-500">Impacto Crítico / Alto</span>
          <span class="inline-flex h-2 w-2 rounded-full bg-orange-500"></span>
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="tabular-nums display-tight text-2xl font-semibold text-slate-900">
            {{ store.overview()?.highImpactCount ?? 0 }}
          </span>
          <span class="text-xs text-slate-500">exigem atenção</span>
        </div>
      </div>

      <div class="card-elevated rounded-2xl p-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-500">Gaps vs ControlSoft</span>
          <span class="inline-flex h-2 w-2 rounded-full bg-rose-600"></span>
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="tabular-nums display-tight text-2xl font-semibold text-slate-900">
            {{ store.overview()?.gapsCount ?? 0 }}
          </span>
          <span class="tabular-nums text-xs text-slate-500">
            + {{ store.overview()?.partialCount ?? 0 }} parciais
          </span>
        </div>
      </div>

      <div class="card-elevated rounded-2xl p-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-medium text-slate-500">Última Sonda</span>
          <span
            class="inline-flex h-2 w-2 rounded-full"
            [class]="store.probing() ? 'bg-emerald-500 animate-ping' : 'bg-sky-500'"
          ></span>
        </div>
        <div class="mt-2 flex items-baseline justify-between gap-2">
          <span class="tabular-nums display-tight text-xl font-semibold text-slate-900 sm:text-2xl">
            {{ lastProbeText() }}
          </span>
          <span class="tabular-nums font-mono text-[11px] text-slate-500">
            {{ store.overview()?.totalSources ?? 11 }} fontes
          </span>
        </div>
      </div>
    </section>
  `,
})
export class KpiStripComponent {
  readonly store = inject(RadarStore);
  readonly lastProbeText = computed(() =>
    formatRelativePt(this.store.overview()?.lastProbeAt),
  );
}
