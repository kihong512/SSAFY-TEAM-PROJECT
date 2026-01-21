import { useEffect, useState } from "react";
import type { NewsItem } from "../data/mockData";
import { Newspaper, Send, ArrowRight, ArrowLeft, RefreshCw, X } from "lucide-react";

interface NewsFeedProps {
    news: NewsItem[];
}

export function NewsFeed({ news: initialNews }: NewsFeedProps) {
    const [news, setNews] = useState<NewsItem[]>(initialNews);

    // Mock real-time updates
    useEffect(() => {
        const headlines = [
            "BTC breaks critical resistance at $69k",
            "Federal Reserve hints at rate cuts",
            "New AI regulation framework proposed",
            "Tech sector rally continues overnight",
            "Oil prices dip amid global concerns",
            "Flash crash detected in Altcoin sector",
            "Institutional inflows reach record high",
            "Samsung Electronics unveils new chip",
            "KOSPI 200 rebalancing announced",
            "Global supply chain issues ease"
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

    return (
        <div className="h-full flex flex-col bg-sky-50 rounded-xl border-4 border-sky-300 shadow-[0_8px_0_rgba(14,165,233,0.3)] overflow-hidden relative">
            {/* Browser Header */}
            <div className="bg-sky-200 p-2 flex items-center gap-2 border-b-2 border-sky-300 shrink-0">
                <div className="flex gap-1.5 mr-2">
                    <div className="w-3 h-3 rounded-full bg-red-400 border border-red-500"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400 border border-yellow-500"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400 border border-green-500"></div>
                </div>
                <div className="flex-1 bg-white h-7 rounded border-2 border-sky-300 flex items-center px-2">
                    <span className="text-xs font-pixel text-sky-600 truncate">http://news.feed/latest</span>
                </div>
                <RefreshCw size={14} className="text-sky-600" />
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 custom-scrollbar bg-sky-50/50">
                <div className="flex flex-col gap-2.5">
                    {news.map((item, index) => (
                        <div
                            key={item.id}
                            className={`
                                flex gap-3 p-2 bg-white rounded-lg border-2 border-sky-100 
                                hover:border-sky-300 transition-all cursor-pointer shadow-sm
                                ${item.isNew ? 'animate-in slide-in-from-left-2 fade-in duration-500' : ''}
                            `}
                        >
                            <div className="w-10 h-10 shrink-0 bg-yellow-100 rounded-lg flex items-center justify-center border-2 border-yellow-200 text-yellow-600">
                                <Newspaper size={18} />
                            </div>
                            <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                    <span className="text-[10px] font-bold text-sky-500 bg-sky-100 px-1.5 rounded-full whitespace-nowrap">
                                        {item.timestamp}
                                    </span>
                                </div>
                                <h4 className="text-sm font-bold text-slate-700 leading-snug font-rounded line-clamp-2">
                                    {item.headline}
                                </h4>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Advertisement Block */}
            <div className="shrink-0 p-3 bg-white border-t-2 border-sky-200">
                <div className="w-full border-2 border-dashed border-sky-300 bg-sky-50 rounded-lg p-3 flex flex-col items-center justify-center gap-1 group cursor-pointer hover:bg-sky-100 transition-colors">
                    <span className="text-xs font-bold text-sky-400 font-pixel group-hover:tracking-wider transition-all">
                        $$$ ADVERTISEMENT $$$
                    </span>
                    <span className="text-[10px] text-sky-600 text-center leading-tight">
                        Trading Pro 2.0 is now available! <br /> Click to upgrade.
                    </span>
                </div>
            </div>
        </div>
    );
}
