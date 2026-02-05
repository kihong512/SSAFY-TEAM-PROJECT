import { useMarket } from "../context/MarketContext";
import { useUser } from "../context/UserContext";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Info, Newspaper } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { useNavigate } from "react-router-dom";


export function NewsFeed() {
    const { news } = useUser();
    const { stocks } = useMarket();
    const navigate = useNavigate();

    // Map Stock Name -> Sector (Manual Mapping based on known stock list)
    const STOCK_SECTOR_MAP: Record<string, string> = {
        "삼성전자": "반도체",
        "SK하이닉스": "반도체",
        "DB하이텍": "반도체",
        "현대차": "자동차",
        "기아": "자동차",
        "현대모비스": "자동차",
        "네이버": "IT/플랫폼",
        "NAVER": "IT/플랫폼",
        "카카오": "IT/플랫폼",
        "셀트리온": "바이오",
        "삼성바이오로직스": "바이오",
        "SK바이오사이언스": "바이오",
        "두산에너빌리티": "에너지",
        "한국전력": "에너지",
        "신한지주": "금융",
        "KB금융": "금융",
        "우리금융지주": "금융",
        "현대건설": "건설",
        "GS건설": "건설",
        "대우건설": "건설",
        "LG디스플레이": "디스플레이",
        "엔씨소프트": "게임",
        "크래프톤": "게임",
        "넷마블": "게임",
        "LG화학": "화학",
        "롯데케미칼": "화학",
        "삼성화재": "보험",
        "현대해상": "보험",
        "SK텔레콤": "통신",
        "KT": "통신",
        "LG유플러스": "통신",
        "농심": "식품",
        "오뚜기": "식품",
        "대한항공": "항공",
        "아시아나항공": "항공",
        "삼성중공업": "조선",
        "HD한국조선해양": "조선",
        "한화에어로스페이스": "방산",
        "KAI": "방산",
        "LIG넥스원": "방산",
        "현대제철": "철강",
        "POSCO홀딩스": "철강",
        "삼성카드": "금융",
        "HD현대일렉트릭": "전기·에너지",
        "현대일렉트릭": "전기·에너지",
        "현대자동차": "자동차",
        "포스코": "철강",
        "현대重": "조선",
        "두산중공업": "에너지",
        "한전": "에너지",
    };

    // Helper to analyze news content and return emoji/category
    // Keyword Mappings Configuration
    const SECTOR_EMOJIS: Record<string, string> = {
        "반도체": "💾",
        "반도체·전자": "💾",
        "자동차": "🚗",
        "차량": "🚗",
        "차": "🚗",
        "IT/플랫폼": "🖥️",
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
        "뉴스": "📰",
    };

    const getRefinedCategory = (item: any) => {
        let category = item.sector;

        // 1. Try to Map via AssetId -> Stock Name -> Sector
        if (item.assetId) {
            const foundStock = stocks.find(s => s.id === item.assetId.toString());
            if (foundStock) {
                // Remove generic terms for better matching if needed, or exact match
                // Try exact match first
                const mappedSector = STOCK_SECTOR_MAP[foundStock.name];
                if (mappedSector) {
                    category = mappedSector;
                } else {
                    // Fuzzy match from map keys
                    const matchedKey = Object.keys(STOCK_SECTOR_MAP).find(key => foundStock.name.includes(key));
                    if (matchedKey) {
                        category = STOCK_SECTOR_MAP[matchedKey];
                    }
                }
            }
        }

        // 2. If no sector resolved yet, try to find Stock Name in Headline
        if (!category) {
            const headline = (item.headline || "").toLowerCase();

            // Check if any known stock name exists in the headline
            const matchedStock = Object.keys(STOCK_SECTOR_MAP).find(stockName =>
                headline.includes(stockName.toLowerCase())
            );

            if (matchedStock) {
                category = STOCK_SECTOR_MAP[matchedStock];
            } else {
                // 3. Fallback to generic Sector Keywords
                const matchedSector = Object.keys(SECTOR_EMOJIS).find(sector =>
                    headline.includes(sector) || headline.includes(sector.replace('/', ''))
                );

                if (matchedSector) {
                    category = matchedSector;
                } else {
                    category = "뉴스";
                }
            }
        }

        // Emoji lookup
        const emoji = SECTOR_EMOJIS[category] || "📰";
        return { emoji, category };
    };

    // Handle news item click
    const handleNewsClick = (item: any) => {
        if (item.assetId) {
            navigate(`/stock/${item.assetId}`);
        }
    };


    return (
        <aside className="w-full h-full flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-slate-50">

            {/* Header */}
            <div className="h-12 flex items-center justify-center font-bold bg-[#f5f5f5] border-b border-slate-100 px-4 gap-2 shrink-0">
                <span className="text-3xl pb-1">📻</span>
                <span className="text-xl text-slate-700 pt-1.5 tracking-wider">뉴스</span>
                <Tooltip delayDuration={0}>
                    <TooltipTrigger asChild>
                        <Info size={16} className="text-slate-400 cursor-help mt-1.5 hover:text-slate-600 transition-colors" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
                        <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2">
                            <Newspaper className="text-blue-400" size={16} />
                            <h3 className="font-bold text-xs text-blue-200 tracking-wider">뉴스 피드</h3>
                        </div>
                        <div className="text-[10px] text-slate-300 space-y-2 font-medium mb-3 leading-relaxed opacity-90">
                            섹터/종목별 과거 주요 경제 뉴스입니다.
                        </div>
                        <div className="text-[10px] text-slate-300 space-y-2 font-medium">
                            <p className="flex justify-between gap-4"><span>자동 분류:</span> <span className="text-blue-400 font-bold">섹터/종목 매핑</span></p>
                            <p className="flex justify-between gap-4"><span>업데이트:</span> <span className="text-green-400 font-bold">게임 서버 시간 기준</span></p>
                            <p className="flex justify-between gap-4"><span>클릭:</span> <span className="text-amber-400 font-bold">종목 상세페이지 이동</span></p>
                        </div>
                    </TooltipContent>
                </Tooltip>
            </div>

            {/* News List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                {news.map((item) => {
                    const { emoji, category } = getRefinedCategory(item);
                    const hasAssetId = !!item.assetId;

                    return (
                        <div
                            key={item.id}
                            onClick={() => handleNewsClick(item)}
                            className={`group flex flex-col gap-2 rounded-xl bg-white p-3 shadow-sm border border-slate-100 hover:shadow-md hover:border-blue-200 transition-all relative overflow-hidden ${hasAssetId ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'}`}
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
                            <h2 className={`text-[13px] font-bold text-slate-800 leading-snug transition-colors break-keep ${hasAssetId ? 'group-hover:text-blue-600' : ''}`}>
                                {item.headline}
                            </h2>


                        </div>
                    );
                })}
            </div>
        </aside>
    );
}
