import { stripHtmlAndEntities } from './classifier.js';
import type { RawFeedEntry } from './radar.types.js';

interface WpPostShape {
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  link?: string;
  date_gmt?: string;
  date?: string;
}

export function parseWpPosts(payload: unknown): RawFeedEntry[] {
  if (!Array.isArray(payload)) return [];

  const entries: RawFeedEntry[] = [];
  for (const item of payload) {
    if (!item || typeof item !== 'object') continue;
    const post = item as WpPostShape;
    const url = typeof post.link === 'string' ? post.link.trim() : '';
    const title = stripHtmlAndEntities(post.title?.rendered ?? '');
    if (!url || !title) continue;

    const summary = truncateText(
      stripHtmlAndEntities(post.excerpt?.rendered ?? ''),
      320,
    );
    const rawDate = post.date_gmt ?? post.date ?? '';
    entries.push({
      title,
      summary: summary || title,
      url,
      publishedAt: parseIsoDate(rawDate),
    });
  }
  return entries;
}

export function parseRssXml(xml: string, maxItems = 15): RawFeedEntry[] {
  if (!xml) return [];
  const items: RawFeedEntry[] = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && items.length < maxItems) {
    const block = match[1];
    const title = stripHtmlAndEntities(extractXmlTag(block, 'title'));
    const link = extractXmlTag(block, 'link').trim();
    const pubDate = extractXmlTag(block, 'pubDate');
    const sourceName = stripHtmlAndEntities(extractXmlTag(block, 'source'));
    const cleanedDesc = stripHtmlAndEntities(
      extractXmlTag(block, 'description'),
    );

    if (!title || !link) continue;

    const summary = buildCleanRssSummary(title, cleanedDesc, sourceName);
    items.push({
      title,
      summary,
      url: link,
      publishedAt: parseIsoDate(pubDate),
    });
  }
  return items;
}

export function buildCleanRssSummary(
  title: string,
  cleanedDescription: string,
  sourceName = '',
): string {
  const withoutUrls = cleanedDescription
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const normTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normDesc = withoutUrls.toLowerCase().replace(/[^a-z0-9]/g, '');
  const isDuplicateOrEmpty =
    withoutUrls.length < 24 ||
    normDesc === normTitle ||
    (normTitle.length > 18 && normDesc.startsWith(normTitle.slice(0, 24)));

  if (!isDuplicateOrEmpty) {
    return truncateText(withoutUrls, 320);
  }

  if (sourceName) {
    return truncateText(`Notícia publicada por ${sourceName}: ${title}.`, 320);
  }
  return truncateText(`Publicação detectada sobre: ${title}.`, 320);
}

export function parseAegroSitemap(xml: string, maxItems = 12): RawFeedEntry[] {
  if (!xml) return [];
  const urlRegex = /<url\b[^>]*>([\s\S]*?)<\/url>/gi;
  const candidates: Array<{ url: string; lastmod: string; title: string }> = [];
  let match: RegExpExecArray | null;

  while ((match = urlRegex.exec(xml)) !== null) {
    const block = match[1];
    const loc = extractXmlTag(block, 'loc').trim();
    const lastmod = extractXmlTag(block, 'lastmod').trim();
    if (!loc || !loc.includes('aegro.com.br/blog/')) continue;
    if (loc.endsWith('/blog/') || loc.includes('/categoria/') || loc.includes('/page/')) {
      continue;
    }

    const title = slugToReadableTitle(loc);
    if (!title) continue;

    candidates.push({
      url: loc,
      lastmod: parseIsoDate(lastmod),
      title,
    });
  }

  return candidates
    .sort((a, b) => b.lastmod.localeCompare(a.lastmod))
    .slice(0, maxItems)
    .map((c) => ({
      title: c.title,
      summary: `Publicação oficial no blog da Aegro (${c.title}).`,
      url: c.url,
      publishedAt: c.lastmod,
    }));
}

export function parseMaxiconBlogHtml(
  html: string,
  baseUrl = 'https://www.maxiconsystems.com.br',
  maxItems = 12,
): RawFeedEntry[] {
  if (!html) return [];
  const entries: RawFeedEntry[] = [];
  const seenUrls = new Set<string>();

  const articleRegex = /<article\b[^>]*>([\s\S]*?)<\/article>/gi;
  let articleMatch: RegExpExecArray | null;

  while (
    (articleMatch = articleRegex.exec(html)) !== null &&
    entries.length < maxItems
  ) {
    const block = articleMatch[1];
    const linkMatch = block.match(
      /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i,
    );
    const headingMatch = block.match(
      /<h[1-4]\b[^>]*>([\s\S]*?)<\/h[1-4]>/i,
    );
    const rawHref = linkMatch?.[1] ?? '';
    const title = stripHtmlAndEntities(headingMatch?.[1] ?? linkMatch?.[2] ?? '');
    const url = resolveAbsoluteUrl(rawHref, baseUrl);
    if (!url || !title || title.length < 12 || seenUrls.has(url)) continue;

    const pMatch = block.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
    const summary = truncateText(stripHtmlAndEntities(pMatch?.[1] ?? ''), 280);
    const dateMatch = block.match(
      /(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})/,
    );

    seenUrls.add(url);
    entries.push({
      title,
      summary: summary || `Conteúdo publicado no blog oficial da Maxicon Sistemas.`,
      url,
      publishedAt: dateMatch ? parseBrOrIsoDate(dateMatch[1]) : new Date().toISOString(),
    });
  }

  if (entries.length === 0) {
    const headingAnchorRegex =
      /<h[2-4]\b[^>]*>[\s\S]*?<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>[\s\S]*?<\/h[2-4]>/gi;
    let m: RegExpExecArray | null;
    while ((m = headingAnchorRegex.exec(html)) !== null && entries.length < maxItems) {
      const url = resolveAbsoluteUrl(m[1], baseUrl);
      const title = stripHtmlAndEntities(m[2]);
      if (!url || !title || title.length < 12 || seenUrls.has(url)) continue;
      seenUrls.add(url);
      entries.push({
        title,
        summary: 'Publicação oficial no blog da Maxicon Sistemas.',
        url,
        publishedAt: new Date().toISOString(),
      });
    }
  }

  return entries;
}

function extractXmlTag(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(regex);
  if (!m) return '';
  return m[1]
    .replace(/^<!\[CDATA\[/i, '')
    .replace(/\]\]>$/i, '')
    .trim();
}

function slugToReadableTitle(url: string): string {
  try {
    const pathname = new URL(url).pathname.replace(/\/+$/, '');
    const slug = pathname.split('/').pop() ?? '';
    if (!slug) return '';
    const cleaned = slug
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .trim();
    return cleaned;
  } catch {
    return '';
  }
}

function resolveAbsoluteUrl(href: string, baseUrl: string): string {
  try {
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) {
      return '';
    }
    return new URL(href, baseUrl).toString();
  } catch {
    return '';
  }
}

function parseBrOrIsoDate(raw: string): string {
  const br = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (br) {
    const iso = `${br[3]}-${br[2]}-${br[1]}T12:00:00.000Z`;
    return parseIsoDate(iso);
  }
  return parseIsoDate(raw);
}

export function parseIsoDate(raw: string): string {
  if (!raw) return new Date().toISOString();
  const parsed = new Date(raw.trim());
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }
  return parsed.toISOString();
}

function truncateText(text: string, maxLen: number): string {
  if (!text || text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1).trimEnd()}…`;
}
