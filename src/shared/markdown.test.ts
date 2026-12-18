import { describe, expect, it } from 'vitest';

import { extractExcerpt, normalizeTagInput, renderSafeMarkdown, sanitizeUrl, slugify } from './markdown';

describe('renderSafeMarkdown', () => {
  it('renders standard GFM markdown cleanly', () => {
    const html = renderSafeMarkdown('**Ciao** mondo!\n\n- uno\n- due');
    expect(html).toContain('<strong>Ciao</strong> mondo!');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>uno</li>');
  });

  it('escapes raw HTML script and event-handler injection attempts', () => {
    const html = renderSafeMarkdown('Test <script>alert(1)</script> and <img src=x onerror=alert(2)>');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('strips dangerous javascript: and data: link schemes while allowing https links', () => {
    const bad = renderSafeMarkdown('[click me](javascript:alert(1)) and [x](data:text/html,hi)');
    expect(bad).not.toContain('href=');
    expect(bad).toContain('click me');

    const good = renderSafeMarkdown('[Davide](https://davidemilan.com "Home")');
    expect(good).toContain('<a href="https://davidemilan.com" title="Home" target="_blank" rel="noopener noreferrer">Davide</a>');
  });
});

describe('sanitizeUrl', () => {
  it('allows relative paths, hashes, http, https, and mailto', () => {
    expect(sanitizeUrl('/p/hello')).toBe('/p/hello');
    expect(sanitizeUrl('#top')).toBe('#top');
    expect(sanitizeUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(sanitizeUrl('mailto:hi@davidemilan.com')).toBe('mailto:hi@davidemilan.com');
  });

  it('blocks protocol-relative and dangerous URLs', () => {
    expect(sanitizeUrl('//evil.example/x')).toBeUndefined();
    expect(sanitizeUrl('javascript:void(0)')).toBeUndefined();
    expect(sanitizeUrl('vbscript:msgbox(1)')).toBeUndefined();
  });
});

describe('extractExcerpt, slugify, normalizeTagInput', () => {
  it('extracts clean plain-text excerpts without markdown syntax', () => {
    const excerpt = extractExcerpt('# Titolo\n\nCiao [link](https://a.it) con **grassetto**.');
    expect(excerpt).toBe('Titolo Ciao link con grassetto.');
  });

  it('slugifies accented Italian text cleanly', () => {
    expect(slugify('Caffè & Pensieri — Perché no?')).toBe('caffe-pensieri-perche-no');
  });

  it('deduplicates tags by normalized slug', () => {
    expect(normalizeTagInput(['  Web Dev ', 'web-dev', 'Foto', '   '])).toEqual([
      { name: 'Web Dev', slug: 'web-dev' },
      { name: 'Foto', slug: 'foto' },
    ]);
  });
});
