import type { FieldDef, FieldType, Template } from '../../types/template';
import { extractTokens } from '../../lib/tokens';

const TYPES: FieldType[] = ['text', 'multiline', 'email', 'tel', 'url', 'image', 'color'];

/** Every token any block refers to — used to warn before deleting a field. */
function usedTokens(template: Template): Set<string> {
  const used = new Set<string>();
  const scan = (text: string) => extractTokens(text).forEach((token) => used.add(token));

  for (const row of template.rows) {
    for (const column of row.columns) {
      for (const block of column.blocks) {
        switch (block.type) {
          case 'text':
            scan(block.content);
            break;
          case 'contactLine':
            scan(block.label);
            scan(block.value);
            break;
          case 'image':
            scan(block.src);
            scan(block.alt);
            if (block.href) scan(block.href);
            break;
          case 'button':
            scan(block.label);
            scan(block.href);
            break;
          case 'social':
            block.items.forEach((item) => scan(item.url));
            break;
          default:
            break;
        }
      }
    }
  }
  return used;
}

/** Field keys are used inside {{…}}, so they have to stay simple. */
function normaliseKey(raw: string): string {
  return raw
    .replace(/[^A-Za-z0-9_ ]/g, '')
    .trim()
    .replace(/\s+(.)/g, (_, character: string) => character.toUpperCase())
    .replace(/\s/g, '');
}

interface Props {
  template: Template;
  onChange: (fields: FieldDef[]) => void;
}

export default function FieldManager({ template, onChange }: Props) {
  const fields = template.fields;
  const used = usedTokens(template);

  const update = (index: number, changes: Partial<FieldDef>) => {
    const next = [...fields];
    next[index] = { ...next[index], ...changes };
    onChange(next);
  };

  const addField = () => {
    let n = fields.length + 1;
    while (fields.some((field) => field.key === `field${n}`)) n += 1;
    onChange([...fields, { key: `field${n}`, label: `Field ${n}`, type: 'text' }]);
  };

  return (
    <div>
      <p className="field-help">
        These become the inputs on the fill-in form. Insert one into a block with its{' '}
        <code>{'{{key}}'}</code> token.
      </p>

      {fields.map((field, index) => {
        const inUse = used.has(field.key);
        return (
          <div key={index}>
            <div className="field-row">
              <input
                type="text"
                value={field.label}
                aria-label={`Label for field ${index + 1}`}
                onChange={(event) => update(index, { label: event.target.value })}
              />
              <input
                type="text"
                value={field.key}
                aria-label={`Key for field ${index + 1}`}
                onChange={(event) => update(index, { key: normaliseKey(event.target.value) })}
                style={{ fontFamily: 'var(--mono)', fontSize: 12 }}
              />
              <button
                className="btn btn-sm btn-danger"
                aria-label={`Remove ${field.label}`}
                onClick={() => {
                  if (
                    inUse &&
                    !window.confirm(
                      `"${field.label}" is still used by a block. Remove it anyway? Those blocks will render empty.`,
                    )
                  ) {
                    return;
                  }
                  onChange(fields.filter((_, i) => i !== index));
                }}
              >
                ×
              </button>
            </div>
            <div className="field-row" style={{ gridTemplateColumns: '1fr auto' }}>
              <select
                value={field.type}
                aria-label={`Type for ${field.label}`}
                onChange={(event) => update(index, { type: event.target.value as FieldType })}
              >
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <span className="img-status">{inUse ? 'in use' : 'unused'}</span>
            </div>
          </div>
        );
      })}

      <button className="btn btn-sm" onClick={addField}>
        Add field
      </button>
    </div>
  );
}
