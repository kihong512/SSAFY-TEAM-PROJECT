
import { RetroCard } from "./ui/RetroCard";
import { MessageCircle, Hash } from "lucide-react";
import { STOCK_CHATS } from "../data/mockData";

interface DiscussionBoardProps {
    stockName: string;
    stockId: string;
}

export function DiscussionBoard({ stockName, stockId }: DiscussionBoardProps) {
    const messages = STOCK_CHATS[stockId] || [];

    return (
        <RetroCard variant="game-panel" title="COMMUNITY" icon={<MessageCircle size={16} />} className="border-[#3B82F6] shadow-[6px_6px_0px_#60A5FA]">

            <div className="flex flex-col h-full bg-white relative">

                {/* Stock Label Subtitle */}
                <div className="bg-[#EFF6FF] border-b-2 border-[#BFDBFE] px-3 py-2 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                        <div className="bg-[#3B82F6] p-1 rounded-md">
                            <Hash size={12} className="text-white" />
                        </div>
                        <span className="font-pixel text-xs text-[#3B82F6] uppercase">TOPIC:</span>
                        <span className="font-bold text-sm text-[#1E3A8A] font-pixel">{stockName}</span>
                    </div>
                    <div className="flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse"></div>
                        <span className="text-[10px] text-[#64748B] font-pixel">LIVE</span>
                    </div>
                </div>

                {/* Chat Content */}
                <div className="flex-1 overflow-y-auto p-3 custom-scrollbar bg-white flex flex-col gap-3 min-h-0">
                    {messages.map((msg) => (
                        <div key={msg.id} className="flex flex-col gap-1 animate-in slide-in-from-bottom-2 fade-in duration-300">
                            <div className="flex items-center gap-2">
                                {msg.rank && msg.rank <= 3 && (
                                    <span className={`
                                 px-1.5 py-0.5 text-[10px] font-pixel text-white rounded-sm
                                 ${msg.rank === 1 ? 'bg-[#F59E0B]' : msg.rank === 2 ? 'bg-[#94A3B8]' : 'bg-[#B45309]'}
                             `}>
                                        #{msg.rank}
                                    </span>
                                )}
                                <span className="text-[10px] font-mono text-[#64748B] bg-[#F1F5F9] px-1 rounded">LV.{msg.level}</span>
                                <span className="text-xs font-bold text-[#334155]">{msg.nickname}</span>
                                <span className="text-[10px] text-[#94A3B8] ml-auto">{msg.timestamp}</span>
                            </div>

                            {/* Speech Bubble */}
                            <div className={`
                        relative px-3 py-2 text-sm font-medium border-2 rounded-lg
                        ${msg.rank && msg.rank <= 3
                                    ? "bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]"
                                    : "bg-[#F8FAFC] border-[#E2E8F0] text-[#1E293B]"
                                }
                     `}>
                                {/* Pixel Tip */}
                                <div className={`
                            absolute -top-[5px] left-4 w-2 h-2 border-t-2 border-l-2 rotate-45 bg-inherit
                            ${msg.rank && msg.rank <= 3 ? "border-[#FCD34D]" : "border-[#E2E8F0]"}
                        `}></div>
                                {msg.message}
                            </div>
                        </div>
                    ))}

                    {/* Dummy spacer for scrolling to bottom if needed */}
                    <div className="h-1"></div>
                </div>

                {/* Input Area */}
                <div className="p-2 border-t-2 border-[#E2E8F0] bg-[#F8FAFC] shrink-0">
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Join the discussion..."
                            className="flex-1 px-3 py-2 bg-white border-2 border-[#CBD5E1] focus:border-[#60A5FA] focus:outline-none rounded-md font-pixel text-sm transition-all focus:shadow-[0_0_0_2px_rgba(96,165,250,0.2)]"
                        />
                        <button className="px-4 bg-[#3B82F6] hover:bg-[#2563EB] text-white border-b-4 border-[#1D4ED8] active:border-b-0 active:translate-y-1 active:mt-1 font-pixel shadow-md transition-all rounded-md flex items-center gap-1">
                            SEND
                        </button>
                    </div>
                </div>
            </div>
        </RetroCard>
    );
}