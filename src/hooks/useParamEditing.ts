import { useStore } from "jotai";
import { useEffect, useMemo, useRef } from "react";
import { MAX_HISTORY_DEPTH } from "../constants/parameters";
import { recordHistory, redoHistory, undoHistory } from "../core/history";
import {
  applyPaletteColors,
  applyRandomPalette,
  generateGradientPalette,
  upsertCustomPalette,
} from "../core/palette";
import { randomizeParameters } from "../core/randomizer";
import {
  historyAtom,
  palettesAtom,
  randomTargetsAtom,
  sketchParamsAtom,
} from "../state/sketchStore";
import type { SketchParameters } from "../types/sketch";
import { useToast } from "./useToast";

/** ホイールやキーでの連続した変更を、1つの操作とみなす間隔 (ms) */
const EDIT_GROUP_MS = 600;

export interface ParamEditing {
  commit: (next: SketchParameters, shouldRecord: boolean) => void;
  setParam: <Key extends keyof SketchParameters>(
    key: Key,
    value: SketchParameters[Key],
  ) => void;
  applyPalette: (index: number, backgroundHex?: string) => void;
  pickRandomPalette: () => void;
  shuffleColors: () => void;
  generateGradientTheme: (seedHex: string, hueSpread: number) => void;
  randomize: (shouldRecord?: boolean) => void;
  undo: () => void;
  redo: () => void;
}

/** パラメータの変更と、元に戻す・やり直すをまとめる */
export function useParamEditing(): ParamEditing {
  const store = useStore();
  const toast = useToast();
  const lastEdit = useRef({ key: "", at: 0, isPointerHeld: false });

  // 押してから離すまでの変更を、1つの履歴にする
  useEffect(() => {
    const handleDown = () => {
      lastEdit.current = { key: "", at: 0, isPointerHeld: true };
    };
    const handleUp = () => {
      lastEdit.current.isPointerHeld = false;
    };
    window.addEventListener("pointerdown", handleDown, true);
    window.addEventListener("pointerup", handleUp, true);
    window.addEventListener("pointercancel", handleUp, true);
    return () => {
      window.removeEventListener("pointerdown", handleDown, true);
      window.removeEventListener("pointerup", handleUp, true);
      window.removeEventListener("pointercancel", handleUp, true);
    };
  }, []);

  return useMemo(() => {
    const getParams = () => store.get(sketchParamsAtom);

    const commit: ParamEditing["commit"] = (next, shouldRecord) => {
      if (shouldRecord) {
        store.set(
          historyAtom,
          recordHistory(
            store.get(historyAtom),
            getParams(),
            MAX_HISTORY_DEPTH,
          ),
        );
      }
      store.set(sketchParamsAtom, next);
    };

    const moveHistory = (
      step: typeof undoHistory,
      emptyMessage: string,
    ) => {
      const result = step(store.get(historyAtom), getParams());
      if (!result) {
        toast(emptyMessage);
        return;
      }
      store.set(historyAtom, result.history);
      commit(result.state, false);
    };

    return {
      commit,
      setParam: (key, value) => {
        const edit = lastEdit.current;
        const now = performance.now();
        const isSameEdit =
          edit.key === key &&
          (edit.isPointerHeld || now - edit.at < EDIT_GROUP_MS);
        edit.key = key;
        edit.at = now;
        commit({ ...getParams(), [key]: value }, !isSameEdit);
      },
      applyPalette: (index, backgroundHex) =>
        commit(
          applyPaletteColors(getParams(), store.get(palettesAtom), index, {
            backgroundHex,
          }),
          true,
        ),
      pickRandomPalette: () =>
        commit(
          applyRandomPalette(getParams(), store.get(palettesAtom)),
          true,
        ),
      shuffleColors: () => {
        const params = getParams();
        commit(
          applyPaletteColors(
            params,
            store.get(palettesAtom),
            params.paletteIndex,
            {
              backgroundHex: params.backgroundColorHex,
              shouldShuffle: true,
            },
          ),
          true,
        );
      },
      generateGradientTheme: (seedHex, hueSpread) => {
        const palettes = upsertCustomPalette(
          store.get(palettesAtom),
          generateGradientPalette(seedHex, hueSpread),
        );
        store.set(palettesAtom, palettes);
        commit(
          applyPaletteColors(getParams(), palettes, palettes.length - 1),
          true,
        );
      },
      randomize: (shouldRecord = true) =>
        commit(
          randomizeParameters(
            getParams(),
            store.get(randomTargetsAtom),
            store.get(palettesAtom),
          ),
          shouldRecord,
        ),
      undo: () => moveHistory(undoHistory, "これ以上は元に戻せません"),
      redo: () => moveHistory(redoHistory, "やり直せる操作がありません"),
    };
  }, [store, toast]);
}
