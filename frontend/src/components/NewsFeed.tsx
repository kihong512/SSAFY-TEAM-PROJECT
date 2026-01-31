import { useUser } from "../context/UserContext";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Newspaper } from "lucide-react";

export function NewsFeed() {
    const { news } = useUser();

    // Helper to analyze news content and return emoji/category
    // Keyword Mappings Configuration
    // Asset ID Mappings
    const ASSET_ID_MAPPINGS: Record<number, { emoji: string, category: string }> = {
        1: { emoji: "💾", category: "반도체" }, // 삼성전자
        2: { emoji: "💾", category: "반도체" }, // SK하이닉스
        3: { emoji: "🚗", category: "자동차" }, // 현대차
        4: { emoji: "🚗", category: "자동차" }, // 기아
        5: { emoji: "🖥️", category: "IT/플랫폼" }, // 네이버
        6: { emoji: "🖥️", category: "IT/플랫폼" }, // 카카오
        7: { emoji: "💊", category: "바이오" }, // 셀트리온
        8: { emoji: "💊", category: "바이오" }, // 삼성바이오로직스
        9: { emoji: "🏦", category: "금융" }, // 신한지주
        10: { emoji: "🏦", category: "금융" }, // KB금융
        11: { emoji: "⚡", category: "에너지" }, // LG에너지솔루션
        12: { emoji: "⚡", category: "에너지" }, // 두산에너빌리티
        13: { emoji: "🏗️", category: "건설" }, // 현대건설
        14: { emoji: "🚢", category: "조선" }, // 삼성중공업
        15: { emoji: "✈️", category: "항공" }, // 대한항공
        16: { emoji: "📱", category: "통신" }, // SK텔레콤
        17: { emoji: "🎮", category: "게임" }, // 엔씨소프트
        18: { emoji: "🍜", category: "식음료" }, // 농심
        19: { emoji: "💰", category: "원자재" }, // 금
        20: { emoji: "🪙", category: "코인" }, // 비트코인
    };

    const KEYWORD_MAPPINGS = [
        { keywords: ["삼성전자", "SK하이닉스"], emoji: "💾", category: "반도체" },
        { keywords: ["현대차", "기아"], emoji: "🚗", category: "자동차" },
        { keywords: ["네이버", "NAVER", "카카오"], emoji: "🖥️", category: "IT/플랫폼" },
        { keywords: ["셀트리온", "삼성바이오"], emoji: "💊", category: "바이오" },
        { keywords: ["두산에너빌리티", "LG에너지솔루션", "현대일렉트릭", "HD현대일렉트릭"], emoji: "⚡", category: "에너지/전력" },
        { keywords: ["신한금융", "KB금융", "삼성카드"], emoji: "🏦", category: "금융" },
        { keywords: ["현대건설"], emoji: "🏗️", category: "건설" },
        { keywords: ["LG디스플레이"], emoji: "📺", category: "디스플레이" },
        { keywords: ["엔씨소프트"], emoji: "🎮", category: "게임" },
        { keywords: ["LG화학"], emoji: "🧪", category: "화학" },
        { keywords: ["삼성화재"], emoji: "🛡️", category: "보험" },
        { keywords: ["SK텔레콤"], emoji: "📱", category: "통신" },
        { keywords: ["농심"], emoji: "🍜", category: "식음료" },
        { keywords: ["대한항공"], emoji: "✈️", category: "항공" },
        { keywords: ["삼성중공업"], emoji: "🚢", category: "조선" },
        { keywords: ["한화에어로스페이스"], emoji: "💣", category: "방산" },
        { keywords: ["현대제철"], emoji: "⛓️", category: "철강" },
        { keywords: ["금"], emoji: "💰", category: "원자재" },
        { keywords: ["비트코인", "이더리움", "가상화폐"], emoji: "🪙", category: "코인" },

        // Generic defaults
        { keywords: ["상승", "급등"], emoji: "📈", category: "시장" },
        { keywords: ["하락", "급락"], emoji: "📉", category: "시장" },
        { keywords: ["미국", "나스닥", "S&P"], emoji: "🇺🇸", category: "글로벌" },
    ];

    // Helper to analyze news content and return emoji/category
    const analyzeNewsContent = (headline: string, assetId?: number) => {
        // 1. Try Asset ID Mapping first
        if (assetId && ASSET_ID_MAPPINGS[assetId]) {
            return ASSET_ID_MAPPINGS[assetId];
        }

        // 2. Fallback to Keyword Mapping
        const found = KEYWORD_MAPPINGS.find(mapping =>
            mapping.keywords.some(keyword => headline.includes(keyword))
        );

        return found
            ? { emoji: found.emoji, category: found.category }
            : { emoji: "📰", category: "뉴스" };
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
                    const { emoji, category } = analyzeNewsContent(item.headline, item.assetId);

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
