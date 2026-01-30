import { useUser } from "../context/UserContext";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Newspaper } from "lucide-react";

export function NewsFeed() {
    const { news } = useUser();

    // Helper to analyze news content and return emoji/category
    const analyzeNewsContent = (headline: string) => {
        if (headline.includes("삼성전자") || headline.includes("SK하이닉스")) return { emoji: "💾", category: "반도체" };
        if (headline.includes("현대차") || headline.includes("기아")) return { emoji: "🚗", category: "자동차" };
        if (headline.includes("네이버") || headline.includes("NAVER") || headline.includes("카카오")) return { emoji: "🖥️", category: "IT/플랫폼" };
        if (headline.includes("셀트리온") || headline.includes("삼성바이오")) return { emoji: "💊", category: "바이오" };
        if (headline.includes("두산에너빌리티") || headline.includes("LG에너지솔루션")) return { emoji: "⚡", category: "에너지" };
        if (headline.includes("신한금융") || headline.includes("KB금융") || headline.includes("삼성카드")) return { emoji: "🏦", category: "금융" };
        if (headline.includes("현대건설")) return { emoji: "🏗️", category: "건설" };
        if (headline.includes("LG디스플레이")) return { emoji: "📺", category: "디스플레이" };
        if (headline.includes("엔씨소프트")) return { emoji: "🎮", category: "게임" };
        if (headline.includes("LG화학")) return { emoji: "🧪", category: "화학" };
        if (headline.includes("삼성화재")) return { emoji: "🛡️", category: "보험" };
        if (headline.includes("SK텔레콤")) return { emoji: "📱", category: "통신" };
        if (headline.includes("농심")) return { emoji: "🍜", category: "식음료" };
        if (headline.includes("대한항공")) return { emoji: "✈️", category: "항공" };
        if (headline.includes("삼성중공업")) return { emoji: "🚢", category: "조선" };
        if (headline.includes("한화에어로스페이스")) return { emoji: "💣", category: "방산" };
        if (headline.includes("현대제철")) return { emoji: "⛓️", category: "철강" };
        if (headline.includes("현대일렉트릭")) return { emoji: "🔌", category: "전력" };
        if (headline.includes("금")) return { emoji: "💰", category: "원자재" };

        // Default based on generic keywords
        if (headline.includes("상승") || headline.includes("급등")) return { emoji: "📈", category: "시장" };
        if (headline.includes("하락") || headline.includes("급락")) return { emoji: "📉", category: "시장" };
        if (headline.includes("미국") || headline.includes("나스닥")) return { emoji: "🇺🇸", category: "글로벌" };

        return { emoji: "📰", category: "뉴스" };
    };

    return (
        <aside className="w-full h-full flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-slate-50">

            {/* Header */}
            <div className="h-15 flex items-center justify-center font-bold bg-[#f5f5f5] border-b border-slate-100 px-4 gap-2 shrink-0">
                <Newspaper className="w-4 h-4 text-slate-600" />
                <span className="text-sm text-slate-700">MARKET NEWS</span>
            </div>

            {/* News List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                {news.map((item) => {
                    const { emoji, category } = analyzeNewsContent(item.headline);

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
