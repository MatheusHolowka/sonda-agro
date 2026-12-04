import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AiRadarService } from './ai-radar.service.js';
import type { ProbeService } from './probe.service.js';
import { RadarService } from './radar.service.js';

describe('RadarService', () => {
  let tempDir: string;
  let storePath: string;
  let mockProbeService: ProbeService;
  let isEnabledMock: ReturnType<typeof vi.fn>;
  let curateMock: ReturnType<typeof vi.fn>;
  let service: RadarService;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'sonda-agro-test-'));
    storePath = path.join(tempDir, 'sonda-store.json');

    mockProbeService = {
      executeProbe: vi.fn().mockResolvedValue({
        candidates: [
          {
            id: 'probe-abc123',
            competitorId: 'totvs',
            title: 'TOTVS Agro lança copilot de barter',
            summary: 'Nova funcionalidade para cálculo de troca em grãos.',
            url: 'https://www.totvs.com/blog/copilot-barter/',
            sourceLabel: 'Blog TOTVS · Gestão Agrícola (WP API)',
            sourceKind: 'wp_api',
            publishedAt: '2026-11-30T10:00:00.000Z',
            discoveredAt: '2026-12-04T10:00:00.000Z',
            segments: ['comercializacao', 'revenda'],
            category: 'ia_automacao',
            isProductLaunch: true,
            impact: 'critico',
            relevanceScore: 94,
            controlsoftModules: ['CS Comercialização', 'CS Revenda'],
            status: 'novo',
            controlsoftParity: 'nao_avaliado',
            starred: false,
            notes: '',
            tags: ['IA', 'Barter'],
            isManual: false,
            isNewFromLastProbe: true,
          },
        ],
        sourceResults: [
          {
            sourceId: 'totvs-wp-agro',
            competitorId: 'totvs',
            label: 'Blog TOTVS · Gestão Agrícola (WP API)',
            ok: true,
            durationMs: 120,
            fetchedCount: 1,
            addedCount: 0,
          },
        ],
      }),
    } as unknown as ProbeService;

    isEnabledMock = vi.fn().mockReturnValue(false);
    curateMock = vi.fn().mockResolvedValue(null);

    const mockAiService = {
      isEnabled: isEnabledMock,
      getProvider: vi.fn().mockReturnValue('gemini'),
      getProviderLabel: vi.fn().mockReturnValue('Google Gemini'),
      getModel: vi.fn().mockReturnValue('gemini-3.5-flash-lite'),
      curateSignalsAndBuildDigest: curateMock,
      analyzeSingleSignal: vi.fn(),
    } as unknown as AiRadarService;

    service = new RadarService(mockProbeService, mockAiService, storePath);
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('seeds baseline signals on first read and returns overview counts', async () => {
    const overview = await service.getOverview();
    expect(overview.totalSignals).toBeGreaterThanOrEqual(12);
    expect(overview.byCompetitor.totvs.total).toBeGreaterThan(0);
    expect(overview.bySegment.armazem.total).toBeGreaterThan(0);
  });

  it('creates, updates triage, exports, and deletes a manual signal', async () => {
    const created = await service.createManualSignal({
      competitorId: 'maxicon',
      title: 'Maxys Portal do Depositante v2',
      summary: 'Novo portal web para produtores consultarem romaneios e saldos.',
      url: 'https://www.maxiconsystems.com.br/portal-depositante',
      segments: ['armazem'],
      category: 'lancamento',
      impact: 'alto',
      controlsoftParity: 'gap',
    });

    expect(created.isManual).toBe(true);
    expect(created.controlsoftModules).toEqual(['CS Armazéns']);

    const updated = await service.updateSignal(created.id, {
      status: 'roadmap',
      starred: true,
      notes: 'Avaliar para Q1 na ControlSoft.',
    });
    expect(updated.status).toBe('roadmap');
    expect(updated.starred).toBe(true);

    const md = await service.exportBriefing({ competitor: 'maxicon' }, 'md');
    expect(md).toContain('Maxys Portal do Depositante v2');
    expect(md).toContain('Avaliar para Q1 na ControlSoft.');

    const csv = await service.exportBriefing({ competitor: 'maxicon' }, 'csv');
    expect(csv).toContain('Maxys Portal do Depositante v2');

    await service.deleteSignal(created.id);
    const remaining = await service.listSignals({ competitor: 'maxicon' });
    expect(remaining.some((s) => s.id === created.id)).toBe(false);
  });

  it('deduplicates repeated probe signals across consecutive runs', async () => {
    const first = await service.runProbe('totvs');
    expect(first.run.totalAdded).toBe(1);
    expect(first.addedSignals[0].isNewFromLastProbe).toBe(true);

    const second = await service.runProbe('totvs');
    expect(second.run.totalAdded).toBe(0);
  });

  it('integrates AI curation during runProbe when enabled', async () => {
    isEnabledMock.mockReturnValue(true);
    curateMock.mockResolvedValue({
      dropIds: [],
      enrichments: [],
      digest: {
        headline: 'TOTVS avança em integrações de armazém e IA.',
        highlights: ['TOTVS Agro lança copilot de barter'],
        recommendedActions: ['Validar CS Comercialização'],
        generatedAt: '2026-12-04T10:01:00.000Z',
        model: 'gemini-3.5-flash-lite',
        provider: 'gemini',
        providerLabel: 'Google Gemini',
        analyzedCount: 1,
        removedNoiseCount: 0,
      },
    });

    const res = await service.runProbe('totvs', true);
    expect(res.run.aiUsed).toBe(true);
    expect(res.aiDigest?.headline).toContain('TOTVS');
    expect(res.aiDigest?.providerLabel).toBe('Google Gemini');
  });
});
