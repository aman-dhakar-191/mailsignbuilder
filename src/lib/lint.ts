/**
 * Email-client compatibility checks.
 *
 * A browser cannot emulate Outlook's Word rendering engine, so this app does
 * not pretend to preview it. Instead it inspects the template and the markup
 * we actually generated, and reports the things that are known to break in
 * Gmail or Outlook. This is the real guarantee mechanism behind the app —
 * the "does it work in both clients?" answer lives here, not in the preview.
 */

import type { Block, FieldValues, Template } from '../types/template';
import { isWebSafeFont } from './fonts';
import { safeUrl } from './render';
import { substitute } from './tokens';

export type LintLevel = 'error' | 'warning' | 'info';

export interface LintIssue {
  level: LintLevel;
  message: string;
  /** Where the problem is, so the UI can link to it. */
  blockId?: string;
  rowId?: string;
  fieldKey?: string;
}

/** CSS that Outlook's Word engine silently drops. */
const UNSUPPORTED_CSS = [
  'position:',
  'float:',
  'display:flex',
  'display:grid',
  'background-image:',
  'box-shadow:',
  'transform:',
  'flex-',
  'grid-',
];

const MIN_READABLE_FONT_SIZE = 12;
const MAX_SAFE_WIDTH = 650;

export function lintTemplate(
  template: Template,
  values: FieldValues,
  html: string,
): LintIssue[] {
  const issues: LintIssue[] = [];

  /* ---------------------------------------------------------------- theme */

  if (!isWebSafeFont(template.theme.fontFamily)) {
    issues.push({
      level: 'error',
      message:
        `"${template.theme.fontFamily}" is not a web-safe font. Mail clients cannot load ` +
        'webfonts, so recipients will see a substitute. Pick one of the listed fonts.',
    });
  }

  if (template.theme.fontSize < MIN_READABLE_FONT_SIZE) {
    issues.push({
      level: 'warning',
      message: `Base font size is ${template.theme.fontSize}px. Outlook and mobile clients round very small text unpredictably — 12px or more is safer.`,
    });
  }

  if (template.theme.maxWidth > MAX_SAFE_WIDTH) {
    issues.push({
      level: 'warning',
      message: `Signature is ${template.theme.maxWidth}px wide. Outlook's reading pane clips beyond roughly ${MAX_SAFE_WIDTH}px — consider 600px or less.`,
    });
  }

  /* ----------------------------------------------------------------- rows */

  for (const row of template.rows) {
    if (row.columns.length > 2) {
      issues.push({
        level: 'warning',
        rowId: row.id,
        message: `A row has ${row.columns.length} columns. Three or more columns wrap badly in Outlook and on mobile; two is the safe maximum.`,
      });
    }

    const total = row.columns.reduce((sum, column) => sum + column.widthPct, 0);
    if (row.columns.length > 1 && Math.abs(total - 100) > 1) {
      issues.push({
        level: 'warning',
        rowId: row.id,
        message: `Column widths in a row add up to ${Math.round(total)}%, not 100%. Outlook will resolve the difference itself and may shift the layout.`,
      });
    }

    for (const column of row.columns) {
      for (const block of column.blocks) {
        issues.push(...lintBlock(block, values, row.id));
      }
    }
  }

  /* ------------------------------------------------- the generated markup */

  for (const pattern of UNSUPPORTED_CSS) {
    if (html.includes(pattern)) {
      issues.push({
        level: 'error',
        message: `Generated HTML contains "${pattern}", which Outlook ignores. This is a bug in the builder — please report it.`,
      });
    }
  }

  if (/<div\b/i.test(html)) {
    issues.push({
      level: 'error',
      message:
        'Generated HTML contains a <div>. Signatures must be table-based to survive Outlook. This is a bug in the builder — please report it.',
    });
  }

  if (/<style\b/i.test(html) || /\sclass=/i.test(html)) {
    issues.push({
      level: 'error',
      message:
        'Generated HTML relies on a stylesheet or CSS classes, which Gmail strips. This is a bug in the builder — please report it.',
    });
  }

  return issues;
}

function lintBlock(block: Block, values: FieldValues, rowId: string): LintIssue[] {
  const issues: LintIssue[] = [];
  const at = { blockId: block.id, rowId };

  const checkImage = (raw: string, label: string) => {
    const resolved = substitute(raw, values).trim();
    if (!resolved) return;

    const url = safeUrl(resolved);
    if (!url) {
      issues.push({
        ...at,
        level: 'error',
        message: `${label} is not a usable URL. Use a full https:// address to a publicly reachable image.`,
      });
      return;
    }
    if (url.startsWith('data:')) {
      issues.push({
        ...at,
        level: 'error',
        message: `${label} is embedded data. Gmail and Outlook both block data: images — host the file and link to it.`,
      });
      return;
    }
    if (!url.startsWith('https://')) {
      issues.push({
        ...at,
        level: 'warning',
        message: `${label} is served over plain http. Many clients block or warn on insecure images — use https.`,
      });
    }

    // Outlook has no SVG support at all; the image simply does not appear.
    if (/\.svgx?(\?|#|$)/i.test(url)) {
      issues.push({
        ...at,
        level: 'error',
        message: `${label} is an SVG. Outlook cannot render SVG images — use a PNG or JPG instead.`,
      });
    }

    // A local address resolves against the recipient's machine, not yours.
    if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0|[^/]*\.local)(:|\/|$)/i.test(url)) {
      issues.push({
        ...at,
        level: 'error',
        message: `${label} points at a local address. Recipients cannot reach it — host the image somewhere public.`,
      });
    }
  };

  switch (block.type) {
    case 'image': {
      checkImage(block.src, 'Image URL');
      if (!block.alt.trim()) {
        issues.push({
          ...at,
          level: 'warning',
          message:
            'Image has no alt text. Outlook hides remote images by default, so alt text is often all the recipient sees.',
        });
      }
      if (!block.width || block.width <= 0) {
        issues.push({
          ...at,
          level: 'error',
          message: 'Image has no explicit width. Outlook renders unsized images at their full pixel size.',
        });
      }
      if (block.radius > 0) {
        issues.push({
          ...at,
          level: 'info',
          message: 'Rounded corners are ignored by Outlook on Windows — the image will appear square there.',
        });
      }
      break;
    }

    case 'social': {
      for (const item of block.items) {
        checkImage(item.iconUrl, `${item.network} icon`);
        const url = substitute(item.url, values).trim();
        if (url && !safeUrl(url)) {
          issues.push({
            ...at,
            level: 'error',
            message: `${item.network} link is not a usable URL and will be dropped from the signature.`,
          });
        }
      }
      break;
    }

    case 'button': {
      const href = substitute(block.href, values).trim();
      if (href && !safeUrl(href)) {
        issues.push({
          ...at,
          level: 'error',
          message: 'Button link is not a usable URL, so the button will be dropped.',
        });
      }
      issues.push({
        ...at,
        level: 'info',
        message: 'Buttons render as a coloured cell in Outlook — the rounded corners will be square there.',
      });
      break;
    }

    case 'text':
    case 'contactLine': {
      if (block.style.fontSize < MIN_READABLE_FONT_SIZE) {
        issues.push({
          ...at,
          level: 'warning',
          message: `Text is ${block.style.fontSize}px. Below ${MIN_READABLE_FONT_SIZE}px, Outlook rounds sizes unpredictably.`,
        });
      }
      break;
    }

    default:
      break;
  }

  return issues;
}

/** Fields referenced by blocks but left blank — surfaced next to the form. */
export function missingFieldWarnings(template: Template, values: FieldValues): LintIssue[] {
  return template.fields
    .filter((field) => !(values[field.key] ?? '').trim())
    .map((field) => ({
      level: 'info' as const,
      fieldKey: field.key,
      message: `"${field.label}" is empty — anything that depends on it is left out of the signature.`,
    }));
}

export function countByLevel(issues: LintIssue[]): Record<LintLevel, number> {
  return issues.reduce(
    (acc, issue) => {
      acc[issue.level] += 1;
      return acc;
    },
    { error: 0, warning: 0, info: 0 } as Record<LintLevel, number>,
  );
}
