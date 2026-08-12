import { describe, expect, it } from 'vitest';
import { isTemplate } from '../lib/storage';
import { createTemplate } from '../lib/factory';
import { STARTER_TEMPLATES } from '../data/starterTemplates';

describe('isTemplate', () => {
  it('accepts every bundled starter', () => {
    for (const template of STARTER_TEMPLATES) expect(isTemplate(template)).toBe(true);
  });

  it('accepts a freshly created template', () => {
    expect(isTemplate(createTemplate())).toBe(true);
  });

  it.each([
    ['null', null],
    ['a string', 'nope'],
    ['a number', 42],
    ['an array', []],
    ['an empty object', {}],
  ])('rejects %s', (_label, value) => {
    expect(isTemplate(value)).toBe(false);
  });

  it('rejects a template from a future schema version', () => {
    expect(isTemplate({ ...createTemplate(), version: 2 })).toBe(false);
  });

  it.each(['id', 'name', 'fields', 'rows', 'theme'])('rejects a template missing %s', (key) => {
    const template: Record<string, unknown> = { ...createTemplate() };
    delete template[key];
    expect(isTemplate(template)).toBe(false);
  });

  it('rejects rows that are not shaped like rows', () => {
    expect(isTemplate({ ...createTemplate(), rows: [{ columns: 'not an array' }] })).toBe(false);
  });

  it('rejects a column with no blocks array', () => {
    expect(isTemplate({ ...createTemplate(), rows: [{ columns: [{ widthPct: 100 }] }] })).toBe(false);
  });

  it('rejects fields missing a key', () => {
    expect(isTemplate({ ...createTemplate(), fields: [{ label: 'No key' }] })).toBe(false);
  });

  it('rejects a theme with the wrong value types', () => {
    const template = createTemplate();
    expect(isTemplate({ ...template, theme: { ...template.theme, fontSize: '14' } })).toBe(false);
  });
});
