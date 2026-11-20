import React from "react";

export interface WindowMockupProps {
  url?: string;
  title?: string;
  className?: string;
  children: React.ReactNode;
}

export const WindowMockup: React.FC<WindowMockupProps> = ({
  url = "writermd.vercel.app/documents",
  title = "MD Writer — Documents Vault",
  className = "",
  children,
}) => {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-slate-900/90 shadow-2xl backdrop-blur-xl overflow-hidden ${className}`}
      style={{
        boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.08)",
      }}
    >
      {/* Titlebar / Chrome */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-slate-950/60">
        <div className="flex items-center gap-2 w-24">
          <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
          <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
          <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
        </div>

        {/* URL Pill */}
        <div className="flex-1 max-w-md mx-auto">
          <div className="px-4 py-1.5 rounded-full bg-white/5 border border-white/5 text-center text-xs font-mono text-slate-400 truncate tracking-wide">
            {url}
          </div>
        </div>

        <div className="w-24 text-right">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">{title}</span>
        </div>
      </div>

      {/* Viewport Content */}
      <div className="relative w-full h-full bg-white dark:bg-slate-950 overflow-hidden">
        {children}
      </div>
    </div>
  );
};
