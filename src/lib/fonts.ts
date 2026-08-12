/**
 * Webfonts do not work in email — Outlook desktop ignores @font-face and Gmail
 * strips <link>. The only fonts we can rely on are ones already installed on
 * the reader's machine, so the picker is limited to these stacks.
 */

export interface FontOption {
  id: string;
  label: string;
  stack: string;
}

export const WEB_SAFE_FONTS: FontOption[] = [
  { id: 'arial', label: 'Arial', stack: "Arial, 'Helvetica Neue', Helvetica, sans-serif" },
  { id: 'helvetica', label: 'Helvetica', stack: "'Helvetica Neue', Helvetica, Arial, sans-serif" },
  { id: 'verdana', label: 'Verdana', stack: 'Verdana, Geneva, sans-serif' },
  { id: 'tahoma', label: 'Tahoma', stack: 'Tahoma, Verdana, Segoe, sans-serif' },
  { id: 'trebuchet', label: 'Trebuchet MS', stack: "'Trebuchet MS', Tahoma, Arial, sans-serif" },
  { id: 'georgia', label: 'Georgia', stack: "Georgia, 'Times New Roman', Times, serif" },
  { id: 'times', label: 'Times New Roman', stack: "'Times New Roman', Times, Georgia, serif" },
  { id: 'courier', label: 'Courier New', stack: "'Courier New', Courier, monospace" },
];

const DEFAULT_FONT = WEB_SAFE_FONTS[0];

export function fontStack(id: string): string {
  return (WEB_SAFE_FONTS.find((f) => f.id === id) ?? DEFAULT_FONT).stack;
}

export function isWebSafeFont(id: string): boolean {
  return WEB_SAFE_FONTS.some((f) => f.id === id);
}
