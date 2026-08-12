import type { LintIssue } from '../../lib/lint';

const BADGE: Record<LintIssue['level'], string> = {
  error: 'Breaks',
  warning: 'Risky',
  info: 'Note',
};

export default function LintPanel({ issues }: { issues: LintIssue[] }) {
  if (issues.length === 0) {
    return (
      <p className="lint-ok">
        No compatibility problems found. This signature uses only markup that Gmail and Outlook both
        support.
      </p>
    );
  }

  return (
    <ul className="lint-list">
      {issues.map((issue, index) => (
        <li key={`${issue.blockId ?? 'general'}-${index}`} className={`lint-item lint-${issue.level}`}>
          <span className="lint-badge">{BADGE[issue.level]}</span>
          <span>{issue.message}</span>
        </li>
      ))}
    </ul>
  );
}
