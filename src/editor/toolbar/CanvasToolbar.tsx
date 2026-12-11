import { ChevronDown, Focus, Grid2X2, Link2, Magnet, Map, PanelLeft, PanelRight, Plus } from 'lucide-react';
import { IconButton } from '../../components/ui/controls';

export function CanvasToolbar({ onAdd, onRelationship, onAssociation, onFit, grid, snap, minimap, onGrid, onSnap,
  onMinimap, hasTables, leftOpen, rightOpen, onLeft, onRight,
}: {
  onAdd: () => void; onRelationship: () => void; onAssociation: () => void; onFit: () => void;
  grid: boolean; snap: boolean; minimap: boolean; onGrid: () => void; onSnap: () => void; onMinimap: () => void;
  hasTables: boolean; leftOpen: boolean; rightOpen: boolean; onLeft: () => void; onRight: () => void;
}) {
  return <div className="canvas-toolbar" aria-label="Ferramentas do diagrama">
    <IconButton label="Explorador" aria-pressed={leftOpen} onClick={onLeft}><PanelLeft size={16} /></IconButton>
    <span className="toolbar-divider" />
    <button className="button button-primary toolbar-add" onClick={onAdd}><Plus size={16} /><span>Tabela</span></button>
    <button className="button toolbar-relationship" disabled={!hasTables} onClick={onRelationship}
      title="Criar relacionamento"><Link2 size={16} /><span>Relacionamento</span></button>
    <details className="menu toolbar-more">
      <summary className="icon-button" title="Opções de relacionamento" aria-label="Opções de relacionamento"><ChevronDown size={14} /></summary>
      <div className="menu-popover">
        <button type="button" disabled={!hasTables} onClick={(event) => {
          event.currentTarget.closest('details')?.removeAttribute('open');
          onAssociation();
        }}>Criar associação N:M</button>
      </div>
    </details>
    <div className="toolbar-spacer" />
    <IconButton label="Mostrar grade" aria-pressed={grid} onClick={onGrid}><Grid2X2 size={16} /></IconButton>
    <IconButton label="Ajustar à grade" aria-pressed={snap} onClick={onSnap}><Magnet size={16} /></IconButton>
    <IconButton label="Minimapa" aria-pressed={minimap} onClick={onMinimap}><Map size={16} /></IconButton>
    <IconButton label="Enquadrar diagrama" onClick={onFit}><Focus size={16} /></IconButton>
    <span className="toolbar-divider" />
    <IconButton label="Inspetor" aria-pressed={rightOpen} onClick={onRight}><PanelRight size={16} /></IconButton>
  </div>;
}
