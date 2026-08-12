import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import TemplateGallery from './components/gallery/TemplateGallery';
import FillView from './components/fill/FillView';
import EditorView from './components/editor/EditorView';
import SharedView from './components/gallery/SharedView';
import { useAppState } from './state/AppState';

export default function App() {
  const { storageAvailable, lastTemplateId, allTemplates } = useAppState();

  const fallbackId =
    (lastTemplateId && allTemplates.some((t) => t.id === lastTemplateId) ? lastTemplateId : null) ??
    allTemplates[0]?.id;

  return (
    <div className="app">
      <header className="app-bar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ✉
          </span>
          <span>
            Mail Signature Builder
            <small>Signatures that survive Gmail and Outlook</small>
          </span>
        </div>

        <nav className="app-nav">
          <NavLink to="/templates">Templates</NavLink>
          {fallbackId && <NavLink to={`/fill/${fallbackId}`}>Fill &amp; export</NavLink>}
        </nav>
      </header>

      {!storageAvailable && (
        <p className="banner banner-warning" role="status">
          This browser is blocking local storage, so templates and details cannot be saved between
          visits. Everything still works for this session — use <strong>Export JSON</strong> to keep
          a copy.
        </p>
      )}

      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/templates" replace />} />
          <Route path="/templates" element={<TemplateGallery />} />
          <Route path="/fill/:id" element={<FillView />} />
          <Route path="/editor/:id" element={<EditorView />} />
          <Route path="/shared" element={<SharedView />} />
          <Route path="*" element={<Navigate to="/templates" replace />} />
        </Routes>
      </main>

      <footer className="app-foot">
        <span>
          Everything runs in your browser — no account, no server, nothing uploaded. Images are
          referenced by URL.
        </span>
        <a href="https://github.com/aman-dhakar-191/mailsignbuilder" rel="noreferrer noopener">
          Source
        </a>
      </footer>
    </div>
  );
}
