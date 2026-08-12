import { useState } from 'react';
import type { Template } from '../../types/template';
import { copyPlainText, copyRichHtml } from '../../lib/clipboard';
import { downloadSignatureHtml } from '../../lib/download';
import SetupInstructions from './SetupInstructions';

interface Props {
  /** The signature markup, exactly as it will be pasted. */
  html: string;
  /** Same signature wrapped as a standalone document, for the .htm download. */
  documentHtml: string;
  plainText: string;
  template: Template;
  onNotify: (message: string, tone?: 'ok' | 'error') => void;
}

export default function ExportBar({
  html,
  documentHtml,
  plainText,
  template,
  onNotify,
}: Props) {
  const [showSource, setShowSource] = useState(false);
  const empty = html.trim() === '';

  const copySignature = async () => {
    const result = await copyRichHtml(html, plainText);
    onNotify(
      result === 'copied'
        ? 'Signature copied — paste it into Gmail or Outlook'
        : 'Could not reach the clipboard. Use "Copy HTML" and paste the source instead.',
      result === 'copied' ? 'ok' : 'error',
    );
  };

  const copySource = async () => {
    const result = await copyPlainText(html);
    onNotify(
      result === 'copied' ? 'HTML source copied' : 'Could not reach the clipboard.',
      result === 'copied' ? 'ok' : 'error',
    );
  };

  return (
    <div>
      <div className="export-grid">
        <div className="export-row">
          <button className="btn btn-primary" onClick={copySignature} disabled={empty}>
            Copy signature
          </button>
          <button className="btn" onClick={copySource} disabled={empty}>
            Copy HTML
          </button>
          <button
            className="btn"
            onClick={() => {
              downloadSignatureHtml(documentHtml, template.name);
              onNotify('Downloaded — see the Outlook desktop steps below');
            }}
            disabled={empty}
          >
            Download .htm
          </button>
          <button
            className="btn"
            onClick={() => setShowSource((shown) => !shown)}
            aria-expanded={showSource}
            disabled={empty}
          >
            {showSource ? 'Hide source' : 'View source'}
          </button>
        </div>

        {empty && (
          <p className="field-help">
            Nothing to export yet — fill in at least one field the template uses.
          </p>
        )}

        {showSource && !empty && (
          <pre className="code-block">
            <code>{html}</code>
          </pre>
        )}
      </div>

      <SetupInstructions />
    </div>
  );
}
