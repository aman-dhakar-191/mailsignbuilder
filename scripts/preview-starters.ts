/**
 * Renders every bundled starter template with sample values into a single
 * static page, using the real exporter — so what you see is byte-for-byte the
 * HTML the app puts on the clipboard.
 *
 * Run with `npm run preview:starters`; output lands in preview-starters.html
 * (git-ignored). Handy when changing the renderer or designing a template.
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { SAMPLE_VALUES, STARTER_TEMPLATES } from '../src/data/starterTemplates';
import { renderSignature } from '../src/lib/render';
import { countByLevel, lintTemplate } from '../src/lib/lint';

/**
 * Outside a browser the asset helpers emit production URLs, which do not
 * resolve until the site is deployed. For this offline preview only, swap them
 * for inlined data URIs so the page is self-contained and can be opened or
 * shared anywhere. Real signatures never use data URIs — mail clients block
 * them, and the linter says so.
 */
function inlineAssets(html: string): string {
  let out = html;
  for (const dir of ['icons', 'samples']) {
    for (const file of readdirSync(`public/${dir}`)) {
      const base64 = readFileSync(`public/${dir}/${file}`).toString('base64');
      // Match the whole absolute URL, origin included — replacing only the
      // path would leave the origin stranded in front of the data URI.
      const pattern = new RegExp(`https?://[^"']*?/${dir}/${file}`, 'g');
      out = out.replace(pattern, `data:image/png;base64,${base64}`);
    }
  }
  return out;
}

const cards = STARTER_TEMPLATES.map((template) => {
  const html = inlineAssets(renderSignature(template, SAMPLE_VALUES));
  const issues = lintTemplate(template, SAMPLE_VALUES, renderSignature(template, SAMPLE_VALUES));
  const counts = countByLevel(issues);

  const notes = issues.length
    ? `<ul class="notes">${issues
        .map((issue) => `<li class="${issue.level}"><b>${issue.level}</b> ${issue.message}</li>`)
        .join('')}</ul>`
    : '<p class="clean">No compatibility issues.</p>';

  return `
  <section class="card">
    <header>
      <h2>${template.name}</h2>
      <p class="desc">${template.description ?? ''}</p>
      <p class="meta">${template.fields.length} fields · ${template.theme.maxWidth}px wide ·
        ${counts.error} errors, ${counts.warning} warnings, ${counts.info} notes</p>
    </header>
    <div class="canvas">${html}</div>
    <details><summary>Compatibility notes</summary>${notes}</details>
  </section>`;
}).join('\n');

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Starter template previews</title>
<style>
  body { margin:0; padding:32px; background:#f5f6f8; color:#1c1e21;
         font:15px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif; }
  h1 { margin:0 0 4px; font-size:24px; }
  .lede { margin:0 0 28px; color:#5a5f66; max-width:72ch; }
  .card { background:#fff; border:1px solid #e2e5e9; border-radius:10px;
          padding:20px 22px; margin-bottom:22px; }
  .card h2 { margin:0 0 2px; font-size:17px; }
  .desc { margin:0 0 6px; color:#5a5f66; font-size:13px; }
  .meta { margin:0 0 14px; color:#8a9099; font-size:12px; }
  .canvas { background:#fff; border:1px dashed #d6dae0; border-radius:6px;
            padding:18px; overflow-x:auto; }
  details { margin-top:12px; font-size:13px; }
  summary { cursor:pointer; color:#5a5f66; }
  .notes { margin:8px 0 0; padding-left:18px; }
  .notes .error b { color:#c5221f; }
  .notes .warning b { color:#b06000; }
  .notes .info b { color:#1a73e8; }
  .clean { color:#137333; margin:8px 0 0; }
</style></head>
<body>
  <h1>Starter template previews</h1>
  <p class="lede">All six bundled templates, rendered with sample values by the real exporter.
  The signature sits on a white card because that is the background a mail client gives it.</p>
  ${cards}
</body></html>`;

const target = process.argv[2] ?? 'preview-starters.html';
writeFileSync(target, page);
console.log(`Wrote ${target}`);
