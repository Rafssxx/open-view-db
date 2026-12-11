import { ChevronDown, ChevronUp, CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import type { Issue } from '../../services/validation/validate';

export function ValidationPanel({ issues, expanded, onToggle, onNavigate }: {
  issues: Issue[]; expanded: boolean; onToggle: () => void; onNavigate: (issue: Issue) => void;
}) {
  const errors = issues.filter((issue) => issue.severity === 'error').length;
  const warnings = issues.length - errors;
  return <section className="validation-panel" aria-label="Validação do modelo">
    <button type="button" className="validation-trigger" onClick={onToggle} aria-expanded={expanded}>
      <span className="validation-title">{issues.length ? <CircleAlert size={15} /> : <CircleCheck size={15} />} Validação</span>
      <span className={errors ? 'text-danger' : ''}>{errors} {errors === 1 ? 'erro' : 'erros'}</span>
      <span className={warnings ? 'text-warning' : ''}>{warnings} {warnings === 1 ? 'aviso' : 'avisos'}</span>
      <span className="toolbar-spacer" />{expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
    </button>
    {expanded && <div className="validation-list">
      {!issues.length && <p><CircleCheck size={16} /> O modelo está consistente.</p>}
      {issues.map((issue) => <button key={issue.id} onClick={() => onNavigate(issue)}>
        {issue.severity === 'error' ? <CircleAlert className="text-danger" size={15} /> : <TriangleAlert className="text-warning" size={15} />}
        {issue.message}
      </button>)}
    </div>}
  </section>;
}
