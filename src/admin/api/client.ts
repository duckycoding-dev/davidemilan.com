import { hc } from 'hono/client';

import type { ApiRoutes } from '@/server/types/api';

export const apiClient = hc<ApiRoutes>('/api');
