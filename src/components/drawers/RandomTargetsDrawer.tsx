import { AnimatePresence, motion } from "framer-motion";
import { useAtom } from "jotai";
import { PaletteIcon, XIcon } from "lucide-react";
import type React from "react";
import { ALL_TARGET_KEYS, CONTROL_GROUPS } from "../../constants/controls";
import {
  isRandomTargetsDrawerOpenAtom,
  randomTargetsAtom,
} from "../../state/sketchStore";
import type { RandomTargetKey } from "../../types/sketch";
import { Section, buttonSecondary } from "../ui/Section";
import { GROUP_ICONS } from "../ui/groupIcons";

interface TargetItem {
  key: RandomTargetKey;
  label: string;
  tooltip: string;
}

const PALETTE_ITEMS: TargetItem[] = [
  {
    key: "paletteColors",
    label: "パレットと割り当て",
    tooltip: "パレット、背景、色の順番をまとめて変える",
  },
];

/** ランダム実行で変える項目を、パネルと同じ並びで選ぶ */
export const RandomTargetsDrawer: React.FC = () => {
  const [isOpen, setIsOpen] = useAtom(isRandomTargetsDrawerOpenAtom);
  const [targets, setTargets] = useAtom(randomTargetsAtom);

  const setAll = (isSelected: boolean) =>
    setTargets(
      Object.fromEntries(ALL_TARGET_KEYS.map((key) => [key, isSelected])),
    );

  const renderItem = ({ key, label, tooltip }: TargetItem) => (
    <label
      key={key}
      title={tooltip}
      className="flex items-center gap-2 text-[11px] text-gray-700 font-medium cursor-pointer"
    >
      <input
        type="checkbox"
        checked={targets[key] ?? false}
        onChange={(event) =>
          setTargets({ ...targets, [key]: event.target.checked })
        }
        className="w-4 h-4 accent-emerald-600 cursor-pointer"
      />
      {label}
    </label>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -20, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 220 }}
          className="w-60 h-full bg-white/65 backdrop-blur-xl border border-white/50 rounded-md shadow-2xl flex flex-col text-gray-900 overflow-hidden pointer-events-auto"
        >
          <div className="p-3 border-b border-gray-200/50 flex items-center gap-1.5 bg-white/40">
            <button
              type="button"
              onClick={() => setAll(true)}
              className={`${buttonSecondary} flex-1 py-1`}
            >
              すべて選ぶ
            </button>
            <button
              type="button"
              onClick={() => setAll(false)}
              className={`${buttonSecondary} flex-1 py-1`}
            >
              すべて外す
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title="閉じる"
              aria-label="閉じる"
              className="text-gray-500 hover:text-gray-900 p-1 cursor-pointer"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 p-3 space-y-3 overflow-y-auto custom-scrollbar">
            <Section
              icon={<PaletteIcon className="w-4 h-4 text-gray-700" />}
              title="配色"
            >
              {PALETTE_ITEMS.map(renderItem)}
            </Section>
            {CONTROL_GROUPS.map((group) => {
              const Icon = GROUP_ICONS[group.id];
              return (
                <Section
                  key={group.id}
                  icon={<Icon className="w-4 h-4 text-gray-700" />}
                  title={group.title}
                >
                  {group.controls.map(renderItem)}
                </Section>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
