import { useEffect, useRef } from 'react';
import { Check, ChevronDown, CircleCheck, Download, Layers2, Moon, Pencil, Plus, Redo2, Sun, Trash2, Undo2, Upload, TriangleAlert } from 'lucide-react';
import { IconButton } from '../ui/controls';
import type { Diagram, Workspace } from '../../types/model';

export type ExportKind = 'json' | 'svg' | 'png' | 'sql';

export function TopBar({ diagram, diagrams, theme, saveError, canUndo, canRedo, onUndo, onRedo, onTheme,
  onCreate, onRename, onDuplicate, onDelete, onSelect, onImport, onExport,
}: {
  diagram: Diagram; diagrams: Diagram[]; theme: Workspace['theme']; saveError: string | null;
  canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void; onTheme: () => void;
  onCreate: () => void; onRename: () => void; onDuplicate: () => void; onDelete: () => void;
  onSelect: (id: string) => void; onImport: () => void; onExport: (kind: ExportKind) => void;
}) {
  const projects = useRef<HTMLDetailsElement>(null);
  const exports = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent | KeyboardEvent) {
      for (const details of [projects.current, exports.current]) {
        if (!details?.open) continue;
        if (event instanceof KeyboardEvent ? event.key === 'Escape' : !details.contains(event.target as Node)) details.open = false;
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, []);
  function projectAction(action: () => void) {
    if (projects.current) projects.current.open = false;
    action();
  }

  return <header className="top-bar">
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" width="22" height="22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="8" height="6" rx="1.3" /><rect x="13" y="14" width="8" height="6" rx="1.3" />
          <path d="M7 10v4a3 3 0 0 0 3 3h3m-7-10h2m8 10h2" />
        </svg>
      </span>
      <span>Open View<span className="brand-secondary"> Database</span></span>
    </div>
    <span className="top-divider" />
    <details className="menu project-menu" ref={projects}>
      <summary className="project-trigger" aria-label={`Projetos: ${diagram.name}`}><span>{diagram.name}</span><ChevronDown size={15} /></summary>
      <div className="menu-popover project-popover">
        <p className="menu-heading">Seus diagramas</p>
        <div className="project-list">
          {diagrams.map((item) => <button key={item.id} className={item.id === diagram.id ? 'menu-current' : ''}
            onClick={() => projectAction(() => onSelect(item.id))}>
            <span>{item.name}</span>{item.id === diagram.id && <Check size={15} />}
          </button>)}
        </div>
        <div className="menu-divider" />
        <button onClick={() => projectAction(onCreate)}><Plus size={15} /> Novo diagrama</button>
        <button onClick={() => projectAction(onRename)}><Pencil size={15} /> Renomear diagrama</button>
        <button onClick={() => projectAction(onDuplicate)}><Layers2 size={15} /> Duplicar diagrama</button>
        <button className="text-danger" onClick={() => projectAction(onDelete)}><Trash2 size={15} /> Excluir diagrama</button>
      </div>
    </details>
    <div className={`save-status ${saveError ? 'save-status-error' : ''}`} role="status" title={saveError ?? 'Alterações salvas neste navegador'}>
      {saveError ? <TriangleAlert size={16} /> : <CircleCheck size={17} />}
      <span>{saveError ? 'Falha ao salvar' : 'Salvo localmente'}</span>
    </div>
    <div className="top-spacer" />
    <div className="history-controls">
      <IconButton label="Desfazer (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}><Undo2 size={17} /></IconButton>
      <IconButton label="Refazer (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}><Redo2 size={17} /></IconButton>
    </div>
    <span className="top-divider" />
    <IconButton label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'} onClick={onTheme}>
      {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
    </IconButton>
    <button type="button" className="button top-import" onClick={onImport} title="Importar JSON"><Upload size={16} /><span>Importar</span></button>
    <details className="menu export-menu" ref={exports}>
      <summary className="button button-primary"><Download size={16} /><span>Exportar</span><ChevronDown size={13} /></summary>
      <div className="menu-popover menu-right">
        {([
          ['json', 'Diagrama JSON'], ['png', 'Imagem PNG'], ['svg', 'Imagem SVG'], ['sql', 'SQL PostgreSQL'],
        ] as const).map(([kind, label]) => <button key={kind} onClick={() => {
          if (exports.current) exports.current.open = false;
          onExport(kind);
        }}>{label}</button>)}
      </div>
    </details>
  </header>;
}
