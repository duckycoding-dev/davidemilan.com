import type { Post } from '@/shared/posts';
import { PostMediaGallery } from './PostMediaGallery';

export interface PostArticleProps {
  post: Post;
}

function formatItalianDate(isoDate: string): string {
  return new Intl.DateTimeFormat('it-IT', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Europe/Rome',
  }).format(new Date(isoDate));
}

export function PostArticle({ post }: PostArticleProps) {
  const displayDate = post.publishedAt ?? post.createdAt;

  return (
    <article>
      <header>
        <h1>{post.title ?? formatItalianDate(displayDate)}</h1>
        <p>
          <time dateTime={displayDate}>{formatItalianDate(displayDate)}</time>
        </p>
      </header>

      <div dangerouslySetInnerHTML={{ __html: post.bodyHtml }} />

      {post.linkUrl ? (
        <p>
          <a href={post.linkUrl} target="_blank" rel="noopener noreferrer">
            {post.linkTitle ?? post.linkUrl}
          </a>
        </p>
      ) : null}

      <PostMediaGallery media={post.media} prioritizeFirstImage />

      {post.tags.length > 0 ? (
        <footer>
          <ul aria-label="Tag">
            {post.tags.map((tag) => (
              <li key={tag.id}>
                <a href={`/tag/${tag.slug}`}>#{tag.name}</a>
              </li>
            ))}
          </ul>
        </footer>
      ) : null}

      <nav aria-label="Navigazione post">
        <a href="/">← Torna al feed</a>
      </nav>
    </article>
  );
}
