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

/** Fallback for non-browser contexts (the preview generator script). */
const PRODUCTION_ORIGIN = 'https://aman-dhakar-191.github.io/mailsignbuilder/';

export function assetUrl(path: string): string {
  const clean = path.replace(/^\//, '');
  if (typeof document !== 'undefined' && document.baseURI) {
    try {
      return new URL(clean, document.baseURI).href;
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
