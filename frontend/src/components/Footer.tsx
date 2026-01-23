// src/components/Footer.tsx
import { useState } from "react";
import { AlertCircle } from "lucide-react";

export function Footer() {
    const [news] = useState([
        "🚀 Bitcoin breaks new all-time high!",
        "📉 Market update: Tech stocks seeing a correction.",
        "💎 New rare items added to the shop!",
        "🔥 Hot Tip: Check out the new lottery system!",
        "⚡ Server maintenance scheduled for 3 AM UTC.",
        "🏆 Leaderboard updated: New champion crowned!",
    ]);

    return (
        /* pointer-events-none를 상위에서 주고, 실제 바(bar) 부분만 pointer-events-auto를 줍니다. */
        <div className="fixed bottom-0 md:bottom-2 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-[1400px] px-2 md:px-4 pointer-events-none">
            {/* 배경 농도를 높여(bg-black/80) 뒤쪽 콘텐츠와 확실히 구분되게 합니다. */}
            <div className="bg-black/80 backdrop-blur-md border border-white/20 text-white h-9 rounded-full flex items-center overflow-hidden shadow-[0_-4px_20px_rgba(0,0,0,0.4)] pointer-events-auto">
                <div className="bg-[#F72585] h-full px-4 flex items-center justify-center shrink-0 z-10 border-r border-white/10">
                    <AlertCircle size={14} className="text-white animate-pulse" />
                    <span className="ml-2 font-bold text-[10px] md:text-xs tracking-wider">NOTICE</span>
                </div>

                <div className="flex-1 overflow-hidden relative h-full flex items-center">
                    <div className="absolute whitespace-nowrap animate-marquee flex items-center gap-16 text-xs md:text-sm font-medium text-white/90">
                        {news.map((item, index) => (
                            <span key={index} className="inline-flex items-center gap-2">
                                <span className="w-1 h-1 rounded-full bg-[#4ADE80]"></span>
                                {item}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}