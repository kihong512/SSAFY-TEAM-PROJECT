// src/components/Footer.tsx
import { useState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import axiosClient from "../api/axiosConfig";

interface Notice {
    id: number;
    title: string;
    content: string;
    createdAt: string;
}

export function Footer() {
    const [news, setNews] = useState<string[]>([
        "� Welcome to S14P11B203 Exchange!",
        "� Check out our new Lottery system!",
    ]);

    useEffect(() => {
        const fetchNotices = async () => {
            try {
                const res = await axiosClient.get('/notices');
                if (res.data && res.data.length > 0) {
                    // Extract content from notices (user requested content only)
                    const noticeContents = res.data.map((n: Notice) => `📢 ${n.content}`);
                    setNews(noticeContents);
                }
            } catch (error) {
                console.error("Failed to fetch notices for footer:", error);
            }
        };

        fetchNotices();

        // Optional: Poll every 60 seconds
        const interval = setInterval(fetchNotices, 60000);
        return () => clearInterval(interval);
    }, []);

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
                    <div className="flex-1 overflow-hidden relative h-full flex items-center">
                        {/* First rolling container */}
                        <div className="animate-marquee-rolling shrink-0 flex items-center gap-16 min-w-full justify-around text-xs md:text-sm font-medium text-white/90 px-8">
                            {news.map((item, index) => (
                                <span key={`a-${index}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                                    <span className="w-1 h-1 rounded-full bg-[#4ADE80]"></span>
                                    {item}
                                </span>
                            ))}
                        </div>

                        {/* Second rolling container (Duplicate) */}
                        <div className="animate-marquee-rolling shrink-0 flex items-center gap-16 min-w-full justify-around text-xs md:text-sm font-medium text-white/90 px-8">
                            {news.map((item, index) => (
                                <span key={`b-${index}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                                    <span className="w-1 h-1 rounded-full bg-[#4ADE80]"></span>
                                    {item}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}