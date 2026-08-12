/**
 * Shared app state: the user's saved templates and their form values.
 *
 * Field values are kept in one flat object rather than per template, so
 * switching templates keeps the details you already typed — the keys ("email",
 * "fullName") are shared across templates by design.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { FieldValues, Template } from '../types/template';
import { SAMPLE_VALUES, STARTER_TEMPLATES } from '../data/starterTemplates';
import {
  deleteTemplate as deleteStored,
  loadLastTemplateId,
  loadTemplates,
  loadValues,
  saveLastTemplateId,
  saveTemplates,
  saveValues,
  storageAvailable,
} from '../lib/storage';
import { uid } from '../lib/factory';

interface AppState {
  /** Templates the user has saved in this browser. */
  customTemplates: Template[];
  /** Bundled starters followed by the user's own. */
  allTemplates: Template[];
  values: FieldValues;
  storageAvailable: boolean;

  findTemplate: (id: string) => Template | undefined;
  setValue: (key: string, value: string) => void;
  replaceValues: (values: FieldValues) => void;
  saveTemplate: (template: Template) => void;
  removeTemplate: (id: string) => void;
  /** Copy a template (starter or custom) into the user's own list. */
  duplicateTemplate: (template: Template, name?: string) => Template;
  lastTemplateId: string | null;
  rememberTemplate: (id: string) => void;
}

const Context = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [customTemplates, setCustomTemplates] = useState<Template[]>(() => loadTemplates());
  const [values, setValues] = useState<FieldValues>(() => {
    const stored = loadValues();
    // A first-time visitor sees a filled-in signature rather than a blank one.
    return Object.keys(stored).length > 0 ? stored : { ...SAMPLE_VALUES };
  });
  const [lastTemplateId, setLastTemplateId] = useState<string | null>(() => loadLastTemplateId());

  useEffect(() => {
    saveValues(values);
  }, [values]);

  const setValue = useCallback((key: string, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  }, []);

  const replaceValues = useCallback((next: FieldValues) => setValues(next), []);

  const saveTemplate = useCallback((template: Template) => {
    setCustomTemplates((previous) => {
      const index = previous.findIndex((t) => t.id === template.id);
      const next = index >= 0 ? previous.map((t) => (t.id === template.id ? template : t)) : [...previous, template];
      saveTemplates(next);
      return next;
    });
  }, []);

  const removeTemplate = useCallback((id: string) => {
    setCustomTemplates(deleteStored(id));
  }, []);

  const duplicateTemplate = useCallback(
    (template: Template, name?: string) => {
      // New ids throughout, so editing the copy cannot disturb the original.
      const copy: Template = {
        ...structuredClone(template),
        id: uid('tpl'),
        name: name ?? `${template.name} copy`,
        builtIn: false,
      };
      copy.rows = copy.rows.map((row) => ({
        ...row,
        id: uid('row'),
        columns: row.columns.map((column) => ({
          ...column,
          id: uid('col'),
          blocks: column.blocks.map((block) => ({ ...block, id: uid('blk') })),
        })),
      }));
      saveTemplate(copy);
      return copy;
    },
    [saveTemplate],
  );

  const rememberTemplate = useCallback((id: string) => {
    setLastTemplateId(id);
    saveLastTemplateId(id);
  }, []);

  const allTemplates = useMemo(
    () => [...STARTER_TEMPLATES, ...customTemplates],
    [customTemplates],
  );

  const findTemplate = useCallback(
    (id: string) => allTemplates.find((template) => template.id === id),
    [allTemplates],
  );

  const state = useMemo<AppState>(
    () => ({
      customTemplates,
      allTemplates,
      values,
      storageAvailable,
      findTemplate,
      setValue,
      replaceValues,
      saveTemplate,
      removeTemplate,
      duplicateTemplate,
      lastTemplateId,
      rememberTemplate,
    }),
    [
      customTemplates,
      allTemplates,
      values,
      findTemplate,
      setValue,
      replaceValues,
      saveTemplate,
      removeTemplate,
      duplicateTemplate,
      lastTemplateId,
      rememberTemplate,
    ],
  );

  return <Context.Provider value={state}>{children}</Context.Provider>;
}

export function useAppState(): AppState {
  const state = useContext(Context);
  if (!state) throw new Error('useAppState must be used inside AppStateProvider');
  return state;
}
