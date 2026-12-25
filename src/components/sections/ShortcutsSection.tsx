import { KeyboardIcon } from "lucide-react";
import type React from "react";
import { Section } from "../ui/Section";

const SHORTCUTS: [string, string][] = [
  ["Space", "ランダム"],
  ["H", "パネルの開閉"],
  ["Z", "元に戻す"],
  ["Y", "やり直す"],
  ["R", "録画"],
  ["S", "録画の停止"],
  ["P", "JPGを保存"],
  ["D", "デバッグ"],
];

/** ショートカットを、キーの形の見本と並べて示す */
export const ShortcutsSection: React.FC = () => (
  <Section
    icon={<KeyboardIcon className="w-4 h-4 text-gray-700" />}
    title="ショートカット"
  >
    <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[11px] text-gray-600">
      {SHORTCUTS.map(([key, label]) => (
        <div key={key} className="flex items-center justify-between">
          {label}
          <kbd className="min-w-6 text-center px-1.5 py-0.5 rounded border border-b-2 border-gray-300 bg-white/90 font-mono text-[10px] text-gray-800">
            {key}
          </kbd>
        </div>
      ))}
    </div>
  </Section>
);
