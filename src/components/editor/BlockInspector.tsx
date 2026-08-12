import type { Align, Block, FieldDef, TextStyle } from '../../types/template';
import { BLOCK_LABELS, ALIGNMENTS, uid } from '../../lib/factory';
import { SOCIAL_NETWORKS, socialIconUrl } from '../../lib/assets';

interface Props {
  block: Block;
  fields: FieldDef[];
  onChange: (block: Block) => void;
}

/* ------------------------------------------------------------- small parts */

function TokenChips({ fields, onInsert }: { fields: FieldDef[]; onInsert: (token: string) => void }) {
  if (fields.length === 0) return null;
  return (
    <>
      <p className="field-help">Click to insert a field:</p>
      <div className="field-chip-row">
        {fields.map((field) => (
          <button
            key={field.key}
            type="button"
            className="field-chip"
            onClick={() => onInsert(`{{${field.key}}}`)}
            title={field.label}
          >
            {field.key}
          </button>
        ))}
      </div>
    </>
  );
}

function AlignPicker({ value, onChange }: { value: Align; onChange: (align: Align) => void }) {
  return (
    <div className="field">
      <label>Alignment</label>
      <div className="seg">
        {ALIGNMENTS.map((align) => (
          <button key={align} aria-pressed={value === align} onClick={() => onChange(align)}>
            {align}
          </button>
        ))}
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  min = 0,
  max = 400,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(clamp(Number(event.target.value), min, max))}
      />
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
  allowInherit = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowInherit?: boolean;
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <div className="row-inline">
        <input
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#333333'}
          onChange={(event) => onChange(event.target.value)}
        />
        <input
          type="text"
          value={value}
          placeholder={allowInherit ? 'Theme default' : '#333333'}
          onChange={(event) => onChange(event.target.value)}
        />
        {allowInherit && value !== '' && (
          <button className="btn btn-sm" onClick={() => onChange('')} title="Use the theme colour">
            Reset
          </button>
        )}
      </div>
    </div>
  );
}

function TextStyleFields({
  style,
  onChange,
}: {
  style: TextStyle;
  onChange: (style: TextStyle) => void;
}) {
  const patch = (changes: Partial<TextStyle>) => onChange({ ...style, ...changes });

  return (
    <>
      <div className="row-2">
        <NumberField
          label="Font size"
          value={style.fontSize}
          min={8}
          max={48}
          onChange={(fontSize) => patch({ fontSize })}
        />
        <div className="field">
          <label>Line height</label>
          <input
            type="number"
            step={0.1}
            min={1}
            max={3}
            value={style.lineHeight}
            onChange={(event) => patch({ lineHeight: clamp(Number(event.target.value), 1, 3) })}
          />
        </div>
      </div>

      <ColorField
        label="Colour"
        value={style.color}
        onChange={(color) => patch({ color })}
        allowInherit
      />

      <div className="field">
        <label>Style</label>
        <div className="seg">
          <button aria-pressed={style.bold} onClick={() => patch({ bold: !style.bold })}>
            Bold
          </button>
          <button aria-pressed={style.italic} onClick={() => patch({ italic: !style.italic })}>
            Italic
          </button>
          <button aria-pressed={style.uppercase} onClick={() => patch({ uppercase: !style.uppercase })}>
            Caps
          </button>
        </div>
      </div>

      <AlignPicker value={style.align} onChange={(align) => patch({ align })} />
    </>
  );
}

/* ------------------------------------------------------------------ main */

export default function BlockInspector({ block, fields, onChange }: Props) {
  const patch = (changes: Partial<Block>) => onChange({ ...block, ...changes } as Block);

  return (
    <div>
      <div className="inspector-section">
        <h3>{BLOCK_LABELS[block.type]}</h3>

        {block.type === 'text' && (
          <>
            <div className="field">
              <label htmlFor="block-content">Content</label>
              <textarea
                id="block-content"
                value={block.content}
                onChange={(event) => patch({ content: event.target.value })}
              />
              <TokenChips
                fields={fields}
                onInsert={(token) => patch({ content: `${block.content}${token}` })}
              />
            </div>
            <TextStyleFields style={block.style} onChange={(style) => patch({ style })} />
          </>
        )}

        {block.type === 'contactLine' && (
          <>
            <div className="field">
              <label htmlFor="cl-label">Label</label>
              <input
                id="cl-label"
                type="text"
                value={block.label}
                placeholder="e.g. Mobile — leave blank for none"
                onChange={(event) => patch({ label: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="cl-value">Value</label>
              <input
                id="cl-value"
                type="text"
                value={block.value}
                onChange={(event) => patch({ value: event.target.value })}
              />
              <TokenChips fields={fields} onInsert={(token) => patch({ value: token })} />
            </div>
            <div className="field">
              <label htmlFor="cl-href">Link as</label>
              <select
                id="cl-href"
                value={block.hrefPrefix}
                onChange={(event) => patch({ hrefPrefix: event.target.value as never })}
              >
                <option value="">No link</option>
                <option value="mailto:">Email (mailto:)</option>
                <option value="tel:">Phone (tel:)</option>
                <option value="link">Web address</option>
              </select>
            </div>
            <TextStyleFields style={block.style} onChange={(style) => patch({ style })} />
          </>
        )}

        {block.type === 'image' && (
          <>
            <div className="field">
              <label htmlFor="img-src">Image URL or field</label>
              <input
                id="img-src"
                type="text"
                value={block.src}
                onChange={(event) => patch({ src: event.target.value })}
              />
              <TokenChips fields={fields} onInsert={(token) => patch({ src: token })} />
              <p className="field-help">
                Must be a public https link. PNG or JPG — Outlook cannot display SVG.
              </p>
            </div>
            <div className="field">
              <label htmlFor="img-alt">Alt text</label>
              <input
                id="img-alt"
                type="text"
                value={block.alt}
                onChange={(event) => patch({ alt: event.target.value })}
              />
              <p className="field-help">
                Outlook hides remote images by default, so this is often all the recipient sees.
              </p>
            </div>
            <div className="row-2">
              <NumberField
                label="Width (px)"
                value={block.width}
                min={8}
                max={600}
                onChange={(width) => patch({ width })}
              />
              <NumberField
                label="Corner radius"
                value={block.radius}
                min={0}
                max={200}
                onChange={(radius) => patch({ radius })}
              />
            </div>
            <div className="field">
              <label htmlFor="img-href">Link to (optional)</label>
              <input
                id="img-href"
                type="text"
                value={block.href ?? ''}
                onChange={(event) => patch({ href: event.target.value })}
              />
            </div>
            <AlignPicker value={block.align} onChange={(align) => patch({ align })} />
          </>
        )}

        {block.type === 'social' && (
          <>
            <div className="row-2">
              <NumberField
                label="Icon size"
                value={block.size}
                min={12}
                max={64}
                onChange={(size) => patch({ size })}
              />
              <NumberField
                label="Gap"
                value={block.gap}
                min={0}
                max={40}
                onChange={(gap) => patch({ gap })}
              />
            </div>
            <AlignPicker value={block.align} onChange={(align) => patch({ align })} />

            <div className="field">
              <label>Networks</label>
              {block.items.map((item, index) => (
                <div className="field" key={item.id}>
                  <div className="row-inline">
                    <select
                      value={item.network.toLowerCase()}
                      onChange={(event) => {
                        const id = event.target.value;
                        const label =
                          SOCIAL_NETWORKS.find((n) => n.id === id)?.label ?? event.target.value;
                        const items = [...block.items];
                        items[index] = { ...item, network: label, iconUrl: socialIconUrl(id) };
                        patch({ items });
                      }}
                    >
                      {SOCIAL_NETWORKS.map((network) => (
                        <option key={network.id} value={network.id}>
                          {network.label}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() =>
                        patch({ items: block.items.filter((candidate) => candidate.id !== item.id) })
                      }
                      aria-label={`Remove ${item.network}`}
                    >
                      ×
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.url}
                    placeholder="{{linkedin}} or a full URL"
                    onChange={(event) => {
                      const items = [...block.items];
                      items[index] = { ...item, url: event.target.value };
                      patch({ items });
                    }}
                  />
                </div>
              ))}
              <button
                className="btn btn-sm"
                onClick={() =>
                  patch({
                    items: [
                      ...block.items,
                      {
                        id: uid('soc'),
                        network: 'LinkedIn',
                        url: '',
                        iconUrl: socialIconUrl('linkedin'),
                      },
                    ],
                  })
                }
              >
                Add network
              </button>
              <p className="field-help">
                An icon with no link is left out of the signature, so it is safe to list networks
                someone may not use.
              </p>
            </div>
          </>
        )}

        {block.type === 'button' && (
          <>
            <div className="field">
              <label htmlFor="btn-label">Label</label>
              <input
                id="btn-label"
                type="text"
                value={block.label}
                onChange={(event) => patch({ label: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="btn-href">Link</label>
              <input
                id="btn-href"
                type="text"
                value={block.href}
                onChange={(event) => patch({ href: event.target.value })}
              />
              <TokenChips fields={fields} onInsert={(token) => patch({ href: token })} />
            </div>
            <div className="row-2">
              <ColorField
                label="Background"
                value={block.bg}
                onChange={(bg) => patch({ bg })}
              />
              <ColorField label="Text" value={block.color} onChange={(color) => patch({ color })} />
            </div>
            <div className="row-2">
              <NumberField
                label="Font size"
                value={block.fontSize}
                min={9}
                max={28}
                onChange={(fontSize) => patch({ fontSize })}
              />
              <NumberField
                label="Corner radius"
                value={block.radius}
                min={0}
                max={30}
                onChange={(radius) => patch({ radius })}
              />
            </div>
            <AlignPicker value={block.align} onChange={(align) => patch({ align })} />
          </>
        )}

        {block.type === 'divider' && (
          <>
            <ColorField label="Colour" value={block.color} onChange={(color) => patch({ color })} />
            <div className="row-2">
              <NumberField
                label="Thickness"
                value={block.thickness}
                min={1}
                max={10}
                onChange={(thickness) => patch({ thickness })}
              />
              <NumberField
                label="Space around"
                value={block.spacing}
                min={0}
                max={40}
                onChange={(spacing) => patch({ spacing })}
              />
            </div>
          </>
        )}

        {block.type === 'spacer' && (
          <NumberField
            label="Height (px)"
            value={block.height}
            min={1}
            max={80}
            onChange={(height) => patch({ height })}
          />
        )}
      </div>
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}
