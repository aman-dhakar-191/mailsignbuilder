/**
 * Bundled starter templates.
 *
 * Each one is already table-safe, and each declares only the fields it uses so
 * the generated form stays short. Ids are stable strings rather than generated
 * ones, so a saved copy can always say which starter it came from.
 */

import type { Block, Column, FieldDef, Row, Template, TextStyle } from '../types/template';
import { TEMPLATE_VERSION } from '../types/template';
import { defaultTheme, padding, textStyle } from '../lib/factory';
import { SAMPLE_AVATAR, SAMPLE_LOGO, socialIconUrl } from '../lib/assets';

/* --------------------------------------------------------------- shorthands */

let seq = 0;
const bid = () => `b${(seq += 1)}`;

const text = (content: string, style: Partial<TextStyle> = {}): Block => ({
  id: bid(),
  type: 'text',
  content,
  style: textStyle(style),
});

const line = (
  label: string,
  value: string,
  hrefPrefix: '' | 'mailto:' | 'tel:' | 'link',
  style: Partial<TextStyle> = {},
): Block => ({
  id: bid(),
  type: 'contactLine',
  label,
  value,
  hrefPrefix,
  style: textStyle({ lineHeight: 1.5, ...style }),
});

const img = (src: string, width: number, alt: string, radius = 0): Block => ({
  id: bid(),
  type: 'image',
  src,
  width,
  alt,
  radius,
  align: 'left',
});

const divider = (color = '#e3e3e3', spacing = 10): Block => ({
  id: bid(),
  type: 'divider',
  color,
  thickness: 1,
  spacing,
});

const spacer = (height: number): Block => ({ id: bid(), type: 'spacer', height });

const socials = (size = 22, gap = 10): Block => ({
  id: bid(),
  type: 'social',
  size,
  gap,
  align: 'left',
  items: [
    { id: 's1', network: 'LinkedIn', url: '{{linkedin}}', iconUrl: socialIconUrl('linkedin') },
    { id: 's2', network: 'X', url: '{{twitter}}', iconUrl: socialIconUrl('x') },
    { id: 's3', network: 'GitHub', url: '{{github}}', iconUrl: socialIconUrl('github') },
  ],
});

const col = (widthPct: number, blocks: Block[], pad = padding()): Column => ({
  id: `c${(seq += 1)}`,
  widthPct,
  valign: 'top',
  padding: pad,
  blocks,
});

const row = (columns: Column[], pad = padding()): Row => ({
  id: `r${(seq += 1)}`,
  padding: pad,
  columns,
});

/* ------------------------------------------------------------------ fields */

const F: Record<string, FieldDef> = {
  fullName: { key: 'fullName', label: 'Full name', type: 'text', placeholder: 'Aman Dhakar' },
  jobTitle: {
    key: 'jobTitle',
    label: 'Job title',
    type: 'text',
    placeholder: 'Senior Software Engineer',
  },
  company: { key: 'company', label: 'Company', type: 'text', placeholder: 'Northwind Labs' },
  department: { key: 'department', label: 'Department', type: 'text', placeholder: 'Platform' },
  email: { key: 'email', label: 'Email', type: 'email', placeholder: 'aman@example.com' },
  phone: { key: 'phone', label: 'Phone', type: 'tel', placeholder: '+91 98765 43210' },
  office: { key: 'office', label: 'Office phone', type: 'tel', placeholder: '+91 20 1234 5678' },
  website: { key: 'website', label: 'Website', type: 'url', placeholder: 'example.com' },
  address: {
    key: 'address',
    label: 'Address',
    type: 'multiline',
    placeholder: '4th Floor, Tech Park\nPune 411014',
  },
  photoUrl: {
    key: 'photoUrl',
    label: 'Photo URL',
    type: 'image',
    placeholder: 'https://…/photo.jpg',
    help: 'Must be a public https link — mail clients cannot read files from your computer.',
  },
  logoUrl: {
    key: 'logoUrl',
    label: 'Logo URL',
    type: 'image',
    placeholder: 'https://…/logo.png',
    help: 'Must be a public https link.',
  },
  linkedin: { key: 'linkedin', label: 'LinkedIn URL', type: 'url', placeholder: 'linkedin.com/in/…' },
  twitter: { key: 'twitter', label: 'X / Twitter URL', type: 'url', placeholder: 'x.com/…' },
  github: { key: 'github', label: 'GitHub URL', type: 'url', placeholder: 'github.com/…' },
  tagline: { key: 'tagline', label: 'Tagline', type: 'text', placeholder: 'Building better tools' },
  disclaimer: {
    key: 'disclaimer',
    label: 'Confidentiality notice',
    type: 'multiline',
    placeholder: 'This email and any attachments are confidential…',
  },
  ctaLabel: { key: 'ctaLabel', label: 'Button label', type: 'text', placeholder: 'Book a meeting' },
  ctaUrl: { key: 'ctaUrl', label: 'Button link', type: 'url', placeholder: 'cal.com/…' },
};

const pick = (...keys: string[]): FieldDef[] => keys.map((key) => F[key]);

/* --------------------------------------------------------------- templates */

const NAME = { fontSize: 18, bold: true } as const;
const MUTED = { fontSize: 13, color: '#666666' } as const;

function classic(): Template {
  return {
    id: 'starter-classic',
    version: TEMPLATE_VERSION,
    name: 'Classic',
    description: 'Text only, no images. The safest choice — nothing to block or fail to load.',
    builtIn: true,
    fields: pick('fullName', 'jobTitle', 'company', 'email', 'phone', 'website'),
    theme: defaultTheme(),
    rows: [
      row([
        col(100, [
          text('{{fullName}}', NAME),
          text('{{jobTitle}}', { fontSize: 14, color: '#555555' }),
          text('{{company}}', { fontSize: 14, bold: true, color: '#1a73e8' }),
          divider(),
          line('E', '{{email}}', 'mailto:', MUTED),
          line('T', '{{phone}}', 'tel:', MUTED),
          line('W', '{{website}}', 'link', MUTED),
        ]),
      ]),
    ],
  };
}

function withPhoto(): Template {
  return {
    id: 'starter-photo',
    version: TEMPLATE_VERSION,
    name: 'With Photo',
    description: 'Round headshot beside your details. The photo column disappears if you skip it.',
    builtIn: true,
    fields: pick(
      'photoUrl',
      'fullName',
      'jobTitle',
      'company',
      'email',
      'phone',
      'linkedin',
      'twitter',
      'github',
    ),
    theme: defaultTheme({ linkColor: '#0b66c3', accentColor: '#0b66c3' }),
    rows: [
      row([
        col(24, [img('{{photoUrl}}', 96, 'Photo of {{fullName}}', 48)], padding(0, 16, 0, 0)),
        col(76, [
          text('{{fullName}}', NAME),
          text('{{jobTitle}}', { fontSize: 14, color: '#555555' }),
          text('{{company}}', { fontSize: 14, bold: true, color: '#0b66c3' }),
          spacer(8),
          line('', '{{email}}', 'mailto:', MUTED),
          line('', '{{phone}}', 'tel:', MUTED),
          spacer(10),
          socials(),
        ]),
      ]),
    ],
  };
}

function logoLeft(): Template {
  return {
    id: 'starter-logo-left',
    version: TEMPLATE_VERSION,
    name: 'Logo Left',
    description: 'Company logo beside your details, separated by a rule.',
    builtIn: true,
    fields: pick('logoUrl', 'fullName', 'jobTitle', 'company', 'email', 'phone', 'website', 'address'),
    theme: defaultTheme({ textColor: '#2b2b2b' }),
    rows: [
      row([
        col(30, [img('{{logoUrl}}', 140, '{{company}} logo')], padding(4, 20, 0, 0)),
        col(70, [
          text('{{fullName}}', { fontSize: 17, bold: true }),
          text('{{jobTitle}} · {{company}}', { fontSize: 13, color: '#666666' }),
          divider('#dddddd', 8),
          line('', '{{email}}', 'mailto:', MUTED),
          line('', '{{phone}}', 'tel:', MUTED),
          line('', '{{website}}', 'link', MUTED),
          text('{{address}}', { fontSize: 12, color: '#888888', lineHeight: 1.5 }),
        ]),
      ]),
    ],
  };
}

function minimal(): Template {
  return {
    id: 'starter-minimal',
    version: TEMPLATE_VERSION,
    name: 'Minimal',
    description: 'Three lines, nothing else. Good for high-volume internal mail.',
    builtIn: true,
    fields: pick('fullName', 'jobTitle', 'company', 'email', 'phone'),
    theme: defaultTheme({ fontFamily: 'helvetica', fontSize: 13, textColor: '#222222' }),
    rows: [
      row([
        col(100, [
          text('{{fullName}}', { fontSize: 15, bold: true }),
          text('{{jobTitle}}, {{company}}', { fontSize: 13, color: '#666666' }),
          line('', '{{email}} · {{phone}}', '', { fontSize: 13, color: '#666666' }),
        ]),
      ]),
    ],
  };
}

function corporate(): Template {
  return {
    id: 'starter-corporate',
    version: TEMPLATE_VERSION,
    name: 'Corporate',
    description: 'Logo, full contact block and a confidentiality notice.',
    builtIn: true,
    fields: pick(
      'logoUrl',
      'fullName',
      'jobTitle',
      'department',
      'company',
      'email',
      'phone',
      'office',
      'website',
      'address',
      'disclaimer',
    ),
    theme: defaultTheme({ fontFamily: 'georgia', maxWidth: 560, linkColor: '#8a1538' }),
    rows: [
      row([col(100, [img('{{logoUrl}}', 160, '{{company}} logo'), spacer(10)])]),
      row([col(100, [divider('#8a1538', 0)])]),
      row([
        col(
          55,
          [
            text('{{fullName}}', { fontSize: 16, bold: true }),
            text('{{jobTitle}}', { fontSize: 13, color: '#555555' }),
            text('{{department}} · {{company}}', { fontSize: 12, color: '#777777' }),
            spacer(8),
            text('{{address}}', { fontSize: 12, color: '#777777', lineHeight: 1.5 }),
          ],
          padding(12, 12, 0, 0),
        ),
        col(
          45,
          [
            line('Direct', '{{phone}}', 'tel:', { fontSize: 12 }),
            line('Office', '{{office}}', 'tel:', { fontSize: 12 }),
            line('Email', '{{email}}', 'mailto:', { fontSize: 12 }),
            line('Web', '{{website}}', 'link', { fontSize: 12 }),
          ],
          padding(12, 0, 0, 0),
        ),
      ]),
      row([
        col(100, [
          divider('#dddddd', 10),
          text('{{disclaimer}}', { fontSize: 10, color: '#999999', lineHeight: 1.45 }),
        ]),
      ]),
    ],
  };
}

function socialRow(): Template {
  return {
    id: 'starter-social',
    version: TEMPLATE_VERSION,
    name: 'Social Row',
    description: 'Details, social icons and a call-to-action button.',
    builtIn: true,
    fields: pick(
      'fullName',
      'jobTitle',
      'company',
      'tagline',
      'email',
      'website',
      'linkedin',
      'twitter',
      'github',
      'ctaLabel',
      'ctaUrl',
    ),
    theme: defaultTheme({ fontFamily: 'verdana', linkColor: '#0f9d58', accentColor: '#0f9d58' }),
    rows: [
      row([
        col(100, [
          text('{{fullName}}', NAME),
          text('{{jobTitle}} at {{company}}', { fontSize: 13, color: '#555555' }),
          text('{{tagline}}', { fontSize: 12, italic: true, color: '#888888' }),
          spacer(10),
          line('', '{{email}}', 'mailto:', MUTED),
          line('', '{{website}}', 'link', MUTED),
          spacer(12),
          socials(24, 12),
          spacer(14),
          {
            id: bid(),
            type: 'button',
            label: '{{ctaLabel}}',
            href: '{{ctaUrl}}',
            bg: '#0f9d58',
            color: '#ffffff',
            radius: 4,
            fontSize: 13,
            align: 'left',
          },
        ]),
      ]),
    ],
  };
}

export const STARTER_TEMPLATES: Template[] = [
  classic(),
  withPhoto(),
  logoLeft(),
  minimal(),
  corporate(),
  socialRow(),
];

/**
 * Sample values used for gallery thumbnails and the first-run form. The image
 * URLs point at assets this site serves itself, so a fresh visitor sees a
 * complete signature without depending on any third-party host.
 */
export const SAMPLE_VALUES: Record<string, string> = {
  fullName: 'Aman Dhakar',
  jobTitle: 'Senior Software Engineer',
  department: 'Platform',
  company: 'Northwind Labs',
  email: 'aman@northwindlabs.com',
  phone: '+91 98765 43210',
  office: '+91 20 1234 5678',
  website: 'northwindlabs.com',
  address: '4th Floor, Tech Park\nPune 411014, India',
  photoUrl: SAMPLE_AVATAR(),
  logoUrl: SAMPLE_LOGO(),
  linkedin: 'https://linkedin.com/in/example',
  twitter: 'https://x.com/example',
  github: 'https://github.com/example',
  tagline: 'Building developer tools that stay out of the way',
  disclaimer:
    'This email and any attachments are confidential and intended solely for the addressee. If you have received it in error, please delete it and notify the sender.',
  ctaLabel: 'Book a meeting',
  ctaUrl: 'https://cal.com/example',
};

export function starterById(id: string): Template | undefined {
  return STARTER_TEMPLATES.find((template) => template.id === id);
}
