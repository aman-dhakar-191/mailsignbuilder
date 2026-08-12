import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { AppStateProvider } from './state/AppState';
import './styles/app.css';

// HashRouter rather than BrowserRouter: GitHub Pages serves static files and
// would 404 on a deep link like /editor/abc, and a 404.html redirect shim is
// more moving parts than this app needs.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </HashRouter>
  </StrictMode>,
);
