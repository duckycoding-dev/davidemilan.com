import { describe, expect, it } from 'vitest';

import type { Post } from '@/shared/posts';
import { buildHomeJsonLd, buildPostJsonLd, buildRssXml, buildSitemapXml, serializeJsonLd } from './seo';

const samplePost: Post = {
  id: 'post-1',
  slug: 'ciao-mondo',
  title: 'Ciao </script><script>alert(1)</script>',
  bodyMd: 'Un post di prova con foto.',
  bodyHtml: '<p>Un post di prova con foto.</p>',
  excerpt: 'Un post di prova con foto.',
  linkUrl: 'https://example.com/article',
  linkTitle: 'Articolo interessante',
  status: 'published',
  publishedAt: '2026-12-18T10:00:00.000Z',
  createdAt: '2026-12-18T10:00:00.000Z',
  updatedAt: '2026-12-18T10:05:00.000Z',
  tags: [{ id: 't1', name: 'Web', slug: 'web' }],
  media: [
    {
      id: 'm1',
      r2Key: '2026/12/photo.webp',
      url: '/media/2026/12/photo.webp',
      mimeType: 'image/webp',
      sizeBytes: 12345,
      width: 1200,
      height: 800,
      alt: 'Tramonto a Milano',
      position: 0,
    },
  ],
};

describe('seo utils', () => {
  it('escapes closing script tags in JSON-LD serialization', () => {
    const jsonLd = buildPostJsonLd('https://davidemilan.com', samplePost);
    const serialized = serializeJsonLd(jsonLd);

    expect(serialized).not.toContain('</script>');
    const reparsed = JSON.parse(serialized) as Record<string, unknown>;
    expect(reparsed['@type']).toBe('SocialMediaPosting');
    expect(reparsed.url).toBe('https://davidemilan.com/p/ciao-mondo');
  });

  it('builds ProfilePage JSON-LD for the home feed', () => {
    const home = buildHomeJsonLd('https://davidemilan.com', [samplePost]);
    expect(home['@type']).toBe('ProfilePage');
    expect(home.hasPart).toHaveLength(1);
  });

  it('builds valid RSS 2.0 XML with enclosure, categories, and CDATA content', () => {
    const rss = buildRssXml('https://davidemilan.com', [samplePost]);
    expect(rss).toContain('<rss version="2.0"');
    expect(rss).toContain('<link>https://davidemilan.com/p/ciao-mondo</link>');
    expect(rss).toContain('<category>Web</category>');
    expect(rss).toContain('url="https://davidemilan.com/media/2026/12/photo.webp"');
    expect(rss).toContain('<![CDATA[<p>Un post di prova con foto.</p>]]>');
  });

  it('builds XML sitemap with home, posts, and tags', () => {
    const xml = buildSitemapXml('https://davidemilan.com', [samplePost], samplePost.tags);
    expect(xml).toContain('<loc>https://davidemilan.com/</loc>');
    expect(xml).toContain('<loc>https://davidemilan.com/p/ciao-mondo</loc>');
    expect(xml).toContain('<loc>https://davidemilan.com/tag/web</loc>');
  });
});
