import { useDraggable } from '@dnd-kit/core';
import type { BlockType } from '../../types/template';
import { BLOCK_LABELS } from '../../lib/factory';

const GLYPHS: Record<BlockType, string> = {
  text: 'T',
  contactLine: '☏',
  image: '▣',
  social: '◍',
  button: '▭',
  divider: '—',
  spacer: '↕',
};

const ORDER: BlockType[] = [
  'text',
  'contactLine',
  'image',
  'social',
  'button',
  'divider',
  'spacer',
];

function PaletteItem({ type, onAdd }: { type: BlockType; onAdd: (type: BlockType) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { kind: 'new', blockType: type },
  });

  return (
    <button
      ref={setNodeRef}
      className="palette-item"
      style={{ opacity: isDragging ? 0.5 : 1 }}
      // Clicking appends to the last column, for anyone not using a mouse.
      onClick={() => onAdd(type)}
      title={`Drag into a column, or click to add ${BLOCK_LABELS[type]}`}
      {...listeners}
      {...attributes}
    >
      <span className="palette-glyph" aria-hidden="true">
        {GLYPHS[type]}
      </span>
      {BLOCK_LABELS[type]}
    </button>
  );
}

export default function BlockPalette({ onAdd }: { onAdd: (type: BlockType) => void }) {
  return (
    <div className="palette">
      {ORDER.map((type) => (
        <PaletteItem key={type} type={type} onAdd={onAdd} />
      ))}
    </div>
  );
}
