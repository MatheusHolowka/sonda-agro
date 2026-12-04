import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AgroSegment,
  CATEGORY_META,
  CompetitorId,
  ControlsoftParity,
  IMPACT_META,
  ImpactLevel,
  PARITY_META,
  SEGMENT_META,
  SignalCategory,
} from '../core/radar.models';
import { RadarStore } from '../core/radar.store';

@Component({
  selector: 'app-add-signal-modal',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (store.addModalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Registrar ferramenta de concorrente"
      >
        <div
          class="drawer-backdrop fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
          (click)="close()"
        ></div>

        <form
          (ngSubmit)="submit()"
          class="modal-panel relative z-10 w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 border border-slate-900/10"
        >
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 class="display-tight text-base font-semibold text-slate-900">
                Registrar Nova Ferramenta / Movimentação
              </h2>
              <p class="mt-0.5 text-xs text-slate-500">
                Adicione algo visto em feira (Agrishow, Show Rural), LinkedIn ou demonstração.
              </p>
            </div>
            <button
              type="button"
              (click)="close()"
              class="btn-press rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
            >
              Esc
            </button>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Concorrente</label>
              <select
                [(ngModel)]="competitorId"
                name="competitorId"
                class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
              >
                <option value="maxicon">Maxicon Sistemas (Maxys)</option>
                <option value="siagri">Siagri / Aliare</option>
                <option value="aegro">Aegro</option>
                <option value="plantae">Plantae</option>
                <option value="totvs">TOTVS Agro</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
              <select
                [(ngModel)]="category"
                name="category"
                class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
              >
                @for (cat of categories; track cat) {
                  <option [value]="cat">{{ categoryMeta[cat].label }}</option>
                }
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">
              Nome da ferramenta ou lançamento
            </label>
            <input
              type="text"
              required
              [(ngModel)]="title"
              name="title"
              placeholder="Ex.: Portal do Produtor com assinatura digital de barter"
              class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Resumo / O que faz</label>
            <textarea
              rows="3"
              required
              [(ngModel)]="summary"
              name="summary"
              placeholder="Descreva o módulo, diferencial operacional e impacto para clientes agro..."
              class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
            ></textarea>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Link da fonte</label>
            <input
              type="url"
              required
              [(ngModel)]="url"
              name="url"
              placeholder="https://..."
              class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <span class="block text-xs font-medium text-slate-700 mb-1.5">
              Segmentos ControlSoft afetados
            </span>
            <div class="flex flex-wrap gap-1.5">
              @for (seg of segments; track seg) {
                <button
                  type="button"
                  (click)="toggleSegment(seg)"
                  class="btn-press rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 ring-inset"
                  [class]="
                    selectedSegments().includes(seg)
                      ? 'bg-emerald-700 text-white ring-emerald-700'
                      : 'bg-white text-slate-600 ring-slate-900/10 hover:bg-slate-50'
                  "
                >
                  {{ segmentMeta[seg].short }}
                </button>
              }
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Impacto</label>
              <select
                [(ngModel)]="impact"
                name="impact"
                class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
              >
                @for (imp of impacts; track imp) {
                  <option [value]="imp">{{ impactMeta[imp].label }}</option>
                }
              </select>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Paridade ControlSoft</label>
              <select
                [(ngModel)]="parity"
                name="parity"
                class="w-full rounded-xl border border-slate-900/12 bg-[#F8F8F6] px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
              >
                @for (p of parities; track p) {
                  <option [value]="p">{{ parityMeta[p].label }}</option>
                }
              </select>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 border-t border-slate-900/8 pt-4">
            <button
              type="button"
              (click)="close()"
              class="btn-press rounded-xl px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="saving() || selectedSegments().length === 0"
              class="btn-press rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {{ saving() ? 'Salvando…' : 'Salvar no Radar' }}
            </button>
          </div>
        </form>
      </div>
    }
  `,
})
export class AddSignalModalComponent {
  readonly store = inject(RadarStore);
  readonly categoryMeta = CATEGORY_META;
  readonly segmentMeta = SEGMENT_META;
  readonly impactMeta = IMPACT_META;
  readonly parityMeta = PARITY_META;

  readonly segments: AgroSegment[] = [
    'armazem',
    'fazenda',
    'revenda',
    'comercializacao',
  ];
  readonly categories: SignalCategory[] = [
    'lancamento',
    'ia_automacao',
    'fiscal_tributario',
    'mobile_campo',
    'integracao_api',
    'aquisicao_mercado',
  ];
  readonly impacts: ImpactLevel[] = ['critico', 'alto', 'medio', 'baixo'];
  readonly parities: ControlsoftParity[] = [
    'nao_avaliado',
    'gap',
    'parcial',
    'temos',
  ];

  competitorId: CompetitorId = 'siagri';
  category: SignalCategory = 'lancamento';
  impact: ImpactLevel = 'alto';
  parity: ControlsoftParity = 'nao_avaliado';
  title = '';
  summary = '';
  url = 'https://';
  readonly selectedSegments = signal<AgroSegment[]>(['revenda']);
  readonly saving = signal(false);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.store.addModalOpen()) {
      this.close();
    }
  }

  toggleSegment(seg: AgroSegment): void {
    const current = this.selectedSegments();
    if (current.includes(seg)) {
      if (current.length > 1) {
        this.selectedSegments.set(current.filter((s) => s !== seg));
      }
    } else {
      this.selectedSegments.set([...current, seg]);
    }
  }

  close(): void {
    this.store.addModalOpen.set(false);
  }

  async submit(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    const ok = await this.store.createSignal({
      competitorId: this.competitorId,
      title: this.title,
      summary: this.summary,
      url: this.url,
      segments: this.selectedSegments(),
      category: this.category,
      impact: this.impact,
      controlsoftParity: this.parity,
      isProductLaunch: true,
    });
    this.saving.set(false);
    if (ok) {
      this.title = '';
      this.summary = '';
      this.url = 'https://';
    }
  }
}
