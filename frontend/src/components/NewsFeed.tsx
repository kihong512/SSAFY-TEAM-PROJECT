import { useUser } from "../context/UserContext";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Newspaper } from "lucide-react";

export function NewsFeed() {
    const { news } = useUser();

    return (
        <aside className="w-full h-full flex flex-col border-4 border-[#1d293d] rounded-xl overflow-hidden">

            {/* Header / URL Bar Style */}
            <div className="h-12 justify-center font-extrabold bg-[#1d293d] text-white border-b-2 flex items-center px-4 gap-2 shrink-0">
                <Newspaper className="w-5 h-5 text-[#f5f5f7]" />
                <span className="text-[18px] font-mono text-[#f5f5f7]">News Feed</span>
            </div>

            {/* News List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-white/40">
                {news.map((item) => (
                    <div
                        key={item.id}
                        className={`
                            relative overflow-hidden rounded-xl border-4 border-white/10 p-4 transition-all hover:translate-x-1 hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] group
                            ${item.isNew
                                ? 'border-[#1f4884] bg-gradient-to-r from-[var(--color-bg-secondary)]/80 to-white/80 hover:border-[#204884]'
                                : 'border-[var(--color-border)] bg-white/80 hover:border-[#204884]/30'
                            }
                        `}
                    >
                        {/* Left Bar accent */}
                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${item.isNew ? 'bg-[#1f4884] shadow-[0_0_10px_var(--color-primary)]' : 'bg-[var(--color-border-light)] group-hover:bg-[var(--color-primary-light)]/50'}`}></div>

                        <div className="flex items-center justify-end gap-2 mb-1 pr-1">
                            <div className="flex flex-col">
                                <span className={`text-[10px] font-bold tracking-wider ${item.isNew ? 'text-[#1f4884]' : 'text-[#f5f5f7]'}`}>
                                    {(() => {
                                        try {
                                            if (item.timestamp === "Just now" || item.timestamp === "방금 전") {
                                                if (item.receivedAt) {
                                                    return formatDistanceToNow(item.receivedAt, { addSuffix: true, locale: ko });
                                                }
                                                return "방금 전";
                                            }

                                            // Prefer receivedAt if available for "New" items essentially
                                            const targetTime = item.receivedAt || new Date(item.timestamp).getTime();

                                            return isNaN(targetTime)
                                                ? item.timestamp
                                                : formatDistanceToNow(targetTime, { addSuffix: true, locale: ko });
                                        } catch (e) {
                                            return item.timestamp;
                                        }
                                    })()}
                                </span>
                            </div>
                        </div>
                        {/* Content */}
                        <div className="pl-1">
                            <h4 className="text-[12px] font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-text-primary)]">
                                {item.headline}
                            </h4>
                        </div>
                    </div>
                ))}
            </div>
        </aside>
    );
}
