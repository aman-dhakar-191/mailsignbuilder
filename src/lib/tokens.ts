/**
 * {{fieldKey}} token handling.
 *
 * Substitution produces *plain text* — escaping happens later, at the point the
 * renderer writes it into markup. Keeping those two steps apart means a value
 * can never be double-escaped, and no caller can accidentally emit raw user
 * input into HTML.
 */

import type { FieldValues } from '../types/template';

const TOKEN_RE = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

/** Field keys referenced by a string, in order, without duplicates. */
export function extractTokens(input: string): string[] {
  const found: string[] = [];
  for (const match of input.matchAll(TOKEN_RE)) {
    if (!found.includes(match[1])) found.push(match[1]);
  }
  return found;
}

export function hasTokens(input: string): boolean {
  TOKEN_RE.lastIndex = 0;
  return TOKEN_RE.test(input);
}

/** Replace every token with its value; unknown or unset keys become ''. */
export function substitute(input: string, values: FieldValues): string {
  return input.replace(TOKEN_RE, (_, key: string) => (values[key] ?? '').trim());
}

/**
 * True when a string is *only* meaningful if its tokens have values, and none
 * of them do — the signal that a block should be dropped rather than rendered
 * as a stray label or an empty line.
 *
 * Static text without tokens always survives, so a disclaimer never vanishes.
 */
export function resolvesEmpty(input: string, values: FieldValues): boolean {
  const tokens = extractTokens(input);
  if (tokens.length === 0) return input.trim() === '';
  return tokens.every((key) => !(values[key] ?? '').trim());
}

/**
 * Tidy the punctuation left behind when one token in a list resolves empty.
 * "Mumbai, " becomes "Mumbai"; "a  |  | b" becomes "a | b".
 */
export function tidySeparators(text: string): string {
  // "/" is deliberately not a separator here: a run of two would corrupt the
  // "//" in any URL that appears in the text.
  const SEP = '[,|·•–—]';

  /** Commas hug the preceding word; other separators sit in their own space. */
  const spaced = (sep: string) => (sep === ',' ? `${sep} ` : ` ${sep} `);

  return text
    .split('\n')
    .map((line) =>
      line
        // collapse a run of separators left behind by a missing value
        .replace(new RegExp(`\\s*(${SEP})(?:\\s*${SEP})+\\s*`, 'g'), (_, sep: string) => spaced(sep))
        // drop a separator stranded at either end
        .replace(new RegExp(`^\\s*${SEP}\\s*`), '')
        .replace(new RegExp(`\\s*${SEP}\\s*$`), '')
        .replace(/[ \t]{2,}/g, ' ')
        .trim(),
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Substitute then tidy — the normal path for user-facing text. */
export function resolveText(input: string, values: FieldValues): string {
  return tidySeparators(substitute(input, values));
}
