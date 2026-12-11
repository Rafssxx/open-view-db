import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, MouseEvent as ReactMouseEvent, SetStateAction } from 'react';
import { Background, BackgroundVariant, MiniMap, ReactFlow, SelectionMode, useReactFlow, useStore, useViewport } from '@xyflow/react';
import type { Connection, EdgeChange, NodeChange } from '@xyflow/react';
import { ClipboardPaste, Focus, Link2, Minus, Plus, Table2 } from 'lucide-react';
import { IconButton } from '../../components/ui/controls';
import { foreignAttributeIds } from '../../features/relationships/relationships';
import type { Diagram, Point, Workspace } from '../../types/model';
import { RelationshipEdge } from '../edges/RelationshipEdge';
import type { RelationshipFlowEdge } from '../edges/RelationshipEdge';
import { TableNode } from '../nodes/TableNode';
import type { TableFlowNode } from '../nodes/TableNode';
import { emptySelection } from '../selection';
import type { Selection } from '../selection';
import { collapsedPort, endpointSides, lanes, portId, readPort, tableHeight, tableWidth } from './geometry';

const nodeTypes = { table: TableNode };
const edgeTypes = { relationship: RelationshipEdge };
const gridSize: [number, number] = [16, 16];
function InitialFit({ enabled, onFit }: { enabled: boolean; onFit: (duration: number) => void }) {
  const hasFit = useRef(!enabled);
  const initialized = useStore((state) => Boolean(state.panZoom && state.width > 0 && state.height > 0));
  useEffect(() => {
    if (!initialized || hasFit.current) return;
    hasFit.current = true;
    onFit(0);
  }, [initialized, onFit]);
  return null;
}

interface Props {
  diagram: Diagram; selection: Selection; onSelect: Dispatch<SetStateAction<Selection>>;
  onAdd: (position?: Point) => void; onPaste: () => void; canPaste: boolean;
  onMove: (positions: Record<string, Point>) => void; onConnect: (connection: Connection) => void;
  onRelationship: () => void; onEditRelationship: (id: string) => void;
  onFit: (duration: number) => void;
  onToggle: (tableId: string) => void; onEditAttribute: (tableId: string, attributeId?: string) => void;
  onDuplicate: (selection: Selection) => void; onDelete: (selection: Selection) => void;
  grid: boolean; snap: boolean; minimap: boolean; theme: Workspace['theme'];
}

interface Context {
  x: number; y: number; point: Point; selection: Selection;
}

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

function ZoomBar({ onFit }: { onFit: () => void }) {
  const flow = useReactFlow();
  const { zoom } = useViewport();
  return <div className="zoom-bar" aria-label="Controles do zoom">
    <IconButton label="Diminuir zoom" onClick={() => void flow.zoomOut({ duration: 150 })}><Minus size={15} /></IconButton>
    <button type="button" className="zoom-value" title="Zoom de 100%" onClick={() => void flow.zoomTo(1, { duration: 150 })}>{Math.round(zoom * 100)}%</button>
    <IconButton label="Aumentar zoom" onClick={() => void flow.zoomIn({ duration: 150 })}><Plus size={15} /></IconButton>
    <span className="toolbar-divider" />
    <IconButton label="Centralizar diagrama" onClick={onFit}><Focus size={15} /></IconButton>
  </div>;
}

export function Canvas(props: Props) {
  const { diagram, selection, onSelect, onToggle, onEditAttribute, onMove, onConnect, grid, snap, minimap, theme } = props;
  const flow = useReactFlow<TableFlowNode, RelationshipFlowEdge>();
  const [dragging, setDragging] = useState<Record<string, Point>>({});
  const [context, setContext] = useState<Context | null>(null);
  const [space, setSpace] = useState(false);
  const [connecting, setConnecting] = useState(false);
  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setContext(null);
      if (event.code === 'Space' && !isTyping(event.target) && !document.querySelector('dialog[open]') &&
        (!(event.target instanceof HTMLElement) || !event.target.closest('button, summary, a'))) {
        event.preventDefault();
        setSpace(true);
      }
    };
    const keyUp = (event: KeyboardEvent) => { if (event.code === 'Space') setSpace(false); };
    const reset = () => setSpace(false);
    document.addEventListener('keydown', keyDown);
    document.addEventListener('keyup', keyUp);
    window.addEventListener('blur', reset);
    return () => {
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', reset);
    };
  }, []);

  const tables = useMemo(() => new Map(diagram.tables.map((table) => [table.id, table])), [diagram.tables]);
  const foreign = useMemo(() => foreignAttributeIds(diagram), [diagram]);
  const selectedNodes = useMemo(() => new Set(selection.tables), [selection.tables]);
  const selectedEdges = useMemo(() => new Set(selection.relationships), [selection.relationships]);
  const nodes = useMemo<TableFlowNode[]>(() => diagram.tables.map((table) => ({
    id: table.id, type: 'table', width: tableWidth, height: tableHeight(table),
    position: dragging[table.id] ?? table.position, selected: selectedNodes.has(table.id),
    ariaLabel: `Tabela ${table.name}`,
    data: { table, foreign: foreign.get(table.id), toggle: onToggle, editAttribute: onEditAttribute,
      activeAttribute: selectedNodes.has(table.id) ? selection.attribute : undefined },
  })), [diagram.tables, dragging, selectedNodes, foreign, onToggle, onEditAttribute, selection.attribute]);
  const edges = useMemo<RelationshipFlowEdge[]>(() => {
    const spread = lanes(diagram.relationships);
    const attributes = new Map(diagram.tables.map((table) => [table.id, new Set(table.attributes.map(({ id }) => id))]));
    return diagram.relationships.flatMap((relation, index) => {
      const source = tables.get(relation.sourceTableId);
      const target = tables.get(relation.targetTableId);
      if (!source || !target) return [];
      const [sourceSide, targetSide] = endpointSides(
        { ...source, position: dragging[source.id] ?? source.position },
        { ...target, position: dragging[target.id] ?? target.position },
      );
      return relation.pairs.map((pair, pairIndex) => ({
        id: `${relation.id}:${pairIndex}`, type: 'relationship', source: source.id, target: target.id,
        sourceHandle: portId(source.collapsed || !attributes.get(source.id)?.has(pair.sourceAttributeId)
          ? collapsedPort : pair.sourceAttributeId, sourceSide),
        targetHandle: portId(target.collapsed || !attributes.get(target.id)?.has(pair.targetAttributeId)
          ? collapsedPort : pair.targetAttributeId, targetSide),
        selected: selectedEdges.has(relation.id), ariaLabel: `Relacionamento ${relation.name}`,
        data: {
          relationship: relation, pairIndex, sourceSide, targetSide, spread: spread[index] + pairIndex,
          emphasized: selectedNodes.has(source.id) || selectedNodes.has(target.id),
        },
      }));
    });
  }, [diagram.relationships, diagram.tables, tables, dragging, selectedEdges, selectedNodes]);
  const relationshipByEdge = useMemo(() => new Map(edges.map((edge) => [edge.id, edge.data?.relationship.id])), [edges]);

  function nodesChanged(changes: NodeChange<TableFlowNode>[]) {
    const selections = new Map<string, boolean>();
    const positions: Record<string, Point> = {};
    const positionChanges: Record<string, Point> = {};
    for (const change of changes) {
      if (change.type === 'select') {
        selections.set(change.id, change.selected);
      }
      if (change.type === 'position' && change.position) {
        if (change.dragging) positionChanges[change.id] = change.position;
        else positions[change.id] = change.position;
      }
    }
    if (Object.keys(positionChanges).length) setDragging((current) => ({ ...current, ...positionChanges }));
    if (Object.keys(positions).length) {
      onMove(positions);
      setDragging((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !(id in positions))));
    }
    if (selections.size) onSelect((current) => ({
      ...current, attribute: undefined,
      tables: [...new Set([...current.tables.filter((id) => selections.get(id) !== false),
        ...[...selections].filter(([, selected]) => selected).map(([id]) => id)])],
    }));
  }

  function edgesChanged(changes: EdgeChange<RelationshipFlowEdge>[]) {
    const selections = new Map<string, boolean>();
    for (const change of changes) {
      if (change.type !== 'select') continue;
      const id = relationshipByEdge.get(change.id);
      if (!id) continue;
      selections.set(id, change.selected || Boolean(selections.get(id)));
    }
    if (selections.size) onSelect((current) => ({
      ...current, attribute: undefined,
      relationships: [...new Set([...current.relationships.filter((id) => selections.get(id) !== false),
        ...[...selections].filter(([, selected]) => selected).map(([id]) => id)])],
    }));
  }

  const validConnection = useCallback((connection: Connection | RelationshipFlowEdge) => {
    const source = readPort(connection.sourceHandle ?? null);
    const target = readPort(connection.targetHandle ?? null);
    return Boolean(source && target && source !== collapsedPort && target !== collapsedPort && source !== target);
  }, []);

  function openContext(event: MouseEvent | ReactMouseEvent, target: Selection) {
    event.preventDefault();
    const x = Math.min(event.clientX, window.innerWidth - 205);
    const y = Math.min(event.clientY, window.innerHeight - 175);
    if (target.tables.length || target.relationships.length) onSelect(target);
    setContext({ x, y, point: flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }, { snapToGrid: snap }), selection: target });
  }

  return <section className={`canvas ${space ? 'canvas-panning' : ''} ${connecting ? 'canvas-connecting' : ''}`} aria-label="Área de modelagem">
    <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes}
      onNodesChange={nodesChanged} onEdgesChange={edgesChanged} onConnect={onConnect} isValidConnection={validConnection}
      onConnectStart={() => setConnecting(true)} onConnectEnd={() => setConnecting(false)}
      onPaneClick={() => { setContext(null); onSelect(emptySelection); }}
      onPaneContextMenu={(event) => openContext(event, emptySelection)}
      onNodeContextMenu={(event, node) => openContext(event, selectedNodes.has(node.id) ? selection : { tables: [node.id], relationships: [] })}
      onEdgeContextMenu={(event, edge) => {
        const id = edge.data?.relationship.id;
        if (id) openContext(event, selectedEdges.has(id) ? selection : { tables: [], relationships: [id] });
      }}
      onNodeClick={() => setContext(null)}
      onEdgeClick={() => setContext(null)}
      onEdgeDoubleClick={(_, edge) => { if (edge.data) props.onEditRelationship(edge.data.relationship.id); }}
      minZoom={0.08} maxZoom={2.5}
      snapToGrid={snap} snapGrid={gridSize} colorMode={theme}
      panOnDrag={space ? true : [0, 1]} selectionMode={SelectionMode.Partial} selectionKeyCode="Shift"
      multiSelectionKeyCode={['Control', 'Meta']} deleteKeyCode={null} panActivationKeyCode={null}
      nodesDraggable={!space} elementsSelectable={!space} edgesReconnectable={false}
      onlyRenderVisibleElements={diagram.tables.length > 80}
      ariaLabelConfig={{
        'node.a11yDescription.default': 'Pressione Enter para selecionar a tabela. Use as setas para mover.',
        'edge.a11yDescription.default': 'Pressione Enter para selecionar o relacionamento.',
      }}>
      <InitialFit enabled={diagram.tables.length > 0} onFit={props.onFit} />
      {grid && <Background variant={BackgroundVariant.Dots} gap={16} size={1.15} color="var(--grid-dot)" />}
      {minimap && diagram.tables.length > 0 && <MiniMap pannable zoomable ariaLabel="Minimapa do diagrama"
        position="bottom-right" nodeColor="var(--mini-node)" nodeStrokeColor="var(--mini-stroke)"
        maskColor="var(--mini-mask)" nodeBorderRadius={6} style={{ width: 142, height: 93 }} />}
      <ZoomBar onFit={() => props.onFit(240)} />
    </ReactFlow>
    {!diagram.tables.length && <div className="canvas-empty">
      <span className="canvas-empty-icon"><Table2 size={23} /></span>
      <h2>Seu diagrama começa aqui</h2>
      <p>Crie uma tabela para definir seus primeiros atributos.</p>
      <button className="button button-primary" onClick={() => props.onAdd()}><Plus size={16} /> Criar tabela</button>
    </div>}
    {context && <>
      <button className="context-backdrop" type="button" tabIndex={-1} aria-label="Fechar menu de contexto" onClick={() => setContext(null)} />
      <div className="menu-popover context-menu" style={{ left: context.x, top: context.y }}>
        {context.selection.tables.length || context.selection.relationships.length ? <>
          {context.selection.relationships.length === 1 && <button onClick={() => {
            setContext(null);
            props.onEditRelationship(context.selection.relationships[0]);
          }}>Editar relacionamento</button>}
          <button onClick={() => { setContext(null); props.onDuplicate(context.selection); }}>Duplicar seleção</button>
          <button className="text-danger" onClick={() => { setContext(null); props.onDelete(context.selection); }}>Excluir seleção</button>
        </> : <>
          <button onClick={() => { setContext(null); props.onAdd(context.point); }}><Plus size={15} /> Nova tabela aqui</button>
          <button disabled={!diagram.tables.length} onClick={() => { setContext(null); props.onRelationship(); }}><Link2 size={15} /> Novo relacionamento</button>
          <button disabled={!props.canPaste} onClick={() => { setContext(null); props.onPaste(); }}><ClipboardPaste size={15} /> Colar</button>
          <button onClick={() => { setContext(null); props.onFit(240); }}><Focus size={15} /> Enquadrar</button>
        </>}
      </div>
    </>}
  </section>;
}
