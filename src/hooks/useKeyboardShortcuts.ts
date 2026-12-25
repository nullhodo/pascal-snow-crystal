import { useEffect } from "react";

interface Handlers {
  onRandomize: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onTogglePanel: () => void;
  onToggleDebug: () => void;
  onStartRecord: () => void;
  onStopRecord: () => void;
  onExportImage: () => void;
}

/**
 * Global shortcuts:
 * Space randomize / H panel / D debug / Z, Ctrl+Z undo / Y, Ctrl+Y redo
 * R start record / S stop record / P export high-res image
 */
export function useKeyboardShortcuts(handlers: Handlers): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const hasModifier = e.ctrlKey || e.metaKey;

      if (e.key === " ") {
        e.preventDefault();
        handlers.onRandomize();
      } else if (hasModifier && key === "z") {
        e.preventDefault();
        if (e.shiftKey) handlers.onRedo();
        else handlers.onUndo();
      } else if (hasModifier && key === "y") {
        e.preventDefault();
        handlers.onRedo();
      } else if (!hasModifier && !e.altKey) {
        const actions: Record<string, () => void> = {
          h: handlers.onTogglePanel,
          d: handlers.onToggleDebug,
          z: handlers.onUndo,
          y: handlers.onRedo,
          r: handlers.onStartRecord,
          s: handlers.onStopRecord,
          p: handlers.onExportImage,
        };
        const action = actions[key];
        if (action) {
          e.preventDefault();
          action();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlers]);
}
