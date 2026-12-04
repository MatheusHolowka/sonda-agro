import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import {
  CATEGORY_META,
  COMPETITOR_FALLBACK_COLORS,
  COMPETITOR_FALLBACK_NAMES,
  ControlsoftParity,
  IMPACT_META,
  ImpactLevel,
  PARITY_META,
  SEGMENT_META,
  STATUS_META,
  TriageStatus,
} from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-signal-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.selectedSignal(); as item) {
      <div
        class="fixed inset-0 z-50 flex justify-end"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="item.title"
      >
        <div
          class="drawer-backdrop fixed inset-0 bg-slate-900/30 backdrop-blur-[2px]"
          (click)="close()"
        ></div>

        <aside
          class="drawer-panel relative z-10 flex h-full w-full max-w-xl flex-col bg-white border-l border-slate-900/10"
        >
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 border-b border-slate-900/8 px-6 py-4">
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <span
                  class="h-2.5 w-2.5 rounded-full"
                  [style.background-color]="colorOf(item.competitorId)"
                ></span>
                <span class="text-xs font-semibold text-slate-800">
                  {{ nameOf(item.competitorId) }}
                </span>
                <span class="text-slate-300">·</span>
                <span class="font-mono text-[11px] text-slate-500">
                  {{ formattedDate() }}
                </span>
              </div>
              <p class="text-[11px] text-slate-500">
                {{ item.sourceLabel }}
              </p>
            </div>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                (click)="store.updateSignal(item.id, { starred: !item.starred })"
                class="btn-press rounded-lg px-2 py-1 text-base hover:bg-slate-100"
                [class]="item.starred ? 'text-amber-500' : 'text-slate-400'"
                title="Favoritar"
              >
                {{ item.starred ? '★' : '☆' }}
              </button>
              <button
                type="button"
                (click)="close()"
                class="btn-press rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                Fechar · Esc
              </button>
            </div>
          </div>

          <!-- Scrollable body -->
          <div class="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            <div>
              <div class="flex flex-wrap items-center gap-1.5 mb-2.5">
                <span
                  class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset"
                  [class]="categoryMeta[item.category].badgeClass"
                >
                  {{ categoryMeta[item.category].label }}
                </span>
                <span class="tabular-nums rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                  Score {{ item.relevanceScore }}/100
                </span>
              </div>

              <h2 class="display-tight text-lg font-semibold leading-snug text-slate-900">
                {{ item.title }}
              </h2>
              <p class="mt-3 text-sm leading-relaxed text-slate-600">
                {{ item.summary }}
              </p>

              <a
                [href]="item.url"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-press mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 bg-[#F8F8F6] px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                <span>Abrir publicação original</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>

            <!-- Análise da IA para a ControlSoft -->
            <div class="rounded-2xl border border-emerald-700/15 bg-emerald-50/45 p-4 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold text-emerald-950">
                  Análise da IA para a ControlSoft
                </span>
                @if (store.overview()?.aiEnabled) {
                  <button
                    type="button"
                    [disabled]="store.analyzingSignalId() === item.id"
                    (click)="store.analyzeSignalWithAi(item.id)"
                    class="btn-press inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-700/20 hover:bg-emerald-50 disabled:opacity-60"
                  >
                    @if (store.analyzingSignalId() === item.id) {
                      <span class="h-3 w-3 animate-spin rounded-full border-2 border-emerald-700/25 border-t-emerald-700"></span>
                      <span>Analisando…</span>
                    } @else {
                      <span>Aprofundar com {{ store.overview()?.aiProviderLabel || 'IA' }}</span>
                    }
                  </button>
                }
              </div>

              @if (item.controlsoftInsight) {
                <p class="text-xs leading-relaxed text-emerald-950/90">
                  {{ item.controlsoftInsight }}
                </p>
              } @else {
                <p class="text-xs text-slate-500">
                  Clique em <strong>Aprofundar com {{ store.overview()?.aiProviderLabel || 'IA' }}</strong> para ler o artigo completo e avaliar o impacto para a ControlSoft.
                </p>
              }
            </div>

            <!-- ControlSoft Impacted Modules -->
            <div class="rounded-2xl bg-[#F8F8F6] p-4 ring-1 ring-inset ring-slate-900/6">
              <div class="text-xs font-semibold text-slate-800">
                Módulos ControlSoft impactados
              </div>
              <div class="mt-2.5 flex flex-wrap gap-1.5">
                @for (seg of item.segments; track seg) {
                  <span class="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs ring-1 ring-slate-900/8">
                    {{ segmentMeta[seg].module }} · {{ segmentMeta[seg].label }}
                  </span>
                }
              </div>
              @if (item.tags.length > 0) {
                <div class="mt-3 flex flex-wrap gap-1.5">
                  @for (tag of item.tags; track tag) {
                    <span class="font-mono text-[11px] text-slate-500">#{{ tag }}</span>
                  }
                </div>
              }
            </div>

            <!-- Tipo de registro (Ferramenta vs Notícia do Agro) -->
            <div>
              <label class="block text-xs font-semibold text-slate-800 mb-2">
                Classificação na aba
              </label>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  (click)="store.updateSignal(item.id, { isProductLaunch: true })"
                  class="btn-press rounded-xl px-3 py-2 text-left text-xs font-medium ring-1 ring-inset"
                  [class]="
                    item.isProductLaunch
                      ? 'bg-emerald-50 text-emerald-800 ring-emerald-600/30 ring-2 font-semibold'
                      : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
                  "
                >
                  Ferramenta / Módulo
                </button>
                <button
                  type="button"
                  (click)="store.updateSignal(item.id, { isProductLaunch: false })"
                  class="btn-press rounded-xl px-3 py-2 text-left text-xs font-medium ring-1 ring-inset"
                  [class]="
                    !item.isProductLaunch
                      ? 'bg-slate-100 text-slate-900 ring-slate-500/30 ring-2 font-semibold'
                      : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
                  "
                >
                  Notícia do Agro
                </button>
              </div>
            </div>

            <!-- Paridade ControlSoft -->
            <div>
              <label class="block text-xs font-semibold text-slate-800 mb-2">
                Como a ControlSoft está nisso hoje?
              </label>
              <div class="grid grid-cols-2 gap-2">
                @for (p of parities; track p) {
                  <button
                    type="button"
                    (click)="store.updateSignal(item.id, { controlsoftParity: p })"
                    class="btn-press rounded-xl px-3 py-2 text-left text-xs font-medium ring-1 ring-inset"
                    [class]="
                      item.controlsoftParity === p
                        ? parityMeta[p].badgeClass + ' ring-2 font-semibold'
                        : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
                    "
                  >
                    {{ parityMeta[p].label }}
                  </button>
                }
              </div>
            </div>

            <!-- Status de Triagem -->
            <div>
              <label class="block text-xs font-semibold text-slate-800 mb-2">
                Status no setor (Triagem)
              </label>
              <div class="flex flex-wrap gap-1.5">
                @for (st of statuses; track st) {
                  <button
                    type="button"
                    (click)="store.updateSignal(item.id, { status: st })"
                    class="btn-press rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 ring-inset"
                    [class]="
                      item.status === st
                        ? statusMeta[st].pillClass + ' ring-2 font-semibold'
                        : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
                    "
                  >
                    {{ statusMeta[st].label }}
                  </button>
                }
              </div>
            </div>

            <!-- Impacto -->
            <div>
              <label class="block text-xs font-semibold text-slate-800 mb-2">
                Nível de Impacto Competitivo
              </label>
              <div class="grid grid-cols-4 gap-1.5">
                @for (imp of impacts; track imp) {
                  <button
                    type="button"
                    (click)="store.updateSignal(item.id, { impact: imp })"
                    class="btn-press flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium ring-1 ring-inset"
                    [class]="
                      item.impact === imp
                        ? impactMeta[imp].badgeClass + ' ring-2 font-semibold'
                        : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
                    "
                  >
                    <span class="h-1.5 w-1.5 rounded-full" [class]="impactMeta[imp].dotClass"></span>
                    <span>{{ impactMeta[imp].label }}</span>
                  </button>
                }
              </div>
            </div>

            <!-- Notas internas ControlSoft -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <label for="drawer-notes" class="text-xs font-semibold text-slate-800">
                  Notas & análise técnica do setor
                </label>
                <span class="text-[11px] text-slate-400">Salvo no servidor local</span>
              </div>
              <textarea
                id="drawer-notes"
                rows="4"
                [value]="notesDraft()"
                (input)="onNotesInput($event)"
                placeholder="Ex.: Cliente da revenda X pediu algo parecido; comparar com módulo CS..."
                class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/15"
              ></textarea>
              <div class="mt-2 flex items-center justify-between">
                @if (item.isManual) {
                  <button
                    type="button"
                    (click)="store.deleteSignal(item.id)"
                    class="btn-press rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                  >
                    Excluir registro manual
                  </button>
                } @else {
                  <span></span>
                }

                <button
                  type="button"
                  (click)="saveNotes(item.id)"
                  class="btn-press rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  Salvar notas
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    }
  `,
})
export class SignalDrawerComponent {
  readonly store = inject(RadarStore);
  readonly notesDraft = signal('');

  readonly categoryMeta = CATEGORY_META;
  readonly segmentMeta = SEGMENT_META;
  readonly parityMeta = PARITY_META;
  readonly statusMeta = STATUS_META;
  readonly impactMeta = IMPACT_META;

  readonly parities: ControlsoftParity[] = [
    'nao_avaliado',
    'gap',
    'parcial',
    'temos',
  ];
  readonly statuses: TriageStatus[] = [
    'novo',
    'em_analise',
    'roadmap',
    'monitorando',
    'descartado',
  ];
  readonly impacts: ImpactLevel[] = ['critico', 'alto', 'medio', 'baixo'];

  readonly formattedDate = computed(() => {
    const item = this.store.selectedSignal();
    if (!item) return '';
    return new Date(item.publishedAt).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  });

  constructor() {
    effect(() => {
      const current = this.store.selectedSignal();
      this.notesDraft.set(current?.notes ?? '');
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.store.selectedSignal()) {
      this.close();
    }
  }

  close(): void {
    this.store.selectedSignalId.set(null);
  }

  colorOf(id: keyof typeof COMPETITOR_FALLBACK_COLORS): string {
    return COMPETITOR_FALLBACK_COLORS[id];
  }

  nameOf(id: keyof typeof COMPETITOR_FALLBACK_NAMES): string {
    return COMPETITOR_FALLBACK_NAMES[id];
  }

  onNotesInput(event: Event): void {
    this.notesDraft.set((event.target as HTMLTextAreaElement).value);
  }

  async saveNotes(id: string): Promise<void> {
    await this.store.updateSignal(id, { notes: this.notesDraft().trim() });
    this.store.showToast('Notas salvas.', 'success');
  }
}
