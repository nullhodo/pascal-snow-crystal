import { useStore } from "jotai";
import { useEffect } from "react";
import { UI_IDLE_TIMEOUT_MS } from "../constants/parameters";
import {
  isIdleCollapsedAtom,
  isPanelOpenAtom,
  isRandomTargetsDrawerOpenAtom,
} from "../state/sketchStore";

const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "wheel",
] as const;
/** Pointer this close to the left edge brings an idle-collapsed panel back. */
const EDGE_REVEAL_PX = 28;

/**
 * Collapses the tool panel after a period without input and re-opens it
 * when the pointer touches the left screen edge.
 */
export function useIdleCollapse(): void {
  const store = useStore();

  useEffect(() => {
    let lastActivity = Date.now();
    const markActive = () => {
      lastActivity = Date.now();
    };
    const revealOnEdge = (e: MouseEvent) => {
      if (store.get(isIdleCollapsedAtom) && e.clientX < EDGE_REVEAL_PX) {
        store.set(isPanelOpenAtom, true);
        store.set(isIdleCollapsedAtom, false);
      }
    };
    const check = setInterval(() => {
      if (
        store.get(isPanelOpenAtom) &&
        Date.now() - lastActivity > UI_IDLE_TIMEOUT_MS
      ) {
        store.set(isPanelOpenAtom, false);
        store.set(isRandomTargetsDrawerOpenAtom, false);
        store.set(isIdleCollapsedAtom, true);
      }
    }, 1000);

    for (const name of ACTIVITY_EVENTS) {
      window.addEventListener(name, markActive, { passive: true });
    }
    window.addEventListener("mousemove", revealOnEdge, { passive: true });
    return () => {
      clearInterval(check);
      for (const name of ACTIVITY_EVENTS) {
        window.removeEventListener(name, markActive);
      }
      window.removeEventListener("mousemove", revealOnEdge);
    };
  }, [store]);
}
