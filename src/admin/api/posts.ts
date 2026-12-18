import { ListPostsResponseSchema, PostSchema } from '@/shared/posts';
import type { CreatePostInput, ListPostsResponse, Post, UpdatePostInput } from '@/shared/posts';
import { apiClient, readApiErrorMessage } from './client';

export async function fetchAdminPosts(page = 1, pageSize = 25): Promise<ListPostsResponse> {
  const response = await apiClient.admin.posts.$get({
    query: {
      page: String(page),
      pageSize: String(pageSize),
    },
  });
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Impossibile caricare i post'));
  }
  const raw: unknown = await response.json();
  return ListPostsResponseSchema.parse(raw);
}

export async function createAdminPost(input: CreatePostInput): Promise<Post> {
  const response = await fetch('/api/admin/posts', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Errore durante la pubblicazione'));
  }
  const raw = (await response.json()) as { post: unknown };
  return PostSchema.parse(raw.post);
}

export async function updateAdminPost(id: string, input: UpdatePostInput): Promise<Post> {
  const response = await fetch(`/api/admin/posts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Errore durante l’aggiornamento'));
  }
  const raw = (await response.json()) as { post: unknown };
  return PostSchema.parse(raw.post);
}

export async function deleteAdminPost(id: string): Promise<void> {
  const response = await apiClient.admin.posts[':id'].$delete({
    param: { id },
  });
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Errore durante l’eliminazione'));
  }
}
