import type { MediaAttachment } from '@/shared/media';

export interface PostMediaGalleryProps {
  media: readonly MediaAttachment[];
  prioritizeFirstImage?: boolean;
}

export function PostMediaGallery({ media, prioritizeFirstImage = false }: PostMediaGalleryProps) {
  if (media.length === 0) {
    return null;
  }

  return (
    <section aria-label="Foto allegate">
      {media.map((item, index) => {
        const isLcpCandidate = prioritizeFirstImage && index === 0;
        const img = (
          <img
            src={item.url}
            alt={item.alt}
            width={item.width}
            height={item.height}
            decoding="async"
            {...(isLcpCandidate ? { fetchpriority: 'high' } : { loading: 'lazy' })}
          />
        );

        if (item.alt) {
          return (
            <figure key={item.id}>
              {img}
              <figcaption>{item.alt}</figcaption>
            </figure>
          );
        }

        return <div key={item.id}>{img}</div>;
      })}
    </section>
  );
}
