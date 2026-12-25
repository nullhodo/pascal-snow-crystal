/**
 * Undo / Redo stacks. `undo` holds earlier states (most recent last);
 * the current state lives outside the history.
 */
export interface HistoryState<T> {
  undo: T[];
  redo: T[];
}

export function createHistory<T>(): HistoryState<T> {
  return { undo: [], redo: [] };
}

const isSameState = <T>(a: T, b: T) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * Records `snapshot` (the state *before* a change) and clears the redo stack.
 * Consecutive identical snapshots are stored only once.
 */
export function recordHistory<T>(
  history: HistoryState<T>,
  snapshot: T,
  maxDepth: number,
): HistoryState<T> {
  const last = history.undo[history.undo.length - 1];
  if (last !== undefined && isSameState(last, snapshot)) {
    return { undo: history.undo, redo: [] };
  }
  const undo = [...history.undo, structuredClone(snapshot)];
  if (undo.length > maxDepth) undo.shift();
  return { undo, redo: [] };
}

function step<T>(
  from: T[],
  to: T[],
  current: T,
): { from: T[]; to: T[]; state: T } | null {
  const remaining = [...from];
  // Skip entries identical to the current state (e.g. a click without change)
  while (
    remaining.length > 0 &&
    isSameState(remaining[remaining.length - 1], current)
  ) {
    remaining.pop();
  }
  const state = remaining.pop();
  if (state === undefined) return null;
  return { from: remaining, to: [...to, structuredClone(current)], state };
}

export function undoHistory<T>(
  history: HistoryState<T>,
  current: T,
): { history: HistoryState<T>; state: T } | null {
  const result = step(history.undo, history.redo, current);
  if (!result) return null;
  return {
    history: { undo: result.from, redo: result.to },
    state: result.state,
  };
}

export function redoHistory<T>(
  history: HistoryState<T>,
  current: T,
): { history: HistoryState<T>; state: T } | null {
  const result = step(history.redo, history.undo, current);
  if (!result) return null;
  return {
    history: { undo: result.to, redo: result.from },
    state: result.state,
  };
}
