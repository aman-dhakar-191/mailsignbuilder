import { describe, expect, it } from 'vitest';
import { countByLevel, lintTemplate, missingFieldWarnings } from '../lib/lint';
import { renderSignature } from '../lib/render';
import { createColumn, createRow, defaultTheme, textStyle, uid } from '../lib/factory';
import type { Block, FieldValues, Template } from '../types/template';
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

function lint(template: Template, values: FieldValues = {}) {
  return lintTemplate(template, values, renderSignature(template, values));
}

const image = (src: string, extra: Partial<Extract<Block, { type: 'image' }>> = {}): Block => ({
  id: uid('blk'),
  type: 'image',
  src,
  width: 100,
  alt: 'Logo',
  radius: 0,
  align: 'left',
  ...extra,
});

describe('lintTemplate — images', () => {
  it('warns about http images', () => {
    const issues = lint(templateWith([image('http://example.com/logo.png')]));
    expect(issues.some((i) => i.level === 'warning' && /https/.test(i.message))).toBe(true);
  });

  it('accepts an https image with alt text and a width', () => {
    const issues = lint(templateWith([image('https://example.com/logo.png')]));
    expect(issues).toHaveLength(0);
  });

  it('warns when alt text is missing', () => {
    const issues = lint(templateWith([image('https://example.com/logo.png', { alt: '' })]));
    expect(issues.some((i) => /alt text/i.test(i.message))).toBe(true);
  });

  it('errors when the width is zero', () => {
    const issues = lint(templateWith([image('https://example.com/logo.png', { width: 0 })]));
    expect(issues.some((i) => i.level === 'error' && /width/i.test(i.message))).toBe(true);
  });

  it('errors on an unusable image URL', () => {
    const issues = lint(templateWith([image('javascript:alert(1)')]));
    expect(issues.some((i) => i.level === 'error')).toBe(true);
  });

  it('notes that rounded corners are lost in Outlook', () => {
    const issues = lint(templateWith([image('https://example.com/l.png', { radius: 8 })]));
    expect(issues.some((i) => i.level === 'info' && /Outlook/.test(i.message))).toBe(true);
  });

  it('says nothing about an image whose URL field is simply blank', () => {
    const issues = lint(templateWith([image('{{photo}}')]), { photo: '' });
    expect(issues.filter((i) => i.level === 'error')).toHaveLength(0);
  });

  it('errors on an SVG, which Outlook cannot render at all', () => {
    const issues = lint(templateWith([image('https://example.com/logo.svg')]));
    expect(issues.some((i) => i.level === 'error' && /SVG/.test(i.message))).toBe(true);
  });

  it('still catches an SVG behind a query string', () => {
    const issues = lint(templateWith([image('https://example.com/logo.svg?v=2')]));
    expect(issues.some((i) => i.level === 'error' && /SVG/.test(i.message))).toBe(true);
  });

  it('errors on a localhost image URL, which no recipient can load', () => {
    const issues = lint(templateWith([image('http://localhost:5173/icons/x.png')]));
    expect(issues.some((i) => i.level === 'error' && /local address/.test(i.message))).toBe(true);
  });

  it('accepts the icons this site serves', () => {
    const issues = lint(
      templateWith([image('https://aman-dhakar-191.github.io/mailsignbuilder/icons/linkedin.png')]),
    );
    expect(issues).toHaveLength(0);
  });
});

describe('lintTemplate — theme', () => {
  it('errors on a font that mail clients cannot load', () => {
    const template = templateWith([], { theme: defaultTheme({ fontFamily: 'Inter' }) });
    expect(lint(template).some((i) => i.level === 'error' && /web-safe/.test(i.message))).toBe(true);
  });

  it('warns about tiny base text', () => {
    const template = templateWith([], { theme: defaultTheme({ fontSize: 9 }) });
    expect(lint(template).some((i) => /font size/i.test(i.message))).toBe(true);
  });

  it('warns when the signature is too wide for the Outlook reading pane', () => {
    const template = templateWith([], { theme: defaultTheme({ maxWidth: 900 }) });
    expect(lint(template).some((i) => /wide/i.test(i.message))).toBe(true);
  });
});

describe('lintTemplate — layout', () => {
  it('warns about three or more columns', () => {
    const template = templateWith([], {
      rows: [createRow([createColumn(33), createColumn(33), createColumn(34)])],
    });
    expect(lint(template).some((i) => /columns/.test(i.message))).toBe(true);
  });

  it('warns when column widths do not add up to 100%', () => {
    const template = templateWith([], {
      rows: [createRow([createColumn(30), createColumn(50)])],
    });
    expect(lint(template).some((i) => /add up/.test(i.message))).toBe(true);
  });
});

describe('lintTemplate — generated markup', () => {
  it('reports nothing structural for a normal signature', () => {
    const template = templateWith([
      { id: uid('blk'), type: 'text', content: 'Ada Lovelace', style: textStyle() },
    ]);
    const structural = lint(template).filter((i) => /builder/.test(i.message));
    expect(structural).toHaveLength(0);
  });

  it('catches unsupported CSS if the renderer ever regresses', () => {
    const template = templateWith([]);
    const issues = lintTemplate(template, {}, '<table style="display:flex"></table>');
    expect(issues.some((i) => i.level === 'error' && /display:flex/.test(i.message))).toBe(true);
  });

  it('catches a div if the renderer ever regresses', () => {
    const issues = lintTemplate(templateWith([]), {}, '<div>oops</div>');
    expect(issues.some((i) => i.level === 'error' && /<div>/.test(i.message))).toBe(true);
  });
});

describe('missingFieldWarnings', () => {
  it('lists only the fields left blank', () => {
    const template = templateWith([], {
      fields: [
        { key: 'a', label: 'Alpha', type: 'text' },
        { key: 'b', label: 'Beta', type: 'text' },
      ],
    });
    const warnings = missingFieldWarnings(template, { a: 'set', b: '' });
    expect(warnings).toHaveLength(1);
    expect(warnings[0].fieldKey).toBe('b');
  });
});

describe('countByLevel', () => {
  it('tallies issues per level', () => {
    const counts = countByLevel([
      { level: 'error', message: 'x' },
      { level: 'error', message: 'y' },
      { level: 'info', message: 'z' },
    ]);
    expect(counts).toEqual({ error: 2, warning: 0, info: 1 });
  });
});
