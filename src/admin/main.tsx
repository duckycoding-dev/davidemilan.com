import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/admin/App';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Missing #root mount element in admin/index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
