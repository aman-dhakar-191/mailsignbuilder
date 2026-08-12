import { describe, expect, it } from 'vitest';
import {
  githubAvatarUrl,
  gravatarUrl,
  isEmail,
  parseGithubUsername,
} from '../lib/avatars';
import { safeUrl } from '../lib/render';

describe('parseGithubUsername', () => {
  it.each([
    ['octocat', 'octocat'],
    ['@octocat', 'octocat'],
    ['  octocat  ', 'octocat'],
    ['github.com/octocat', 'octocat'],
    ['https://github.com/octocat', 'octocat'],
    ['https://www.github.com/octocat', 'octocat'],
    ['https://github.com/octocat/some-repo', 'octocat'],
    ['https://github.com/octocat?tab=repositories', 'octocat'],
    ['octocat.png', 'octocat'],
    ['aman-dhakar-191', 'aman-dhakar-191'],
  ])('parses %s', (input, expected) => {
    expect(parseGithubUsername(input)).toBe(expected);
  });

  it.each([
    ['empty', ''],
    ['whitespace', '   '],
    ['double hyphen', 'bad--name'],
    ['leading hyphen', '-nope'],
    ['trailing hyphen', 'nope-'],
    ['a space', 'not a username'],
    ['an email', 'someone@example.com'],
    ['too long', 'a'.repeat(40)],
  ])('rejects %s', (_label, input) => {
    expect(parseGithubUsername(input)).toBeNull();
  });

  it('accepts a username at the length limit', () => {
    expect(parseGithubUsername('a'.repeat(39))).toBe('a'.repeat(39));
  });
});

describe('githubAvatarUrl', () => {
  it('builds an https URL the renderer will accept', () => {
    const url = githubAvatarUrl('octocat');
    expect(url).toBe('https://github.com/octocat.png?size=400');
    expect(safeUrl(url)).toBe(url);
  });

  it('escapes anything unexpected in the username', () => {
    expect(githubAvatarUrl('a/../b')).toBe('https://github.com/a%2F..%2Fb.png?size=400');
  });

  it('is not an SVG, which Outlook could not render', () => {
    expect(githubAvatarUrl('octocat')).not.toMatch(/\.svg/);
  });
});

describe('gravatarUrl', () => {
  it('hashes the address and builds a usable URL', async () => {
    const url = await gravatarUrl('someone@example.com');
    expect(url).toMatch(/^https:\/\/gravatar\.com\/avatar\/[a-f0-9]{64}\?s=400&d=404$/);
    expect(safeUrl(url!)).toBe(url);
  });

  it('normalises case and whitespace before hashing', async () => {
    const [a, b] = await Promise.all([
      gravatarUrl('  Someone@Example.COM  '),
      gravatarUrl('someone@example.com'),
    ]);
    expect(a).toBe(b);
  });

  it('gives different addresses different hashes', async () => {
    const [a, b] = await Promise.all([
      gravatarUrl('one@example.com'),
      gravatarUrl('two@example.com'),
    ]);
    expect(a).not.toBe(b);
  });

  it.each(['', 'not-an-email', 'missing@domain', '@example.com'])(
    'returns null for %s',
    async (bad) => {
      expect(await gravatarUrl(bad)).toBeNull();
    },
  );
});

describe('isEmail', () => {
  it('accepts a normal address', () => {
    expect(isEmail('aman@example.com')).toBe(true);
  });

  it.each(['plain', 'no@tld', 'spaces in@example.com'])('rejects %s', (bad) => {
    expect(isEmail(bad)).toBe(false);
  });
});
