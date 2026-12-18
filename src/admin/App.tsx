import { useCallback, useEffect, useState } from 'react';

import { fetchAuthMe, logout } from '@/admin/api/auth';
import { fetchAdminPosts } from '@/admin/api/posts';
import { LoginScreen } from '@/admin/features/auth/LoginScreen';
import { PostComposer } from '@/admin/features/composer/PostComposer';
import { PostList } from '@/admin/features/posts/PostList';
import type { AuthMeResponse } from '@/shared/auth';
import type { Post } from '@/shared/posts';

export function App() {
  const [auth, setAuth] = useState<AuthMeResponse | undefined>();
  const [authError, setAuthError] = useState<string | undefined>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsError, setPostsError] = useState<string | undefined>();
  const [editingPost, setEditingPost] = useState<Post | undefined>();

  const refreshPosts = useCallback(async () => {
    setPostsError(undefined);
    try {
      const response = await fetchAdminPosts(1, 50);
      setPosts(response.posts);
    } catch (err) {
      setPostsError(err instanceof Error ? err.message : 'Errore nel caricamento dei post');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init(): Promise<void> {
      try {
        const session = await fetchAuthMe();
        if (cancelled) return;
        setAuth(session);

        if (session.authenticated) {
          const response = await fetchAdminPosts(1, 50);
          if (!cancelled) {
            setPosts(response.posts);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setAuthError(err instanceof Error ? err.message : 'Errore di autenticazione');
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAuthenticated(nextAuth: AuthMeResponse): Promise<void> {
    setAuth(nextAuth);
    if (nextAuth.authenticated) {
      await refreshPosts();
    }
  }

  async function handleLogout(): Promise<void> {
    await logout();
    setAuth((prev) => ({
      authenticated: false,
      devLoginEnabled: prev?.devLoginEnabled ?? false,
    }));
    setPosts([]);
    setEditingPost(undefined);
  }

  if (authError) {
    return (
      <main>
        <h1>Admin — davidemilan.com</h1>
        <p role="alert">{authError}</p>
      </main>
    );
  }

  if (!auth) {
    return (
      <main>
        <h1>Admin — davidemilan.com</h1>
        <output>Verifica sessione…</output>
      </main>
    );
  }

  if (!auth.authenticated) {
    return (
      <LoginScreen
        devLoginEnabled={auth.devLoginEnabled}
        onAuthenticated={(nextAuth) => void handleAuthenticated(nextAuth)}
      />
    );
  }

  return (
    <>
      <header>
        <nav aria-label="Amministrazione">
          <span>@{auth.user.githubLogin}</span> · <a href="/">Sito pubblico</a> ·{' '}
          <button type="button" onClick={() => void handleLogout()}>
            Esci
          </button>
        </nav>
      </header>

      <main>
        <h1>Admin — davidemilan.com</h1>

        <PostComposer
          key={editingPost?.id ?? 'new'}
          editingPost={editingPost}
          onSaved={() => {
            setEditingPost(undefined);
            void refreshPosts();
          }}
          onCancelEdit={() => setEditingPost(undefined)}
        />

        {postsError ? <p role="alert">{postsError}</p> : null}

        <PostList
          posts={posts}
          onEdit={(post) => setEditingPost(post)}
          onChanged={() => void refreshPosts()}
        />
      </main>
    </>
  );
}
