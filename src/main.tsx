import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { CloudProvider } from '@/auth/CloudProvider';
import './index.css';
import './activity.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <CloudProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </CloudProvider>
  </React.StrictMode>,
);
