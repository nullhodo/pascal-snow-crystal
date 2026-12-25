import { describe, expect, it } from "vitest";
import {
  createHistory,
  recordHistory,
  redoHistory,
  undoHistory,
} from "./history";

describe("history", () => {
  it("undoes and redoes through recorded states", () => {
    let history = createHistory<{ n: number }>();
    history = recordHistory(history, { n: 1 }, 10);
    history = recordHistory(history, { n: 2 }, 10);

    const undone = undoHistory(history, { n: 3 });
    expect(undone?.state).toEqual({ n: 2 });
    const undoneTwice = undoHistory(undone?.history ?? history, { n: 2 });
    expect(undoneTwice?.state).toEqual({ n: 1 });

    const redone = redoHistory(undoneTwice?.history ?? history, { n: 1 });
    expect(redone?.state).toEqual({ n: 2 });
  });

  it("returns null when there is nothing to undo or redo", () => {
    const history = createHistory<number>();
    expect(undoHistory(history, 1)).toBeNull();
    expect(redoHistory(history, 1)).toBeNull();
  });

  it("clears redo when a new state is recorded", () => {
    let history = createHistory<number>();
    history = recordHistory(history, 1, 10);
    const undone = undoHistory(history, 2);
    expect(undone?.history.redo).toHaveLength(1);
    expect(
      recordHistory(undone?.history ?? history, 5, 10).redo,
    ).toHaveLength(0);
  });

  it("does not store consecutive duplicates", () => {
    let history = createHistory<{ a: number }>();
    history = recordHistory(history, { a: 1 }, 10);
    history = recordHistory(history, { a: 1 }, 10);
    expect(history.undo).toHaveLength(1);
  });

  it("caps the depth", () => {
    let history = createHistory<number>();
    for (let i = 0; i < 20; i++) history = recordHistory(history, i, 5);
    expect(history.undo).toEqual([15, 16, 17, 18, 19]);
  });

  it("skips snapshots equal to the current state", () => {
    let history = createHistory<number>();
    history = recordHistory(history, 1, 10);
    history = recordHistory(history, 2, 10);
    expect(undoHistory(history, 2)?.state).toBe(1);
  });

  it("stores copies, not references", () => {
    const state = { n: 1 };
    const history = recordHistory(
      createHistory<{ n: number }>(),
      state,
      10,
    );
    state.n = 99;
    expect(history.undo[0]).toEqual({ n: 1 });
  });
});
