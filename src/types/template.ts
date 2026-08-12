/**
 * Template data model.
 *
 * Everything here is plain JSON so a template can round-trip through
 * localStorage, a downloaded .json file, and a share URL without loss.
 */

export const TEMPLATE_VERSION = 1 as const;

/* ------------------------------------------------------------------ fields */

export type FieldType = 'text' | 'multiline' | 'email' | 'tel' | 'url' | 'image' | 'color';

/** One input in the generated fill-in form. */
export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  defaultValue?: string;
  help?: string;
}

/* ------------------------------------------------------------------ styles */

export type Align = 'left' | 'center' | 'right';
export type VAlign = 'top' | 'middle' | 'bottom';

export interface TextStyle {
  fontSize: number;
  bold: boolean;
  italic: boolean;
  /** Empty string means "inherit the theme text colour". */
  color: string;
  align: Align;
  /** Multiplier of fontSize; emitted as a px line-height. */
  lineHeight: number;
  letterSpacing: number;
  uppercase: boolean;
}

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/* ------------------------------------------------------------------ blocks */

export interface TextBlock {
  id: string;
  type: 'text';
  /** May contain {{fieldKey}} tokens. */
  content: string;
  style: TextStyle;
}

export interface ImageBlock {
  id: string;
  type: 'image';
  /** URL or {{fieldKey}} token. */
  src: string;
  width: number;
  alt: string;
  href?: string;
  /** Outlook desktop squares this off; the linter says so. */
  radius: number;
  align: Align;
}

export interface ContactLineBlock {
  id: string;
  type: 'contactLine';
  /** Static prefix, e.g. "Mobile" or "✉". Rendered before the value. */
  label: string;
  /** Usually a {{fieldKey}} token. */
  value: string;
  hrefPrefix: '' | 'mailto:' | 'tel:' | 'link';
  style: TextStyle;
}

export interface SocialItem {
  id: string;
  network: string;
  /** URL or {{fieldKey}} token. Item is dropped when this resolves empty. */
  url: string;
  iconUrl: string;
}

export interface SocialBlock {
  id: string;
  type: 'social';
  items: SocialItem[];
  size: number;
  gap: number;
  align: Align;
}

export interface ButtonBlock {
  id: string;
  type: 'button';
  label: string;
  href: string;
  bg: string;
  color: string;
  radius: number;
  fontSize: number;
  align: Align;
}

export interface DividerBlock {
  id: string;
  type: 'divider';
  color: string;
  thickness: number;
  spacing: number;
}

export interface SpacerBlock {
  id: string;
  type: 'spacer';
  height: number;
}

export type Block =
  | TextBlock
  | ImageBlock
  | ContactLineBlock
  | SocialBlock
  | ButtonBlock
  | DividerBlock
  | SpacerBlock;

export type BlockType = Block['type'];

/* ------------------------------------------------------------- layout tree */

export interface Column {
  id: string;
  /** Share of the row's width. Columns in a row should total 100. */
  widthPct: number;
  valign: VAlign;
  padding: Padding;
  blocks: Block[];
}

export interface Row {
  id: string;
  padding: Padding;
  /** One or two columns. More than two is flagged by the linter. */
  columns: Column[];
}

/* ------------------------------------------------------------------- theme */

export interface Theme {
  /** Id from WEB_SAFE_FONTS in src/lib/fonts.ts. */
  fontFamily: string;
  fontSize: number;
  textColor: string;
  linkColor: string;
  accentColor: string;
  maxWidth: number;
}

export interface Template {
  id: string;
  version: typeof TEMPLATE_VERSION;
  name: string;
  description?: string;
  /** True for the bundled starters; they are copied before being edited. */
  builtIn?: boolean;
  fields: FieldDef[];
  rows: Row[];
  theme: Theme;
}

/** Form input, keyed by FieldDef.key. */
export type FieldValues = Record<string, string>;
