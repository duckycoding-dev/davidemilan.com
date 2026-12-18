import { describe, expect, it, vi } from 'vitest';

import type { AppBindings } from '@/server/types/env';
import type { Post, Tag } from '@/shared/posts';
import { createPublicRoutes } from './public';

const testTag: Tag = { id: 't1', name: 'Pensieri', slug: 'pensieri' };

const samplePosts: Post[] = [
  {
    id: 'p1',
    slug: 'primo-post',
    title: 'Primo post con foto',
    bodyMd: 'Ciao **feed**!',
    bodyHtml: '<p>Ciao <strong>feed</strong>!</p>',
    excerpt: 'Ciao feed!',
    linkUrl: 'https://example.com',
    linkTitle: 'Esempio',
    status: 'published',
    publishedAt: '2026-12-18T10:00:00.000Z',
    createdAt: '2026-12-18T10:00:00.000Z',
    updatedAt: '2026-12-18T10:00:00.000Z',
    tags: [testTag],
    media: [
      {
        id: 'm1',
        r2Key: '2026/12/first.webp',
        url: '/media/2026/12/first.webp',
        mimeType: 'image/webp',
        sizeBytes: 10000,
        width: 1200,
        height: 800,
        alt: 'Prima foto',
        position: 0,
      },
      {
        id: 'm2',
        r2Key: '2026/12/second.webp',
        url: '/media/2026/12/second.webp',
        mimeType: 'image/webp',
        sizeBytes: 9000,
        width: 800,
        height: 600,
        alt: 'Seconda foto',
        position: 1,
      },
    ],
  },
];

function createBindings(): AppBindings {
  return {
    APP_ENV: 'production',
    ALLOWED_GITHUB_LOGIN: 'duckycoding-dev',
    SITE_URL: 'https://davidemilan.com',
    ASSETS: {} as Fetcher,
    DB: {} as D1Database,
    MEDIA: {} as R2Bucket,
  };
}

function createTestPublicApp() {
  return createPublicRoutes({
    listPosts: vi.fn().mockResolvedValue({
      posts: samplePosts,
      page: 1,
      pageSize: 20,
      hasMore: false,
    }),
    getPostBySlug: vi.fn().mockImplementation(async (_db, slug: string) => samplePosts.find((p) => p.slug === slug)),
    listPublishedTags: vi.fn().mockResolvedValue([testTag]),
  });
}

describe('public SSR routes', () => {
  it('renders home feed with zero executable JS, valid JSON-LD, OG tags, and LCP fetchpriority on first image only', async () => {
    const app = createTestPublicApp();
    const response = await app.request('/', undefined, createBindings());

    expect(response.status).toBe(200);
    const html = await response.text();

    expect(html).toMatch(/^<!DOCTYPE html>/i);
    expect(html).toContain('<h1>Davide Milan</h1>');
    expect(html).toContain('property="og:type" content="website"');
    expect(html).toContain('type="application/ld+json"');
    expect(html).toContain('"@type":"ProfilePage"');

    // No executable client JS scripts (only application/ld+json is permitted)
    const scriptTags = html.match(/<script\b[^>]*>/gi) ?? [];
    expect(scriptTags.every((tag) => tag.includes('application/ld+json'))).toBe(true);

    // LCP priority only on the first image, lazy on the second
    expect(html).toContain('src="/media/2026/12/first.webp"');
    expect(html).toContain('fetchpriority="high"');
    expect(html).toContain('src="/media/2026/12/second.webp"');
    expect(html).toContain('loading="lazy"');
  });

  it('renders single post with article OG image, Twitter large image card, and SocialMediaPosting JSON-LD', async () => {
    const app = createTestPublicApp();
    const response = await app.request('/p/primo-post', undefined, createBindings());

    expect(response.status).toBe(200);
    const html = await response.text();

    expect(html).toContain('property="og:type" content="article"');
    expect(html).toContain('property="og:image" content="https://davidemilan.com/media/2026/12/first.webp"');
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('"@type":"SocialMediaPosting"');
    expect(html).toContain('<h1>Primo post con foto</h1>');
  });

  it('returns semantic 404 HTML when a post slug does not exist', async () => {
    const app = createTestPublicApp();
    const response = await app.request('/p/non-esiste', undefined, createBindings());

    expect(response.status).toBe(404);
    const html = await response.text();
    expect(html).toContain('<h1>Post non trovato</h1>');
  });

  it('serves valid RSS 2.0 XML on /rss.xml', async () => {
    const app = createTestPublicApp();
    const response = await app.request('/rss.xml', undefined, createBindings());

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/rss+xml');
    const xml = await response.text();
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('https://davidemilan.com/p/primo-post');
  });

  it('serves valid XML sitemap on /sitemap.xml', async () => {
    const app = createTestPublicApp();
    const response = await app.request('/sitemap.xml', undefined, createBindings());

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/xml');
    const xml = await response.text();
    expect(xml).toContain('<loc>https://davidemilan.com/p/primo-post</loc>');
    expect(xml).toContain('<loc>https://davidemilan.com/tag/pensieri</loc>');
  });
});
