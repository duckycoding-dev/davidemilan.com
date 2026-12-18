import { escapeHtml } from '@/shared/markdown';
import type { Post, Tag } from '@/shared/posts';

export const SITE_META = {
  authorName: 'Davide Milan',
  siteName: 'davidemilan.com',
  defaultTitle: 'Davide Milan',
  defaultDescription: 'Feed personale di note brevi, pensieri, link e foto su davidemilan.com.',
  locale: 'it_IT',
  githubUrl: 'https://github.com/duckycoding-dev',
} as const;

export function toAbsoluteUrl(siteUrl: string, pathOrUrl: string): string {
  return new URL(pathOrUrl, siteUrl).toString();
}

/**
 * Safely serializes JSON-LD for embedding inside <script type="application/ld+json">.
 * Escapes `<` so embedded content can never prematurely close the script tag.
 */
export function serializeJsonLd(payload: Record<string, unknown>): string {
  return JSON.stringify(payload).replace(/</g, '\\u003c');
}

export function buildHomeJsonLd(siteUrl: string, posts: readonly Post[]): Record<string, unknown> {
  const homeUrl = toAbsoluteUrl(siteUrl, '/');

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: homeUrl,
    name: SITE_META.defaultTitle,
    description: SITE_META.defaultDescription,
    inLanguage: 'it',
    mainEntity: {
      '@type': 'Person',
      name: SITE_META.authorName,
      url: homeUrl,
      sameAs: [SITE_META.githubUrl],
    },
    hasPart: posts.map((post) => ({
      '@type': 'SocialMediaPosting',
      url: toAbsoluteUrl(siteUrl, `/p/${post.slug}`),
      headline: post.title ?? post.excerpt ?? SITE_META.defaultTitle,
      datePublished: post.publishedAt ?? post.createdAt,
    })),
  };
}

export function buildPostJsonLd(siteUrl: string, post: Post): Record<string, unknown> {
  const homeUrl = toAbsoluteUrl(siteUrl, '/');
  const postUrl = toAbsoluteUrl(siteUrl, `/p/${post.slug}`);

  const images = post.media.map((item) => ({
    '@type': 'ImageObject',
    url: toAbsoluteUrl(siteUrl, item.url),
    width: item.width,
    height: item.height,
    ...(item.alt ? { caption: item.alt } : {}),
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'SocialMediaPosting',
    '@id': postUrl,
    url: postUrl,
    mainEntityOfPage: postUrl,
    headline: post.title ?? post.excerpt ?? SITE_META.defaultTitle,
    description: post.excerpt ?? undefined,
    datePublished: post.publishedAt ?? post.createdAt,
    dateModified: post.updatedAt,
    inLanguage: 'it',
    author: {
      '@type': 'Person',
      name: SITE_META.authorName,
      url: homeUrl,
      sameAs: [SITE_META.githubUrl],
    },
    ...(post.tags.length > 0 ? { keywords: post.tags.map((tag) => tag.name).join(', ') } : {}),
    ...(post.linkUrl
      ? {
          sharedContent: {
            '@type': 'WebPage',
            url: post.linkUrl,
            ...(post.linkTitle ? { name: post.linkTitle } : {}),
          },
        }
      : {}),
    ...(images.length > 0 ? { image: images } : {}),
  };
}

function escapeXml(value: string): string {
  return escapeHtml(value);
}

function escapeCdata(value: string): string {
  return value.replace(/]]>/g, ']]]]><![CDATA[>');
}

export function buildRssXml(siteUrl: string, posts: readonly Post[]): string {
  const homeUrl = toAbsoluteUrl(siteUrl, '/');
  const feedUrl = toAbsoluteUrl(siteUrl, '/rss.xml');
  const lastBuildDate = posts[0]?.publishedAt ?? posts[0]?.createdAt ?? new Date().toISOString();

  const itemsXml = posts
    .map((post) => {
      const link = toAbsoluteUrl(siteUrl, `/p/${post.slug}`);
      const title = post.title ?? post.excerpt ?? post.slug;
      const pubDate = new Date(post.publishedAt ?? post.createdAt).toUTCString();
      const description = post.excerpt ?? title;
      const categories = post.tags
        .map((tag) => `      <category>${escapeXml(tag.name)}</category>`)
        .join('\n');
      const firstMedia = post.media[0];
      const enclosure = firstMedia
        ? `      <enclosure url="${escapeXml(toAbsoluteUrl(siteUrl, firstMedia.url))}" length="${firstMedia.sizeBytes}" type="${escapeXml(firstMedia.mimeType)}" />`
        : '';

      return [
        '    <item>',
        `      <title>${escapeXml(title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${escapeXml(description)}</description>`,
        `      <content:encoded><![CDATA[${escapeCdata(post.bodyHtml)}]]></content:encoded>`,
        categories,
        enclosure,
        '    </item>',
      ]
        .filter((line) => line.length > 0)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    `    <title>${escapeXml(SITE_META.defaultTitle)}</title>`,
    `    <link>${escapeXml(homeUrl)}</link>`,
    `    <description>${escapeXml(SITE_META.defaultDescription)}</description>`,
    '    <language>it</language>',
    `    <lastBuildDate>${new Date(lastBuildDate).toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    '  </channel>',
    '</rss>',
  ].join('\n');
}

export function buildSitemapXml(
  siteUrl: string,
  posts: readonly Post[],
  tags: readonly Tag[],
): string {
  const urls: string[] = [
    `  <url>\n    <loc>${escapeXml(toAbsoluteUrl(siteUrl, '/'))}</loc>\n  </url>`,
  ];

  for (const post of posts) {
    urls.push(
      [
        '  <url>',
        `    <loc>${escapeXml(toAbsoluteUrl(siteUrl, `/p/${post.slug}`))}</loc>`,
        `    <lastmod>${post.updatedAt}</lastmod>`,
        '  </url>',
      ].join('\n'),
    );
  }

  for (const tag of tags) {
    urls.push(
      [
        '  <url>',
        `    <loc>${escapeXml(toAbsoluteUrl(siteUrl, `/tag/${tag.slug}`))}</loc>`,
        '  </url>',
      ].join('\n'),
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
  ].join('\n');
}
