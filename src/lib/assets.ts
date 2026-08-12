/**
 * Absolute URLs for the icons and sample images shipped with the site.
 *
 * Signature HTML travels to other people's inboxes, so every image reference
 * inside it must be an absolute, publicly reachable URL — a relative path
 * would resolve against the recipient's mail host and 404. These assets are
 * served from the Pages site itself rather than a third-party CDN, so nothing
 * in a user's signature depends on an outside service staying up.
 *
 * Note the icons are PNG, not SVG: Outlook cannot render SVG images at all.
 */

/**
 * Where these assets live once deployed. Also the fallback for contexts with
 * no document (the preview generator script) and for local development.
 */
const PRODUCTION_ORIGIN = 'https://aman-dhakar-191.github.io/mailsignbuilder/';

const LOCAL_HOSTS = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/i;

export function assetUrl(path: string): string {
  const clean = path.replace(/^\//, '');

  if (typeof document !== 'undefined' && document.baseURI) {
    try {
      const resolved = new URL(clean, document.baseURI);
      // A signature built on a dev server must not bake in a localhost URL —
      // no recipient could load it. Point at the deployed copy of the same
      // asset instead, so signatures made locally still work when sent.
      if (!LOCAL_HOSTS.test(resolved.hostname)) return resolved.href;
    } catch {
      /* fall through to the production origin */
    }
  }

  return new URL(clean, PRODUCTION_ORIGIN).href;
}

export type SocialNetwork =
  | 'linkedin'
  | 'x'
  | 'github'
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'website'
  | 'email';

export const SOCIAL_NETWORKS: { id: SocialNetwork; label: string }[] = [
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'x', label: 'X' },
  { id: 'github', label: 'GitHub' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'website', label: 'Website' },
  { id: 'email', label: 'Email' },
];

export function socialIconUrl(network: SocialNetwork | string): string {
  return assetUrl(`icons/${network}.png`);
}

export const SAMPLE_LOGO = () => assetUrl('samples/logo.png');
export const SAMPLE_AVATAR = () => assetUrl('samples/avatar.png');
