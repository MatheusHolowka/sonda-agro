import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-toast-stack',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
      aria-live="polite"
    >
      @for (t of store.toasts(); track t.id) {
        <div
          class="toast-item pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-medium ring-1 ring-inset"
          [class]="
            t.tone === 'error'
              ? 'bg-rose-950 text-rose-50 ring-rose-500/30'
              : t.tone === 'success'
                ? 'bg-emerald-950 text-emerald-50 ring-emerald-500/30'
                : 'bg-slate-900 text-slate-50 ring-white/10'
          "
        >
          <span>{{ t.message }}</span>
          <button
            type="button"
            (click)="store.dismissToast(t.id)"
            class="rounded px-1.5 py-0.5 text-[11px] opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastStackComponent {
  readonly store = inject(RadarStore);
}
