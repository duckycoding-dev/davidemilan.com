import { UploadMediaResponseSchema } from '@/shared/media';
import type { UploadMediaResponse } from '@/shared/media';
import { apiClient, readApiErrorMessage } from './client';

export async function uploadAdminMedia(
  file: File,
  width: number,
  height: number,
): Promise<UploadMediaResponse> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('width', String(width));
  formData.append('height', String(height));

  const response = await fetch('/api/admin/media', {
    method: 'POST',
    credentials: 'same-origin',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Errore durante il caricamento foto'));
  }

  const raw: unknown = await response.json();
  return UploadMediaResponseSchema.parse(raw);
}

export async function deleteAdminMedia(r2Key: string): Promise<void> {
  const response = await apiClient.admin.media.$delete({
    query: { key: r2Key },
  });
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Errore durante la rimozione foto'));
  }
}
