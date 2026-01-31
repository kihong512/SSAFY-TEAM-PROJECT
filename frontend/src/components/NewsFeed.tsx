import { useUser } from "../context/UserContext";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Newspaper } from "lucide-react";

export function NewsFeed() {
    const { news } = useUser();

    // Helper to analyze news content and return emoji/category
    // Keyword Mappings Configuration
    // Asset ID Mappings (Deprecated - will be removed)
    // Shifted to Backend Data
    const SECTOR_EMOJIS: Record<string, string> = {
        "반도체": "💾",
        "반도체·전자": "💾",
        "자동차": "🚗",
        "차량": "🚗",
        "차": "🚗",
        "IT/플랫폼": "🖥️",
        "IT·플랫폼": "🖥️",
        "바이오": "💊",
        "에너지": "⚡",
        "전기·에너지": "🔌",
        "에너지·플랜트": "🏭",
        "에너지/전력": "⚡",
        "금융": "🏦",
        "건설": "🏗️",
        "디스플레이": "📺",
        "게임": "🎮",
        "화학": "🧪",
        "보험": "🛡️",
        "통신": "📱",
        "식품": "🍜",
        "식음료": "🍜",
        "항공": "✈️",
        "조선": "🚢",
        "방산": "💣",
        "방산·항공우주": "🚀",
        "철강": "⛓️",
        "제철": "⛓️",
        "원자재": "💰",
        "코인": "🪙",
        "시장": "📈",
        "글로벌": "🇺🇸",
    };

    const getRefinedCategory = (item: any) => {
        let category = item.sector;

        // If no sector from backend, try to find matching keyword in headline
        if (!category) {
            const headline = (item.headline || "").toLowerCase();
            const matchedSector = Object.keys(SECTOR_EMOJIS).find(sector =>
                headline.includes(sector) || headline.includes(sector.replace('/', ''))
            );

            if (matchedSector) {
                category = matchedSector;
            } else {
                category = "뉴스";
            }
        }

        // Emoji lookup
        const emoji = SECTOR_EMOJIS[category] || "📰";
        return { emoji, category };
    };



    return (
        <aside className="w-full h-full flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-slate-50">

            {/* Header */}
            <div className="h-12 flex items-center justify-center font-bold bg-[#f5f5f5] border-b border-slate-100 px-4 gap-2 shrink-0">
                <Newspaper className="w-8 h-8 text-slate-600" />
                <span className="text-lg text-slate-700">뉴스</span>
            </div>

            {/* News List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                {news.map((item) => {
                    const { emoji, category } = getRefinedCategory(item);

                    return (
                        <div
                            key={item.id}
                            className="group flex flex-col gap-2 rounded-xl bg-white p-3 shadow-sm border border-slate-100 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer relative overflow-hidden"
                        >
                            {/* Top Row: Category Badge & Time */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5 bg-blue-50 px-2 py-0.5 rounded-md">
                                    <span className="text-sm">{emoji}</span>
                                    <span className="text-[10px] font-bold text-blue-700 tracking-tight">{category}</span>
                                </div>

                                <span className="text-[10px] text-slate-400 font-medium">
                                    {(() => {
                                        try {
                                            const targetTime = item.receivedAt || new Date(item.timestamp).getTime();
                                            if (item.timestamp === "Just now" || isNaN(targetTime)) return "방금 전";
                                            return formatDistanceToNow(targetTime, { addSuffix: true, locale: ko });
                                        } catch {
                                            return item.timestamp;
                                        }
                                    })()}
                                </span>
                            </div>

                            {/* Headline (Main) */}
                            <h2 className="text-[13px] font-bold text-slate-800 leading-snug group-hover:text-blue-600 transition-colors break-keep">
                                {item.headline}
                            </h2>

                            {/* New Indicator (Subtle overlay or dot) */}
                            {item.isNew && (
                                <div className="absolute top-3 right-2 w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></div>
                            )}
                        </div>
                    );
                })}
            </div>
        </aside>
    );
}
