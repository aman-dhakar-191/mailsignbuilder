/**
 * Template + values -> email-safe HTML.
 *
 * Outlook on Windows renders mail through the Word HTML engine, which ignores
 * flexbox, grid, float, position, <style> blocks, webfonts, background images
 * and several CSS shorthands. So this renderer deliberately emits markup that
 * looks a decade out of date:
 *
 *   - nested <table> for all layout, never <div>
 *   - every declaration inline, longhand only (padding-top, not padding)
 *   - HTML attributes alongside CSS (width=, align=, valign=, bgcolor=)
 *   - font-family/size/colour repeated on every text-bearing cell, because
 *     Word does not reliably inherit them into table cells
 *
 * Nothing that produces markup may bypass escapeHtml() / safeUrl().
 */

import type {
  Align,
  Block,
  ButtonBlock,
  Column,
  ContactLineBlock,
  DividerBlock,
  FieldValues,
  ImageBlock,
  Padding,
  Row,
  SocialBlock,
  SpacerBlock,
  Template,
  TextBlock,
  TextStyle,
} from '../types/template';
import { fontStack } from './fonts';
import { resolveText, resolvesEmpty, substitute } from './tokens';

/* ------------------------------------------------------------- primitives */

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BLOCKED_PROTOCOLS = /^\s*(javascript|data|vbscript|file|blob):/i;
const HAS_PROTOCOL = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Normalise a user-supplied URL, or return null if it must not be emitted.
 * Only http(s), mailto and tel survive; a bare "example.com" is upgraded to
 * https rather than rejected, since people type addresses that way.
 */
export function safeUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (BLOCKED_PROTOCOLS.test(url)) return null;

  if (/^mailto:/i.test(url)) return url.slice(7).trim() ? url : null;
  if (/^tel:/i.test(url)) return url.slice(4).trim() ? url : null;
  if (/^https?:\/\//i.test(url)) return url.length > 8 ? url : null;
  if (url.startsWith('//')) return `https:${url}`;

  // Anything else carrying a protocol is not something we allow in mail.
  if (HAS_PROTOCOL.test(url)) return null;

  // Bare domain or path: assume https.
  if (/^[\w-]+(\.[\w-]+)+/.test(url)) return `https://${url}`;
  return null;
}

/** Turn an email address or phone number into a usable href. */
function contactHref(kind: ContactLineBlock['hrefPrefix'], value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (kind === 'mailto:') return v.includes('@') ? `mailto:${v}` : null;
  if (kind === 'tel:') {
    const digits = v.replace(/[^\d+]/g, '');
    return digits ? `tel:${digits}` : null;
  }
  if (kind === 'link') return safeUrl(v);
  return null;
}

type Decls = Record<string, string | number | undefined | null | false>;

/** Build an inline style attribute, dropping empty declarations. */
function css(decls: Decls): string {
  const parts: string[] = [];
  for (const [prop, value] of Object.entries(decls)) {
    if (value === undefined || value === null || value === false || value === '') continue;
    parts.push(`${prop}:${value}`);
  }
  return parts.join(';');
}

/**
 * Escaping for a double-quoted attribute value. Apostrophes are left alone —
 * every attribute this module writes is double-quoted, and font stacks are
 * full of them, so escaping would make the exported HTML needlessly noisy.
 */
function escapeAttr(input: string): string {
  return input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function styleAttr(decls: Decls): string {
  const body = css(decls);
  return body ? ` style="${escapeAttr(body)}"` : '';
}

/** Text -> HTML, preserving the user's line breaks. */
function textToHtml(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, '<br />');
}

function px(n: number): string {
  return `${Math.round(n)}px`;
}

/** Reset declarations every table needs so Outlook does not add gaps. */
const TABLE_RESET = {
  'border-collapse': 'collapse',
  'mso-table-lspace': '0pt',
  'mso-table-rspace': '0pt',
} as const;

function openTable(extra: Decls = {}, attrs = ''): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${attrs}${styleAttr({
    ...TABLE_RESET,
    ...extra,
  })}>`;
}

function paddingDecls(p: Padding): Decls {
  return {
    'padding-top': px(p.top),
    'padding-right': px(p.right),
    'padding-bottom': px(p.bottom),
    'padding-left': px(p.left),
  };
}

/* ------------------------------------------------------------ render context */

interface Ctx {
  values: FieldValues;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  linkColor: string;
  accentColor: string;
}

/** Font declarations repeated on every text cell — Word will not inherit them. */
function textDecls(style: TextStyle, ctx: Ctx): Decls {
  return {
    'font-family': ctx.fontFamily,
    'font-size': px(style.fontSize),
    'font-weight': style.bold ? 'bold' : 'normal',
    'font-style': style.italic ? 'italic' : 'normal',
    'line-height': px(style.fontSize * style.lineHeight),
    'letter-spacing': style.letterSpacing ? px(style.letterSpacing) : undefined,
    'text-transform': style.uppercase ? 'uppercase' : undefined,
    color: style.color || ctx.textColor,
    'text-align': style.align,
    'mso-line-height-rule': 'exactly',
  };
}

/* ------------------------------------------------------------------ blocks */

function renderText(block: TextBlock, ctx: Ctx): string | null {
  if (resolvesEmpty(block.content, ctx.values)) return null;
  const text = resolveText(block.content, ctx.values);
  if (!text) return null;
  return `<td align="${block.style.align}"${styleAttr(textDecls(block.style, ctx))}>${textToHtml(
    text,
  )}</td>`;
}

function renderContactLine(block: ContactLineBlock, ctx: Ctx): string | null {
  if (resolvesEmpty(block.value, ctx.values)) return null;
  const value = resolveText(block.value, ctx.values);
  if (!value) return null;

  const label = resolveText(block.label, ctx.values);
  const href = contactHref(block.hrefPrefix, substitute(block.value, ctx.values));

  const valueHtml = href
    ? `<a href="${escapeHtml(href)}"${styleAttr({
        color: ctx.linkColor,
        'text-decoration': 'none',
      })}>${textToHtml(value)}</a>`
    : textToHtml(value);

  const labelHtml = label
    ? `<span${styleAttr({ color: ctx.textColor })}>${textToHtml(label)}</span> `
    : '';

  return `<td align="${block.style.align}"${styleAttr(
    textDecls(block.style, ctx),
  )}>${labelHtml}${valueHtml}</td>`;
}

function renderImage(block: ImageBlock, ctx: Ctx): string | null {
  const src = safeUrl(substitute(block.src, ctx.values));
  if (!src) return null;

  const alt = resolveText(block.alt, ctx.values);
  const img =
    `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${Math.round(block.width)}"` +
    styleAttr({
      display: 'block',
      width: px(block.width),
      'max-width': '100%',
      height: 'auto',
      border: '0',
      outline: 'none',
      'text-decoration': 'none',
      // Outlook squares off border-radius; harmless where unsupported.
      'border-radius': block.radius ? px(block.radius) : undefined,
      '-ms-interpolation-mode': 'bicubic',
    }) +
    ' />';

  const href = safeUrl(substitute(block.href ?? '', ctx.values));
  const content = href ? `<a href="${escapeHtml(href)}"${styleAttr({ border: '0' })}>${img}</a>` : img;

  return `<td align="${block.align}"${styleAttr({ 'font-size': '0px', 'line-height': '0px' })}>${content}</td>`;
}

function renderSocial(block: SocialBlock, ctx: Ctx): string | null {
  const cells: string[] = [];

  for (const item of block.items) {
    const href = safeUrl(substitute(item.url, ctx.values));
    const icon = safeUrl(substitute(item.iconUrl, ctx.values));
    if (!href || !icon) continue;

    const img =
      `<img src="${escapeHtml(icon)}" alt="${escapeHtml(item.network)}" ` +
      `width="${Math.round(block.size)}" height="${Math.round(block.size)}"` +
      styleAttr({
        display: 'block',
        width: px(block.size),
        height: px(block.size),
        border: '0',
        outline: 'none',
      }) +
      ' />';

    cells.push(
      `<td${styleAttr({
        'padding-right': px(block.gap),
        'font-size': '0px',
        'line-height': '0px',
      })}><a href="${escapeHtml(href)}"${styleAttr({ border: '0' })}>${img}</a></td>`,
    );
  }

  if (cells.length === 0) return null;

  // Trailing gap would push the row off-centre.
  const last = cells.length - 1;
  cells[last] = cells[last].replace(/padding-right:\d+px;?/, '');

  const inner = `${openTable()}<tbody><tr>${cells.join('')}</tr></tbody></table>`;
  return `<td align="${block.align}"${styleAttr({ 'font-size': '0px', 'line-height': '0px' })}>${inner}</td>`;
}

function renderButton(block: ButtonBlock, ctx: Ctx): string | null {
  const href = safeUrl(substitute(block.href, ctx.values));
  const label = resolveText(block.label, ctx.values);
  if (!href || !label) return null;

  const anchor =
    `<a href="${escapeHtml(href)}"` +
    styleAttr({
      display: 'inline-block',
      'font-family': ctx.fontFamily,
      'font-size': px(block.fontSize),
      'font-weight': 'bold',
      'line-height': px(block.fontSize * 1.2),
      color: block.color,
      'text-decoration': 'none',
      'padding-top': '10px',
      'padding-right': '20px',
      'padding-bottom': '10px',
      'padding-left': '20px',
      'border-radius': px(block.radius),
    }) +
    `>${textToHtml(label)}</a>`;

  const inner =
    `${openTable()}<tbody><tr><td align="center" bgcolor="${escapeHtml(block.bg)}"` +
    styleAttr({ 'background-color': block.bg, 'border-radius': px(block.radius) }) +
    `>${anchor}</td></tr></tbody></table>`;

  return `<td align="${block.align}">${inner}</td>`;
}

function renderDivider(block: DividerBlock): string {
  // A background-coloured cell of fixed height survives Word; a CSS border on
  // an empty div does not.
  const line =
    `${openTable({ width: '100%' }, ' width="100%"')}<tbody><tr>` +
    `<td height="${Math.round(block.thickness)}" bgcolor="${escapeHtml(block.color)}"` +
    styleAttr({
      height: px(block.thickness),
      'line-height': px(block.thickness),
      'font-size': '0px',
      'background-color': block.color,
    }) +
    '>&nbsp;</td></tr></tbody></table>';

  return `<td${styleAttr({
    'padding-top': px(block.spacing),
    'padding-bottom': px(block.spacing),
    'font-size': '0px',
    'line-height': '0px',
  })}>${line}</td>`;
}

function renderSpacer(block: SpacerBlock): string {
  return `<td height="${Math.round(block.height)}"${styleAttr({
    height: px(block.height),
    'line-height': px(block.height),
    'font-size': '0px',
  })}>&nbsp;</td>`;
}

/** A block renders to a single <td>, or null when it has nothing to show. */
function renderBlock(block: Block, ctx: Ctx): string | null {
  switch (block.type) {
    case 'text':
      return renderText(block, ctx);
    case 'contactLine':
      return renderContactLine(block, ctx);
    case 'image':
      return renderImage(block, ctx);
    case 'social':
      return renderSocial(block, ctx);
    case 'button':
      return renderButton(block, ctx);
    case 'divider':
      return renderDivider(block);
    case 'spacer':
      return renderSpacer(block);
  }
}

/* ------------------------------------------------------------ layout tree */

/**
 * Blocks stack as rows of an inner table rather than as block-level elements,
 * because margins between stacked divs collapse unpredictably in Word.
 */
const DECORATIVE: ReadonlySet<Block['type']> = new Set(['spacer', 'divider']);

function renderColumnBody(column: Column, ctx: Ctx): string | null {
  const rendered = column.blocks
    .map((block) => ({ block, html: renderBlock(block, ctx) }))
    .filter((entry): entry is { block: Block; html: string } => entry.html !== null);

  // A column left holding only spacers and rules has no real content — treat
  // it as empty so a photo column whose image URL is blank does not leave a
  // gap where the picture should have been.
  if (!rendered.some((entry) => !DECORATIVE.has(entry.block.type))) return null;

  const rows = rendered.map((entry) => `<tr>${entry.html}</tr>`).join('');
  return `${openTable({ width: '100%' }, ' width="100%"')}<tbody>${rows}</tbody></table>`;
}

function renderRow(row: Row, ctx: Ctx, contentWidth: number): string | null {
  const rendered = row.columns
    .map((column) => ({ column, body: renderColumnBody(column, ctx) }))
    .filter((entry): entry is { column: Column; body: string } => entry.body !== null);

  if (rendered.length === 0) return null;

  // Redistribute the width of any column that dropped out, so the survivors
  // still fill the signature.
  const totalPct = rendered.reduce((sum, e) => sum + e.column.widthPct, 0) || 100;

  const cells = rendered
    .map(({ column, body }) => {
      const share = column.widthPct / totalPct;
      const width = Math.round(contentWidth * share);
      return (
        `<td width="${width}" valign="${column.valign}" align="left"` +
        styleAttr({ width: px(width), ...paddingDecls(column.padding) }) +
        `>${body}</td>`
      );
    })
    .join('');

  return (
    `<tr><td${styleAttr(paddingDecls(row.padding))}>` +
    `${openTable({ width: '100%' }, ' width="100%"')}<tbody><tr>${cells}</tr></tbody></table>` +
    '</td></tr>'
  );
}

/* ------------------------------------------------------------------ public */

export interface RenderOptions {
  /** Wrap the signature in a full HTML document (for .htm download). */
  asDocument?: boolean;
}

/**
 * Render a signature. The returned string is exactly what gets copied to the
 * clipboard and pasted into Gmail or Outlook.
 */
export function renderSignature(
  template: Template,
  values: FieldValues,
  options: RenderOptions = {},
): string {
  const ctx: Ctx = {
    values,
    fontFamily: fontStack(template.theme.fontFamily),
    fontSize: template.theme.fontSize,
    textColor: template.theme.textColor,
    linkColor: template.theme.linkColor,
    accentColor: template.theme.accentColor,
  };

  const maxWidth = template.theme.maxWidth;
  const rows = template.rows
    .map((row) => renderRow(row, ctx, maxWidth))
    .filter((row): row is string => row !== null);

  if (rows.length === 0) return options.asDocument ? wrapDocument('', template) : '';

  // Only pin the outer width when a row actually splits into columns; a
  // single-column signature reads better when it shrinks to its content.
  const hasMultiColumn = template.rows.some((row) => row.columns.length > 1);

  const signature =
    openTable(
      {
        'max-width': px(maxWidth),
        'font-family': ctx.fontFamily,
        'font-size': px(ctx.fontSize),
        color: ctx.textColor,
      },
      hasMultiColumn ? ` width="${Math.round(maxWidth)}"` : '',
    ) +
    `<tbody>${rows.join('')}</tbody></table>`;

  return options.asDocument ? wrapDocument(signature, template) : signature;
}

function wrapDocument(signature: string, template: Template): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
<title>${escapeHtml(template.name)}</title>
</head>
<body>
${signature}
</body>
</html>
`;
}

/**
 * Wrap a signature for the preview iframe. The reset mimics a mail client's
 * blank canvas so the preview is not flattered by the app's own stylesheet.
 */
export function renderPreviewDocument(
  signature: string,
  options: { background?: string; clip?: boolean } = {},
): string {
  const { background = '#ffffff', clip = false } = options;

  // Thumbnails clip; the full preview keeps its scrollbars, because a
  // signature that overflows the simulated client width is worth seeing.
  const overflow = clip ? 'overflow:hidden;' : '';

  return `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  html,body{margin:0;padding:16px;background:${background};${overflow}}
  body{-webkit-text-size-adjust:100%;}
  img{max-width:100%;}
</style>
</head><body>${signature || '<p style="font:14px Arial,sans-serif;color:#999">Nothing to preview yet — fill in some details.</p>'}</body></html>`;
}

/** Plain-text fallback offered alongside the HTML flavour on the clipboard. */
export function renderPlainText(template: Template, values: FieldValues): string {
  const lines: string[] = [];

  const walk = (blocks: Block[]) => {
    for (const block of blocks) {
      switch (block.type) {
        case 'text': {
          if (!resolvesEmpty(block.content, values)) lines.push(resolveText(block.content, values));
          break;
        }
        case 'contactLine': {
          if (resolvesEmpty(block.value, values)) break;
          const label = resolveText(block.label, values);
          const value = resolveText(block.value, values);
          lines.push(label ? `${label} ${value}` : value);
          break;
        }
        case 'button': {
          const href = safeUrl(substitute(block.href, values));
          if (href) lines.push(`${resolveText(block.label, values)}: ${href}`);
          break;
        }
        case 'social': {
          const urls = block.items
            .map((item) => safeUrl(substitute(item.url, values)))
            .filter((url): url is string => url !== null);
          if (urls.length) lines.push(urls.join('  '));
          break;
        }
        case 'divider':
          lines.push('---');
          break;
        default:
          break;
      }
    }
  };

  for (const row of template.rows) for (const column of row.columns) walk(column.blocks);

  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export type { Align };
