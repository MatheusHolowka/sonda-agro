import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { WorkspaceTab } from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-header-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="surface-glass sticky top-0 z-30 border-b border-slate-900/8">
      <div class="mx-auto max-w-[1360px] px-4 sm:px-6">
        <div class="flex h-16 items-center justify-between gap-4">
          <!-- Brand -->
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm"
              aria-hidden="true"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                <circle cx="12" cy="12" r="9" class="opacity-45" />
                <circle cx="12" cy="12" r="5" class="opacity-75" />
                <path d="M12 12L18.5 5.5" stroke-linecap="round" />
                <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h1 class="display-tight truncate text-[15px] font-semibold text-slate-900 sm:text-base">
                  Sonda Agro
                </h1>
                <span
                  class="hidden rounded-md bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-emerald-800 ring-1 ring-inset ring-emerald-700/15 sm:inline-block"
                >
                  ControlSoft
                </span>
              </div>
              <p class="hidden truncate text-[11px] text-slate-500 sm:block">
                Inteligência competitiva · Armazém, Fazenda, Revenda e Comercialização
              </p>
            </div>
          </div>

          <!-- Primary Navigation Tabs (Desktop) -->
          <nav
            class="hidden items-center gap-1 rounded-xl bg-slate-900/[0.045] p-1 md:flex"
            aria-label="Seções do radar"
          >
            @for (tab of tabs; track tab.id) {
              <button
                type="button"
                (click)="store.activeTab.set(tab.id)"
                class="btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors"
                [class]="
                  store.activeTab() === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                "
              >
                <span>{{ tab.label }}</span>
                @if (tab.id === 'radar') {
                  <span class="tabular-nums rounded-md bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                    {{ store.toolsCount() }}
                  </span>
                } @else if (tab.id === 'noticias') {
                  <span class="tabular-nums rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    {{ store.newsCount() }}
                  </span>
                }
              </button>
            }
          </nav>

          <!-- Actions -->
          <div class="flex items-center gap-2">
            <!-- Export menu -->
            <div class="relative">
              <button
                type="button"
                (click)="exportMenuOpen.set(!exportMenuOpen())"
                class="btn-press inline-flex items-center gap-1.5 rounded-lg border border-slate-900/10 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                title="Exportar briefing filtrado"
              >
                <svg class="h-3.5 w-3.5 text-slate-500" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10.75 2.75a.75.75 0 0 0-1.5 0v8.614L6.295 8.235a.75.75 0 1 0-1.09 1.03l4.25 4.5a.75.75 0 0 0 1.09 0l4.25-4.5a.75.75 0 0 0-1.09-1.03l-2.955 3.129V2.75Z" />
                  <path d="M3.5 12.75a.75.75 0 0 0-1.5 0v2.5A2.75 2.75 0 0 0 4.75 18h10.5A2.75 2.75 0 0 0 18 15.25v-2.5a.75.75 0 0 0-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5Z" />
                </svg>
                <span class="hidden sm:inline">Exportar</span>
              </button>

              @if (exportMenuOpen()) {
                <div
                  class="modal-panel absolute right-0 mt-1.5 w-44 rounded-xl bg-white p-1.5 text-xs z-40"
                >
                  <button
                    type="button"
                    (click)="export('md')"
                    class="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-100/70"
                  >
                    <span>Briefing Markdown</span>
                    <span class="font-mono text-[10px] text-slate-400">.md</span>
                  </button>
                  <button
                    type="button"
                    (click)="export('csv')"
                    class="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left font-medium text-slate-700 hover:bg-slate-100/70"
                  >
                    <span>Planilha Excel</span>
                    <span class="font-mono text-[10px] text-slate-400">.csv</span>
                  </button>
                </div>
              }
            </div>

            <button
              type="button"
              (click)="store.addModalOpen.set(true)"
              class="btn-press inline-flex items-center gap-1 rounded-lg border border-slate-900/10 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span class="text-sm leading-none text-emerald-700">+</span>
              <span class="hidden sm:inline">Registrar</span>
            </button>

            <button
              type="button"
              [disabled]="store.probing()"
              (click)="store.runProbe()"
              class="btn-press inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-75"
            >
              @if (store.probing()) {
                <span
                  class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden="true"
                ></span>
                <span>{{ store.overview()?.aiEnabled ? 'IA sondando…' : 'Sondando…' }}</span>
              } @else {
                <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fill-rule="evenodd" d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z" clip-rule="evenodd" />
                </svg>
                <span>{{ store.overview()?.aiEnabled ? 'Sondar com IA' : 'Executar Sonda' }}</span>
              }
            </button>
          </div>
        </div>

        <!-- Mobile Tabs -->
        <div class="flex gap-1 pb-2.5 md:hidden">
          @for (tab of tabs; track tab.id) {
            <button
              type="button"
              (click)="store.activeTab.set(tab.id)"
              class="btn-press flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium"
              [class]="
                store.activeTab() === tab.id
                  ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/8'
                  : 'text-slate-600'
              "
            >
              {{ tab.short }}
            </button>
          }
        </div>
      </div>
    </header>
  `,
})
export class HeaderBarComponent {
  readonly store = inject(RadarStore);
  readonly exportMenuOpen = signal(false);

  readonly tabs: Array<{ id: WorkspaceTab; label: string; short: string }> = [
    { id: 'radar', label: 'Ferramentas', short: 'Ferramentas' },
    { id: 'noticias', label: 'Notícias do Agro', short: 'Notícias' },
    { id: 'matriz', label: 'Matriz vs ControlSoft', short: 'Matriz' },
    { id: 'fontes', label: 'Sonda & Fontes', short: 'Fontes' },
  ];

  export(format: 'md' | 'csv'): void {
    this.exportMenuOpen.set(false);
    void this.store.exportBriefing(format);
  }
}
