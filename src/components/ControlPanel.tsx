import { AnimatePresence, motion } from "framer-motion";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  BugIcon,
  ChevronRightIcon,
  DicesIcon,
  Redo2Icon,
  SettingsIcon,
  Undo2Icon,
  XIcon,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef } from "react";
import { CONTROL_GROUPS } from "../constants/controls";
import type { SketchController } from "../hooks/useSketchController";
import {
  historyAtom,
  isDebugModeAtom,
  isIdleCollapsedAtom,
  isPanelOpenAtom,
  isRandomTargetsDrawerOpenAtom,
} from "../state/sketchStore";
import { RandomTargetsDrawer } from "./drawers/RandomTargetsDrawer";
import { ColorPaletteSection } from "./sections/ColorPaletteSection";
import { ControlGroupSection } from "./sections/ControlGroupSection";
import { ExportSection } from "./sections/ExportSection";
import { LoopSection } from "./sections/LoopSection";
import { ShortcutsSection } from "./sections/ShortcutsSection";
import { TextureSection } from "./sections/TextureSection";
import { buttonPrimary, buttonSecondary } from "./ui/Section";

interface Props {
  controller: SketchController;
}

/** 左側の操作パネル。ランダム実行などのボタンは、スクロールしても残る */
export const ControlPanel: React.FC<Props> = ({ controller }) => {
  const [isOpen, setIsOpen] = useAtom(isPanelOpenAtom);
  const [isDrawerOpen, setIsDrawerOpen] = useAtom(
    isRandomTargetsDrawerOpenAtom,
  );
  const setIsIdleCollapsed = useSetAtom(isIdleCollapsedAtom);
  const isDebug = useAtomValue(isDebugModeAtom);
  const history = useAtomValue(historyAtom);
  const panelRef = useRef<HTMLDivElement>(null);

  // 作品のほうを押したら閉じる
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: PointerEvent) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      setIsOpen(false);
      setIsDrawerOpen(false);
    };
    window.addEventListener("pointerdown", handleOutside);
    return () => window.removeEventListener("pointerdown", handleOutside);
  }, [isOpen, setIsOpen, setIsDrawerOpen]);

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setIsIdleCollapsed(false);
          }}
          title="パネルを開く (H)"
          aria-label="パネルを開く"
          className="absolute top-4 left-4 z-50 bg-white/70 hover:bg-white/90 text-gray-800 p-2.5 rounded-md shadow-lg backdrop-blur-md border border-white/50 transition cursor-pointer"
        >
          <SettingsIcon className="w-5 h-5" />
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <div
            ref={panelRef}
            className="absolute top-4 left-4 bottom-4 flex items-start gap-3 z-40 pointer-events-none max-w-[calc(100vw-2rem)]"
          >
            <motion.div
              initial={{ x: -400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -400, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-80 h-full bg-white/65 backdrop-blur-xl text-gray-900 rounded-md shadow-2xl border border-white/50 flex flex-col overflow-hidden pointer-events-auto"
            >
              <div className="p-3 bg-white/40 border-b border-gray-200/50 space-y-2 flex-shrink-0">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => controller.randomize()}
                    title="選んだ対象をランダムに変える (Space)"
                    className={`${buttonPrimary} flex-1 py-2 mr-1`}
                  >
                    <DicesIcon className="w-4 h-4" /> ランダム
                  </button>
                  <button
                    type="button"
                    disabled={history.undo.length === 0}
                    onClick={controller.undo}
                    title="元に戻す (Z)"
                    aria-label="元に戻す"
                    className={`${buttonSecondary} px-2`}
                  >
                    <Undo2Icon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={history.redo.length === 0}
                    onClick={controller.redo}
                    title="やり直す (Y)"
                    aria-label="やり直す"
                    className={`${buttonSecondary} px-2`}
                  >
                    <Redo2Icon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={controller.toggleDebug}
                    title="デバッグ表示 (D)"
                    aria-label="デバッグ表示"
                    aria-pressed={isDebug}
                    className={`${buttonSecondary} px-2 ${isDebug ? "!bg-gray-900 !text-white" : ""}`}
                  >
                    <BugIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      setIsDrawerOpen(false);
                    }}
                    title="パネルを閉じる (H)"
                    aria-label="パネルを閉じる"
                    className="px-1.5 text-gray-500 hover:text-gray-900 cursor-pointer"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-expanded={isDrawerOpen}
                  onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                  title="ランダム実行で変える項目を選ぶ"
                  className={`${buttonSecondary} w-full py-1.5`}
                >
                  ランダムの対象
                  <ChevronRightIcon
                    className={`w-3.5 h-3.5 transition-transform ${isDrawerOpen ? "rotate-180" : ""}`}
                  />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
                <ColorPaletteSection controller={controller} />
                {CONTROL_GROUPS.map((group) => (
                  <ControlGroupSection
                    key={group.id}
                    group={group}
                    controller={controller}
                  />
                ))}
                <TextureSection controller={controller} />
                <LoopSection controller={controller} />
                <ExportSection controller={controller} />
                <ShortcutsSection />
              </div>
            </motion.div>
            <RandomTargetsDrawer />
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
