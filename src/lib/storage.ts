/**
 * localStorage persistence.
 *
 * The site is static, so the browser is the only place a template can live.
 * Everything is namespaced and version-stamped, which gives a later release
 * somewhere to hook a migration without silently discarding people's work.
 *
 * Every read is defensive: a corrupt or hand-edited entry must never take the
 * whole app down, so a bad record is skipped rather than thrown.
 */

import type { FieldValues, Template } from '../types/template';
import { TEMPLATE_VERSION } from '../types/template';

const TEMPLATES_KEY = 'msb.templates.v1';
const VALUES_KEY = 'msb.values.v1';
const LAST_TEMPLATE_KEY = 'msb.lastTemplate.v1';

function available(): boolean {
  try {
    const probe = '__msb_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    // Private browsing, disabled storage, or a full quota.
    return false;
  }
}

export const storageAvailable = available();

function readJson<T>(key: string, fallback: T): T {
  if (!storageAvailable) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (!storageAvailable) return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Most likely the 5MB quota; the caller surfaces this to the user.
    return false;
  }
}

/* --------------------------------------------------------------- templates */

export function loadTemplates(): Template[] {
  const raw = readJson<unknown[]>(TEMPLATES_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter(isTemplate);
}

export function saveTemplates(templates: Template[]): boolean {
  return writeJson(TEMPLATES_KEY, templates);
}

export function upsertTemplate(template: Template): Template[] {
  const templates = loadTemplates();
  const index = templates.findIndex((t) => t.id === template.id);
  if (index >= 0) templates[index] = template;
  else templates.push(template);
  saveTemplates(templates);
  return templates;
}

export function deleteTemplate(id: string): Template[] {
  const templates = loadTemplates().filter((t) => t.id !== id);
  saveTemplates(templates);
  return templates;
}

/* ------------------------------------------------------------------ values */

export function loadValues(): FieldValues {
  const raw = readJson<Record<string, unknown>>(VALUES_KEY, {});
  if (typeof raw !== 'object' || raw === null) return {};
  const values: FieldValues = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') values[key] = value;
  }
  return values;
}

export function saveValues(values: FieldValues): boolean {
  return writeJson(VALUES_KEY, values);
}

export function loadLastTemplateId(): string | null {
  if (!storageAvailable) return null;
  try {
    return localStorage.getItem(LAST_TEMPLATE_KEY);
  } catch {
    return null;
  }
}

export function saveLastTemplateId(id: string): void {
  if (!storageAvailable) return;
  try {
    localStorage.setItem(LAST_TEMPLATE_KEY, id);
  } catch {
    /* not worth surfacing */
  }
}

/* -------------------------------------------------------------- validation */

/**
 * Structural check for anything arriving from outside the app — localStorage,
 * an imported .json file, or a share link. Deliberately shallow: it confirms
 * the shape the renderer walks, and the renderer itself is defensive about
 * individual values.
 */
export function isTemplate(value: unknown): value is Template {
  if (typeof value !== 'object' || value === null) return false;
  const t = value as Partial<Template>;

  if (typeof t.id !== 'string' || !t.id) return false;
  if (typeof t.name !== 'string') return false;
  if (t.version !== TEMPLATE_VERSION) return false;
  if (!Array.isArray(t.fields) || !Array.isArray(t.rows)) return false;
  if (typeof t.theme !== 'object' || t.theme === null) return false;

  const themeOk =
    typeof t.theme.fontFamily === 'string' &&
    typeof t.theme.fontSize === 'number' &&
    typeof t.theme.maxWidth === 'number';
  if (!themeOk) return false;

  const fieldsOk = t.fields.every(
    (field) =>
      typeof field === 'object' &&
      field !== null &&
      typeof field.key === 'string' &&
      typeof field.label === 'string',
  );
  if (!fieldsOk) return false;

  return t.rows.every(
    (row) =>
      typeof row === 'object' &&
      row !== null &&
      Array.isArray(row.columns) &&
      row.columns.every((column) => column !== null && Array.isArray(column.blocks)),
  );
}
