/**
 * Pulling a profile photo from a service instead of hosting one yourself.
 *
 * The bar a source has to clear is high: a signature travels to other people's
 * inboxes, so the image URL must be public, stable, and usable indefinitely
 * without a login. Two services meet that bar.
 *
 * LinkedIn does not, and deliberately so — see LINKEDIN_EXPLANATION below.
 */

/** GitHub allows alphanumerics and single hyphens, up to 39 characters. */
const GITHUB_USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/**
 * Accepts a bare username or a pasted profile URL, since people reach for
 * whichever is in their clipboard.
 */
export function parseGithubUsername(input: string): string | null {
  let candidate = input.trim();
  if (!candidate) return null;

  const asUrl = candidate.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+)/i);
  if (asUrl) candidate = asUrl[1];

  candidate = candidate.replace(/^@/, '').replace(/\.png$/i, '');
  return GITHUB_USERNAME.test(candidate) ? candidate : null;
}

/**
 * github.com/<user>.png redirects to the avatar CDN and needs no API token or
 * user id lookup, which makes it the one URL a person can work out for
 * themselves and that keeps working after a profile picture change.
 */
export function githubAvatarUrl(username: string, size = 400): string {
  return `https://github.com/${encodeURIComponent(username)}.png?size=${size}`;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(input: string): boolean {
  return EMAIL.test(input.trim());
}

/**
 * Gravatar keys avatars on a hash of the lowercased address. `d=404` makes the
 * URL fail rather than fall back to a generic silhouette, so the image check in
 * the form can tell the user there is no Gravatar for that address instead of
 * quietly putting a stranger-shaped placeholder in their signature.
 */
export async function gravatarUrl(email: string, size = 400): Promise<string | null> {
  const normalised = email.trim().toLowerCase();
  if (!EMAIL.test(normalised)) return null;

  // SubtleCrypto needs a secure context; the site is https, and localhost counts.
  if (!globalThis.crypto?.subtle) return null;

  const bytes = new TextEncoder().encode(normalised);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return `https://gravatar.com/avatar/${hash}?s=${size}&d=404`;
}

/**
 * Why LinkedIn is not on the list. Shown in the UI so the absence reads as a
 * deliberate decision rather than an oversight.
 */
export const LINKEDIN_EXPLANATION =
  'LinkedIn photos cannot be used. They are served from temporary signed URLs that expire ' +
  'within days and are blocked from loading on other sites, so a signature built on one would ' +
  'break for everyone who received it. Save the image and host it somewhere public instead — ' +
  'a GitHub repo, your company site, or any image host — then paste that link here.';

export type AvatarSource = 'url' | 'github' | 'gravatar';
