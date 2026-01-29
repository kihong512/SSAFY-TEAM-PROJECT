import { useState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import axiosClient from "../../api/axiosConfig";

interface Notice {
    id: number;
    title: string;
    content: string;
    createdAt: string;
}

export const Marquee = () => {
    const [notices, setNotices] = useState<string[]>([
        "🎮 Welcome to Trade Quest!",
        "🎟️ Check out the new Lottery system!",
    ]);

    useEffect(() => {
        const fetchNotices = async () => {
            try {
                const res = await axiosClient.get('/notices');
                if (res.data && res.data.length > 0) {
                    const noticeTitles = res.data.map((n: Notice) => `📢 ${n.title}`);
                    setNotices(noticeTitles);
                }
            } catch (error) {
                console.error("Failed to fetch notices:", error);
            }
        };

        fetchNotices();

        // Poll every 60 seconds
        const interval = setInterval(fetchNotices, 60000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="h-6 bg-white/80 backdrop-blur-md border-t-2 border-[var(--color-border)]/30 flex items-center overflow-hidden relative shadow-[0_-4px_20px_var(--shadow-light)]">
            {/* Notice Badge */}
            <div className="bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] h-full px-3 flex items-center justify-center shrink-0 z-10 border-r-2 border-[var(--color-border)]/30">
                <AlertCircle size={12} className="text-white animate-pulse" />
                <span className="ml-1.5 font-bold text-[10px] tracking-wider text-white">NOTICE</span>
            </div>

            {/* Scrolling Content */}
            <div className="flex-1 overflow-hidden relative h-full flex items-center bg-gradient-to-r from-[var(--color-bg-secondary)]/30 to-transparent">
                <div className="whitespace-nowrap animate-[marquee_40s_linear_infinite] flex items-center gap-12 text-xs font-semibold text-[var(--color-text-primary)]">
                    {notices.map((item, index) => (
                        <span key={index} className="inline-flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-pulse"></span>
                            {item}
                        </span>
                    ))}
                    {/* Duplicate for seamless loop */}
                    {notices.map((item, index) => (
                        <span key={`dup-${index}`} className="inline-flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-pulse"></span>
                            {item}
                        </span>
                    ))}
                </div>
            </div>

            <style>{`
                @keyframes marquee {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
            `}</style>
        </div>
    );
};
