import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Block, Row, Template } from '../../types/template';
import { BLOCK_LABELS } from '../../lib/factory';

/** One-line description of a block, for the canvas list. */
function summarise(block: Block): string {
  switch (block.type) {
    case 'text':
      return block.content || '(empty)';
    case 'contactLine':
      return [block.label, block.value].filter(Boolean).join(' ');
    case 'image':
      return `${block.src} · ${block.width}px`;
    case 'social':
      return block.items.map((item) => item.network).join(', ') || '(no networks)';
    case 'button':
      return `${block.label} → ${block.href}`;
    case 'divider':
      return `${block.thickness}px rule`;
    case 'spacer':
      return `${block.height}px gap`;
  }
}

function SortableBlock({
  block,
  columnId,
  selected,
  onSelect,
  onDelete,
}: {
  block: Block;
  columnId: string;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    data: { kind: 'block', columnId },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`canvas-block${selected ? ' selected' : ''}${isDragging ? ' dragging' : ''}`}
      onClick={onSelect}
    >
      <span className="grip" {...listeners} {...attributes} title="Drag to reorder">
        ⠿
      </span>
      <span className="kind">{BLOCK_LABELS[block.type]}</span>
      <span className="summary">{summarise(block)}</span>
      <button
        className="btn btn-icon btn-sm btn-danger"
        onClick={(event) => {
          event.stopPropagation();
          onDelete();
        }}
        title="Remove this block"
        aria-label={`Remove ${BLOCK_LABELS[block.type]} block`}
      >
        ×
      </button>
    </div>
  );
}

function DroppableColumn({
  columnId,
  blocks,
  selectedId,
  onSelect,
  onDelete,
}: {
  columnId: string;
  blocks: Block[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId, data: { kind: 'column' } });

  return (
    <div ref={setNodeRef} className={`canvas-column${isOver ? ' over' : ''}`}>
      <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
        {blocks.length === 0 ? (
          <p className="column-empty">Drop blocks here</p>
        ) : (
          blocks.map((block) => (
            <SortableBlock
              key={block.id}
              block={block}
              columnId={columnId}
              selected={selectedId === block.id}
              onSelect={() => onSelect(block.id)}
              onDelete={() => onDelete(block.id)}
            />
          ))
        )}
      </SortableContext>
    </div>
  );
}

function SortableRow({
  row,
  index,
  total,
  children,
  onSplit,
  onMerge,
  onRemove,
  onWidth,
}: {
  row: Row;
  index: number;
  total: number;
  children: React.ReactNode;
  onSplit: () => void;
  onMerge: () => void;
  onRemove: () => void;
  onWidth: (pct: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: row.id,
    data: { kind: 'row' },
  });

  return (
    <div
      ref={setNodeRef}
      className="canvas-row"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      <div className="canvas-row-head">
        <span className="row-inline">
          <span className="grip" {...listeners} {...attributes} title="Drag to reorder the row">
            ⠿
          </span>
          Row {index + 1} of {total}
        </span>

        <span className="row-inline">
          {row.columns.length === 1 ? (
            <button className="btn btn-sm" onClick={onSplit}>
              Split into 2
            </button>
          ) : (
            <>
              <label className="visually-hidden" htmlFor={`width-${row.id}`}>
                First column width
              </label>
              <input
                id={`width-${row.id}`}
                type="range"
                min={15}
                max={85}
                step={1}
                value={row.columns[0].widthPct}
                onChange={(event) => onWidth(Number(event.target.value))}
                title={`${row.columns[0].widthPct}% / ${100 - row.columns[0].widthPct}%`}
              />
              <span>
                {row.columns[0].widthPct}/{100 - row.columns[0].widthPct}
              </span>
              <button className="btn btn-sm" onClick={onMerge}>
                Merge
              </button>
            </>
          )}
          <button className="btn btn-sm btn-danger" onClick={onRemove}>
            Delete row
          </button>
        </span>
      </div>

      <div className="canvas-columns">{children}</div>
    </div>
  );
}

interface Props {
  template: Template;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDeleteBlock: (id: string) => void;
  onSplitRow: (rowId: string) => void;
  onMergeRow: (rowId: string) => void;
  onRemoveRow: (rowId: string) => void;
  onColumnWidth: (rowId: string, pct: number) => void;
}

export default function Canvas({
  template,
  selectedId,
  onSelect,
  onDeleteBlock,
  onSplitRow,
  onMergeRow,
  onRemoveRow,
  onColumnWidth,
}: Props) {
  return (
    <SortableContext items={template.rows.map((row) => row.id)} strategy={verticalListSortingStrategy}>
      {template.rows.map((row, index) => (
        <SortableRow
          key={row.id}
          row={row}
          index={index}
          total={template.rows.length}
          onSplit={() => onSplitRow(row.id)}
          onMerge={() => onMergeRow(row.id)}
          onRemove={() => onRemoveRow(row.id)}
          onWidth={(pct) => onColumnWidth(row.id, pct)}
        >
          {row.columns.map((column) => (
            <DroppableColumn
              key={column.id}
              columnId={column.id}
              blocks={column.blocks}
              selectedId={selectedId}
              onSelect={onSelect}
              onDelete={onDeleteBlock}
            />
          ))}
        </SortableRow>
      ))}
    </SortableContext>
  );
}
