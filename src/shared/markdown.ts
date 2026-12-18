import { Marked, Renderer } from 'marked';
import type { Tokens } from 'marked';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

const SAFE_HTTP_URL_PATTERN = /^https?:\/\/[^\s"'<>\\]+$/i;
const SAFE_MAILTO_PATTERN = /^mailto:[^\s"'<>\\]+$/i;

export function sanitizeUrl(rawUrl: string): string | undefined {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return undefined;
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (trimmed.startsWith('#')) {
    return trimmed;
  }

  if (SAFE_HTTP_URL_PATTERN.test(trimmed) || SAFE_MAILTO_PATTERN.test(trimmed)) {
    return trimmed;
  }

  return undefined;
}

function createSafeRenderer(): Renderer {
  const renderer = new Renderer();

  // Escape all raw HTML blocks and inline HTML tags to guarantee zero XSS passthrough.
  renderer.html = (token: Tokens.HTML | Tokens.Tag): string => escapeHtml(token.text);

  renderer.link = function link(token: Tokens.Link): string {
    const safeHref = sanitizeUrl(token.href);
    const label = this.parser.parseInline(token.tokens);
    if (!safeHref) {
      return label;
    }

    const titleAttr = token.title ? ` title="${escapeHtml(token.title)}"` : '';
    const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
    const externalAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';

    return `<a href="${escapeHtml(safeHref)}"${titleAttr}${externalAttrs}>${label}</a>`;
  };

  renderer.image = (token: Tokens.Image): string => {
    const safeSrc = sanitizeUrl(token.href);
    if (!safeSrc) {
      return escapeHtml(token.text);
    }

    const alt = escapeHtml(token.text);
    const titleAttr = token.title ? ` title="${escapeHtml(token.title)}"` : '';
    return `<img src="${escapeHtml(safeSrc)}" alt="${alt}"${titleAttr} loading="lazy" decoding="async" />`;
  };

  return renderer;
}

const safeMarked = new Marked({
  gfm: true,
  breaks: true,
  renderer: createSafeRenderer(),
});

export function renderSafeMarkdown(markdown: string): string {
  const rendered = safeMarked.parse(markdown, { async: false });
  return rendered.trim();
}

export function extractExcerpt(markdown: string, maxLength = 180): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (plain.length <= maxLength) {
    return plain;
  }

  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}

export function slugify(input: string, maxLength = 80): string {
  const normalized = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  return normalized.slice(0, maxLength).replace(/-+$/g, '');
}

export function normalizeTagInput(
  rawTags: readonly string[],
): Array<{ name: string; slug: string }> {
  const seen = new Set<string>();
  const normalized: Array<{ name: string; slug: string }> = [];

  for (const raw of rawTags) {
    const name = raw.trim().replace(/\s+/g, ' ');
    const slug = slugify(name, 40);
    if (!slug || seen.has(slug)) {
      continue;
    }
    seen.add(slug);
    normalized.push({ name, slug });
  }

  return normalized;
}
