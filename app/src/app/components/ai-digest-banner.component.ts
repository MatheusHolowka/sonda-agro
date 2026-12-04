import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { formatRelativePt } from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-ai-digest-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (store.overview()?.aiEnabled) {
      @if (store.overview()?.aiDigest; as digest) {
        <section
          class="card-elevated rounded-2xl border border-emerald-700/15 bg-gradient-to-br from-white via-white to-emerald-50/45 p-5"
          aria-label="Leitura executiva da IA"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-white"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-emerald-200"></span>
                <span>Leitura da IA · {{ digest.providerLabel || store.overview()?.aiProviderLabel || 'IA' }}</span>
              </span>
              <span class="font-mono text-[11px] text-slate-500">
                {{ digest.model }}
              </span>
              <span class="text-slate-300">·</span>
              <span class="tabular-nums text-[11px] text-slate-500">
                atualizado {{ formatTime(digest.generatedAt) }}
              </span>
              <span class="hidden text-[11px] text-slate-400 sm:inline">
                · {{ digest.analyzedCount }} analisados · {{ digest.removedNoiseCount }} ruídos removidos
              </span>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                [disabled]="store.curatingAi() || store.probing()"
                (click)="store.curateWithAi()"
                class="btn-press inline-flex items-center gap-1.5 rounded-lg border border-emerald-700/20 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
              >
                @if (store.curatingAi()) {
                  <span class="h-3 w-3 animate-spin rounded-full border-2 border-emerald-700/25 border-t-emerald-700"></span>
                  <span>Lendo radar…</span>
                } @else {
                  <span>Atualizar leitura IA</span>
                }
              </button>

              <button
                type="button"
                (click)="collapsed.set(!collapsed())"
                class="btn-press rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
              >
                {{ collapsed() ? 'Expandir' : 'Recolher' }}
              </button>
            </div>
          </div>

          <h2 class="mt-3 display-tight text-[15px] font-semibold text-slate-900 sm:text-base">
            {{ digest.headline }}
          </h2>

          @if (!collapsed()) {
            <div class="mt-4 grid grid-cols-1 gap-4 border-t border-slate-900/6 pt-4 lg:grid-cols-2">
              <div>
                <h3 class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Principais ferramentas detectadas
                </h3>
                <ul class="mt-2 space-y-1.5">
                  @for (hl of digest.highlights; track hl) {
                    <li class="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                      <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600"></span>
                      <span>{{ hl }}</span>
                    </li>
                  }
                </ul>
              </div>

              <div>
                <h3 class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Ações recomendadas para a ControlSoft
                </h3>
                <ul class="mt-2 space-y-1.5">
                  @for (act of digest.recommendedActions; track act) {
                    <li class="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                      <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500"></span>
                      <span>{{ act }}</span>
                    </li>
                  }
                </ul>
              </div>
            </div>
          }
        </section>
      } @else {
        <section class="card-elevated flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-700/15 bg-white px-4 py-3.5">
          <div class="flex items-center gap-2.5">
            <span class="h-2 w-2 rounded-full bg-emerald-600"></span>
            <p class="text-xs text-slate-700">
              <strong class="font-semibold text-slate-900">
                {{ store.overview()?.aiProviderLabel || 'IA' }} conectada ({{ store.overview()?.aiModel }}).
              </strong>
              Execute a leitura para limpar ruídos, gerar insights por módulo ControlSoft e atualizar o briefing.
            </p>
          </div>
          <button
            type="button"
            [disabled]="store.curatingAi() || store.probing()"
            (click)="store.curateWithAi()"
            class="btn-press rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {{ store.curatingAi() ? 'Analisando…' : 'Gerar leitura com IA' }}
          </button>
        </section>
      }
    }
  `,
})
export class AiDigestBannerComponent {
  readonly store = inject(RadarStore);
  readonly collapsed = signal(false);

  formatTime(iso: string): string {
    return formatRelativePt(iso);
  }
}
