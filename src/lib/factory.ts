/**
 * Default-shaped nodes for the editor and the bundled templates, so every
 * block created anywhere in the app starts from the same known-good values.
 */

import type {
  Align,
  Block,
  BlockType,
  Column,
  FieldDef,
  Padding,
  Row,
  Template,
  TextStyle,
  Theme,
} from '../types/template';
import { TEMPLATE_VERSION } from '../types/template';
import { socialIconUrl } from './assets';

export function uid(prefix = 'id'): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}`;
}

export function padding(top = 0, right = 0, bottom = 0, left = 0): Padding {
  return { top, right, bottom, left };
}

export function textStyle(overrides: Partial<TextStyle> = {}): TextStyle {
  return {
    fontSize: 14,
    bold: false,
    italic: false,
    color: '',
    align: 'left',
    lineHeight: 1.4,
    letterSpacing: 0,
    uppercase: false,
    ...overrides,
  };
}

export function defaultTheme(overrides: Partial<Theme> = {}): Theme {
  return {
    fontFamily: 'arial',
    fontSize: 14,
    textColor: '#333333',
    linkColor: '#1a73e8',
    accentColor: '#1a73e8',
    maxWidth: 600,
    ...overrides,
  };
}

export function createBlock(type: BlockType): Block {
  switch (type) {
    case 'text':
      return { id: uid('blk'), type: 'text', content: 'New text', style: textStyle() };
    case 'contactLine':
      return {
        id: uid('blk'),
        type: 'contactLine',
        label: 'Phone',
        value: '{{phone}}',
        hrefPrefix: 'tel:',
        style: textStyle(),
      };
    case 'image':
      return {
        id: uid('blk'),
        type: 'image',
        src: '{{photoUrl}}',
        width: 96,
        alt: 'Profile photo',
        radius: 0,
        align: 'left',
      };
    case 'social':
      return {
        id: uid('blk'),
        type: 'social',
        size: 24,
        gap: 8,
        align: 'left',
        items: [
          {
            id: uid('soc'),
            network: 'LinkedIn',
            url: '{{linkedin}}',
            iconUrl: socialIconUrl('linkedin'),
          },
        ],
      };
    case 'button':
      return {
        id: uid('blk'),
        type: 'button',
        label: 'Book a meeting',
        href: '{{website}}',
        bg: '#1a73e8',
        color: '#ffffff',
        radius: 4,
        fontSize: 14,
        align: 'left',
      };
    case 'divider':
      return { id: uid('blk'), type: 'divider', color: '#e0e0e0', thickness: 1, spacing: 8 };
    case 'spacer':
      return { id: uid('blk'), type: 'spacer', height: 12 };
  }
}

export function createColumn(widthPct = 100, blocks: Block[] = []): Column {
  return { id: uid('col'), widthPct, valign: 'top', padding: padding(), blocks };
}

export function createRow(columns: Column[] = [createColumn()]): Row {
  return { id: uid('row'), padding: padding(0, 0, 0, 0), columns };
}

export function createTemplate(name = 'Untitled template'): Template {
  return {
    id: uid('tpl'),
    version: TEMPLATE_VERSION,
    name,
    fields: [
      { key: 'fullName', label: 'Full name', type: 'text', placeholder: 'Ada Lovelace' },
      { key: 'jobTitle', label: 'Job title', type: 'text', placeholder: 'Head of Engineering' },
      { key: 'email', label: 'Email', type: 'email', placeholder: 'ada@example.com' },
    ],
    rows: [
      createRow([
        createColumn(100, [
          {
            id: uid('blk'),
            type: 'text',
            content: '{{fullName}}',
            style: textStyle({ fontSize: 18, bold: true }),
          },
          { id: uid('blk'), type: 'text', content: '{{jobTitle}}', style: textStyle() },
          {
            id: uid('blk'),
            type: 'contactLine',
            label: '',
            value: '{{email}}',
            hrefPrefix: 'mailto:',
            style: textStyle(),
          },
        ]),
      ]),
    ],
    theme: defaultTheme(),
  };
}

export function createField(): FieldDef {
  return { key: uid('field').replace('-', '_'), label: 'New field', type: 'text' };
}

export const BLOCK_LABELS: Record<BlockType, string> = {
  text: 'Text',
  contactLine: 'Contact line',
  image: 'Image',
  social: 'Social icons',
  button: 'Button',
  divider: 'Divider',
  spacer: 'Spacer',
};

export const ALIGNMENTS: Align[] = ['left', 'center', 'right'];
