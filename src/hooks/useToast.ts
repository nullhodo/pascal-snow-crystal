import { useSetAtom } from "jotai";
import { useCallback } from "react";
import { toastAtom } from "../state/sketchStore";

let toastCounter = 0;

/** 画面の隅に短い通知を出す関数を返す */
export function useToast(): (message: string) => void {
  const setToast = useSetAtom(toastAtom);
  return useCallback(
    (message: string) => {
      toastCounter++;
      setToast({ id: toastCounter, message });
      console.log(`[pascal-snow-crystal] ${message}`);
    },
    [setToast],
  );
}
