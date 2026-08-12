/**
 * Encoding a template into a shareable link.
 *
 * There is no server, so the template has to travel inside the URL itself:
 * JSON -> deflate -> base64url. Compression matters because the JSON is
 * repetitive (style objects on every block) and URLs have practical length
 * limits — roughly 2000 characters before older proxies and mail clients
 * start truncating.
 */

import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import type { Template } from '../types/template';
import { isTemplate } from './storage';

/** Beyond this the UI steers people towards the .json export instead. */
export const SAFE_URL_PAYLOAD = 1800;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function encodeTemplate(template: Template): string {
  const json = JSON.stringify(template);
  return toBase64Url(deflateSync(strToU8(json), { level: 9 }));
}

/** Returns null for anything that is not a template we can safely load. */
export function decodeTemplate(payload: string): Template | null {
  try {
    const json = strFromU8(inflateSync(fromBase64Url(payload)));
    const parsed: unknown = JSON.parse(json);
    return isTemplate(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function shareUrl(template: Template, origin = window.location.href): string {
  const base = origin.split('#')[0];
  return `${base}#/shared?t=${encodeTemplate(template)}`;
}

export function isPayloadOversized(template: Template): boolean {
  return encodeTemplate(template).length > SAFE_URL_PAYLOAD;
}
