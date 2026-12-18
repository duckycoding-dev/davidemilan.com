import { Hono } from 'hono';

import { Layout } from '@/server/components/Layout/Layout';
import { PostArticle } from '@/server/features/posts/components/PostArticle';
import { PostCard } from '@/server/features/posts/components/PostCard';
import { getPostBySlug } from '@/server/features/posts/server/getPostBySlug';
import { listPosts } from '@/server/features/posts/server/listPosts';
import { listPublishedTags } from '@/server/features/posts/server/listTags';
import { matchEdgeCache, putEdgeCache } from '@/server/libs/cache/edge-cache';
import type { AppEnv } from '@/server/types/env';
import {
  SITE_META,
  buildHomeJsonLd,
  buildPostJsonLd,
  buildRssXml,
  buildSitemapXml,
  toAbsoluteUrl,
} from '@/server/utils/seo';
import type { ListPostsResponse, Post, Tag } from '@/shared/posts';

export interface PublicRoutesDeps {
  listPosts: (
    db: D1Database,
    input: { tagSlug?: string; page: number; pageSize: number },
  ) => Promise<ListPostsResponse>;
  getPostBySlug: (db: D1Database, slug: string) => Promise<Post | undefined>;
  listPublishedTags: (db: D1Database) => Promise<Tag[]>;
}

const defaultDeps: PublicRoutesDeps = {
  listPosts: (db, input) => listPosts(db, { ...input, includeDrafts: false }),
  getPostBySlug: (db, slug) => getPostBySlug(db, slug, { includeDrafts: false }),
  listPublishedTags: (db) => listPublishedTags(db),
};

const PUBLIC_CACHE_CONTROL = 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400';

function parsePageParam(raw: string | undefined): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function createPublicRoutes(deps: PublicRoutesDeps = defaultDeps) {
  return new Hono<AppEnv>()
    .get('/', async (c) => {
      const isProd = c.env.APP_ENV === 'production';
      if (isProd) {
        const cached = await matchEdgeCache(c.req.raw);
        if (cached) return cached;
      }

      const page = parsePageParam(c.req.query('page'));
      const [feed, tags] = await Promise.all([
        deps.listPosts(c.env.DB, { page, pageSize: 20 }),
        deps.listPublishedTags(c.env.DB),
      ]);

      const canonicalPath = page > 1 ? `/?page=${page}` : '/';
      const canonicalUrl = toAbsoluteUrl(c.env.SITE_URL, canonicalPath);
      const jsonLd = buildHomeJsonLd(c.env.SITE_URL, feed.posts);

      let prioritizedFirstPhoto = false;
      const response = await c.html(
        <Layout
          title={page > 1 ? `${SITE_META.defaultTitle} — Pagina ${page}` : SITE_META.defaultTitle}
          description={SITE_META.defaultDescription}
          canonicalUrl={canonicalUrl}
          ogType="website"
          jsonLd={jsonLd}
        >
          <h1>{SITE_META.defaultTitle}</h1>
          <p>{SITE_META.defaultDescription}</p>

          {tags.length > 0 ? (
            <nav aria-label="Filtra per tag">
              <ul>
                <li>
                  <a href="/">Tutti</a>
                </li>
                {tags.map((tag) => (
                  <li key={tag.id}>
                    <a href={`/tag/${tag.slug}`}>#{tag.name}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          {feed.posts.length === 0 ? (
            <p>Nessun post pubblicato ancora.</p>
          ) : (
            <section aria-label="Feed personale">
              {feed.posts.map((post) => {
                const shouldPrioritize = !prioritizedFirstPhoto && post.media.length > 0;
                if (shouldPrioritize) {
                  prioritizedFirstPhoto = true;
                }
                return (
                  <PostCard key={post.id} post={post} prioritizeFirstImage={shouldPrioritize} />
                );
              })}
            </section>
          )}

          {page > 1 || feed.hasMore ? (
            <nav aria-label="Paginazione">
              {page > 1 ? (
                <a href={page === 2 ? '/' : `/?page=${page - 1}`}>← Più recenti</a>
              ) : null}
              {feed.hasMore ? <a href={`/?page=${page + 1}`}>Più vecchi →</a> : null}
            </nav>
          ) : null}
        </Layout>,
      );

      if (isProd) {
        response.headers.set('cache-control', PUBLIC_CACHE_CONTROL);
        await putEdgeCache(c.req.raw, response);
      }

      return response;
    })
    .get('/tag/:slug', async (c) => {
      const isProd = c.env.APP_ENV === 'production';
      if (isProd) {
        const cached = await matchEdgeCache(c.req.raw);
        if (cached) return cached;
      }

      const tagSlug = c.req.param('slug');
      const page = parsePageParam(c.req.query('page'));
      const [feed, tags] = await Promise.all([
        deps.listPosts(c.env.DB, { tagSlug, page, pageSize: 20 }),
        deps.listPublishedTags(c.env.DB),
      ]);

      const activeTag = tags.find((t) => t.slug === tagSlug);
      const tagLabel = activeTag?.name ?? tagSlug;
      const canonicalPath = page > 1 ? `/tag/${tagSlug}?page=${page}` : `/tag/${tagSlug}`;
      const canonicalUrl = toAbsoluteUrl(c.env.SITE_URL, canonicalPath);

      let prioritizedFirstPhoto = false;
      const response = await c.html(
        <Layout
          title={`#${tagLabel} — ${SITE_META.defaultTitle}`}
          description={`Post con tag #${tagLabel} su ${SITE_META.siteName}.`}
          canonicalUrl={canonicalUrl}
          ogType="website"
        >
          <h1>#{tagLabel}</h1>
          <p>
            <a href="/">← Tutti i post</a>
          </p>

          {feed.posts.length === 0 ? (
            <p>Nessun post trovato con questo tag.</p>
          ) : (
            <section aria-label={`Post con tag ${tagLabel}`}>
              {feed.posts.map((post) => {
                const shouldPrioritize = !prioritizedFirstPhoto && post.media.length > 0;
                if (shouldPrioritize) {
                  prioritizedFirstPhoto = true;
                }
                return (
                  <PostCard key={post.id} post={post} prioritizeFirstImage={shouldPrioritize} />
                );
              })}
            </section>
          )}

          {page > 1 || feed.hasMore ? (
            <nav aria-label="Paginazione">
              {page > 1 ? (
                <a href={page === 2 ? `/tag/${tagSlug}` : `/tag/${tagSlug}?page=${page - 1}`}>
                  ← Più recenti
                </a>
              ) : null}
              {feed.hasMore ? <a href={`/tag/${tagSlug}?page=${page + 1}`}>Più vecchi →</a> : null}
            </nav>
          ) : null}
        </Layout>,
      );

      if (isProd) {
        response.headers.set('cache-control', PUBLIC_CACHE_CONTROL);
        await putEdgeCache(c.req.raw, response);
      }

      return response;
    })
    .get('/p/:slug', async (c) => {
      const isProd = c.env.APP_ENV === 'production';
      if (isProd) {
        const cached = await matchEdgeCache(c.req.raw);
        if (cached) return cached;
      }

      const slug = c.req.param('slug');
      const post = await deps.getPostBySlug(c.env.DB, slug);

      if (!post) {
        return c.html(
          <Layout title={`Non trovato — ${SITE_META.defaultTitle}`}>
            <h1>Post non trovato</h1>
            <p>Il contenuto richiesto non esiste o non è più pubblico.</p>
            <p>
              <a href="/">← Torna al feed</a>
            </p>
          </Layout>,
          404,
        );
      }

      const canonicalUrl = toAbsoluteUrl(c.env.SITE_URL, `/p/${post.slug}`);
      const firstMedia = post.media[0];
      const ogImage = firstMedia
        ? {
            url: toAbsoluteUrl(c.env.SITE_URL, firstMedia.url),
            width: firstMedia.width,
            height: firstMedia.height,
            alt: firstMedia.alt || undefined,
          }
        : undefined;
      const jsonLd = buildPostJsonLd(c.env.SITE_URL, post);

      const response = await c.html(
        <Layout
          title={
            post.title ? `${post.title} — ${SITE_META.defaultTitle}` : `${SITE_META.defaultTitle}`
          }
          description={post.excerpt ?? SITE_META.defaultDescription}
          canonicalUrl={canonicalUrl}
          ogType="article"
          ogImage={ogImage}
          publishedTime={post.publishedAt ?? post.createdAt}
          modifiedTime={post.updatedAt}
          jsonLd={jsonLd}
        >
          <PostArticle post={post} />
        </Layout>,
      );

      if (isProd) {
        response.headers.set('cache-control', PUBLIC_CACHE_CONTROL);
        await putEdgeCache(c.req.raw, response);
      }

      return response;
    })
    .get('/rss.xml', async (c) => {
      const isProd = c.env.APP_ENV === 'production';
      if (isProd) {
        const cached = await matchEdgeCache(c.req.raw);
        if (cached) return cached;
      }

      const feed = await deps.listPosts(c.env.DB, { page: 1, pageSize: 50 });
      const xml = buildRssXml(c.env.SITE_URL, feed.posts);
      const response = new Response(xml, {
        status: 200,
        headers: {
          'content-type': 'application/rss+xml; charset=utf-8',
          ...(isProd ? { 'cache-control': PUBLIC_CACHE_CONTROL } : {}),
        },
      });

      if (isProd) {
        await putEdgeCache(c.req.raw, response);
      }

      return response;
    })
    .get('/sitemap.xml', async (c) => {
      const isProd = c.env.APP_ENV === 'production';
      if (isProd) {
        const cached = await matchEdgeCache(c.req.raw);
        if (cached) return cached;
      }

      const [feed, tags] = await Promise.all([
        deps.listPosts(c.env.DB, { page: 1, pageSize: 50 }),
        deps.listPublishedTags(c.env.DB),
      ]);

      const xml = buildSitemapXml(c.env.SITE_URL, feed.posts, tags);
      const response = new Response(xml, {
        status: 200,
        headers: {
          'content-type': 'application/xml; charset=utf-8',
          ...(isProd ? { 'cache-control': PUBLIC_CACHE_CONTROL } : {}),
        },
      });

      if (isProd) {
        await putEdgeCache(c.req.raw, response);
      }

      return response;
    });
}

export const publicRoutes = createPublicRoutes();
