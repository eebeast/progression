import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { CloudProvider } from '@/auth/CloudProvider';
import './index.css';
import './activity.css';

function previewPage() {
  if (!import.meta.env.DEV) return null;
  const params = new URLSearchParams(location.search);
  if (location.pathname === '/settings' && params.get('preview') === 'band')
    return React.lazy(() => import('./pages/bandPrototype/BandPrototype'));
  return null;
}
const Preview = previewPage();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {Preview ? (
      <BrowserRouter>
        <React.Suspense fallback={null}><Preview /></React.Suspense>
      </BrowserRouter>
    ) : (
      <CloudProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </CloudProvider>
    )}
  </React.StrictMode>,
);
