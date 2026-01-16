import type { NewsItem } from "../data/mockData";
import { RetroCard } from "./ui/RetroCard";
import { Newspaper, Megaphone } from "lucide-react";

interface NewsFeedProps {
    news: NewsItem[];
}

export function NewsFeed({ news }: NewsFeedProps) {
    return (
        <RetroCard variant="folder" className="h-full">
            {/* Toolbar simulation (Sharp) */}
            <div className="bg-[#E0F2FE] border-b-2 border-[#7DD3FC] p-2 flex gap-2">
                <button className="bg-white border border-[#38BDF8] px-2 text-xs font-pixel text-[#0284C7] shadow-sm active:translate-y-[1px] rounded-none">BACK</button>
                <button className="bg-white border border-[#38BDF8] px-2 text-xs font-pixel text-[#0284C7] shadow-sm active:translate-y-[1px] rounded-none">FWD</button>
                <div className="flex-1 bg-white border border-[#38BDF8] h-5 rounded-none"></div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 custom-scrollbar bg-white">
                <h2 className="font-pixel text-2xl text-[#0284C7] mb-4 border-b-2 border-dashed border-[#38BDF8] pb-1 flex items-center gap-2">
                    <span className="animate-bounce">📣</span> NEWS_FEED.html
                </h2>

                <div className="flex flex-col gap-3">
                    {news.map((item) => (
                        <div key={item.id} className="group flex items-start gap-3 p-2 hover:bg-[#F0F9FF] border border-transparent hover:border-[#38BDF8] cursor-pointer transition-colors rounded-none">
                            <div className="w-8 h-8 shrink-0 bg-[#FDE047] border-2 border-black flex items-center justify-center shadow-[2px_2px_0px_#000] rounded-none">
                                {item.isNew ? <Megaphone size={16} /> : <Newspaper size={16} />}
                            </div>

                            <div className="flex flex-col">
                                <span className="font-pixel text-xs text-[#DB2777] bg-[#FCE7F3] w-fit px-1 mb-0.5 border border-[#F9A8D4] rounded-none">
                                    {item.timestamp}
                                </span>
                                <span className="font-rounded font-bold text-[#0369A1] text-sm leading-tight group-hover:underline decoration-2 underline-offset-2">
                                    {item.headline}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Ad Banner Simulation (Sharp) */}
                <div className="mt-6 bg-[#E0F2FE] border-2 border-[#7DD3FC] border-dashed p-4 text-center rounded-none">
                    <span className="font-pixel text-lg text-[#0284C7] animate-pulse">
                        $$$ ADVERTISEMENT $$$
                    </span>
                </div>
            </div>
        </RetroCard>
    );
}
