import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../../state/AppState';
import { SAMPLE_VALUES } from '../../data/starterTemplates';
import { createTemplate } from '../../lib/factory';
import { downloadTemplateJson, readJsonFile } from '../../lib/download';
import { isTemplate } from '../../lib/storage';
import { isPayloadOversized, shareUrl } from '../../lib/share';
import { copyPlainText } from '../../lib/clipboard';
import { uid } from '../../lib/factory';
import TemplateCard from './TemplateCard';
import { useToast } from '../common/Toast';

export default function TemplateGallery() {
  const { customTemplates, values, saveTemplate, removeTemplate, duplicateTemplate } = useAppState();
  const navigate = useNavigate();
  const { notify, toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);

  // Starters are previewed with sample data so an empty form still shows a
  // complete signature; the user's own templates use their real details.
  const starterValues = { ...SAMPLE_VALUES, ...values };

  const handleImport = async (file: File) => {
    try {
      const parsed = await readJsonFile(file);
      if (!isTemplate(parsed)) {
        notify('That JSON file is not a signature template.', 'error');
        return;
      }
      // A fresh id, so importing twice does not overwrite the first copy.
      const imported = { ...parsed, id: uid('tpl'), builtIn: false };
      saveTemplate(imported);
      notify(`Imported "${imported.name}"`);
      navigate(`/fill/${imported.id}`);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not import that file.', 'error');
    }
  };

  const handleShare = async (templateId: string) => {
    const template = [...customTemplates].find((t) => t.id === templateId);
    if (!template) return;

    if (isPayloadOversized(template)) {
      notify('This template is too big for a link — use Export JSON instead.', 'error');
      return;
    }
    const result = await copyPlainText(shareUrl(template));
    notify(
      result === 'copied' ? 'Share link copied to the clipboard' : 'Could not reach the clipboard.',
      result === 'copied' ? 'ok' : 'error',
    );
  };

  const startBlank = () => {
    const template = createTemplate();
    saveTemplate(template);
    navigate(`/editor/${template.id}`);
  };

  const { allTemplates } = useAppState();
  const starters = allTemplates.filter((template) => template.builtIn);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Templates</h1>
          <p>
            Start from one of the built-in layouts or build your own. Pick a starter to fill it in;
            customising one saves an editable copy so the original stays intact.
          </p>
        </div>
        <div className="editor-toolbar">
          <button className="btn" onClick={() => fileInput.current?.click()}>
            Import JSON
          </button>
          <button className="btn btn-primary" onClick={startBlank}>
            New template
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleImport(file);
              // Reset, so picking the same file twice still fires a change.
              event.target.value = '';
            }}
          />
        </div>
      </div>

      <section className="gallery-section">
        <h2>Your templates</h2>
        {customTemplates.length === 0 ? (
          <p className="empty">
            Nothing saved yet. Customise a starter below, or create a new template from scratch.
          </p>
        ) : (
          <div className="gallery">
            {customTemplates.map((template) => (
              <TemplateCard key={template.id} template={template} values={values}>
                <Link className="btn btn-sm btn-primary" to={`/fill/${template.id}`}>
                  Fill in
                </Link>
                <Link className="btn btn-sm" to={`/editor/${template.id}`}>
                  Edit
                </Link>
                <button className="btn btn-sm" onClick={() => duplicateTemplate(template)}>
                  Duplicate
                </button>
                <button className="btn btn-sm" onClick={() => void handleShare(template.id)}>
                  Share link
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() => downloadTemplateJson(template, template.name)}
                >
                  Export
                </button>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    if (window.confirm(`Delete "${template.name}"? This cannot be undone.`)) {
                      removeTemplate(template.id);
                      notify(`Deleted "${template.name}"`);
                    }
                  }}
                >
                  Delete
                </button>
              </TemplateCard>
            ))}
          </div>
        )}
      </section>

      <section className="gallery-section">
        <h2>Starter templates</h2>
        <div className="gallery">
          {starters.map((template) => (
            <TemplateCard key={template.id} template={template} values={starterValues}>
              <Link className="btn btn-sm btn-primary" to={`/fill/${template.id}`}>
                Fill in
              </Link>
              <button
                className="btn btn-sm"
                onClick={() => {
                  const copy = duplicateTemplate(template, `${template.name} (my version)`);
                  navigate(`/editor/${copy.id}`);
                }}
              >
                Customise
              </button>
            </TemplateCard>
          ))}
        </div>
      </section>

      {toast}
    </>
  );
}
