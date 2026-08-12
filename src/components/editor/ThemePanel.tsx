import type { Theme } from '../../types/template';
import { WEB_SAFE_FONTS } from '../../lib/fonts';

interface Props {
  theme: Theme;
  onChange: (theme: Theme) => void;
}

export default function ThemePanel({ theme, onChange }: Props) {
  const patch = (changes: Partial<Theme>) => onChange({ ...theme, ...changes });

  return (
    <div>
      <div className="field">
        <label htmlFor="theme-font">Font</label>
        <select
          id="theme-font"
          value={theme.fontFamily}
          onChange={(event) => patch({ fontFamily: event.target.value })}
        >
          {WEB_SAFE_FONTS.map((font) => (
            <option key={font.id} value={font.id}>
              {font.label}
            </option>
          ))}
        </select>
        <p className="field-help">
          Only fonts already installed on the recipient's machine are offered — mail clients cannot
          load webfonts.
        </p>
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor="theme-size">Base size</label>
          <input
            id="theme-size"
            type="number"
            min={10}
            max={24}
            value={theme.fontSize}
            onChange={(event) => patch({ fontSize: Number(event.target.value) || 14 })}
          />
        </div>
        <div className="field">
          <label htmlFor="theme-width">Max width</label>
          <input
            id="theme-width"
            type="number"
            min={280}
            max={700}
            step={10}
            value={theme.maxWidth}
            onChange={(event) => patch({ maxWidth: Number(event.target.value) || 600 })}
          />
        </div>
      </div>

      {(['textColor', 'linkColor', 'accentColor'] as const).map((key) => (
        <div className="field" key={key}>
          <label htmlFor={`theme-${key}`}>
            {key === 'textColor' ? 'Text colour' : key === 'linkColor' ? 'Link colour' : 'Accent'}
          </label>
          <div className="row-inline">
            <input
              id={`theme-${key}`}
              type="color"
              value={/^#[0-9a-f]{6}$/i.test(theme[key]) ? theme[key] : '#333333'}
              onChange={(event) => patch({ [key]: event.target.value } as Partial<Theme>)}
            />
            <input
              type="text"
              value={theme[key]}
              onChange={(event) => patch({ [key]: event.target.value } as Partial<Theme>)}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
