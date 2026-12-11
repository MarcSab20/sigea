import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import App from './App';
import './globals.css';
import { restaurerSession } from '@/lib/api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403) return false;
        return failureCount < 2;
      },
    },
  },
});

// Onglet masqué : globals.css fige toutes les boucles d'animation (radar,
// flux de la carte, pulsations). Le navigateur ralentit déjà les frames d'un
// onglet en arrière-plan, mais pas toujours les animations CSS composées.
document.addEventListener('visibilitychange', () => {
  document.documentElement.classList.toggle('pg-masque', document.hidden);
});

function demarrer(): void {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
          <Toaster richColors position="top-right" closeButton
            toastOptions={{ style: { fontFamily: 'Verdana, Arial, sans-serif', fontStyle: 'italic', fontSize: 13 } }} />
        </BrowserRouter>
      </QueryClientProvider>
    </React.StrictMode>,
  );
};

const garde = new Promise<void>((resoudre) => setTimeout(resoudre, 3000));

void Promise.race([restaurerSession().then(() => undefined), garde])
  .catch(() => undefined)
  .finally(demarrer);