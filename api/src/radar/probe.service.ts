import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { classifySignal } from './classifier.js';
import { COMPETITORS } from './competitors.config.js';
import {
  parseAegroSitemap,
  parseMaxiconBlogHtml,
  parseRssXml,
  parseWpPosts,
} from './parsers.js';
import type {
  CompetitorId,
  CompetitorSource,
  RadarSignal,
  RawFeedEntry,
  SourceRunResult,
} from './radar.types.js';

export interface ProbeBatchOutput {
  candidates: RadarSignal[];
  sourceResults: SourceRunResult[];
}

const REQUEST_TIMEOUT_MS = 8500;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ControlSoft-SondaAgro/1.0';

@Injectable()
export class ProbeService {
  async executeProbe(competitorFilter?: CompetitorId): Promise<ProbeBatchOutput> {
    const targets = competitorFilter
      ? COMPETITORS.filter((c) => c.id === competitorFilter)
      : COMPETITORS;

    const sources = targets.flatMap((c) => c.sources.filter((s) => s.enabled));

    const settled = await Promise.allSettled(
      sources.map((src) => this.fetchSource(src)),
    );

    const candidates: RadarSignal[] = [];
    const sourceResults: SourceRunResult[] = [];

    settled.forEach((outcome, index) => {
      const source = sources[index];
      if (outcome.status === 'fulfilled') {
        candidates.push(...outcome.value.signals);
        sourceResults.push(outcome.value.result);
      } else {
        sourceResults.push({
          sourceId: source.id,
          competitorId: source.competitorId,
          label: source.label,
          ok: false,
          durationMs: 0,
          fetchedCount: 0,
          addedCount: 0,
          error:
            outcome.reason instanceof Error
              ? outcome.reason.message
              : String(outcome.reason),
        });
      }
    });

    return { candidates, sourceResults };
  }

  private async fetchSource(
    source: CompetitorSource,
  ): Promise<{ signals: RadarSignal[]; result: SourceRunResult }> {
    const start = Date.now();
    try {
      const response = await fetch(source.url, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: {
          'user-agent': USER_AGENT,
          accept:
            'application/json, application/xml, text/xml, text/html;q=0.9, */*;q=0.8',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      let rawEntries: RawFeedEntry[] = [];
      if (source.kind === 'wp_api') {
        const json: unknown = await response.json();
        rawEntries = parseWpPosts(json);
      } else if (source.kind === 'rss') {
        const xml = await response.text();
        rawEntries = parseRssXml(xml, 15);
      } else if (source.kind === 'sitemap') {
        const xml = await response.text();
        rawEntries = parseAegroSitemap(xml, 12);
      } else if (source.kind === 'html_blog') {
        const html = await response.text();
        rawEntries = parseMaxiconBlogHtml(html, 'https://www.maxiconsystems.com.br', 12);
      }

      const nowIso = new Date().toISOString();
      const signals: RadarSignal[] = [];

      for (const entry of rawEntries) {
        const classification = classifySignal(
          source.competitorId,
          entry.title,
          entry.summary,
        );
        if (!classification.isRelevant) continue;

        const id = createHash('sha1')
          .update(`${source.competitorId}:${entry.url}`)
          .digest('hex')
          .slice(0, 14);

        signals.push({
          id: `probe-${id}`,
          competitorId: source.competitorId,
          title: entry.title,
          summary: entry.summary,
          url: entry.url,
          sourceLabel: source.label,
          sourceKind: source.kind,
          publishedAt: entry.publishedAt,
          discoveredAt: nowIso,
          segments: classification.segments,
          category: classification.category,
          isProductLaunch: classification.isProductLaunch,
          impact: classification.impact,
          relevanceScore: classification.relevanceScore,
          controlsoftModules: classification.controlsoftModules,
          status: 'novo',
          controlsoftParity: 'nao_avaliado',
          starred: false,
          notes: '',
          tags: classification.tags,
          isManual: false,
          isNewFromLastProbe: true,
        });
      }

      return {
        signals,
        result: {
          sourceId: source.id,
          competitorId: source.competitorId,
          label: source.label,
          ok: true,
          durationMs: Date.now() - start,
          fetchedCount: signals.length,
          addedCount: 0,
        },
      };
    } catch (error) {
      return {
        signals: [],
        result: {
          sourceId: source.id,
          competitorId: source.competitorId,
          label: source.label,
          ok: false,
          durationMs: Date.now() - start,
          fetchedCount: 0,
          addedCount: 0,
          error: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }
}
