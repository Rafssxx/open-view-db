import { interchangeSchema, workspaceSchema } from '../../types/model';
import type { Diagram, Workspace } from '../../types/model';
import { exampleDiagram } from '../../features/diagrams/example';

const storageKey = 'open-view-database.workspace.v1';
let unreadWorkspace: string | null = null;

export function checkDiagramIds(diagram: Diagram): boolean {
  const ids = [
    ...diagram.tables.map(({ id }) => id),
    ...diagram.tables.flatMap((table) => table.attributes.map(({ id }) => id)),
    ...diagram.tables.flatMap((table) => table.uniqueConstraints.map(({ id }) => id)),
    ...diagram.relationships.map(({ id }) => id),
  ];
  return new Set(ids).size === ids.length;
}

export function loadWorkspace(): { workspace: Workspace; error: string | null; initialize: boolean } {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      const workspace = workspaceSchema.parse(JSON.parse(saved));
      const ids = new Set(workspace.diagrams.map(({ id }) => id));
      if (ids.size !== workspace.diagrams.length || !ids.has(workspace.activeId) || !workspace.diagrams.every(checkDiagramIds)) {
        throw new Error('Referências da área de trabalho inválidas.');
      }
      return { workspace, error: null, initialize: false };
    }
  } catch {
    unreadWorkspace = saved;
    return { workspace: initialWorkspace(), initialize: false, error: 'A área de trabalho local não pôde ser lida. Exporte para manter uma cópia.' };
  }
  return { workspace: initialWorkspace(), error: null, initialize: true };
}

function initialWorkspace(): Workspace {
  const diagram = exampleDiagram();
  return { version: 1, diagrams: [diagram], activeId: diagram.id, theme: 'light', grid: true, snap: true };
}

export function saveWorkspace(workspace: Workspace) {
  if (unreadWorkspace !== null && localStorage.getItem(storageKey) === unreadWorkspace) {
    localStorage.setItem(`${storageKey}.recovery`, unreadWorkspace);
    unreadWorkspace = null;
  }
  localStorage.setItem(storageKey, JSON.stringify(workspace));
}

export function importDiagram(contents: string): Diagram {
  let value: unknown;
  try {
    value = JSON.parse(contents);
  } catch {
    throw new Error('O arquivo não contém JSON válido.');
  }
  const result = interchangeSchema.safeParse(value);
  if (!result.success || !checkDiagramIds(result.data.diagram)) {
    throw new Error('O arquivo não é um diagrama Open View Database válido (versão 1).');
  }
  return result.data.diagram;
}

export function serializeDiagram(diagram: Diagram) {
  return JSON.stringify({ format: 'open-view-database', version: 1, diagram }, null, 2);
}
