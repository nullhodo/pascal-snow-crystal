import { useAtomValue } from "jotai";
import type React from "react";
import { getCellLayout } from "../core/layout";
import {
  debugFpsAtom,
  isDebugModeAtom,
  sketchParamsAtom,
} from "../state/sketchStore";

const OUTLINE = "0 0 2px #000, 0 0 2px #000, 0 0 3px #000, 0 0 3px #000";

/** 描画の状態を、白に黒い縁取りの文字で示す */
export const DebugOverlay: React.FC = () => {
  const isDebug = useAtomValue(isDebugModeAtom);
  const params = useAtomValue(sketchParamsAtom);
  const fps = useAtomValue(debugFpsAtom);
  if (!isDebug) return null;

  const lastModulus = params.startModulus + params.modulusCount - 1;
  const { count } = getCellLayout(params.arrangement, params.rowCount);
  const rows = [
    `${fps} fps`,
    `${count} マス`,
    `C(n, k) mod ${params.startModulus}–${lastModulus}`,
    `seed ${params.randomSeedValue}`,
  ];
  return (
    <div
      style={{ textShadow: OUTLINE }}
      className="fixed bottom-4 right-4 z-30 text-right font-mono text-xs leading-5 text-white pointer-events-none"
    >
      {rows.map((row) => (
        <div key={row}>{row}</div>
      ))}
    </div>
  );
};
