import { describe, expect, it } from 'vitest';
import {
  extractTokens,
  resolvesEmpty,
  resolveText,
  substitute,
  tidySeparators,
} from '../lib/tokens';

describe('extractTokens', () => {
  it('finds tokens in order without duplicates', () => {
    expect(extractTokens('{{a}} then {{b}} then {{a}}')).toEqual(['a', 'b']);
  });

  it('tolerates whitespace inside the braces', () => {
    expect(extractTokens('{{  spaced  }}')).toEqual(['spaced']);
  });

  it('returns nothing for plain text', () => {
    expect(extractTokens('no tokens here')).toEqual([]);
  });
});

describe('substitute', () => {
  it('replaces known keys and blanks unknown ones', () => {
    expect(substitute('{{name}} <{{missing}}>', { name: 'Ada' })).toBe('Ada <>');
  });

  it('trims the substituted value', () => {
    expect(substitute('{{name}}', { name: '  Ada  ' })).toBe('Ada');
  });

  it('does not re-scan substituted content for tokens', () => {
    expect(substitute('{{a}}', { a: '{{b}}', b: 'nested' })).toBe('{{b}}');
  });
});

describe('resolvesEmpty', () => {
  it('is true when every token is blank', () => {
    expect(resolvesEmpty('Phone: {{phone}}', { phone: '' })).toBe(true);
  });

  it('is false when any token has a value', () => {
    expect(resolvesEmpty('{{city}}, {{country}}', { city: 'Pune', country: '' })).toBe(false);
  });

  it('keeps static text with no tokens', () => {
    expect(resolvesEmpty('Confidential notice', {})).toBe(false);
  });

  it('treats whitespace-only values as blank', () => {
    expect(resolvesEmpty('{{phone}}', { phone: '   ' })).toBe(true);
  });
});

describe('tidySeparators', () => {
  it('drops a trailing separator left by a missing value', () => {
    expect(tidySeparators('Pune, ')).toBe('Pune');
  });

  it('drops a leading separator', () => {
    expect(tidySeparators(' | example.com')).toBe('example.com');
  });

  it('collapses separators that ended up adjacent', () => {
    expect(tidySeparators('a |  | b')).toBe('a | b');
  });

  it('leaves well-formed text alone', () => {
    expect(tidySeparators('Pune, India')).toBe('Pune, India');
  });

  it('does not corrupt the double slash in a URL', () => {
    expect(tidySeparators('Visit https://example.com/in/ada')).toBe(
      'Visit https://example.com/in/ada',
    );
  });

  it('normalises spacing around a collapsed pipe run', () => {
    expect(tidySeparators('a |  |  | b')).toBe('a | b');
  });
});

describe('resolveText', () => {
  it('substitutes and then tidies in one step', () => {
    expect(resolveText('{{city}}, {{country}}', { city: 'Pune', country: '' })).toBe('Pune');
  });

  it('keeps both halves when both resolve', () => {
    expect(resolveText('{{city}}, {{country}}', { city: 'Pune', country: 'India' })).toBe(
      'Pune, India',
    );
  });
});
