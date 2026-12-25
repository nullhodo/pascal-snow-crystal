import type React from "react";

interface Props {
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

/** Glass card used by every settings section. */
export const Section: React.FC<Props> = ({
  icon,
  title,
  action,
  children,
}) => (
  <div className="space-y-3 bg-white/50 backdrop-blur-md p-3.5 rounded-md border border-white/50 shadow-xs">
    <div className="font-bold text-gray-900 flex items-center justify-between gap-2 text-xs">
      <span className="flex items-center gap-2">
        {icon}
        {title}
      </span>
      {action}
    </div>
    {children}
  </div>
);

export const buttonSecondary =
  "bg-white/70 hover:bg-white/95 text-gray-800 border border-gray-300/80 rounded font-medium transition flex items-center justify-center gap-1.5 text-xs cursor-pointer shadow-xs disabled:opacity-40 disabled:cursor-not-allowed";

export const buttonPrimary =
  "bg-gray-900/90 hover:bg-gray-900 text-white rounded font-medium transition flex items-center justify-center gap-1.5 text-xs cursor-pointer shadow-xs active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed";
