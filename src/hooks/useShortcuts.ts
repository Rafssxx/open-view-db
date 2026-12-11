import { useEffect } from 'react';

interface Commands {
  undo: () => void; redo: () => void; save: () => void;
  duplicate: () => void; copy: () => void; paste: () => void;
  selectAll: () => void; remove: () => void; clear: () => void;
}

export function useShortcuts(commands: Commands) {
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return;
      const target = event.target;
      const typing = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      const key = event.key.toLowerCase();
      const modifier = event.ctrlKey || event.metaKey;
      const action = modifier && key === 's' ? commands.save : undefined;
      if (action) {
        event.preventDefault();
        if (typing && target instanceof HTMLElement) target.blur();
        action();
        return;
      }
      if (typing) {
        if (key === 'escape' && target instanceof HTMLElement) target.blur();
        return;
      }
      const shortcuts: Record<string, () => void> = {
        z: event.shiftKey ? commands.redo : commands.undo,
        s: commands.save, d: commands.duplicate, c: commands.copy, v: commands.paste, a: commands.selectAll,
      };
      const command = modifier ? shortcuts[key] : key === 'delete' ? commands.remove : key === 'escape' ? commands.clear : undefined;
      if (command && !event.altKey) {
        event.preventDefault();
        command();
      }
    }
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [commands]);
}
