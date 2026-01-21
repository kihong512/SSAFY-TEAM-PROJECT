import { MessageCircle, Hash, Trophy, Send } from "lucide-react";
import { STOCK_CHATS } from "../data/mockData";

interface DiscussionBoardProps {
    stockName: string;
    stockId: string;
}

export function DiscussionBoard({ stockName, stockId }: DiscussionBoardProps) {
    const messages = STOCK_CHATS[stockId] || [];

    return (
        <div className="h-full flex flex-col bg-white rounded-xl border-4 border-yellow-400 shadow-[0_8px_0_rgba(250,204,21,0.4)] overflow-hidden relative">
            {/* Header Strip */}
            <div className="bg-yellow-400 p-2 flex items-center justify-between shrink-0 border-b-4 border-yellow-500">
                <div className="flex items-center gap-2 text-yellow-900 font-black font-pixel text-lg tracking-wide">
                    <MessageCircle size={20} className="fill-yellow-900" />
                    <span>COMMUNITY</span>
                </div>
            </div>

            {/* Topic Row */}
            <div className="bg-yellow-50 px-3 py-2 border-b-2 border-yellow-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-1.5 font-bold text-yellow-800 text-sm">
                    <Hash size={14} />
                    <span className="font-pixel">TOPIC:</span>
                    <span className="bg-white px-1.5 py-0.5 rounded border border-yellow-200 shadow-sm">
                        {stockName}
                    </span>
                </div>
                <div className="flex items-center gap-1 bg-green-100 px-1.5 py-0.5 rounded-full border border-green-200">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-[10px] font-bold text-green-700">LIVE</span>
                </div>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3 bg-slate-50">
                {messages.map((msg) => (
                    <div key={msg.id} className="flex flex-col gap-1">
                        <div className="flex items-center gap-2 px-1">
                            {msg.rank && msg.rank <= 3 && (
                                <span className={`
                                    text-[10px] font-black px-1.5 rounded 
                                    ${msg.rank === 1 ? 'bg-yellow-500 text-white' :
                                        msg.rank === 2 ? 'bg-slate-400 text-white' :
                                            'bg-amber-700 text-white'}
                                `}>
                                    #{msg.rank}
                                </span>
                            )}
                            <span className="text-[10px] bg-slate-200 text-slate-600 px-1 rounded font-bold font-pixel">
                                LV.{msg.level}
                            </span>
                            <span className="text-xs font-bold text-slate-700">
                                {msg.nickname}
                            </span>
                            <span className="text-[10px] text-slate-400 ml-auto tabular-nums">
                                {msg.timestamp}
                            </span>
                        </div>

                        <div className={`
                            relative p-2.5 rounded-xl rounded-tl-sm text-sm font-medium border-2 shadow-sm
                            ${msg.rank && msg.rank <= 3
                                ? "bg-yellow-50 border-yellow-200 text-yellow-900"
                                : "bg-white border-slate-200 text-slate-700"}
                        `}>
                            {msg.message}
                        </div>
                    </div>
                ))}
            </div>

            {/* Input Area */}
            <div className="shrink-0 p-3 bg-white border-t-2 border-yellow-200">
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="Say something..."
                        className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-lg px-3 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:bg-white transition-all"
                    />
                    <button className="bg-yellow-400 hover:bg-yellow-300 text-yellow-900 p-2 rounded-lg border-b-4 border-yellow-600 active:border-b-0 active:translate-y-1 transition-all">
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}