import { useEffect, useState } from "react";
import type { NewsItem } from "../data/mockData";
import { RetroCard } from "./ui/RetroCard";
import { Newspaper, Megaphone } from "lucide-react";

interface NewsFeedProps {
    news: NewsItem[];
}

export function NewsFeed({ news: initialNews }: NewsFeedProps) {
    const [news, setNews] = useState<NewsItem[]>(initialNews);

    // Mock real-time updates: Latest-first logic
    useEffect(() => {
        const headlines = [
            "BTC breaks critical resistance at $69k",
            "Federal Reserve hints at rate cuts",
            "New AI regulation framework proposed",
            "Tech sector rally continues overnight",
            "Oil prices dip amid global concerns",
            "Flash crash detected in Altcoin sector",
            "Institutional inflows reach record high"
        ];

        const interval = setInterval(() => {
            const randomHeadline = headlines[Math.floor(Math.random() * headlines.length)];
            const newItem: NewsItem = {
                id: Date.now().toString(),
                headline: randomHeadline,
                timestamp: "Just now",
                isNew: true
            };

            setNews(prev => [newItem, ...prev].slice(0, 50));
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    // Micro-interaction styles (Inline to avoid external css dependencies as requested)
    const animStyles = `
      @keyframes float-in {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes drift {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-3px); }
      }
      .animate-float-in { animation: float-in 0.5s ease-out forwards; }
      .animate-drift { animation: drift 4s ease-in-out infinite; }
    `;

    return (
        <RetroCard variant="folder" className="h-full flex flex-col overflow-hidden">
            <style>{animStyles}</style>

            {/* Flex Container for Vertical Layout */}
            <div className="flex flex-col h-full">
                {/* Toolbar (Fixed at Top) */}
                <div className="bg-[#E0F2FE] border-b-2 border-[#7DD3FC] p-2 flex gap-2 shrink-0 z-10 relative">
                    <button className="bg-white border border-[#38BDF8] px-2 text-xs font-pixel text-[#0284C7] shadow-sm active:translate-y-[1px] rounded-none">BACK</button>
                    <button className="bg-white border border-[#38BDF8] px-2 text-xs font-pixel text-[#0284C7] shadow-sm active:translate-y-[1px] rounded-none">FWD</button>
                    <div className="flex-1 bg-white border border-[#38BDF8] h-5 rounded-none"></div>
                </div>

                {/* Main Content Area - Split Layout */}
                <div className="flex-1 flex flex-col overflow-hidden bg-white relative">

                    {/* Scrollable News Feed (Top Section) */}
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar relative z-0">
                        <h2 className="font-pixel text-2xl text-[#0284C7] mb-4 border-b-2 border-dashed border-[#38BDF8] pb-1 flex items-center gap-2 sticky top-0 bg-white z-10 pt-3 px-3">
                            <span className="animate-bounce">📣</span> NEWS_FEED.html
                        </h2>

                        <div className="flex flex-col gap-3 pb-4 px-3">
                            {news.map((item, index) => (
                                <div
                                    key={item.id}
                                    className={`group flex items-start gap-3 p-2 hover:bg-[#F0F9FF] border border-transparent hover:border-[#38BDF8] cursor-pointer transition-colors rounded-none animate-float-in ${index % 2 === 0 ? 'animate-drift' : ''}`}
                                    style={{
                                        animationDelay: `${Math.min(index * 0.1, 1)}s`,
                                        animationDuration: index % 2 === 0 ? '5s' : '0s'
                                    }}
                                >
                                    <div className="w-8 h-8 shrink-0 bg-[#FDE047] border-2 border-black flex items-center justify-center shadow-[2px_2px_0px_#000] rounded-none aspect-square">
                                        {item.isNew ? <Megaphone size={16} /> : <Newspaper size={16} />}
                                    </div>

                                    <div className="flex flex-col min-w-0">
                                        <span className="font-pixel text-xs text-[#DB2777] bg-[#FCE7F3] w-fit px-1 mb-0.5 border border-[#F9A8D4] rounded-none">
                                            {item.timestamp}
                                        </span>
                                        <span className="font-rounded font-bold text-[#0369A1] text-sm leading-tight group-hover:underline decoration-2 underline-offset-2 break-keep">
                                            {item.headline}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Fixed Ad Banner (Bottom Section) */}
                    <div className="shrink-0 p-3 bg-white border-t-2 border-[#7DD3FC] z-20 relative shadow-[0_-5px_15px_rgba(0,0,0,0.05)]">
                        <div className="bg-[#E0F2FE] border-2 border-[#7DD3FC] border-dashed p-4 text-center rounded-none relative overflow-hidden group">
                            {/* Micro-interaction: Shine effect on hover */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 pointer-events-none" />

                            <span className="font-pixel text-lg text-[#0284C7] animate-pulse block">
                                $$$ ADVERTISEMENT $$$
                            </span>
                        </div>
                    </div>

                </div>
            </div>
        </RetroCard>
    );
}
