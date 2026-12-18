import { AuthMeResponseSchema } from '@/shared/auth';
import type { AuthMeResponse } from '@/shared/auth';
import { apiClient, readApiErrorMessage } from './client';

export async function fetchAuthMe(): Promise<AuthMeResponse> {
  const response = await apiClient.auth.me.$get();
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Impossibile verificare la sessione'));
  }
  const raw: unknown = await response.json();
  return AuthMeResponseSchema.parse(raw);
}

export async function triggerDevLogin(): Promise<AuthMeResponse> {
  const response = await apiClient.auth['dev-login'].$post();
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Dev login fallito'));
  }
  const raw: unknown = await response.json();
  return AuthMeResponseSchema.parse(raw);
}

export async function logout(): Promise<void> {
  const response = await apiClient.auth.logout.$post();
  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, 'Logout fallito'));
  }
}
