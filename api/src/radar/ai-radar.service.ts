import { Injectable } from '@nestjs/common';
import { stripHtmlAndEntities } from './classifier.js';
import { COMPETITOR_MAP } from './competitors.config.js';
import { buildControlsoftPromptContext } from './controlsoft-catalog.js';
import { cleanEnvValue } from './radar-storage.service.js';
import type {
  AgroSegment,
  AiDigest,
  AiProvider,
  ControlsoftParity,
  ImpactLevel,
  RadarSignal,
  SignalCategory,
} from './radar.types.js';

const AI_TIMEOUT_MS = 25000;
const PAGE_FETCH_TIMEOUT_MS = 6000;

const GEMINI_FALLBACK_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite-preview',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemma-4-26b-a4b-it',
];

const VALID_SEGMENTS = new Set<AgroSegment>([
  'armazem',
  'fazenda',
  'revenda',
  'comercializacao',
]);
const VALID_CATEGORIES = new Set<SignalCategory>([
  'lancamento',
  'ia_automacao',
  'fiscal_tributario',
  'mobile_campo',
  'integracao_api',
  'aquisicao_mercado',
  'conteudo_tendencia',
]);
const VALID_IMPACTS = new Set<ImpactLevel>([
  'critico',
  'alto',
  'medio',
  'baixo',
]);
const VALID_PARITIES = new Set<ControlsoftParity>([
  'nao_avaliado',
  'gap',
  'parcial',
  'temos',
]);

export interface SignalEnrichment {
  id: string;
  title: string;
  summary: string;
  controlsoftInsight: string;
  isProductLaunch: boolean;
  segments: AgroSegment[];
  category: SignalCategory;
  impact: ImpactLevel;
  relevanceScore: number;
  suggestedParity: ControlsoftParity;
  tags: string[];
}

export interface CurationOutput {
  dropIds: string[];
  enrichments: SignalEnrichment[];
  digest: AiDigest;
}

export interface SingleSignalAnalysis {
  summary: string;
  controlsoftInsight: string;
  impact: ImpactLevel;
  suggestedParity: ControlsoftParity;
  segments: AgroSegment[];
  category: SignalCategory;
  tags: string[];
}

const GEMINI_CURATION_SCHEMA = {
  type: 'OBJECT',
  required: ['dropIds', 'enrichments', 'digest'],
  properties: {
    dropIds: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    enrichments: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: [
          'id',
          'title',
          'summary',
          'controlsoftInsight',
          'isProductLaunch',
          'segments',
          'category',
          'impact',
          'relevanceScore',
          'suggestedParity',
          'tags',
        ],
        properties: {
          id: { type: 'STRING' },
          title: { type: 'STRING' },
          summary: { type: 'STRING' },
          controlsoftInsight: { type: 'STRING' },
          isProductLaunch: { type: 'BOOLEAN' },
          segments: {
            type: 'ARRAY',
            items: {
              type: 'STRING',
              enum: ['armazem', 'fazenda', 'revenda', 'comercializacao'],
            },
          },
          category: {
            type: 'STRING',
            enum: [
              'lancamento',
              'ia_automacao',
              'fiscal_tributario',
              'mobile_campo',
              'integracao_api',
              'aquisicao_mercado',
              'conteudo_tendencia',
            ],
          },
          impact: {
            type: 'STRING',
            enum: ['critico', 'alto', 'medio', 'baixo'],
          },
          relevanceScore: { type: 'INTEGER' },
          suggestedParity: {
            type: 'STRING',
            enum: ['nao_avaliado', 'gap', 'parcial', 'temos'],
          },
          tags: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
        },
      },
    },
    digest: {
      type: 'OBJECT',
      required: ['headline', 'highlights', 'recommendedActions'],
      properties: {
        headline: { type: 'STRING' },
        highlights: {
          type: 'ARRAY',
          items: { type: 'STRING' },
        },
        recommendedActions: {
          type: 'ARRAY',
          items: { type: 'STRING' },
        },
      },
    },
  },
};

const GEMINI_SINGLE_SCHEMA = {
  type: 'OBJECT',
  required: [
    'summary',
    'controlsoftInsight',
    'impact',
    'suggestedParity',
    'segments',
    'category',
    'tags',
  ],
  properties: {
    summary: { type: 'STRING' },
    controlsoftInsight: { type: 'STRING' },
    impact: {
      type: 'STRING',
      enum: ['critico', 'alto', 'medio', 'baixo'],
    },
    suggestedParity: {
      type: 'STRING',
      enum: ['nao_avaliado', 'gap', 'parcial', 'temos'],
    },
    segments: {
      type: 'ARRAY',
      items: {
        type: 'STRING',
        enum: ['armazem', 'fazenda', 'revenda', 'comercializacao'],
      },
    },
    category: {
      type: 'STRING',
      enum: [
        'lancamento',
        'ia_automacao',
        'fiscal_tributario',
        'mobile_campo',
        'integracao_api',
        'aquisicao_mercado',
        'conteudo_tendencia',
      ],
    },
    tags: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
  },
};

const OPENAI_CURATION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['dropIds', 'enrichments', 'digest'],
  properties: {
    dropIds: { type: 'array', items: { type: 'string' } },
    enrichments: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'id',
          'title',
          'summary',
          'controlsoftInsight',
          'isProductLaunch',
          'segments',
          'category',
          'impact',
          'relevanceScore',
          'suggestedParity',
          'tags',
        ],
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          summary: { type: 'string' },
          controlsoftInsight: { type: 'string' },
          isProductLaunch: { type: 'boolean' },
          segments: {
            type: 'array',
            items: {
              type: 'string',
              enum: ['armazem', 'fazenda', 'revenda', 'comercializacao'],
            },
          },
          category: {
            type: 'string',
            enum: [
              'lancamento',
              'ia_automacao',
              'fiscal_tributario',
              'mobile_campo',
              'integracao_api',
              'aquisicao_mercado',
              'conteudo_tendencia',
            ],
          },
          impact: {
            type: 'string',
            enum: ['critico', 'alto', 'medio', 'baixo'],
          },
          relevanceScore: { type: 'integer' },
          suggestedParity: {
            type: 'string',
            enum: ['nao_avaliado', 'gap', 'parcial', 'temos'],
          },
          tags: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    digest: {
      type: 'object',
      additionalProperties: false,
      required: ['headline', 'highlights', 'recommendedActions'],
      properties: {
        headline: { type: 'string' },
        highlights: { type: 'array', items: { type: 'string' } },
        recommendedActions: { type: 'array', items: { type: 'string' } },
      },
    },
  },
};

const OPENAI_SINGLE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'summary',
    'controlsoftInsight',
    'impact',
    'suggestedParity',
    'segments',
    'category',
    'tags',
  ],
  properties: {
    summary: { type: 'string' },
    controlsoftInsight: { type: 'string' },
    impact: { type: 'string', enum: ['critico', 'alto', 'medio', 'baixo'] },
    suggestedParity: {
      type: 'string',
      enum: ['nao_avaliado', 'gap', 'parcial', 'temos'],
    },
    segments: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['armazem', 'fazenda', 'revenda', 'comercializacao'],
      },
    },
    category: {
      type: 'string',
      enum: [
        'lancamento',
        'ia_automacao',
        'fiscal_tributario',
        'mobile_campo',
        'integracao_api',
        'aquisicao_mercado',
        'conteudo_tendencia',
      ],
    },
    tags: { type: 'array', items: { type: 'string' } },
  },
};

@Injectable()
export class AiRadarService {
  getProvider(): AiProvider | null {
    const forced = cleanEnvValue(process.env.AI_PROVIDER).toLowerCase();
    const geminiKey = this.getGeminiKey();
    const openAiKey = this.getOpenAiKey();

    if (forced === 'gemini' && geminiKey) return 'gemini';
    if (forced === 'openai' && openAiKey) return 'openai';
    if (geminiKey) return 'gemini';
    if (openAiKey) return 'openai';
    return null;
  }

  isEnabled(): boolean {
    return this.getProvider() !== null;
  }

  getProviderLabel(): string {
    const provider = this.getProvider();
    if (provider === 'gemini') return 'Google Gemini';
    if (provider === 'openai') return 'OpenAI';
    return 'Desativada';
  }

  getModel(): string {
    const provider = this.getProvider();
    if (provider === 'openai') {
      return cleanEnvValue(process.env.OPENAI_MODEL) || 'gpt-4.1-mini';
    }
    return cleanEnvValue(process.env.GEMINI_MODEL) || 'gemini-flash-lite-latest';
  }

  private getGeminiKey(): string {
    return cleanEnvValue(process.env.GEMINI_API_KEY);
  }

  private getOpenAiKey(): string {
    return cleanEnvValue(process.env.OPENAI_API_KEY);
  }

  async curateSignalsAndBuildDigest(
    signals: RadarSignal[],
    reevaluateAll = false,
  ): Promise<CurationOutput | null> {
    const provider = this.getProvider();
    if (!provider || signals.length === 0) {
      return null;
    }

    const candidates = [...signals]
      .sort((a, b) => {
        if (!reevaluateAll) {
          const aUnanalyzed = a.aiAnalyzed ? 1 : 0;
          const bUnanalyzed = b.aiAnalyzed ? 1 : 0;
          if (aUnanalyzed !== bUnanalyzed) return aUnanalyzed - bUnanalyzed;
        }
        return b.publishedAt.localeCompare(a.publishedAt);
      })
      .slice(0, 55);

    const compactPayload = candidates.map((s) => ({
      id: s.id,
      competitor: COMPETITOR_MAP[s.competitorId].shortName,
      title: s.title,
      summary: s.summary.slice(0, 260),
      sourceLabel: s.sourceLabel,
      publishedAt: s.publishedAt.slice(0, 10),
      protected:
        s.isManual ||
        s.id.startsWith('seed-') ||
        s.starred ||
        s.status !== 'novo' ||
        s.notes.length > 0,
      alreadyAnalyzed: reevaluateAll ? false : Boolean(s.aiAnalyzed),
    }));

    const catalogContext = buildControlsoftPromptContext();
    const maxEnrichments = reevaluateAll ? 45 : 35;

    const instructions = [
      'Você é o Analista de Inteligência Competitiva da ControlSoft (ERP Agro brasileiro: CS Armazéns, CS Fazenda, CS Revenda e CS Comercialização).',
      catalogContext,
      'Analise a lista JSON abaixo com itens coletados dos concorrentes (Maxicon/Maxys, Siagri/Aliare, Aegro, Plantae, TOTVS Agro).',
      'Regras obrigatórias:',
      '1) dropIds: liste IDs APENAS de ruído óbvio sem relação com software/agro (ex.: páginas institucionais ou vagas como "Nossas Vagas") E duplicatas estritas sobre exatamente o mesmo evento/notícia (mantendo o melhor item). Mantenha artigos distintos do blog dos concorrentes usando isProductLaunch=false quando forem apenas notícias/guias. NUNCA inclua em dropIds itens com protected=true.',
      `2) enrichments: para os itens mantidos com alreadyAnalyzed=false (até no máximo ${maxEnrichments}), refine o título em português limpo (sem URLs/HTML), escreva resumo objetivo de até 2 frases, preencha "controlsoftInsight" (1 frase prática comparando com o CATÁLOGO OFICIAL CONTROLSOFT acima — cite o recurso exato da ControlSoft quando já temos/parcial, ou a lacuna específica quando for gap), defina isProductLaunch=true SOMENTE para lançamentos reais de ferramentas, módulos, apps, integrações ou funcionalidades novas no software concorrente (ex.: "AegroZap para enviar apontamentos pelo WhatsApp", "Agentes de IA no ERP", "Comparador de preços NF-e", "Novo módulo de balança/silos"); defina isProductLaunch=false para notícias corporativas/financeiras ("Empresa do agro cresce 16% e aposta em IA"), M&A societário ("Canopy compra Maxicon"), lives/webinars, orientações/alertas fiscais ("Notas técnicas...", "Saiba como...", "Orientações..."), eventos e matérias sobre processos da empresa. Classifique segments, category, impact, relevanceScore (10-99), suggestedParity (baseado estritamente no catálogo ControlSoft) e 2-4 tags curtas.`,
      '3) digest: produza um briefing executivo atual para a ControlSoft com "headline" (1 frase forte), "highlights" (3 a 5 principais ferramentas ou movimentos detectados) e "recommendedActions" (2 a 4 ações práticas para a ControlSoft).',
    ].join('\n');

    let response: CurationResponseRaw;
    let modelUsed = this.getModel();
    if (provider === 'gemini') {
      const result = await this.callGeminiJson<CurationResponseRaw>(
        `${instructions}\n\nDados JSON:\n${JSON.stringify(compactPayload)}`,
        GEMINI_CURATION_SCHEMA,
      );
      response = result.data;
      modelUsed = result.modelUsed;
    } else {
      response = await this.callOpenAiChatJson<CurationResponseRaw>(
        instructions,
        JSON.stringify(compactPayload),
        'radar_curation',
        OPENAI_CURATION_SCHEMA,
      );
    }

    const protectedIds = new Set(
      compactPayload.filter((c) => c.protected).map((c) => c.id),
    );
    const validIds = new Set(compactPayload.map((c) => c.id));

    const dropIds = (response.dropIds ?? []).filter(
      (id) => validIds.has(id) && !protectedIds.has(id),
    );
    const dropSet = new Set(dropIds);

    const enrichments: SignalEnrichment[] = (response.enrichments ?? [])
      .filter((e) => validIds.has(e.id) && !dropSet.has(e.id))
      .map((e) => ({
        id: e.id,
        title: e.title?.trim() || '',
        summary: e.summary?.trim() || '',
        controlsoftInsight: e.controlsoftInsight?.trim() || '',
        isProductLaunch: Boolean(e.isProductLaunch),
        segments: sanitizeSegments(e.segments, 'fazenda'),
        category: VALID_CATEGORIES.has(e.category)
          ? e.category
          : 'conteudo_tendencia',
        impact: VALID_IMPACTS.has(e.impact) ? e.impact : 'medio',
        relevanceScore: clampScore(e.relevanceScore, 65),
        suggestedParity: VALID_PARITIES.has(e.suggestedParity)
          ? e.suggestedParity
          : 'nao_avaliado',
        tags: (e.tags ?? []).filter(Boolean).slice(0, 4),
      }));

    const digest: AiDigest = {
      headline:
        response.digest?.headline?.trim() ||
        'Panorama competitivo atualizado pela IA.',
      highlights: (response.digest?.highlights ?? [])
        .map((h) => h.trim())
        .filter(Boolean)
        .slice(0, 5),
      recommendedActions: (response.digest?.recommendedActions ?? [])
        .map((a) => a.trim())
        .filter(Boolean)
        .slice(0, 4),
      generatedAt: new Date().toISOString(),
      model: modelUsed,
      provider,
      providerLabel: this.getProviderLabel(),
      analyzedCount:
        enrichments.length +
        compactPayload.filter((c) => c.alreadyAnalyzed && !dropSet.has(c.id))
          .length,
      removedNoiseCount: dropIds.length,
    };

    return { dropIds, enrichments, digest };
  }

  async analyzeSingleSignal(
    signal: RadarSignal,
  ): Promise<SingleSignalAnalysis> {
    const provider = this.getProvider();
    if (!provider) {
      throw new Error(
        'Nenhuma chave de IA configurada (GEMINI_API_KEY ou OPENAI_API_KEY).',
      );
    }

    const comp = COMPETITOR_MAP[signal.competitorId];
    const pageText = await this.fetchArticleExcerpt(signal.url);
    const catalogContext = buildControlsoftPromptContext();

    const prompt = [
      `Você é analista sênior de produto da ControlSoft.`,
      catalogContext,
      `Analise este item do concorrente ${comp.name} (${comp.flagshipProduct}):`,
      `Título: ${signal.title}`,
      `Resumo atual: ${signal.summary}`,
      `URL: ${signal.url}`,
      pageText ? `Trecho extraído da página:\n${pageText}` : '',
      `Retorne em JSON: um resumo técnico claro em português (2-3 frases), "controlsoftInsight" comparando diretamente com o CATÁLOGO OFICIAL CONTROLSOFT (citando o recurso que já temos em CS Armazéns/Fazenda/Revenda/Comercialização ou apontando a lacuna real), além de impact, suggestedParity, segments, category e 2-4 tags.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    let raw: SingleSignalAnalysis;
    if (provider === 'gemini') {
      const result = await this.callGeminiJson<SingleSignalAnalysis>(
        prompt,
        GEMINI_SINGLE_SCHEMA,
      );
      raw = result.data;
    } else {
      raw = await this.callOpenAiChatJson<SingleSignalAnalysis>(
        'Você é analista competitivo da ControlSoft. Responda estritamente no schema JSON solicitado.',
        prompt,
        'single_signal_analysis',
        OPENAI_SINGLE_SCHEMA,
      );
    }

    return {
      summary: raw.summary?.trim() || signal.summary,
      controlsoftInsight:
        raw.controlsoftInsight?.trim() ||
        'Impacto relevante para monitoramento estratégico na ControlSoft.',
      impact: VALID_IMPACTS.has(raw.impact) ? raw.impact : signal.impact,
      suggestedParity: VALID_PARITIES.has(raw.suggestedParity)
        ? raw.suggestedParity
        : signal.controlsoftParity,
      segments: sanitizeSegments(
        raw.segments,
        signal.segments[0] ?? 'fazenda',
      ),
      category: VALID_CATEGORIES.has(raw.category)
        ? raw.category
        : signal.category,
      tags: (raw.tags ?? []).filter(Boolean).slice(0, 4),
    };
  }

  private async fetchArticleExcerpt(url: string): Promise<string> {
    if (!url || url.includes('news.google.com')) {
      return '';
    }
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(PAGE_FETCH_TIMEOUT_MS),
        headers: {
          'user-agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ControlSoft-SondaAgro/1.0',
          accept: 'text/html,application/xhtml+xml',
        },
      });
      if (!response.ok) return '';
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('text/html')) return '';
      const html = await response.text();
      const cleaned = stripHtmlAndEntities(html);
      return cleaned.slice(0, 4500);
    } catch {
      return '';
    }
  }

  private async callGeminiJson<T>(
    prompt: string,
    responseSchema: Record<string, unknown>,
  ): Promise<{ data: T; modelUsed: string }> {
    const apiKey = this.getGeminiKey();
    const candidates = Array.from(
      new Set([this.getModel(), ...GEMINI_FALLBACK_MODELS]),
    );
    const errors: string[] = [];

    for (const model of candidates) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const isGemma = model.startsWith('gemma-');
      const generationConfig: Record<string, unknown> = isGemma
        ? {
            temperature: 0.2,
            responseMimeType: 'application/json',
          }
        : {
            temperature: 0.2,
            responseMimeType: 'application/json',
            responseSchema,
          };

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          signal: AbortSignal.timeout(AI_TIMEOUT_MS),
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          const msg = `${model} HTTP ${response.status}: ${errText.slice(0, 140)}`;
          errors.push(msg);
          if (
            response.status === 503 ||
            response.status === 429 ||
            response.status === 404
          ) {
            continue;
          }
          throw new Error(`Gemini ${msg}`);
        }

        const body = (await response.json()) as GeminiGenerateResponse;
        const parts = body.candidates?.[0]?.content?.parts ?? [];
        const rawText = parts
          .filter((p) => !p.thought && typeof p.text === 'string')
          .map((p) => p.text ?? '')
          .join('')
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        if (!rawText) {
          errors.push(`${model} retornou resposta vazia`);
          continue;
        }

        return { data: JSON.parse(rawText) as T, modelUsed: model };
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        if (errMsg.startsWith('Gemini ')) {
          throw err;
        }
        errors.push(`${model} erro: ${errMsg}`);
      }
    }

    throw new Error(
      `Todos os modelos Gemini falharam: ${errors.join(' | ').slice(0, 360)}`,
    );
  }

  private async callOpenAiChatJson<T>(
    systemPrompt: string,
    userPrompt: string,
    schemaName: string,
    schema: Record<string, unknown>,
  ): Promise<T> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${this.getOpenAiKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.getModel(),
        temperature: 0.2,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: schemaName,
            strict: true,
            schema,
          },
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(
        `OpenAI Chat HTTP ${response.status}: ${errText.slice(0, 220)}`,
      );
    }

    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = body.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error('Resposta vazia da OpenAI Chat Completions.');
    }
    return JSON.parse(text) as T;
  }
}

interface GeminiGenerateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
      }>;
    };
  }>;
}

interface CurationResponseRaw {
  dropIds?: string[];
  enrichments?: SignalEnrichment[];
  digest?: {
    headline?: string;
    highlights?: string[];
    recommendedActions?: string[];
  };
}

function sanitizeSegments(
  raw: AgroSegment[] | undefined,
  fallback: AgroSegment,
): AgroSegment[] {
  const valid = (raw ?? []).filter((s) => VALID_SEGMENTS.has(s));
  return valid.length > 0 ? Array.from(new Set(valid)) : [fallback];
}

function clampScore(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(10, Math.min(99, Math.round(value)));
}
