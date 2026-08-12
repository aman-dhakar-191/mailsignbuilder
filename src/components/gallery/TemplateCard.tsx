import { useMemo } from 'react';
import type { FieldValues, Template } from '../../types/template';
import { renderSignature } from '../../lib/render';
import PreviewFrame from '../preview/PreviewFrame';

interface Props {
  template: Template;
  values: FieldValues;
  children: React.ReactNode;
}

export default function TemplateCard({ template, values, children }: Props) {
  const html = useMemo(() => renderSignature(template, values), [template, values]);

  return (
    <article className="tpl-card">
      <div className="tpl-thumb">
        <PreviewFrame html={html} width={null} />
      </div>
      <div className="tpl-body">
        <h3>
          {template.name}
          {template.builtIn && <span className="tag">Starter</span>}
        </h3>
        {template.description && <p>{template.description}</p>}
      </div>
      <div className="tpl-actions">{children}</div>
    </article>
  );
}
