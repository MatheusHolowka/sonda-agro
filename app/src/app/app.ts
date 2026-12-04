import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { AddSignalModalComponent } from './components/add-signal-modal.component';
import { AiDigestBannerComponent } from './components/ai-digest-banner.component';
import { CompetitiveMatrixComponent } from './components/competitive-matrix.component';
import { FilterBarComponent } from './components/filter-bar.component';
import { HeaderBarComponent } from './components/header-bar.component';
import { KpiStripComponent } from './components/kpi-strip.component';
import { ProbeSourcesComponent } from './components/probe-sources.component';
import { SignalCardComponent } from './components/signal-card.component';
import { SignalDrawerComponent } from './components/signal-drawer.component';
import { ToastStackComponent } from './components/toast-stack.component';
import { RadarStore } from './core/radar.store';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HeaderBarComponent,
    KpiStripComponent,
    AiDigestBannerComponent,
    FilterBarComponent,
    SignalCardComponent,
    SignalDrawerComponent,
    CompetitiveMatrixComponent,
    ProbeSourcesComponent,
    AddSignalModalComponent,
    ToastStackComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  readonly store = inject(RadarStore);
  private readonly platformId = inject(PLATFORM_ID);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      void this.store.loadAll();
    }
  }

  onToggleStar(event: { id: string; starred: boolean }): void {
    void this.store.updateSignal(event.id, { starred: event.starred });
  }
}
