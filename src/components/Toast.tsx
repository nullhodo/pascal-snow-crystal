import { AnimatePresence, motion } from "framer-motion";
import { useAtom } from "jotai";
import type React from "react";
import { useEffect } from "react";
import { toastAtom } from "../state/sketchStore";

const TOAST_DURATION_MS = 3200;

export const Toast: React.FC = () => {
  const [toast, setToast] = useAtom(toastAtom);

  useEffect(() => {
    if (!toast) return;
    const timerId = setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => clearTimeout(timerId);
  }, [toast, setToast]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-md bg-gray-950/85 backdrop-blur-md border border-white/20 text-xs text-gray-100 shadow-2xl pointer-events-none"
        >
          {toast.message}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
