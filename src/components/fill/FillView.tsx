import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppState } from '../../state/AppState';
import { renderPlainText, renderSignature } from '../../lib/render';
import { lintTemplate } from '../../lib/lint';
import FieldForm from './FieldForm';
import PreviewFrame from '../preview/PreviewFrame';
import LintPanel from '../preview/LintPanel';
import ExportBar from '../preview/ExportBar';
import { useToast } from '../common/Toast';
import { SAMPLE_VALUES } from '../../data/starterTemplates';

/**
 * Width presets, not client emulation. A browser cannot render the way
 * Outlook's Word engine does, and pretending otherwise would be worse than
 * useless — the compatibility panel is what actually answers "will this work".
 */
const WIDTHS = [
  { id: 'full', label: 'Fit panel', width: null },
  { id: 'outlook', label: 'Outlook pane', width: 600 },
  { id: 'mobile', label: 'Mobile', width: 375 },
] as const;

export default function FillView() {
  const { id = '' } = useParams();
  const { findTemplate, values, setValue, replaceValues, rememberTemplate } = useAppState();
  const { notify, toast } = useToast();
  const [widthId, setWidthId] = useState<(typeof WIDTHS)[number]['id']>('full');

  const template = findTemplate(id);

  useEffect(() => {
    if (template) rememberTemplate(template.id);
  }, [template, rememberTemplate]);

  const { html, documentHtml, plainText, issues } = useMemo(() => {
    if (!template) return { html: '', documentHtml: '', plainText: '', issues: [] };
    const rendered = renderSignature(template, values);
    return {
      html: rendered,
      documentHtml: renderSignature(template, values, { asDocument: true }),
      plainText: renderPlainText(template, values),
      issues: lintTemplate(template, values, rendered),
    };
  }, [template, values]);

  if (!template) {
    return (
      <div className="empty">
        <p>That template no longer exists.</p>
        <Link className="btn" to="/templates">
          Back to templates
        </Link>
      </div>
    );
  }

  const width = WIDTHS.find((option) => option.id === widthId)?.width ?? null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{template.name}</h1>
          <p>
            Fill in your details on the left. The preview updates as you type, and empty fields are
            left out of the signature entirely rather than leaving blank lines.
          </p>
        </div>
        <div className="editor-toolbar">
          <Link className="btn" to="/templates">
            All templates
          </Link>
          <Link className="btn" to={`/editor/${template.id}`}>
            {template.builtIn ? 'Customise a copy' : 'Edit layout'}
          </Link>
        </div>
      </div>

      <div className="split">
        <section className="panel">
          <div className="panel-head">
            <h2>Your details</h2>
            <div className="row-inline">
              <button
                className="btn btn-sm"
                onClick={() => replaceValues({ ...SAMPLE_VALUES })}
                title="Replace the form with the sample details"
              >
                Sample data
              </button>
              <button
                className="btn btn-sm"
                onClick={() => replaceValues({})}
                title="Clear every field"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="panel-body">
            <FieldForm fields={template.fields} values={values} onChange={setValue} />
          </div>
        </section>

        <div>
          <section className="panel">
            <div className="panel-head">
              <h2>Preview</h2>
              <div className="preview-toolbar">
                <div className="seg">
                  {WIDTHS.map((option) => (
                    <button
                      key={option.id}
                      aria-pressed={widthId === option.id}
                      onClick={() => setWidthId(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="panel-body">
              <PreviewFrame html={html} width={width} />
              <p className="preview-note">
                These are width presets, not a client emulation — no browser can reproduce Outlook's
                Word rendering engine. The compatibility panel below is the real check.
              </p>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Gmail &amp; Outlook compatibility</h2>
            </div>
            <div className="panel-body">
              <LintPanel issues={issues} />
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Export</h2>
            </div>
            <div className="panel-body">
              <ExportBar
                html={html}
                documentHtml={documentHtml}
                plainText={plainText}
                template={template}
                onNotify={notify}
              />
            </div>
          </section>
        </div>
      </div>

      {toast}
    </>
  );
}
