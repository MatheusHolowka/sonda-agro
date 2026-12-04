import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiRadarService } from './ai-radar.service.js';
import type { RadarSignal } from './radar.types.js';

describe('AiRadarService', () => {
  const originalGemini = process.env.GEMINI_API_KEY;
  const originalOpenAi = process.env.OPENAI_API_KEY;
  const originalProvider = process.env.AI_PROVIDER;
  let service: AiRadarService;

  beforeEach(() => {
    service = new AiRadarService();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGemini;
    if (originalOpenAi === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalOpenAi;
    if (originalProvider === undefined) delete process.env.AI_PROVIDER;
    else process.env.AI_PROVIDER = originalProvider;
  });

  it('returns disabled cleanly when no API key is set', async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.AI_PROVIDER;

    expect(service.isEnabled()).toBe(false);
    expect(service.getProvider()).toBeNull();
    expect(await service.curateSignalsAndBuildDigest([])).toBeNull();
  });

  it('curates signals with Gemini, skips thought parts, and protects manual items', async () => {
    process.env.AI_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'AQ.test-key';
    process.env.GEMINI_MODEL = 'gemini-3.5-flash-lite';

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                { thought: true, text: 'Internal thinking...' },
                {
                  text: JSON.stringify({
                    dropIds: ['noise-1', 'manual-protected'],
                    enrichments: [
                      {
                        id: 'raw-1',
                        title: 'Siagri Apuração Assistida IBS/CBS',
                        summary: 'Módulo adaptado à Reforma Tributária para revendas.',
                        controlsoftInsight: 'Priorizar roadmap fiscal no CS Revenda.',
                        isProductLaunch: true,
                        segments: ['revenda'],
                        category: 'fiscal_tributario',
                        impact: 'critico',
                        relevanceScore: 95,
                        suggestedParity: 'parcial',
                        tags: ['IBS/CBS', 'Fiscal'],
                      },
                    ],
                    digest: {
                      headline: 'Concorrentes aceleram IA e Reforma Tributária.',
                      highlights: ['Siagri lançou Apuração Assistida IBS/CBS'],
                      recommendedActions: ['Priorizar comparativo fiscal no CS Revenda'],
                    },
                  }),
                },
              ],
            },
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const sampleSignals: RadarSignal[] = [
      {
        id: 'noise-1',
        competitorId: 'maxicon',
        title: 'Nossas Vagas',
        summary: 'Trabalhe conosco',
        url: 'https://www.maxiconsystems.com.br/vagas',
        sourceLabel: 'Blog Oficial Maxicon',
        sourceKind: 'html_blog',
        publishedAt: '2026-11-01T12:00:00.000Z',
        discoveredAt: '2026-12-04T12:00:00.000Z',
        segments: ['armazem'],
        category: 'conteudo_tendencia',
        isProductLaunch: false,
        impact: 'baixo',
        relevanceScore: 30,
        controlsoftModules: ['CS Armazéns'],
        status: 'novo',
        controlsoftParity: 'nao_avaliado',
        starred: false,
        notes: '',
        tags: [],
        isManual: false,
        isNewFromLastProbe: false,
      },
      {
        id: 'manual-protected',
        competitorId: 'aegro',
        title: 'Anotação manual',
        summary: 'Observação do time',
        url: 'https://aegro.com.br',
        sourceLabel: 'Manual',
        sourceKind: 'manual',
        publishedAt: '2026-11-02T12:00:00.000Z',
        discoveredAt: '2026-12-04T12:00:00.000Z',
        segments: ['fazenda'],
        category: 'lancamento',
        isProductLaunch: true,
        impact: 'alto',
        relevanceScore: 80,
        controlsoftModules: ['CS Fazenda'],
        status: 'novo',
        controlsoftParity: 'nao_avaliado',
        starred: false,
        notes: '',
        tags: [],
        isManual: true,
        isNewFromLastProbe: false,
      },
      {
        id: 'raw-1',
        competitorId: 'siagri',
        title: 'Siagri Reforma Tributária',
        summary: 'Apuração assistida IBS/CBS.',
        url: 'https://aliare.co/ibs-cbs',
        sourceLabel: 'Blog Aliare (WP API)',
        sourceKind: 'wp_api',
        publishedAt: '2026-11-03T12:00:00.000Z',
        discoveredAt: '2026-12-04T12:00:00.000Z',
        segments: ['revenda'],
        category: 'fiscal_tributario',
        isProductLaunch: true,
        impact: 'alto',
        relevanceScore: 80,
        controlsoftModules: ['CS Revenda'],
        status: 'novo',
        controlsoftParity: 'nao_avaliado',
        starred: false,
        notes: '',
        tags: [],
        isManual: false,
        isNewFromLastProbe: false,
      },
    ];

    const out = await service.curateSignalsAndBuildDigest(sampleSignals);
    expect(out).not.toBeNull();
    expect(out?.dropIds).toEqual(['noise-1']);
    expect(out?.enrichments).toHaveLength(1);
    expect(out?.digest.provider).toBe('gemini');
    expect(out?.digest.providerLabel).toBe('Google Gemini');
    expect(out?.digest.headline).toContain('IA e Reforma Tributária');
  });

  it('fetches page excerpt and analyzes a single signal with Gemini', async () => {
    process.env.AI_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'AQ.test-key';

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => 'text/html; charset=utf-8' },
        text: async () => '<html><body><h1>Plantae Balança</h1><p>Integração direta com silos.</p></body></html>',
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      summary: 'Integração direta entre balança rodoviária e silos.',
                      controlsoftInsight: 'Diferencial competitivo direto para CS Armazéns.',
                      impact: 'critico',
                      suggestedParity: 'gap',
                      segments: ['armazem'],
                      category: 'integracao_api',
                      tags: ['Balança', 'Silos'],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });
    vi.stubGlobal('fetch', mockFetch);

    const analysis = await service.analyzeSingleSignal({
      id: 's1',
      competitorId: 'plantae',
      title: 'Plantae Balança',
      summary: 'Pesagem automática.',
      url: 'https://plantae.agr.br/balanca',
      sourceLabel: 'Plantae',
      sourceKind: 'wp_api',
      publishedAt: '2026-10-01T12:00:00.000Z',
      discoveredAt: '2026-12-04T12:00:00.000Z',
      segments: ['armazem'],
      category: 'integracao_api',
      isProductLaunch: true,
      impact: 'alto',
      relevanceScore: 80,
      controlsoftModules: ['CS Armazéns'],
      status: 'novo',
      controlsoftParity: 'nao_avaliado',
      starred: false,
      notes: '',
      tags: [],
      isManual: false,
      isNewFromLastProbe: false,
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(analysis.impact).toBe('critico');
    expect(analysis.suggestedParity).toBe('gap');
    expect(analysis.controlsoftInsight).toContain('CS Armazéns');
  });

  it('supports OpenAI fallback when AI_PROVIDER=openai', () => {
    delete process.env.GEMINI_API_KEY;
    process.env.AI_PROVIDER = 'openai';
    process.env.OPENAI_API_KEY = 'sk-test';

    expect(service.getProvider()).toBe('openai');
    expect(service.getProviderLabel()).toBe('OpenAI');
  });

  it('automatically falls back to the next Gemini model on HTTP 503', async () => {
    process.env.AI_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'AQ.test-key';
    process.env.GEMINI_MODEL = 'gemini-flash-lite-latest';

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        text: async () => 'UNAVAILABLE',
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      dropIds: [],
                      enrichments: [],
                      digest: {
                        headline: 'Fallback funcionou.',
                        highlights: ['Modelo alternativo respondeu'],
                        recommendedActions: ['Seguir monitorando'],
                      },
                    }),
                  },
                ],
              },
            },
          ],
        }),
      });
    vi.stubGlobal('fetch', mockFetch);

    const out = await service.curateSignalsAndBuildDigest([
      {
        id: 's1',
        competitorId: 'totvs',
        title: 'TOTVS Agro IA',
        summary: 'Agentes de IA.',
        url: 'https://www.totvs.com/agro/',
        sourceLabel: 'Seed',
        sourceKind: 'manual',
        publishedAt: '2026-10-01T12:00:00.000Z',
        discoveredAt: '2026-12-04T12:00:00.000Z',
        segments: ['fazenda'],
        category: 'ia_automacao',
        isProductLaunch: true,
        impact: 'alto',
        relevanceScore: 90,
        controlsoftModules: ['CS Fazenda'],
        status: 'novo',
        controlsoftParity: 'gap',
        starred: false,
        notes: '',
        tags: ['IA'],
        isManual: false,
        isNewFromLastProbe: false,
      },
    ]);

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(out?.digest.model).toBe('gemini-3.1-flash-lite-preview');
    expect(out?.digest.headline).toBe('Fallback funcionou.');
  });
});
