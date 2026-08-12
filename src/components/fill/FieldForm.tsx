import type { FieldDef, FieldValues } from '../../types/template';
import ImageUrlInput from './ImageUrlInput';

interface Props {
  fields: FieldDef[];
  values: FieldValues;
  onChange: (key: string, value: string) => void;
}

/** The fill-in form, generated from whatever fields the template declares. */
export default function FieldForm({ fields, values, onChange }: Props) {
  if (fields.length === 0) {
    return <p className="empty">This template has no fields yet. Add some in the editor.</p>;
  }

  return (
    <div>
      {fields.map((field) => {
        const value = values[field.key] ?? '';
        const id = `field-${field.key}`;

        return (
          <div className="field" key={field.key}>
            <label htmlFor={id}>{field.label}</label>

            {field.type === 'image' ? (
              <ImageUrlInput
                id={id}
                value={value}
                placeholder={field.placeholder}
                help={field.help}
                onChange={(next) => onChange(field.key, next)}
              />
            ) : field.type === 'multiline' ? (
              <textarea
                id={id}
                value={value}
                placeholder={field.placeholder}
                onChange={(event) => onChange(field.key, event.target.value)}
              />
            ) : field.type === 'color' ? (
              <div className="row-inline">
                <input
                  type="color"
                  id={id}
                  value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'}
                  onChange={(event) => onChange(field.key, event.target.value)}
                />
                <input
                  type="text"
                  value={value}
                  placeholder="#1a73e8"
                  onChange={(event) => onChange(field.key, event.target.value)}
                />
              </div>
            ) : (
              <input
                id={id}
                type={inputType(field)}
                value={value}
                placeholder={field.placeholder}
                onChange={(event) => onChange(field.key, event.target.value)}
              />
            )}

            {/* Image fields render their own help, beside the matching source. */}
            {field.help && field.type !== 'image' && <p className="field-help">{field.help}</p>}
          </div>
        );
      })}
    </div>
  );
}

function inputType(field: FieldDef): string {
  switch (field.type) {
    case 'email':
      return 'email';
    case 'tel':
      return 'tel';
    case 'url':
      // Deliberately not type="url": browsers reject "example.com", which the
      // renderer happily upgrades to https for you.
      return 'text';
    default:
      return 'text';
  }
}
