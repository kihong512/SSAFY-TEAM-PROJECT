import { useState, useEffect, useRef, useLayoutEffect } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { MessageCircle, Hash, Trophy, Send } from "lucide-react";
import { STOCK_CHATS, CURRENT_USER, type ChatMessage } from "../data/mockData";
import { cn } from "./ui/utils";

interface DiscussionBoardProps {
    stockName: string;
    stockId: string;
}

export function DiscussionBoard({ stockName, stockId }: DiscussionBoardProps) {
    // 1. Initialize state with a DEEP COPY to ensure it's a fresh mutable array
    // This solves the issue of referencing the readonly mock data directly
    const [messages, setMessages] = useState<ChatMessage[]>(() => {
        const initialData = STOCK_CHATS[stockId] || [];
        return initialData.map(msg => ({ ...msg }));
    });

    const [inputValue, setInputValue] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // 2. Reset and deep copy messages when stockId changes (Navigation handling)
    useEffect(() => {
        const newMessages = STOCK_CHATS[stockId] || [];
        setMessages(newMessages.map(msg => ({ ...msg })));
    }, [stockId]);

    // 3. Auto-scroll to bottom immediately after DOM updates (Mandatory behavior)
    useLayoutEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages.length, stockId]);

    const handleSendMessage = (e?: FormEvent) => {
        e?.preventDefault(); // Stop form submission

        if (!inputValue.trim()) return;

        const newMessage: ChatMessage = {
            id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
            rank: CURRENT_USER.rank,
            level: CURRENT_USER.level,
            nickname: CURRENT_USER.nickname,
            message: inputValue.trim(),
            timestamp: "방금",
        };

        // 4. Append new message immutably to STATE
        setMessages((prev) => [...prev, newMessage]);
        setInputValue("");

        // 5. Keep focus for continuous typing
        // using requestAnimationFrame ensures it runs after any potential re-renders
        requestAnimationFrame(() => {
            inputRef.current?.focus();
        });
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        // 6. Handle IME Composition (Critical for Korean input)
        // This prevents the message from sending while the user is still composing a character
        if (e.nativeEvent.isComposing) return;

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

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

            {/* Chat List (Scrollable) */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3 bg-slate-50 min-h-0">
                {messages.map((msg) => {
                    const isTopRank = msg.rank && msg.rank <= 3;
                    const isUser = msg.nickname === CURRENT_USER.nickname;

                    return (
                        <div key={msg.id} className={cn(
                            "flex flex-col gap-1 w-full",
                            isUser ? "items-end" : "items-start"
                        )}>
                            {/* User Info Line */}
                            <div className="flex items-center gap-2 px-1">
                                {isTopRank && (
                                    <span className={cn(
                                        "text-[10px] font-black px-1.5 rounded",
                                        msg.rank === 1 ? 'bg-yellow-500 text-white' :
                                            msg.rank === 2 ? 'bg-slate-400 text-white' :
                                                'bg-amber-700 text-white'
                                    )}>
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

                            {/* Message Bubble */}
                            <div className={cn(
                                "relative p-2.5 rounded-xl text-sm font-medium border-2 shadow-sm max-w-[90%] break-words",
                                isUser
                                    ? "bg-blue-500 text-white border-blue-600 rounded-tr-sm"
                                    : msg.rank && msg.rank <= 3
                                        ? "bg-yellow-50 border-yellow-200 text-yellow-900 rounded-tl-sm"
                                        : "bg-white border-slate-200 text-slate-700 rounded-tl-sm"
                            )}>
                                {msg.message}
                            </div>
                        </div>
                    );
                })}
                {/* Scroll Anchor */}
                <div ref={messagesEndRef} className="h-px w-full" />
            </div>

            {/* Input Area (Fixed) */}
            <div className="shrink-0 p-3 bg-white border-t-2 border-yellow-200 z-20">
                <form
                    className="flex gap-2"
                    onSubmit={handleSendMessage}
                >
                    <input
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Say something..."
                        className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:bg-white transition-all"
                    />
                    <button
                        type="submit"
                        disabled={!inputValue.trim()}
                        className="bg-yellow-400 hover:bg-yellow-300 text-yellow-900 p-2 rounded-lg border-b-4 border-yellow-600 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </div>
    );
}