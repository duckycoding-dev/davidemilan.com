import { useEffect, useState } from 'react';

import { apiClient } from '@/admin/api/client';
import { HealthResponseSchema } from '@/shared/health';

export function App() {
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;

    async function checkHealth(): Promise<void> {
      try {
        const response = await apiClient.health.$get();
        if (!response.ok) {
          if (!cancelled) setStatus('error');
          return;
        }
        const data: unknown = await response.json();
        const parsed = HealthResponseSchema.safeParse(data);
        if (!cancelled) {
          setStatus(parsed.success ? 'ok' : 'error');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    }

    void checkHealth();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main>
      <h1>Admin — davidemilan.com</h1>
      <p>API status: {status}</p>
    </main>
  );
}
