import { useState, useEffect, useRef, useLayoutEffect } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { MessageCircle, Hash, Send } from "lucide-react";
import type { ChatMessage } from "../types";
import { useUser } from "../context/UserContext";
import { fetchChatHistory } from "../api/chatApi";
import { cn } from "./ui/utils";

interface DiscussionBoardProps {
    stockName: string;
    stockId: string;
}

export function DiscussionBoard({ stockName, stockId }: DiscussionBoardProps) {
    const { user, stompClient } = useUser();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Initial Load & Subscribe
    useEffect(() => {
        // Load History
        const loadHistory = async () => {
            const history = await fetchChatHistory(stockId);
            setMessages(history);
        };
        loadHistory();

        if (!stompClient || !stockId) return;

        // Subscribe
        const subscription = stompClient.subscribe(`/topic/chat/${stockId}`, (message) => {
            try {
                const body = JSON.parse(message.body);
                const incominMsg: ChatMessage = {
                    id: `msg-${Date.now()}-${Math.random()}`,
                    sender: body.sender,
                    content: body.content,
                    timestamp: new Date(body.timestamp).toLocaleTimeString(),
                    assetId: Number(stockId),
                    rank: 0,
                    level: 1
                };
                setMessages(prev => [...prev, incominMsg]);
            } catch (e) {
                console.error("Chat parse error", e);
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, [stockId, stompClient]);

    // Auto-scroll
    useLayoutEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages.length, stockId]);

    const handleSendMessage = (e?: FormEvent) => {
        e?.preventDefault();
        if (!inputValue.trim() || !user || !stompClient) return;

        try {
            const payload = {
                assetId: Number(stockId),
                content: inputValue.trim(),
                nickname: user.nickname
            };
            stompClient.publish({
                destination: '/app/chat/send',
                body: JSON.stringify(payload)
            });

            // Backend echoes the message back via topic, so we don't need to optimistically append it 
            // UNLESS we want instant feedback. Let's rely on echo for now to ensure consistency.
            // But usually optimistic UI is better.
            // Let's rely on echo.

            setInputValue("");
            requestAnimationFrame(() => {
                inputRef.current?.focus();
            });
        } catch (e) {
            console.error("Failed to send message", e);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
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
                {stompClient && (
                    <div className="flex items-center gap-1 bg-green-100 px-1.5 py-0.5 rounded-full border border-green-200">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                        <span className="text-[10px] font-bold text-green-700">LIVE</span>
                    </div>
                )}
            </div>

            {/* Chat List (Scrollable) */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-3 bg-slate-50 min-h-0">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2 opacity-60">
                        <p className="font-pixel text-xs">Waiting for messages...</p>
                    </div>
                )}
                {messages.map((msg) => {
                    const isTopRank = msg.rank && msg.rank <= 3;
                    const isUser = msg.sender === user.nickname;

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
                                {msg.level && (
                                    <span className="text-[10px] bg-slate-200 text-slate-600 px-1 rounded font-bold font-pixel">
                                        LV.{msg.level}
                                    </span>
                                )}
                                <span className="text-xs font-bold text-slate-700">
                                    {msg.sender}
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
                                {msg.content}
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
                        placeholder={user.nickname ? `Msg as ${user.nickname}...` : "Login to chat"}
                        disabled={!user.nickname}
                        className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:border-yellow-400 focus:bg-white transition-all disabled:opacity-50"
                    />
                    <button
                        type="submit"
                        disabled={!inputValue.trim() || !user.nickname}
                        className="bg-yellow-400 hover:bg-yellow-300 text-yellow-900 p-2 rounded-lg border-b-4 border-yellow-600 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </div>
    );
}