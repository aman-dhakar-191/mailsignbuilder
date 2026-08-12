import { describe, expect, it } from 'vitest';
import { SAFE_URL_PAYLOAD, decodeTemplate, encodeTemplate, isPayloadOversized } from '../lib/share';
import { STARTER_TEMPLATES } from '../data/starterTemplates';
import { createTemplate } from '../lib/factory';
import { renderSignature } from '../lib/render';
import { SAMPLE_VALUES } from '../data/starterTemplates';

describe('share encoding', () => {
  it.each(STARTER_TEMPLATES.map((t) => [t.name, t] as const))(
    'round-trips %s without loss',
    (_name, template) => {
      const decoded = decodeTemplate(encodeTemplate(template));
      expect(decoded).toEqual(template);
    },
  );

  it('produces identical HTML after a round-trip', () => {
    for (const template of STARTER_TEMPLATES) {
      const decoded = decodeTemplate(encodeTemplate(template));
      expect(decoded).not.toBeNull();
      expect(renderSignature(decoded!, SAMPLE_VALUES)).toBe(
        renderSignature(template, SAMPLE_VALUES),
      );
    }
  });

  it('emits URL-safe characters only', () => {
    expect(encodeTemplate(createTemplate())).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('compresses well below the safe URL budget for a normal template', () => {
    for (const template of STARTER_TEMPLATES) {
      expect(encodeTemplate(template).length).toBeLessThan(SAFE_URL_PAYLOAD);
      expect(isPayloadOversized(template)).toBe(false);
    }
  });

  it('flags a template too large to travel in a URL', () => {
    const huge = createTemplate();
    huge.fields = Array.from({ length: 400 }, (_, i) => ({
      key: `field_${i}`,
      label: `A distinctly unrepeatable label ${i} ${Math.random()}`,
      type: 'text' as const,
    }));
    expect(isPayloadOversized(huge)).toBe(true);
  });
});

describe('share decoding is defensive', () => {
  it.each([
    ['empty string', ''],
    ['not base64', '!!!!'],
    ['base64 but not deflate', 'aGVsbG8gd29ybGQ'],
    ['deflate of non-JSON', encodeTemplate(createTemplate()).slice(0, 12)],
  ])('returns null for %s', (_label, payload) => {
    expect(decodeTemplate(payload)).toBeNull();
  });

  it('rejects well-formed JSON that is not a template', () => {
    const notATemplate = encodeTemplate({ hello: 'world' } as never);
    expect(decodeTemplate(notATemplate)).toBeNull();
  });

  it('rejects a template claiming an unknown schema version', () => {
    const template = { ...createTemplate(), version: 99 } as never;
    expect(decodeTemplate(encodeTemplate(template))).toBeNull();
  });
});
