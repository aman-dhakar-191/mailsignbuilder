import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Over,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { Block, BlockType, FieldDef, Template, Theme } from '../../types/template';
import { useAppState } from '../../state/AppState';
import { createBlock, createColumn, createRow } from '../../lib/factory';
import { renderSignature } from '../../lib/render';
import { lintTemplate } from '../../lib/lint';
import BlockPalette from './BlockPalette';
import Canvas from './Canvas';
import BlockInspector from './BlockInspector';
import FieldManager from './FieldManager';
import ThemePanel from './ThemePanel';
import PreviewFrame from '../preview/PreviewFrame';
import LintPanel from '../preview/LintPanel';
import { useToast } from '../common/Toast';

/* --------------------------------------------------------- tree utilities */

/** Every edit produces a new template; nothing is mutated in place. */
function mapColumns(
  template: Template,
  fn: (blocks: Block[], columnId: string) => Block[],
): Template {
  return {
    ...template,
    rows: template.rows.map((row) => ({
      ...row,
      columns: row.columns.map((column) => ({ ...column, blocks: fn(column.blocks, column.id) })),
    })),
  };
}

function insertBlock(
  template: Template,
  block: Block,
  columnId: string,
  index: number | null,
): Template {
  return mapColumns(template, (blocks, id) => {
    if (id !== columnId) return blocks;
    const next = [...blocks];
    next.splice(index ?? next.length, 0, block);
    return next;
  });
}

function removeBlock(template: Template, blockId: string): Template {
  return mapColumns(template, (blocks) => blocks.filter((block) => block.id !== blockId));
}

function findBlock(template: Template, blockId: string | null): Block | null {
  if (!blockId) return null;
  for (const row of template.rows) {
    for (const column of row.columns) {
      const found = column.blocks.find((block) => block.id === blockId);
      if (found) return found;
    }
  }
  return null;
}

function replaceBlock(template: Template, block: Block): Template {
  return mapColumns(template, (blocks) =>
    blocks.map((candidate) => (candidate.id === block.id ? block : candidate)),
  );
}

/* -------------------------------------------------------------- component */

export default function EditorView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { findTemplate, saveTemplate, duplicateTemplate, values } = useAppState();
  const { notify, toast } = useToast();

  const source = findTemplate(id);

  const [draft, setDraft] = useState<Template | null>(source ?? null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<'block' | 'fields' | 'theme'>('fields');

  // Undo history. Structural edits push a snapshot; rapid successive edits
  // (dragging a slider, typing in a text box) coalesce into one entry so undo
  // does not have to be pressed forty times.
  const history = useRef<Template[]>([]);
  const future = useRef<Template[]>([]);
  const lastPush = useRef(0);

  const commit = useCallback(
    (next: Template, options: { coalesce?: boolean } = {}) => {
      setDraft((current) => {
        if (!current) return next;
        const now = Date.now();
        const shouldCoalesce = options.coalesce && now - lastPush.current < 700;
        if (!shouldCoalesce) {
          history.current = [...history.current.slice(-49), current];
          future.current = [];
        }
        lastPush.current = now;
        return next;
      });
    },
    [],
  );

  const undo = useCallback(() => {
    setDraft((current) => {
      const previous = history.current.pop();
      if (!current || !previous) return current;
      future.current = [...future.current, current];
      return previous;
    });
  }, []);

  const redo = useCallback(() => {
    setDraft((current) => {
      const next = future.current.pop();
      if (!current || !next) return current;
      history.current = [...history.current, current];
      return next;
    });
  }, []);

  // A starter is never edited directly — customising one saves a copy first,
  // so the built-in layout is always there to fall back on.
  useEffect(() => {
    if (source?.builtIn) {
      const copy = duplicateTemplate(source, `${source.name} (my version)`);
      navigate(`/editor/${copy.id}`, { replace: true });
    }
  }, [source, duplicateTemplate, navigate]);

  useEffect(() => {
    if (source && !source.builtIn && source.id !== draft?.id) setDraft(source);
  }, [source, draft?.id]);

  // Autosave, debounced so a slider drag does not write on every frame.
  useEffect(() => {
    if (!draft || draft.builtIn) return;
    const timer = window.setTimeout(() => saveTemplate(draft), 400);
    return () => window.clearTimeout(timer);
  }, [draft, saveTemplate]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return;
      // Let the browser handle undo inside a text field.
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const sensors = useSensors(
    // A small threshold keeps a click on a block from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const rendered = useMemo(
    () => (draft ? renderSignature(draft, values) : ''),
    [draft, values],
  );
  const issues = useMemo(
    () => (draft ? lintTemplate(draft, values, rendered) : []),
    [draft, values, rendered],
  );

  if (!draft) {
    return (
      <div className="empty">
        <p>That template no longer exists.</p>
        <Link className="btn" to="/templates">
          Back to templates
        </Link>
      </div>
    );
  }

  /** Where a drop should land: which column, and at which index. */
  const resolveTarget = (over: Over): { columnId: string; index: number | null } | null => {
    const kind = over.data.current?.kind;
    if (kind === 'column') return { columnId: String(over.id), index: null };
    if (kind === 'block') {
      const columnId = String(over.data.current?.columnId);
      const column = draft.rows
        .flatMap((row) => row.columns)
        .find((candidate) => candidate.id === columnId);
      const index = column?.blocks.findIndex((block) => block.id === over.id) ?? null;
      return { columnId, index: index === null || index < 0 ? null : index };
    }
    return null;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const kind = active.data.current?.kind;

    if (kind === 'new') {
      const target = resolveTarget(over);
      if (!target) return;
      const block = createBlock(active.data.current?.blockType as BlockType);
      commit(insertBlock(draft, block, target.columnId, target.index));
      setSelectedId(block.id);
      setPanel('block');
      return;
    }

    if (kind === 'row') {
      if (over.data.current?.kind !== 'row' || active.id === over.id) return;
      const from = draft.rows.findIndex((row) => row.id === active.id);
      const to = draft.rows.findIndex((row) => row.id === over.id);
      if (from < 0 || to < 0) return;
      commit({ ...draft, rows: arrayMove(draft.rows, from, to) });
      return;
    }

    if (kind === 'block') {
      const target = resolveTarget(over);
      if (!target || active.id === over.id) return;
      const block = findBlock(draft, String(active.id));
      if (!block) return;

      const sameColumn = active.data.current?.columnId === target.columnId;
      const withoutBlock = removeBlock(draft, block.id);

      // Removing first shifts later indices in the same column down by one.
      let index = target.index;
      if (sameColumn && index !== null) {
        const originalIndex =
          draft.rows
            .flatMap((row) => row.columns)
            .find((column) => column.id === target.columnId)
            ?.blocks.findIndex((candidate) => candidate.id === block.id) ?? -1;
        if (originalIndex >= 0 && originalIndex < index) index -= 1;
      }

      commit(insertBlock(withoutBlock, block, target.columnId, index));
    }
  };

  const addBlockToLastColumn = (type: BlockType) => {
    const lastRow = draft.rows[draft.rows.length - 1];
    const column = lastRow?.columns[lastRow.columns.length - 1];
    if (!column) {
      notify('Add a row first.', 'error');
      return;
    }
    const block = createBlock(type);
    commit(insertBlock(draft, block, column.id, null));
    setSelectedId(block.id);
    setPanel('block');
  };

  const selected = findBlock(draft, selectedId);

  return (
    <>
      <div className="page-head">
        <div>
          <label className="visually-hidden" htmlFor="tpl-name">
            Template name
          </label>
          <input
            id="tpl-name"
            className="name-input"
            type="text"
            value={draft.name}
            onChange={(event) => commit({ ...draft, name: event.target.value }, { coalesce: true })}
          />
          <p>
            Drag blocks from the left into a column. Changes save automatically. Rows stack
            vertically and can hold at most two columns — more than that breaks in Outlook.
          </p>
        </div>
        <div className="editor-toolbar">
          <button className="btn" onClick={undo} disabled={history.current.length === 0}>
            Undo
          </button>
          <button className="btn" onClick={redo} disabled={future.current.length === 0}>
            Redo
          </button>
          <Link className="btn btn-primary" to={`/fill/${draft.id}`}>
            Fill &amp; export
          </Link>
        </div>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="editor-grid">
          <section className="panel sticky">
            <div className="panel-head">
              <h2>Blocks</h2>
            </div>
            <div className="panel-body">
              <BlockPalette onAdd={addBlockToLastColumn} />
              <p className="field-help" style={{ marginTop: 10 }}>
                Drag into a column, or click to append.
              </p>
            </div>
          </section>

          <div>
            <section className="panel">
              <div className="panel-head">
                <h2>Layout</h2>
                <button
                  className="btn btn-sm"
                  onClick={() => commit({ ...draft, rows: [...draft.rows, createRow()] })}
                >
                  Add row
                </button>
              </div>
              <div className="panel-body">
                <Canvas
                  template={draft}
                  selectedId={selectedId}
                  onSelect={(blockId) => {
                    setSelectedId(blockId);
                    setPanel('block');
                  }}
                  onDeleteBlock={(blockId) => {
                    commit(removeBlock(draft, blockId));
                    if (selectedId === blockId) setSelectedId(null);
                  }}
                  onSplitRow={(rowId) =>
                    commit({
                      ...draft,
                      rows: draft.rows.map((row) =>
                        row.id === rowId && row.columns.length === 1
                          ? {
                              ...row,
                              columns: [{ ...row.columns[0], widthPct: 50 }, createColumn(50)],
                            }
                          : row,
                      ),
                    })
                  }
                  onMergeRow={(rowId) =>
                    commit({
                      ...draft,
                      rows: draft.rows.map((row) => {
                        if (row.id !== rowId || row.columns.length < 2) return row;
                        // Keep the blocks from both columns rather than
                        // silently discarding the second one.
                        const blocks = row.columns.flatMap((column) => column.blocks);
                        return {
                          ...row,
                          columns: [{ ...row.columns[0], widthPct: 100, blocks }],
                        };
                      }),
                    })
                  }
                  onRemoveRow={(rowId) =>
                    commit({ ...draft, rows: draft.rows.filter((row) => row.id !== rowId) })
                  }
                  onColumnWidth={(rowId, pct) =>
                    commit(
                      {
                        ...draft,
                        rows: draft.rows.map((row) =>
                          row.id === rowId && row.columns.length === 2
                            ? {
                                ...row,
                                columns: [
                                  { ...row.columns[0], widthPct: pct },
                                  { ...row.columns[1], widthPct: 100 - pct },
                                ],
                              }
                            : row,
                        ),
                      },
                      { coalesce: true },
                    )
                  }
                />
                {draft.rows.length === 0 && (
                  <p className="empty">No rows yet. Add one to start placing blocks.</p>
                )}
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>Live preview</h2>
              </div>
              <div className="panel-body">
                <PreviewFrame html={rendered} width={null} />
                <div style={{ marginTop: 12 }}>
                  <LintPanel issues={issues} />
                </div>
              </div>
            </section>
          </div>

          <section className="panel sticky">
            <div className="panel-head">
              <div className="seg">
                <button aria-pressed={panel === 'block'} onClick={() => setPanel('block')}>
                  Block
                </button>
                <button aria-pressed={panel === 'fields'} onClick={() => setPanel('fields')}>
                  Fields
                </button>
                <button aria-pressed={panel === 'theme'} onClick={() => setPanel('theme')}>
                  Theme
                </button>
              </div>
            </div>
            <div className="panel-body">
              {panel === 'block' &&
                (selected ? (
                  <BlockInspector
                    block={selected}
                    fields={draft.fields}
                    onChange={(block) => commit(replaceBlock(draft, block), { coalesce: true })}
                  />
                ) : (
                  <p className="field-help">Select a block on the canvas to edit it.</p>
                ))}

              {panel === 'fields' && (
                <FieldManager
                  template={draft}
                  onChange={(fields: FieldDef[]) => commit({ ...draft, fields })}
                />
              )}

              {panel === 'theme' && (
                <ThemePanel
                  theme={draft.theme}
                  onChange={(theme: Theme) => commit({ ...draft, theme }, { coalesce: true })}
                />
              )}
            </div>
          </section>
        </div>
      </DndContext>

      {toast}
    </>
  );
}
