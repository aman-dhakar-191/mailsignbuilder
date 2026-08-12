import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { decodeTemplate } from '../../lib/share';
import { renderSignature } from '../../lib/render';
import { useAppState } from '../../state/AppState';
import { SAMPLE_VALUES } from '../../data/starterTemplates';
import PreviewFrame from '../preview/PreviewFrame';
import { uid } from '../../lib/factory';

/**
 * Landing page for a shared link. The template is shown read-only until the
 * visitor chooses to save it, so following a link never quietly writes to
 * their template list.
 */
export default function SharedView() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { values, saveTemplate } = useAppState();

  const payload = params.get('t') ?? '';
  const template = useMemo(() => decodeTemplate(payload), [payload]);

  const html = useMemo(
    () => (template ? renderSignature(template, { ...SAMPLE_VALUES, ...values }) : ''),
    [template, values],
  );

  if (!template) {
    return (
      <div className="empty">
        <p>
          That share link could not be read. It may have been truncated in transit — links are long,
          and some chat apps and mail clients cut them short.
        </p>
        <Link className="btn" to="/templates">
          Browse templates instead
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{template.name}</h1>
          <p>Someone shared this template with you. Save a copy to fill it in or edit it.</p>
        </div>
        <div className="editor-toolbar">
          <button
            className="btn btn-primary"
            onClick={() => {
              const copy = { ...template, id: uid('tpl'), builtIn: false };
              saveTemplate(copy);
              navigate(`/fill/${copy.id}`);
            }}
          >
            Save a copy
          </button>
          <Link className="btn" to="/templates">
            All templates
          </Link>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Preview</h2>
        </div>
        <div className="panel-body">
          <PreviewFrame html={html} width={null} />
        </div>
      </section>
    </>
  );
}
