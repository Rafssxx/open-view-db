import { create } from 'zustand';
import { newDiagram } from '../features/diagrams/diagrams';
import { loadWorkspace, saveWorkspace } from '../services/persistence/local';
import { nextId } from '../types/model';
import type { Diagram, Workspace } from '../types/model';

type History = { past: Diagram[]; future: Diagram[] };
const emptyHistory: History = { past: [], future: [] };
const historyLimit = 100;

interface WorkspaceStore {
  workspace: Workspace;
  history: Record<string, History>;
  saveError: string | null;
  save: () => void;
  commit: (update: (diagram: Diagram) => Diagram) => void;
  selectDiagram: (id: string) => void;
  addDiagram: (diagram?: Diagram) => void;
  deleteDiagram: (id: string) => void;
  undo: () => void;
  redo: () => void;
  preferences: (preferences: Partial<Pick<Workspace, 'theme' | 'grid' | 'snap'>>) => void;
}

export function activeDiagram(workspace: Workspace): Diagram {
  return workspace.diagrams.find(({ id }) => id === workspace.activeId)!;
}

function replaceActive(workspace: Workspace, diagram: Diagram): Workspace {
  return { ...workspace, diagrams: workspace.diagrams.map((item) => item.id === diagram.id ? diagram : item) };
}

const loaded = loadWorkspace();

export const useWorkspace = create<WorkspaceStore>((set, get) => ({
  workspace: loaded.workspace,
  history: {},
  saveError: loaded.error,
  save: () => {
    try {
      saveWorkspace(get().workspace);
      set({ saveError: null });
    } catch {
      set({ saveError: 'O navegador recusou o salvamento local. Exporte o JSON para guardar suas alterações.' });
    }
  },
  commit: (update) => {
    const { workspace, history } = get();
    const current = activeDiagram(workspace);
    const next = update(current);
    if (next === current || JSON.stringify(next) === JSON.stringify(current)) return;
    const { past } = history[current.id] ?? emptyHistory;
    set({
      workspace: replaceActive(workspace, next),
      history: { ...history, [current.id]: { past: [...past, current].slice(-historyLimit), future: [] } },
    });
  },
  selectDiagram: (id) => {
    const { workspace } = get();
    if (id !== workspace.activeId && workspace.diagrams.some((diagram) => diagram.id === id)) {
      set({ workspace: { ...workspace, activeId: id } });
    }
  },
  addDiagram: (diagram = newDiagram()) => {
    const { workspace } = get();
    const next = { ...structuredClone(diagram), id: nextId() };
    set({ workspace: { ...workspace, diagrams: [...workspace.diagrams, next], activeId: next.id } });
  },
  deleteDiagram: (id) => {
    const { workspace, history } = get();
    const index = workspace.diagrams.findIndex((diagram) => diagram.id === id);
    if (index < 0) return;
    const diagrams = workspace.diagrams.filter((diagram) => diagram.id !== id);
    if (!diagrams.length) diagrams.push(newDiagram());
    const activeId = workspace.activeId === id ? diagrams[Math.min(index, diagrams.length - 1)].id : workspace.activeId;
    const nextHistory = { ...history };
    delete nextHistory[id];
    set({ workspace: { ...workspace, diagrams, activeId }, history: nextHistory });
  },
  undo: () => moveHistory('undo'),
  redo: () => moveHistory('redo'),
  preferences: (preferences) => set({ workspace: { ...get().workspace, ...preferences } }),
}));

function moveHistory(direction: 'undo' | 'redo') {
  const { workspace, history } = useWorkspace.getState();
  const current = activeDiagram(workspace);
  const { past, future } = history[current.id] ?? emptyHistory;
  const undo = direction === 'undo';
  const next = undo ? past.at(-1) : future[0];
  if (!next) return;
  useWorkspace.setState({
    workspace: replaceActive(workspace, next),
    history: { ...history, [current.id]: undo
      ? { past: past.slice(0, -1), future: [current, ...future] }
      : { past: [...past, current], future: future.slice(1) } },
  });
}

useWorkspace.subscribe((state, previous) => {
  if (state.workspace !== previous.workspace) state.save();
});

if (loaded.initialize) useWorkspace.getState().save();
