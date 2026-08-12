import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  renderPlainText,
  renderSignature,
  safeUrl,
} from '../lib/render';
import { createColumn, createRow, defaultTheme, textStyle, uid } from '../lib/factory';
import type { Block, Template } from '../types/template';
import { TEMPLATE_VERSION } from '../types/template';

function templateWith(blocks: Block[], overrides: Partial<Template> = {}): Template {
  return {
    id: 'tpl_test',
    version: TEMPLATE_VERSION,
    name: 'Test',
    fields: [],
    rows: [createRow([createColumn(100, blocks)])],
    theme: defaultTheme(),
    ...overrides,
  };
}

const text = (content: string): Block => ({
  id: uid('blk'),
  type: 'text',
  content,
  style: textStyle(),
});

describe('escapeHtml', () => {
  it('escapes every character that could break out of markup', () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  });
});

describe('safeUrl', () => {
  it('passes through https', () => {
    expect(safeUrl('https://example.com/a.png')).toBe('https://example.com/a.png');
  });

  it('upgrades a bare domain to https', () => {
    expect(safeUrl('example.com/in/ada')).toBe('https://example.com/in/ada');
  });

  it('upgrades protocol-relative URLs', () => {
    expect(safeUrl('//cdn.example.com/x.png')).toBe('https://cdn.example.com/x.png');
  });

  it('allows mailto and tel', () => {
    expect(safeUrl('mailto:ada@example.com')).toBe('mailto:ada@example.com');
    expect(safeUrl('tel:+911234567890')).toBe('tel:+911234567890');
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    '  javascript:alert(1)',
    'data:text/html;base64,PHNjcmlwdD4=',
    'vbscript:msgbox',
    'file:///etc/passwd',
  ])('rejects %s', (bad) => {
    expect(safeUrl(bad)).toBeNull();
  });

  it('rejects empty and meaningless input', () => {
    expect(safeUrl('')).toBeNull();
    expect(safeUrl('   ')).toBeNull();
    expect(safeUrl('mailto:')).toBeNull();
    expect(safeUrl('not a url')).toBeNull();
  });
});

describe('renderSignature — Outlook-safe markup', () => {
  const html = renderSignature(
    templateWith([
      text('{{name}}'),
      {
        id: 'img1',
        type: 'image',
        src: 'https://example.com/logo.png',
        width: 120,
        alt: 'Logo',
        radius: 0,
        align: 'left',
      },
      { id: 'div1', type: 'divider', color: '#eeeeee', thickness: 1, spacing: 8 },
    ]),
    { name: 'Ada Lovelace' },
  );

  it('never emits a div', () => {
    expect(html).not.toMatch(/<div/i);
  });

  it('never emits a stylesheet or CSS classes', () => {
    expect(html).not.toMatch(/<style/i);
    expect(html).not.toMatch(/\sclass=/i);
  });

  it.each(['position:', 'float:', 'display:flex', 'display:grid', 'background-image:'])(
    'never emits %s',
    (prop) => {
      expect(html).not.toContain(prop);
    },
  );

  it('uses presentation tables with the spacing resets', () => {
    expect(html).toContain('role="presentation"');
    expect(html).toContain('cellpadding="0"');
    expect(html).toContain('cellspacing="0"');
    expect(html).toContain('mso-table-lspace:0pt');
  });

  it('uses longhand padding, which Word does not drop', () => {
    expect(html).toContain('padding-top:');
    expect(html).not.toMatch(/[^-]padding:/);
  });

  it('gives images both a width attribute and an inline width', () => {
    expect(html).toContain('width="120"');
    expect(html).toContain('width:120px');
    expect(html).toContain('alt="Logo"');
  });

  it('repeats the font on text cells rather than relying on inheritance', () => {
    const fontDeclarations = html.match(/font-family:/g) ?? [];
    expect(fontDeclarations.length).toBeGreaterThan(1);
  });
});

describe('renderSignature — values', () => {
  it('substitutes field values', () => {
    const html = renderSignature(templateWith([text('{{name}}')]), { name: 'Ada Lovelace' });
    expect(html).toContain('Ada Lovelace');
  });

  it('escapes values so they cannot break out of the markup', () => {
    const html = renderSignature(templateWith([text('{{name}}')]), {
      name: '<script>alert(1)</script>',
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('escapes ampersands in values', () => {
    const html = renderSignature(templateWith([text('{{co}}')]), { co: 'Smith & Sons' });
    expect(html).toContain('Smith &amp; Sons');
  });

  it('turns newlines into line breaks', () => {
    const html = renderSignature(templateWith([text('{{addr}}')]), { addr: 'Line 1\nLine 2' });
    expect(html).toContain('Line 1<br />Line 2');
  });

  it('drops a block whose tokens are all empty', () => {
    const html = renderSignature(templateWith([text('{{name}}'), text('Phone: {{phone}}')]), {
      name: 'Ada',
      phone: '',
    });
    expect(html).toContain('Ada');
    expect(html).not.toContain('Phone:');
  });

  it('keeps static text even when every field is blank', () => {
    const html = renderSignature(templateWith([text('Confidential')]), {});
    expect(html).toContain('Confidential');
  });

  it('renders nothing at all when the whole signature is empty', () => {
    expect(renderSignature(templateWith([text('{{name}}')]), { name: '' })).toBe('');
  });
});

describe('renderSignature — links', () => {
  it('links an email through mailto', () => {
    const html = renderSignature(
      templateWith([
        {
          id: 'c1',
          type: 'contactLine',
          label: 'Email',
          value: '{{email}}',
          hrefPrefix: 'mailto:',
          style: textStyle(),
        },
      ]),
      { email: 'ada@example.com' },
    );
    expect(html).toContain('href="mailto:ada@example.com"');
  });

  it('strips formatting from phone numbers in the href but keeps it in the text', () => {
    const html = renderSignature(
      templateWith([
        {
          id: 'c1',
          type: 'contactLine',
          label: 'Tel',
          value: '{{phone}}',
          hrefPrefix: 'tel:',
          style: textStyle(),
        },
      ]),
      { phone: '+91 98765 43210' },
    );
    expect(html).toContain('href="tel:+919876543210"');
    expect(html).toContain('+91 98765 43210');
  });

  it('refuses to emit a javascript: link supplied through a field', () => {
    const html = renderSignature(
      templateWith([
        {
          id: 'b1',
          type: 'button',
          label: 'Click',
          href: '{{site}}',
          bg: '#000000',
          color: '#ffffff',
          radius: 4,
          fontSize: 14,
          align: 'left',
        },
      ]),
      { site: 'javascript:alert(1)' },
    );
    expect(html).not.toContain('javascript:');
    expect(html).toBe('');
  });

  it('drops an image whose URL is unusable', () => {
    const html = renderSignature(
      templateWith([
        text('Ada'),
        {
          id: 'i1',
          type: 'image',
          src: '{{photo}}',
          width: 80,
          alt: 'Photo',
          radius: 0,
          align: 'left',
        },
      ]),
      { photo: 'javascript:alert(1)' },
    );
    expect(html).not.toContain('<img');
    expect(html).toContain('Ada');
  });
});

describe('renderSignature — layout', () => {
  it('drops a column that lost all its real content and widens the survivor', () => {
    const photo = createColumn(30, [
      {
        id: 'i1',
        type: 'image',
        src: '{{photo}}',
        width: 80,
        alt: 'Photo',
        radius: 0,
        align: 'left',
      },
    ]);
    const details = createColumn(70, [text('{{name}}')]);
    const template = templateWith([], { rows: [createRow([photo, details])] });

    const html = renderSignature(template, { name: 'Ada', photo: '' });
    expect(html).not.toContain('<img');
    // The surviving column takes the full 600px content width.
    expect(html).toContain('width="600"');
  });

  it('keeps both columns when both have content', () => {
    const template = templateWith([], {
      rows: [
        createRow([
          createColumn(30, [
            {
              id: 'i1',
              type: 'image',
              src: 'https://example.com/p.png',
              width: 80,
              alt: 'Photo',
              radius: 0,
              align: 'left',
            },
          ]),
          createColumn(70, [text('{{name}}')]),
        ]),
      ],
    });

    const html = renderSignature(template, { name: 'Ada' });
    expect(html).toContain('width="180"');
    expect(html).toContain('width="420"');
  });

  it('skips a row where every column emptied out', () => {
    const template = templateWith([], {
      rows: [createRow([createColumn(100, [text('{{a}}')])]), createRow([createColumn(100, [text('kept')])])],
    });
    const html = renderSignature(template, { a: '' });
    expect(html).toContain('kept');
    expect((html.match(/<tr>/g) ?? []).length).toBeGreaterThan(0);
  });
});

describe('renderSignature — document mode', () => {
  it('wraps the signature for download as a .htm file', () => {
    const html = renderSignature(templateWith([text('{{name}}')]), { name: 'Ada' }, { asDocument: true });
    expect(html).toMatch(/^<!doctype html>/i);
    expect(html).toContain('charset=utf-8');
    expect(html).toContain('Ada');
  });
});

describe('renderPlainText', () => {
  it('produces a readable fallback', () => {
    const template = templateWith([
      text('{{name}}'),
      {
        id: 'c1',
        type: 'contactLine',
        label: 'Email',
        value: '{{email}}',
        hrefPrefix: 'mailto:',
        style: textStyle(),
      },
    ]);
    const out = renderPlainText(template, { name: 'Ada Lovelace', email: 'ada@example.com' });
    expect(out).toBe('Ada Lovelace\nEmail ada@example.com');
  });

  it('leaves out fields with no value', () => {
    const out = renderPlainText(templateWith([text('{{name}}'), text('{{title}}')]), {
      name: 'Ada',
      title: '',
    });
    expect(out).toBe('Ada');
  });
});
