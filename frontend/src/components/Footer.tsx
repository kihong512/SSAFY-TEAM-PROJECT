import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";

export function Footer() {
    const [news, setNews] = useState([
        "🚀 Bitcoin breaks new all-time high!",
        "📉 Market update: Tech stocks seeing a correction.",
        "💎 New rare items added to the shop!",
        "🔥 Hot Tip: Check out the new lottery system!",
        "⚡ Server maintenance scheduled for 3 AM UTC.",
        "🏆 Leaderboard updated: New champion crowned!",
    ]);

    // In a real app, we might fetch this
    // useEffect(() => { ... }, []);

    return (
        <div className="fixed bottom-0 md:bottom-2 left-1/2 -translate-x-1/2 z-[100] w-full max-w-[1400px] px-2 md:px-4 pointer-events-none">
            {/* The footer itself - Glassmorphism style, thin */}
            <div className="bg-black/60 backdrop-blur-md border border-white/10 text-white h-8 rounded-full flex items-center overflow-hidden shadow-lg pointer-events-auto">
                <div className="bg-[#F72585] h-full px-3 flex items-center justify-center shrink-0 z-10">
                    <AlertCircle size={14} className="text-white animate-pulse" />
                    <span className="ml-1 font-bold text-[10px] md:text-xs tracking-wider">NOTICE</span>
                </div>

                {/* Marquee Container */}
                <div className="flex-1 overflow-hidden relative h-full flex items-center">
                    <div className="absolute whitespace-nowrap animate-marquee flex items-center gap-16 text-xs md:text-sm font-medium text-white/90">
                        {news.map((item, index) => (
                            <span key={index} className="inline-flex items-center gap-2">
                                <span className="w-1 h-1 rounded-full bg-[#4ADE80]"></span>
                                {item}
                            </span>
                        ))}
                        {/* Duplicate for seamless loop */}
                        {news.map((item, index) => (
                            <span key={`dup-${index}`} className="inline-flex items-center gap-2">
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
