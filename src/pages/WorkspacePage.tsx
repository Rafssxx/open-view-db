import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { getViewportForBounds, ReactFlowProvider, useReactFlow } from '@xyflow/react';
import type { Connection } from '@xyflow/react';
import { X } from 'lucide-react';
import { TopBar } from '../components/layout/TopBar';
import type { ExportKind } from '../components/layout/TopBar';
import { Field, IconButton, Modal } from '../components/ui/controls';
import { ResizeHandle } from '../components/ui/ResizeHandle';
import { Canvas } from '../editor/canvas/Canvas';
import { diagramBounds, endpointRow, readPort, tableHeight, tableWidth } from '../editor/canvas/geometry';
import { Explorer } from '../editor/panels/Explorer';
import { Inspector } from '../editor/panels/Inspector';
import { ValidationPanel } from '../editor/panels/ValidationPanel';
import { emptySelection } from '../editor/selection';
import type { Selection } from '../editor/selection';
import { CanvasToolbar } from '../editor/toolbar/CanvasToolbar';
import { newAttribute } from '../features/attributes/attributes';
import { copySelection, newDiagram, pasteSelection } from '../features/diagrams/diagrams';
import type { Fragment } from '../features/diagrams/diagrams';
import { downloadFile, fileName } from '../features/export/download';
import { foreignAttributeIds, relationshipDraft } from '../features/relationships/relationships';
import type { RelationshipDraft } from '../features/relationships/relationships';
import { ConstraintEditor } from '../features/tables/ConstraintEditor';
import { newTable, removeEntities, uniqueName } from '../features/tables/tables';
import { useShortcuts } from '../hooks/useShortcuts';
import { importDiagram, serializeDiagram } from '../services/persistence/local';
import { postgres } from '../services/sql/postgres';
import { validateDiagram } from '../services/validation/validate';
import type { Issue } from '../services/validation/validate';
import { activeDiagram, useWorkspace } from '../stores/workspace';
import { nextId } from '../types/model';
import type { Attribute, Point, Table, UniqueConstraint } from '../types/model';

const AttributeEditor = lazy(() => import('../features/attributes/AttributeEditor'));
const RelationshipEditor = lazy(() => import('../features/relationships/RelationshipEditor'));

type Overlay =
  | { type: 'name'; create: boolean }
  | { type: 'confirm'; title: string; message: string; action: () => void }
  | { type: 'attribute'; tableId: string; attribute: Attribute; isNew: boolean }
  | { type: 'constraint'; tableId: string; constraint: UniqueConstraint }
  | { type: 'relationship'; draft: RelationshipDraft };

function ProjectNameDialog({ initial, create, onClose, onSave }: {
  initial: string; create: boolean; onClose: () => void; onSave: (name: string) => void;
}) {
  const [name, setName] = useState(initial);
  return <Modal title={create ? 'Novo diagrama' : 'Renomear diagrama'} onClose={onClose}
    submit={create ? 'Criar diagrama' : 'Renomear'} onSubmit={() => {
      if (!name.trim()) throw new Error('Informe um nome para o diagrama.');
      onSave(name.trim());
    }}>
    <Field label="Nome do diagrama"><input autoFocus required maxLength={100} value={name}
      placeholder="Ex.: Catálogo de produtos" onChange={(event) => setName(event.target.value)} /></Field>
  </Modal>;
}

function WorkspaceEditor() {
  const { workspace, history, saveError, commit, save, undo, redo, addDiagram, deleteDiagram, selectDiagram, preferences } = useWorkspace();
  const diagram = activeDiagram(workspace);
  const { theme, snap, grid } = workspace;
  const [rawSelection, setSelection] = useState<Selection>(() => ({ tables: diagram.tables.slice(0, 1).map(({ id }) => id), relationships: [] }));
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [validationOpen, setValidationOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(() => window.innerWidth >= 850);
  const [rightOpen, setRightOpen] = useState(() => window.innerWidth >= 1080);
  const [leftSize, setLeftSize] = useState(226);
  const [rightSize, setRightSize] = useState(310);
  const [minimap, setMinimap] = useState(true);
  const [clipboard, setClipboard] = useState<Fragment | null>(null);
  const [notice, setNotice] = useState('');
  const canvasRef = useRef<HTMLElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const flow = useReactFlow();
  const issues = useMemo(() => validateDiagram(diagram), [diagram]);
  const selection = useMemo<Selection>(() => ({
    ...rawSelection,
    tables: rawSelection.tables.filter((id) => diagram.tables.some((table) => table.id === id)),
    relationships: rawSelection.relationships.filter((id) => diagram.relationships.some((relation) => relation.id === id)),
  }), [rawSelection, diagram]);
  const currentHistory = history[diagram.id];

  const clear = () => setSelection(emptySelection);
  const close = () => setOverlay(null);
  const changeProject = (action: () => void) => {
    clear();
    close();
    setValidationOpen(false);
    action();
  };
  const updateTable = useCallback((id: string, update: (table: Table) => Table) =>
    commit((current) => ({ ...current, tables: current.tables.map((table) => table.id === id ? update(table) : table) })), [commit]);
  const onToggle = useCallback((id: string) => updateTable(id, (table) => ({ ...table, collapsed: !table.collapsed })), [updateTable]);
  const editAttribute = useCallback((tableId: string, attributeId?: string) => {
    const table = useWorkspace.getState().workspace.diagrams.find((item) => item.id === diagram.id)?.tables.find(({ id }) => id === tableId);
    if (!table) return;
    const current = table.attributes.find(({ id }) => id === attributeId);
    const attribute = current ?? newAttribute(uniqueName('novo_atributo', table.attributes.map(({ name }) => name)));
    setSelection({ tables: [tableId], relationships: [], attribute: attributeId });
    setOverlay({ type: 'attribute', tableId, attribute, isNew: !current });
  }, [diagram.id]);

  const fitView = useCallback((duration = 240) => {
    const canvas = canvasRef.current?.querySelector('.canvas');
    const bounds = diagramBounds(diagram);
    if (canvas && bounds) {
      const viewport = getViewportForBounds(bounds, canvas.clientWidth, canvas.clientHeight, 0.08, 1.03, 0.22);
      void flow.setViewport(viewport, { duration });
    } else {
      void flow.setViewport({ x: 0, y: 0, zoom: 1 }, { duration });
    }
  }, [diagram, flow]);
  function showTable(id: string, attribute?: string) {
    const table = diagram.tables.find((item) => item.id === id);
    if (!table) return;
    setSelection({ tables: [id], relationships: [], attribute });
    if (attribute && table.collapsed) onToggle(table.id);
    const y = attribute ? endpointRow({ ...table, collapsed: false }, attribute) : tableHeight(table) / 2;
    void flow.setCenter(table.position.x + tableWidth / 2, table.position.y + y,
      { zoom: Math.max(0.75, flow.getZoom()), duration: 220 });
  }
  function showRelationship(id: string) {
    const relation = diagram.relationships.find((item) => item.id === id);
    if (!relation) return;
    setSelection({ tables: [], relationships: [id] });
    const nodes = [...new Set([relation.sourceTableId, relation.targetTableId])].map((tableId) => ({ id: tableId }));
    if (nodes.some((node) => flow.getNode(node.id))) void flow.fitView({ nodes, maxZoom: 1, padding: 0.24, duration: 220 });
  }
  function navigateIssue(issue: Issue) {
    setRightOpen(true);
    if (issue.relationshipId) showRelationship(issue.relationshipId);
    else if (issue.tableId) showTable(issue.tableId, issue.attributeId);
  }
  function addTable(position?: Point) {
    const rect = canvasRef.current?.querySelector('.canvas')?.getBoundingClientRect();
    const center = rect ? flow.screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }) : { x: 160, y: 100 };
    const start = position ?? { x: center.x - tableWidth / 2, y: center.y - 56 };
    const next = snap ? { x: Math.round(start.x / 16) * 16, y: Math.round(start.y / 16) * 16 } : { ...start };
    if (!position) {
      while (diagram.tables.some((table) => Math.abs(next.x - table.position.x) < tableWidth + 10 &&
        next.y >= table.position.y - 115 && next.y <= table.position.y + tableHeight(table) + 10)) next.y += 32;
    }
    const table = newTable(diagram, next);
    commit((current) => ({ ...current, tables: [...current.tables, table] }));
    setSelection({ tables: [table.id], relationships: [] });
    if (window.innerWidth >= 1080) setRightOpen(true);
    if (!position) void flow.setCenter(next.x + tableWidth / 2, next.y + tableHeight(table) / 2, { zoom: flow.getZoom(), duration: 180 });
  }
  function askDelete(target: Selection) {
    const count = target.tables.length + target.relationships.length;
    if (!count) return;
    const related = diagram.relationships.filter((relation) =>
      !target.relationships.includes(relation.id) &&
      (target.tables.includes(relation.sourceTableId) || target.tables.includes(relation.targetTableId))).length;
    setOverlay({
      type: 'confirm', title: count === 1 ? 'Excluir elemento?' : `Excluir ${count} elementos?`,
      message: related ? `O modelo também perderá ${related} ${related === 1 ? 'relacionamento associado' : 'relacionamentos associados'}.` :
        'Você pode recuperar a seleção usando Desfazer.',
      action: () => { commit((current) => removeEntities(current, target.tables, target.relationships)); clear(); },
    });
  }
  function paste(fragment: Fragment | null, repeated = false) {
    if (!fragment) return;
    const { tables, relationships } = pasteSelection(diagram, fragment, { x: 32, y: 32 });
    if (!tables.length && !relationships.length) {
      if (fragment.relationships.length) setNotice('As tabelas de origem e destino precisam estar no diagrama para colar o relacionamento.');
      return;
    }
    commit((current) => ({ ...current, tables: [...current.tables, ...tables], relationships: [...current.relationships, ...relationships] }));
    if (repeated) setClipboard({ tables, relationships });
    setSelection({ tables: tables.map(({ id }) => id), relationships: tables.length ? [] : relationships.map(({ id }) => id) });
  }
  function duplicate(target: Selection) { paste(copySelection(diagram, target.tables, target.relationships)); }
  function openRelationship(association = false) {
    const source = diagram.tables.find(({ id }) => id === selection.tables[0]);
    const target = diagram.tables.find(({ id }) => id === selection.tables[1]);
    const draft = relationshipDraft(diagram, source, target);
    if (draft) setOverlay({ type: 'relationship', draft: { ...draft, association } });
  }
  function editRelationship(id: string) {
    const relationship = diagram.relationships.find((item) => item.id === id);
    if (relationship) setOverlay({ type: 'relationship', draft: { relationship, isNew: false } });
  }
  function connect(connection: Connection) {
    const source = diagram.tables.find((table) => table.id === connection.source);
    const target = diagram.tables.find((table) => table.id === connection.target);
    const sourceAttributeId = readPort(connection.sourceHandle);
    const targetAttributeId = readPort(connection.targetHandle);
    if (!source || !target || !sourceAttributeId || !targetAttributeId) return;
    const draft = relationshipDraft(diagram, source, target, { sourceAttributeId, targetAttributeId });
    if (draft) setOverlay({ type: 'relationship', draft });
  }
  async function exportDiagram(kind: ExportKind) {
    try {
      const name = fileName(diagram.name);
      switch (kind) {
        case 'json': downloadFile(serializeDiagram(diagram), `${name}.json`, 'application/json'); break;
        case 'svg': {
          const { renderSvg } = await import('../features/export/visual');
          downloadFile(renderSvg(diagram, theme).svg, `${name}.svg`, 'image/svg+xml');
          break;
        }
        case 'png': {
          const { renderPng } = await import('../features/export/visual');
          downloadFile(await renderPng(diagram, theme), `${name}.png`, 'image/png');
          break;
        }
        case 'sql': downloadFile(postgres.generate(diagram), `${name}.sql`, 'text/plain;charset=utf-8'); break;
      }
      setNotice('');
    } catch (reason) {
      if (kind === 'sql') setValidationOpen(true);
      setNotice(reason instanceof Error ? reason.message : 'Falha ao exportar o diagrama.');
    }
  }
  function removeAttribute(tableId: string, attribute: Attribute) {
    setOverlay({
      type: 'confirm', title: `Remover ${attribute.name}?`, message: 'As relações e restrições que dependem deste atributo também serão removidas.',
      action: () => commit((current) => ({
        ...current, tables: current.tables.map((table) => table.id !== tableId ? table : {
          ...table, attributes: table.attributes.filter(({ id }) => id !== attribute.id),
          uniqueConstraints: table.uniqueConstraints.filter((constraint) => !constraint.attributeIds.includes(attribute.id)),
        }),
        relationships: current.relationships.filter((relation) => !relation.pairs.some((pair) =>
          (relation.sourceTableId === tableId && pair.sourceAttributeId === attribute.id) ||
          (relation.targetTableId === tableId && pair.targetAttributeId === attribute.id))),
      })),
    });
  }

  useShortcuts({
    undo, redo, save, duplicate: () => duplicate(selection),
    copy: () => {
      const fragment = copySelection(diagram, selection.tables, selection.relationships);
      if (fragment.tables.length || fragment.relationships.length) setClipboard(fragment);
    },
    paste: () => paste(clipboard, true),
    selectAll: () => setSelection({ tables: diagram.tables.map(({ id }) => id), relationships: diagram.relationships.map(({ id }) => id) }),
    remove: () => askDelete(selection), clear,
  });

  const editedTable = overlay && 'tableId' in overlay ? diagram.tables.find(({ id }) => id === overlay.tableId) : undefined;
  return <div className="app-shell" data-theme={theme} style={{ '--left-size': `${leftSize}px`, '--right-size': `${rightSize}px` } as CSSProperties}>
    <TopBar diagram={diagram} diagrams={workspace.diagrams} theme={theme} saveError={saveError}
      canUndo={Boolean(currentHistory?.past.length)} canRedo={Boolean(currentHistory?.future.length)}
      onUndo={undo} onRedo={redo} onTheme={() => preferences({ theme: theme === 'light' ? 'dark' : 'light' })}
      onCreate={() => setOverlay({ type: 'name', create: true })} onRename={() => setOverlay({ type: 'name', create: false })}
      onDuplicate={() => changeProject(() => addDiagram({ ...diagram, name: `${diagram.name} (cópia)` }))}
      onDelete={() => setOverlay({ type: 'confirm', title: 'Excluir diagrama?',
        message: `“${diagram.name}” e seus elementos serão excluídos deste navegador.`, action: () => changeProject(() => deleteDiagram(diagram.id)) })}
      onSelect={(id) => { if (id !== diagram.id) changeProject(() => selectDiagram(id)); }}
      onImport={() => importRef.current?.click()} onExport={(kind) => void exportDiagram(kind)} />
    <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={async (event) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      try {
        const imported = importDiagram(await file.text());
        changeProject(() => addDiagram(imported));
        setNotice('');
      } catch (reason) { setNotice(reason instanceof Error ? reason.message : 'Falha ao importar o diagrama.'); }
    }} />
    <div className={`workspace ${leftOpen ? 'left-open' : ''} ${rightOpen ? 'right-open' : ''}`}>
      {leftOpen && <div className="left-column">
        <Explorer key={diagram.id} diagram={diagram} selected={selection.tables} onAdd={() => addTable()}
          onSelect={showTable} onEdit={(id) => { showTable(id); setRightOpen(true); }}
          onDelete={(id) => askDelete({ tables: [id], relationships: [] })} />
        <ResizeHandle side="left" size={leftSize} onResize={setLeftSize} />
      </div>}
      <main className="main-column" ref={canvasRef}>
        <CanvasToolbar onAdd={() => addTable()} onRelationship={() => openRelationship()} onAssociation={() => openRelationship(true)}
          onFit={() => fitView()} grid={grid} snap={snap} minimap={minimap} onGrid={() => preferences({ grid: !grid })}
          onSnap={() => preferences({ snap: !snap })} onMinimap={() => setMinimap(!minimap)} hasTables={diagram.tables.length > 0}
          leftOpen={leftOpen} rightOpen={rightOpen} onLeft={() => setLeftOpen(!leftOpen)} onRight={() => setRightOpen(!rightOpen)} />
        <Canvas key={diagram.id} diagram={diagram} selection={selection} onSelect={setSelection} onAdd={addTable}
          onPaste={() => paste(clipboard, true)} canPaste={Boolean(clipboard)}
          onMove={(positions) => commit((current) => ({ ...current,
            tables: current.tables.map((table) => positions[table.id] ? { ...table, position: positions[table.id] } : table),
          }))} onConnect={connect} onRelationship={() => openRelationship()} onEditRelationship={editRelationship} onFit={fitView}
          onToggle={onToggle} onEditAttribute={editAttribute} onDuplicate={duplicate} onDelete={askDelete}
          grid={grid} snap={snap} minimap={minimap} theme={theme} />
        <ValidationPanel issues={issues} expanded={validationOpen} onToggle={() => setValidationOpen(!validationOpen)} onNavigate={navigateIssue} />
      </main>
      {rightOpen && <div className="right-column">
        <ResizeHandle side="right" size={rightSize} onResize={setRightSize} />
        <Inspector diagram={diagram} selection={selection}
          onTableChange={(id, patch) => updateTable(id, (table) => ({ ...table, ...patch }))} onAttribute={editAttribute}
          onRemoveAttribute={removeAttribute} onReorder={(id, index, offset) => updateTable(id, (table) => {
            const attributes = [...table.attributes];
            const destination = index + offset;
            [attributes[index], attributes[destination]] = [attributes[destination], attributes[index]];
            return { ...table, attributes };
          })} onConstraint={(tableId, constraint) => setOverlay({
            type: 'constraint', tableId,
            constraint: constraint ?? { id: nextId(), name: 'uq_' + (diagram.tables.find(({ id }) => id === tableId)?.name ?? ''), attributeIds: [] },
          })} onRemoveConstraint={(id, constraint) => updateTable(id, (table) =>
            ({ ...table, uniqueConstraints: table.uniqueConstraints.filter((item) => item.id !== constraint.id) }))}
          onSelectRelationship={showRelationship} onEditRelationship={editRelationship}
          onDeleteRelationship={(id) => askDelete({ tables: [], relationships: [id] })} onSelectTable={showTable} />
      </div>}
    </div>
    {notice && <div className="notice" role="alert">{notice}<IconButton label="Dispensar aviso" onClick={() => setNotice('')}><X size={16} /></IconButton></div>}
    {overlay?.type === 'name' && <ProjectNameDialog initial={overlay.create ? '' : diagram.name} create={overlay.create}
      onClose={close} onSave={(name) => {
        if (overlay.create) changeProject(() => addDiagram(newDiagram(name)));
        else { commit((current) => ({ ...current, name })); close(); }
      }} />}
    {overlay?.type === 'confirm' && <Modal title={overlay.title} onClose={close} submit="Excluir" danger
      onSubmit={() => { overlay.action(); close(); }}><p>{overlay.message}</p></Modal>}
    <Suspense fallback={null}>
      {overlay?.type === 'attribute' && editedTable && <AttributeEditor attribute={overlay.attribute} isNew={overlay.isNew}
        trackedForeignKey={foreignAttributeIds(diagram).get(editedTable.id)?.has(overlay.attribute.id) ?? false}
        onClose={close} onSave={(attribute) => {
          if (!attribute.name) throw new Error('Informe um nome para o atributo.');
          updateTable(editedTable.id, (table) => ({
            ...table, attributes: overlay.isNew ? [...table.attributes, attribute] :
              table.attributes.map((column) => column.id === attribute.id ? attribute : column),
          }));
          setSelection({ tables: [editedTable.id], relationships: [], attribute: attribute.id });
          close();
        }} />}
      {overlay?.type === 'constraint' && editedTable && <ConstraintEditor table={editedTable} constraint={overlay.constraint}
        onClose={close} onSave={(constraint) => {
          updateTable(editedTable.id, (table) => ({
            ...table, uniqueConstraints: table.uniqueConstraints.some(({ id }) => id === constraint.id)
              ? table.uniqueConstraints.map((item) => item.id === constraint.id ? constraint : item) : [...table.uniqueConstraints, constraint],
          }));
          close();
        }} />}
      {overlay?.type === 'relationship' && <RelationshipEditor initial={overlay.draft} diagram={diagram} onClose={close}
        onSave={(relationship) => {
          commit((current) => ({ ...current, relationships: overlay.draft.isNew ? [...current.relationships, relationship] :
            current.relationships.map((item) => item.id === relationship.id ? relationship : item) }));
          setSelection({ tables: [], relationships: [relationship.id] });
          close();
        }} onAssociate={({ table, relationships }) => {
          commit((current) => ({ ...current, tables: [...current.tables, table], relationships: [...current.relationships, ...relationships] }));
          setSelection({ tables: [table.id], relationships: [] });
          void flow.setCenter(table.position.x + tableWidth / 2, table.position.y + tableHeight(table) / 2, { zoom: flow.getZoom(), duration: 240 });
          close();
        }} />}
    </Suspense>
  </div>;
}

export function WorkspacePage() {
  return <ReactFlowProvider><WorkspaceEditor /></ReactFlowProvider>;
}
