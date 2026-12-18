import type { Post } from '@/shared/posts';
import { PostMediaGallery } from './PostMediaGallery';

export interface PostCardProps {
  post: Post;
  prioritizeFirstImage?: boolean;
}

function formatItalianDate(isoDate: string): string {
  return new Intl.DateTimeFormat('it-IT', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Rome',
  }).format(new Date(isoDate));
}

export function PostCard({ post, prioritizeFirstImage = false }: PostCardProps) {
  const displayDate = post.publishedAt ?? post.createdAt;

  return (
    <article>
      <header>
        {post.title ? (
          <h2>
            <a href={`/p/${post.slug}`}>{post.title}</a>
          </h2>
        ) : null}
        <p>
          <a href={`/p/${post.slug}`}>
            <time dateTime={displayDate}>{formatItalianDate(displayDate)}</time>
          </a>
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

      <PostMediaGallery media={post.media} prioritizeFirstImage={prioritizeFirstImage} />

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
    </article>
  );
}
