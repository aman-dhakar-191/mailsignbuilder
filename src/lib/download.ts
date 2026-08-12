/** Client-side file downloads — used for the .htm signature and .json export. */

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Revoking immediately can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Turn a template name into something safe for a filesystem. */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'signature';
}

/** Outlook desktop reads .htm files out of its Signatures folder. */
export function downloadSignatureHtml(html: string, name: string): void {
  triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${slugify(name)}.htm`);
}

export function downloadTemplateJson(template: unknown, name: string): void {
  triggerDownload(
    new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' }),
    `${slugify(name)}.json`,
  );
}

/** Read a user-picked .json file. Rejects with a message fit to show. */
export function readJsonFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    if (!/\.json$/i.test(file.name)) {
      reject(new Error('That is not a .json file.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      try {
        resolve(JSON.parse(String(reader.result)));
      } catch {
        reject(new Error('That file is not valid JSON.'));
      }
    };
    reader.readAsText(file);
  });
}
