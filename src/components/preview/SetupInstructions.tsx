/**
 * Where to actually paste the thing. Each client wants a different flavour of
 * the export, which is why all four hand-off buttons exist.
 */
export default function SetupInstructions() {
  return (
    <details className="instructions">
      <summary>Where do I paste this?</summary>

      <h4>Gmail</h4>
      <ol>
        <li>
          Use <strong>Copy signature</strong> above.
        </li>
        <li>
          Gmail → Settings (gear) → <strong>See all settings</strong> → General tab.
        </li>
        <li>
          Scroll to <strong>Signature</strong> → Create new, then paste into the box with
          Ctrl/Cmd + V.
        </li>
        <li>
          Pick it under <strong>For new emails use</strong>, then Save changes at the bottom.
        </li>
      </ol>

      <h4>Outlook on the web / Microsoft 365</h4>
      <ol>
        <li>
          Use <strong>Copy signature</strong> above.
        </li>
        <li>
          Settings (gear) → <strong>Mail</strong> → <strong>Compose and reply</strong>.
        </li>
        <li>Paste into the signature box and save.</li>
      </ol>

      <h4>Outlook for Windows (desktop)</h4>
      <ol>
        <li>
          Use <strong>Download .htm</strong> above.
        </li>
        <li>
          Open <code>%APPDATA%\Microsoft\Signatures</code> in File Explorer.
        </li>
        <li>
          Put the downloaded file there, renaming it to match the signature name you want to see in
          Outlook.
        </li>
        <li>
          Restart Outlook, then pick it under File → Options → Mail → <strong>Signatures</strong>.
        </li>
      </ol>
      <p className="field-help">
        Pasting straight into Outlook desktop's signature editor also works, but the editor rewrites
        some markup — the .htm file is the more faithful route.
      </p>

      <h4>Outlook for Mac / Apple Mail</h4>
      <ol>
        <li>
          Use <strong>Copy signature</strong>, then paste into Preferences → Signatures.
        </li>
        <li>
          In Apple Mail, first untick <strong>Always match my default message font</strong>, or it
          will strip the formatting.
        </li>
      </ol>

      <h4>Rolling it out for a team</h4>
      <ol>
        <li>
          Use <strong>Copy HTML</strong> to hand the raw markup to whoever manages your mail server
          or MDM policy.
        </li>
      </ol>
    </details>
  );
}
