import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  CATEGORY_META,
  COMPETITOR_FALLBACK_COLORS,
  COMPETITOR_FALLBACK_NAMES,
  IMPACT_META,
  PARITY_META,
  RadarSignal,
  SEGMENT_META,
  STATUS_META,
  formatRelativePt,
} from '../core/radar.models';

@Component({
  selector: 'app-signal-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  template: `
    <article
      (click)="open.emit(signal().id)"
      class="card-elevated card-elevated-interactive stagger-card group flex h-full cursor-pointer flex-col justify-between gap-4 rounded-2xl p-5"
      [style.animation-delay.ms]="animationDelay()"
    >
      <div class="flex flex-1 flex-col">
        <!-- Top metadata row -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <span
                class="h-2.5 w-2.5 rounded-full ring-2 ring-white"
                [style.background-color]="competitorColor()"
              ></span>
              {{ competitorName() }}
            </span>

            @if (signal().isNewFromLastProbe) {
              <span
                class="rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white"
              >
                Novo na sonda
              </span>
            }

            @if (signal().sourceKind === 'openai_web') {
              <span
                class="rounded-md bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-800 ring-1 ring-inset ring-emerald-700/20"
              >
                OpenAI Web
              </span>
            } @else if (signal().aiAnalyzed) {
              <span
                class="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600"
              >
                IA
              </span>
            }

            <span
              class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset"
              [class]="categoryInfo().badgeClass"
            >
              {{ categoryInfo().label }}
            </span>

            <span
              class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset"
              [class]="impactInfo().badgeClass"
            >
              <span class="h-1.5 w-1.5 rounded-full" [class]="impactInfo().dotClass"></span>
              {{ impactInfo().label }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <span class="tabular-nums font-mono text-[11px] text-slate-400">
              {{ dateText() }}
            </span>

            <button
              type="button"
              (click)="onToggleStar($event)"
              class="btn-press flex h-7 w-7 items-center justify-center rounded-lg text-sm transition-colors hover:bg-slate-100"
              [class]="signal().starred ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500'"
              [attr.aria-label]="signal().starred ? 'Remover dos favoritos' : 'Favoritar'"
              title="Favoritar"
            >
              {{ signal().starred ? '★' : '☆' }}
            </button>
          </div>
        </div>

        <!-- Title & Summary -->
        <h3
          class="mt-3 text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-emerald-800 sm:text-base"
        >
          {{ signal().title }}
        </h3>
        <p class="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-slate-600">
          {{ signal().summary }}
        </p>

        <!-- ControlSoft AI insight (padded outer wrapper avoids line-clamp clipping) -->
        @if (signal().controlsoftInsight) {
          <div
            class="mt-3 rounded-xl bg-emerald-50/75 px-3 py-2 ring-1 ring-inset ring-emerald-700/12"
          >
            <p class="line-clamp-2 text-xs leading-relaxed text-emerald-900">
              <span class="font-semibold">ControlSoft:</span> {{ signal().controlsoftInsight }}
            </p>
          </div>
        }
      </div>

      <!-- Footer -->
      <div class="mt-auto pt-1">
        <div class="flex flex-wrap items-center gap-1.5">
          @for (seg of signal().segments; track seg) {
            <span
              class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {{ segmentMeta[seg].module }}
            </span>
          }

          <span
            class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset"
            [class]="parityInfo().badgeClass"
          >
            {{ parityInfo().label }}
          </span>

          <span
            class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset"
            [class]="statusInfo().pillClass"
          >
            {{ statusInfo().label }}
          </span>
        </div>

        <div
          class="mt-3 flex items-center justify-between gap-3 border-t border-slate-900/6 pt-2.5 text-[11px] text-slate-500"
        >
          <span class="truncate">
            {{ signal().sourceLabel }}
          </span>
          <a
            [href]="signal().url"
            target="_blank"
            rel="noopener noreferrer"
            (click)="$event.stopPropagation()"
            class="btn-press inline-flex shrink-0 items-center gap-1 font-medium text-emerald-700 hover:text-emerald-900"
          >
            <span>Abrir fonte</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  `,
})
export class SignalCardComponent {
  readonly signal = input.required<RadarSignal>();
  readonly index = input<number>(0);

  readonly open = output<string>();
  readonly toggleStar = output<{ id: string; starred: boolean }>();

  readonly segmentMeta = SEGMENT_META;

  readonly competitorColor = computed(
    () => COMPETITOR_FALLBACK_COLORS[this.signal().competitorId],
  );
  readonly competitorName = computed(
    () => COMPETITOR_FALLBACK_NAMES[this.signal().competitorId],
  );
  readonly categoryInfo = computed(() => CATEGORY_META[this.signal().category]);
  readonly impactInfo = computed(() => IMPACT_META[this.signal().impact]);
  readonly parityInfo = computed(
    () => PARITY_META[this.signal().controlsoftParity],
  );
  readonly statusInfo = computed(() => STATUS_META[this.signal().status]);
  readonly dateText = computed(() => formatRelativePt(this.signal().publishedAt));
  readonly animationDelay = computed(() => Math.min(this.index(), 8) * 35);

  onToggleStar(event: Event): void {
    event.stopPropagation();
    const s = this.signal();
    this.toggleStar.emit({ id: s.id, starred: !s.starred });
  }
}
