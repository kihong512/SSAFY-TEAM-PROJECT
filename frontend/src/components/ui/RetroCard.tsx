import React from "react";
import { twMerge } from "tailwind-merge";

interface RetroCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  children: React.ReactNode;
  variant?: "window" | "folder" | "glossy" | "terminal" | "game-panel";
  title?: React.ReactNode;
  icon?: React.ReactNode;
  headerColor?: string;
}

export function RetroCard({ children, className, variant = "window", title, icon, headerColor, ...props }: RetroCardProps) {

  // Unified Base Classes: White background, Rounded Corners for Outer Container
  const baseCardClasses = "flex flex-col h-full min-h-0 bg-white border-[3px] shadow-[4px_4px_0px_rgba(0,0,0,0.1)] rounded-xl overflow-hidden";

  // Terminal Style (Market) - Updated to DARK Theme
  if (variant === "terminal") {
    // Determine header color (custom or default dark)
    const headerBg = headerColor || "#1E293B"; // slate-800
    const borderColor = "#334155"; // slate-700

    return (
      <div className={twMerge("flex flex-col h-full min-h-0 bg-[#0F172A] border-[2px] shadow-[0_0_20px_rgba(0,0,0,0.3)] rounded-xl overflow-hidden", `border-[${borderColor}]`, className)} {...props}>
        {/* Only render header if title or icon exists, or force it for consistency if desired. 
            For now, let's keep it but make it dark. */}
        {(title || icon) && (
          <div className={`bg-[${headerBg}] text-slate-200 px-3 py-2 flex items-center justify-between font-pixel text-lg border-b border-[${borderColor}] shrink-0`}>
            <div className="flex items-center gap-2 text-left font-bold text-[18px]">
              {icon} {title}
            </div>
            <div className="flex gap-1">
              <div className="w-3 h-3 bg-[#EF4444] rounded-full"></div>
              <div className="w-3 h-3 bg-[#F59E0B] rounded-full"></div>
              <div className="w-3 h-3 bg-[#10B981] rounded-full"></div>
            </div>
          </div>
        )}
        <div className="flex-1 min-h-0 relative bg-transparent overflow-hidden text-slate-200">
          {/* Subtle Dark Grid Background */}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none"></div>
          {children}
        </div>
      </div>
    );
  }

  // Game Panel (Leaderboard) - Pastel Yellow/Black Theme
  if (variant === "game-panel") {
    return (
      <div className={twMerge(baseCardClasses, "border-black shadow-[6px_6px_0px_#FDE047]", className)} {...props}>
        {title && (
          <div className="bg-[#FDE047] text-black p-2 border-b-[3px] border-black text-center font-pixel text-2xl tracking-widest relative">
            {/* Decorative squares - Soft Black */}
            <div className="absolute top-1/2 left-3 -translate-y-1/2 w-2 h-2 bg-[#262626]"></div>
            <div className="absolute top-1/2 right-3 -translate-y-1/2 w-2 h-2 bg-[#262626]"></div>
            {title}
          </div>
        )}
        <div className="flex-1 bg-white relative min-h-0 overflow-hidden">
          {children}
        </div>
      </div>
    );
  }

  // Y2K Folder/Browser Style (News)
  if (variant === "folder") {
    return (
      <div className={twMerge(baseCardClasses, "border-[#0EA5E9]", className)} {...props}>
        {/* Browser Title Bar */}
        <div className="bg-[#E0F2FE] text-[#0284C7] px-2 py-1 flex items-center justify-between border-b-[3px] border-[#0EA5E9]">
          <div className="flex items-center gap-2 bg-white px-2 py-0.5 flex-1 mr-2 border border-[#7DD3FC]">
            <span className="font-pixel text-sm">http://news.feed</span>
          </div>
          <div className="w-4 h-4 bg-[#EF4444] text-white flex items-center justify-center text-[10px] font-bold border border-black/10 rounded-sm">×</div>
        </div>

        {/* Content */}
        <div className="flex-1 bg-white p-1 relative overflow-hidden">
          {children}
        </div>
      </div>
    );
  }

  // Glossy Panel (Clean, no header by default)
  if (variant === "glossy") {
    return (
      <div className={twMerge(baseCardClasses, "border-white/60 shadow-lg bg-white/90 backdrop-blur-sm", className)} {...props}>
        {/* Glossy Highlight */}
        <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-white/80 to-transparent opacity-60 pointer-events-none"></div>

        {title && (
          <div className="px-4 py-2 font-pixel text-lg font-bold text-gray-500 border-b border-gray-100 flex items-center gap-2">
            {icon} {title}
          </div>
        )}

        <div className="flex-1 relative z-10">
          {children}
        </div>
      </div>
    );
  }

  // Default "Windows XP" Style
  return (
    <div className={twMerge(baseCardClasses, "border-[#818CF8]", className)} {...props}>
      {/* Title Bar */}
      <div className={`h-10 flex items-center justify-between px-3 select-none bg-[#C7D2FE] border-b-[3px] border-[#818CF8]`}>
        <div className="flex items-center gap-2">
          {icon}
          <span className="font-pixel text-xl text-[#312E81] pt-1">
            {title || "Application"}
          </span>
        </div>
        <div className="flex gap-1">
          <button className="w-5 h-5 bg-[#F472B6] border border-black/20 flex items-center justify-center text-white font-bold text-xs hover:brightness-110 rounded-full">×</button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 bg-white relative">
        {children}
      </div>
    </div>
  );
}
