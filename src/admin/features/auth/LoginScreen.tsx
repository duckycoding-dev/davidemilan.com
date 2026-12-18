import { useState } from 'react';

import { triggerDevLogin } from '@/admin/api/auth';
import type { AuthMeResponse } from '@/shared/auth';

export interface LoginScreenProps {
  devLoginEnabled: boolean;
  onAuthenticated: (auth: AuthMeResponse) => void;
}

export function LoginScreen({ devLoginEnabled, onAuthenticated }: LoginScreenProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function handleDevLogin(): Promise<void> {
    setBusy(true);
    setError(undefined);
    try {
      const auth = await triggerDevLogin();
      onAuthenticated(auth);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Accesso locale fallito');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>Admin — davidemilan.com</h1>
      <p>Accedi con il tuo account GitHub autorizzato per gestire il feed.</p>

      {error ? <p role="alert">{error}</p> : null}

      <p>
        <a href="/api/auth/github">Accedi con GitHub</a>
      </p>

      {devLoginEnabled ? (
        <p>
          <button type="button" onClick={() => void handleDevLogin()} disabled={busy}>
            {busy ? 'Accesso in corso…' : 'Accesso rapido (solo sviluppo locale)'}
          </button>
        </p>
      ) : null}

      <p>
        <a href="/">← Torna al sito pubblico</a>
      </p>
    </main>
  );
}
