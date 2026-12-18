import { useEffect, useId, useRef, useState } from 'react';

import { deleteAdminPost, updateAdminPost } from '@/admin/api/posts';
import type { Post } from '@/shared/posts';

export interface PostListProps {
  posts: readonly Post[];
  onEdit: (post: Post) => void;
  onChanged: () => void;
}

export function PostList({ posts, onEdit, onChanged }: PostListProps) {
  const headingId = useId();
  const dialogTitleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pendingDelete, setPendingDelete] = useState<Post | undefined>();
  const [busyId, setBusyId] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (pendingDelete && !dialog.open) {
      dialog.showModal();
    }
  }, [pendingDelete]);

  async function handleToggleStatus(post: Post): Promise<void> {
    setBusyId(post.id);
    setError(undefined);
    try {
      await updateAdminPost(post.id, {
        status: post.status === 'published' ? 'draft' : 'published',
      });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossibile aggiornare lo stato');
    } finally {
      setBusyId(undefined);
    }
  }

  async function handleDialogClose(): Promise<void> {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const choice = dialog.returnValue;
    dialog.returnValue = '';

    const target = pendingDelete;
    setPendingDelete(undefined);

    if (choice !== 'confirm' || !target) {
      return;
    }

    setBusyId(target.id);
    setError(undefined);
    try {
      await deleteAdminPost(target.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossibile eliminare il post');
    } finally {
      setBusyId(undefined);
    }
  }

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId}>Post ({posts.length})</h2>

      {error ? <p role="alert">{error}</p> : null}

      {posts.length === 0 ? (
        <p>Nessun post presente.</p>
      ) : (
        <ul>
          {posts.map((post) => (
            <li key={post.id}>
              <article>
                <h3>{post.title ?? post.excerpt ?? post.slug}</h3>
                <p>
                  Stato: <strong>{post.status === 'published' ? 'Pubblicato' : 'Bozza'}</strong> ·
                  Foto: {post.media.length}
                  {post.tags.length > 0
                    ? ` · Tag: ${post.tags.map((t) => `#${t.name}`).join(' ')}`
                    : ''}
                </p>
                <div>
                  {post.status === 'published' ? (
                    <a href={`/p/${post.slug}`} target="_blank" rel="noopener noreferrer">
                      Apri
                    </a>
                  ) : null}{' '}
                  <button type="button" onClick={() => onEdit(post)} disabled={busyId === post.id}>
                    Modifica
                  </button>{' '}
                  <button
                    type="button"
                    onClick={() => void handleToggleStatus(post)}
                    disabled={busyId === post.id}
                  >
                    {post.status === 'published' ? 'Sposta in bozza' : 'Pubblica'}
                  </button>{' '}
                  <button
                    type="button"
                    onClick={() => setPendingDelete(post)}
                    disabled={busyId === post.id}
                  >
                    Elimina
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClose={() => void handleDialogClose()}
      >
        <h1 id={dialogTitleId}>Eliminare questo post?</h1>
        <p>
          {pendingDelete
            ? `Stai per eliminare definitivamente "${pendingDelete.title ?? pendingDelete.slug}" e le eventuali foto allegate su R2.`
            : ''}
        </p>
        <form method="dialog">
          <button value="cancel" autoFocus>
            Annulla
          </button>
          <button value="confirm">Elimina definitivamente</button>
        </form>
      </dialog>
    </section>
  );
}
