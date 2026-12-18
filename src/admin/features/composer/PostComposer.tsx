import { useId, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import { deleteAdminMedia, uploadAdminMedia } from '@/admin/api/media';
import { createAdminPost, updateAdminPost } from '@/admin/api/posts';
import { formatBytes, optimizeImageOnClient } from '@/admin/utils/image-optimizer';
import { renderSafeMarkdown } from '@/shared/markdown';
import type { AllowedMediaMimeType } from '@/shared/media';
import type { Post, PostStatus } from '@/shared/posts';

interface ComposerMediaItem {
  r2Key: string;
  url: string;
  mimeType: AllowedMediaMimeType;
  sizeBytes: number;
  width: number;
  height: number;
  alt: string;
  compressionNote?: string;
  uploadedInSession?: boolean;
}

export interface PostComposerProps {
  editingPost?: Post;
  onSaved: (post: Post) => void;
  onCancelEdit?: () => void;
}

function toInitialMedia(post?: Post): ComposerMediaItem[] {
  if (!post) return [];
  return post.media.map((item) => ({
    r2Key: item.r2Key,
    url: item.url,
    mimeType: item.mimeType,
    sizeBytes: item.sizeBytes,
    width: item.width,
    height: item.height,
    alt: item.alt,
  }));
}

export function PostComposer({ editingPost, onSaved, onCancelEdit }: PostComposerProps) {
  const idPrefix = useId();
  const [title, setTitle] = useState(editingPost?.title ?? '');
  const [slug, setSlug] = useState(editingPost?.slug ?? '');
  const [bodyMd, setBodyMd] = useState(editingPost?.bodyMd ?? '');
  const [linkUrl, setLinkUrl] = useState(editingPost?.linkUrl ?? '');
  const [linkTitle, setLinkTitle] = useState(editingPost?.linkTitle ?? '');
  const [tagsText, setTagsText] = useState(
    editingPost ? editingPost.tags.map((t) => t.name).join(', ') : '',
  );
  const [media, setMedia] = useState<ComposerMediaItem[]>(() => toInitialMedia(editingPost));
  const [showPreview, setShowPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [statusMessage, setStatusMessage] = useState<string | undefined>();

  const previewHtml = useMemo(
    () => (showPreview ? renderSafeMarkdown(bodyMd) : ''),
    [showPreview, bodyMd],
  );

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(undefined);
    setStatusMessage(undefined);

    try {
      const uploadedItems: ComposerMediaItem[] = [];
      for (const rawFile of Array.from(files)) {
        const optimized = await optimizeImageOnClient(rawFile);
        const uploaded = await uploadAdminMedia(optimized.file, optimized.width, optimized.height);
        uploadedItems.push({
          r2Key: uploaded.r2Key,
          url: uploaded.url,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
          width: uploaded.width,
          height: uploaded.height,
          alt: '',
          compressionNote: `${formatBytes(optimized.originalBytes)} → ${formatBytes(optimized.compressedBytes)} (${uploaded.width}×${uploaded.height})`,
          uploadedInSession: true,
        });
      }

      setMedia((prev) => [...prev, ...uploadedItems]);
      setStatusMessage(`${uploadedItems.length} foto caricata/e su R2.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante upload foto');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  async function handleRemoveMedia(index: number): Promise<void> {
    const target = media[index];
    if (!target) return;

    setMedia((prev) => prev.filter((_, i) => i !== index));

    if (target.uploadedInSession) {
      try {
        await deleteAdminMedia(target.r2Key);
      } catch {
        // Non-blocking cleanup for freshly uploaded unattached files
      }
    }
  }

  function handleMoveMedia(index: number, direction: -1 | 1): void {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= media.length) return;
    setMedia((prev) => {
      const copy = [...prev];
      const current = copy[index];
      const swap = copy[nextIndex];
      if (!current || !swap) return prev;
      copy[index] = swap;
      copy[nextIndex] = current;
      return copy;
    });
  }

  function handleAltChange(index: number, nextAlt: string): void {
    setMedia((prev) => prev.map((item, i) => (i === index ? { ...item, alt: nextAlt } : item)));
  }

  async function submitWithStatus(status: PostStatus): Promise<void> {
    setSaving(true);
    setError(undefined);
    setStatusMessage(undefined);

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const mediaPayload = media.map((item) => ({
      r2Key: item.r2Key,
      mimeType: item.mimeType,
      sizeBytes: item.sizeBytes,
      width: item.width,
      height: item.height,
      alt: item.alt,
    }));

    try {
      const saved = editingPost
        ? await updateAdminPost(editingPost.id, {
            title: title.trim() || null,
            slug: slug.trim() || undefined,
            bodyMd,
            linkUrl: linkUrl.trim() || null,
            linkTitle: linkTitle.trim() || null,
            status,
            tags: parsedTags,
            media: mediaPayload,
          })
        : await createAdminPost({
            title: title.trim() || undefined,
            slug: slug.trim() || undefined,
            bodyMd,
            linkUrl: linkUrl.trim() || undefined,
            linkTitle: linkTitle.trim() || undefined,
            status,
            tags: parsedTags,
            media: mediaPayload,
          });

      if (!editingPost) {
        setTitle('');
        setSlug('');
        setBodyMd('');
        setLinkUrl('');
        setLinkTitle('');
        setTagsText('');
        setMedia([]);
        setShowPreview(false);
      }

      setStatusMessage(status === 'published' ? 'Post pubblicato.' : 'Bozza salvata.');
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante il salvataggio');
    } finally {
      setSaving(false);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void submitWithStatus('published');
  }

  return (
    <section aria-labelledby={`${idPrefix}-heading`}>
      <h2 id={`${idPrefix}-heading`}>{editingPost ? 'Modifica post' : 'Nuovo post'}</h2>

      {error ? <p role="alert">{error}</p> : null}
      {statusMessage ? <output>{statusMessage}</output> : null}

      <form onSubmit={handleFormSubmit}>
        <div>
          <label htmlFor={`${idPrefix}-body`}>Testo (Markdown)</label>
          <textarea
            id={`${idPrefix}-body`}
            name="bodyMd"
            rows={6}
            required
            value={bodyMd}
            onChange={(e) => setBodyMd(e.target.value)}
            placeholder="Scrivi una nota, un pensiero o un link…"
          />
        </div>

        <p>
          <button
            type="button"
            aria-expanded={showPreview}
            onClick={() => setShowPreview((prev) => !prev)}
          >
            {showPreview ? 'Nascondi anteprima' : 'Anteprima Markdown'}
          </button>
        </p>

        {showPreview ? (
          <section aria-label="Anteprima Markdown">
            <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </section>
        ) : null}

        <fieldset>
          <legend>Foto allegate (ottimizzate in WebP sul dispositivo)</legend>
          <label htmlFor={`${idPrefix}-photos`}>Aggiungi foto</label>
          <input
            id={`${idPrefix}-photos`}
            type="file"
            accept="image/*"
            multiple
            disabled={uploading || saving}
            onChange={(e) => void handleFileSelect(e)}
          />
          {uploading ? <output>Compressione e upload in corso…</output> : null}

          {media.length > 0 ? (
            <ul>
              {media.map((item, index) => (
                <li key={item.r2Key}>
                  <img
                    src={item.url}
                    alt={item.alt || `Anteprima foto ${index + 1}`}
                    width={120}
                    height={Math.max(1, Math.round((120 * item.height) / item.width))}
                  />
                  {item.compressionNote ? <p>{item.compressionNote}</p> : null}
                  <label htmlFor={`${idPrefix}-alt-${index}`}>Testo alternativo (alt)</label>
                  <input
                    id={`${idPrefix}-alt-${index}`}
                    type="text"
                    value={item.alt}
                    onChange={(e) => handleAltChange(index, e.target.value)}
                    placeholder="Descrivi la foto…"
                  />
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => handleMoveMedia(index, -1)}
                  >
                    Su
                  </button>
                  <button
                    type="button"
                    disabled={index === media.length - 1}
                    onClick={() => handleMoveMedia(index, 1)}
                  >
                    Giù
                  </button>
                  <button type="button" onClick={() => void handleRemoveMedia(index)}>
                    Rimuovi
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </fieldset>

        <details>
          <summary>Opzioni extra (titolo, tag, link, slug)</summary>
          <div>
            <label htmlFor={`${idPrefix}-title`}>Titolo (opzionale)</label>
            <input
              id={`${idPrefix}-title`}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-tags`}>Tag (separati da virgola)</label>
            <input
              id={`${idPrefix}-tags`}
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="pensieri, foto, web"
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-link-url`}>Link esterno (opzionale)</label>
            <input
              id={`${idPrefix}-link-url`}
              type="url"
              inputMode="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://…"
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-link-title`}>Titolo link (opzionale)</label>
            <input
              id={`${idPrefix}-link-title`}
              type="text"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-slug`}>Slug personalizzato (opzionale)</label>
            <input
              id={`${idPrefix}-slug`}
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>
        </details>

        <div>
          <button type="submit" disabled={saving || uploading}>
            {saving ? 'Salvataggio…' : editingPost ? 'Aggiorna e pubblica' : 'Pubblica'}
          </button>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => void submitWithStatus('draft')}
          >
            Salva come bozza
          </button>
          {editingPost && onCancelEdit ? (
            <button type="button" onClick={onCancelEdit} disabled={saving}>
              Annulla modifica
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
