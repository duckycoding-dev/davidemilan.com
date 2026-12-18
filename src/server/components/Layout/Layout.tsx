import type { Child } from 'hono/jsx';
import { raw } from 'hono/html';

import { SITE_META, serializeJsonLd } from '@/server/utils/seo';

export interface OpenGraphImage {
  url: string;
  width: number;
  height: number;
  alt?: string;
}

export interface LayoutProps {
  title: string;
  description?: string;
  canonicalUrl?: string;
  ogType?: 'website' | 'article';
  ogImage?: OpenGraphImage;
  publishedTime?: string;
  modifiedTime?: string;
  jsonLd?: Record<string, unknown>;
  children: Child;
}

export function Layout({
  title,
  description = SITE_META.defaultDescription,
  canonicalUrl,
  ogType = 'website',
  ogImage,
  publishedTime,
  modifiedTime,
  jsonLd,
  children,
}: LayoutProps) {
  const twitterCard = ogImage ? 'summary_large_image' : 'summary';

  return (
    <>
      {raw('<!DOCTYPE html>')}
      <html lang="it">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>{title}</title>
          <meta name="description" content={description} />
          {canonicalUrl ? <link rel="canonical" href={canonicalUrl} /> : null}
          <link
            rel="alternate"
            type="application/rss+xml"
            title={`${SITE_META.defaultTitle} — RSS`}
            href="/rss.xml"
          />

          <meta property="og:site_name" content={SITE_META.siteName} />
          <meta property="og:locale" content={SITE_META.locale} />
          <meta property="og:type" content={ogType} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          {canonicalUrl ? <meta property="og:url" content={canonicalUrl} /> : null}
          {ogImage ? (
            <>
              <meta property="og:image" content={ogImage.url} />
              <meta property="og:image:width" content={String(ogImage.width)} />
              <meta property="og:image:height" content={String(ogImage.height)} />
              {ogImage.alt ? <meta property="og:image:alt" content={ogImage.alt} /> : null}
            </>
          ) : null}
          {publishedTime ? (
            <meta property="article:published_time" content={publishedTime} />
          ) : null}
          {modifiedTime ? <meta property="article:modified_time" content={modifiedTime} /> : null}

          <meta name="twitter:card" content={twitterCard} />
          <meta name="twitter:title" content={title} />
          <meta name="twitter:description" content={description} />
          {ogImage ? <meta name="twitter:image" content={ogImage.url} /> : null}

          {jsonLd ? (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
            />
          ) : null}
        </head>
        <body>
          <header>
            <nav aria-label="Principale">
              <ul>
                <li>
                  <a href="/">davidemilan.com</a>
                </li>
                <li>
                  <a href="/rss.xml">RSS</a>
                </li>
              </ul>
            </nav>
          </header>
          <main>{children}</main>
          <footer>
            <p>
              {SITE_META.authorName} — <a href={SITE_META.githubUrl}>GitHub</a>
            </p>
          </footer>
        </body>
      </html>
    </>
  );
}
