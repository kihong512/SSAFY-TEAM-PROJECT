import { useUser } from "../context/UserContext"; // Importing an icon for the header action

export function NewsFeed() {
    const { news } = useUser();

    return (
        <aside className="w-full h-full flex flex-col bg-white/95 backdrop-blur-sm border-2 border-[var(--color-border)]/30 rounded-xl overflow-hidden shadow-[0_8px_30px_var(--shadow-primary)]">

            {/* Header / URL Bar Style */}
            <div className="h-12 bg-slate-800 text-white border-b-2 border-white/10 flex items-center justify-center px-4 gap-3 shrink-0">
                <span className="text-[18px] font-mono font-extrabold text-[#f5f5f7]">📰 News Feed</span>
            </div>

            {/* News List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-white/40">
                {news.map((item) => (
                    <div
                        key={item.id}
                        className={`
                            relative overflow-hidden rounded-xl border-4 boarded-white/10 p-4 transition-all hover:translate-x-1 hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] group
                            ${item.isNew
                                ? 'border-[#1f4884] bg-gradient-to-r from-[var(--color-bg-secondary)]/80 to-white/80 hover:border-[#1f4884]'
                                : 'border-[var(--color-border)] bg-white/80 hover:border-[#1f4884]/50'
                            }
                        `}
                    >
                        {/* Left Bar accent */}
                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${item.isNew ? 'bg-[#1f4884] shadow-[0_0_10px_var(--color-primary)]' : 'bg-[var(--color-border-light)] group-hover:bg-[var(--color-primary-light)]/50'}`}></div>

                        {/* Timestamp */}
                        <div className="flex items-center gap-2 mb-1 pl-2">
                            <div className="flex flex-col">
                                <span className={`text-[12px] font-extrabold uppercase tracking-wider ${item.isNew ? 'text-[#1f4884]' : 'text-[#f5f5f7]'}`}>
                                    {item.isNew ? 'Just now' : item.timestamp}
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
