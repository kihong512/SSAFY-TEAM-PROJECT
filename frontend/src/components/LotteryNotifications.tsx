import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

export interface LotteryNotification {
    id: string;
    ticketId: number;
    userNumbers: number[];
    winningNumbers: number[];
    rank: number;
    prizeAmount: number;
    purchasedAt: string;
}

interface LotteryNotificationsProps {
    notifications: LotteryNotification[];
    onRemove: (id: string) => void;
}

export function LotteryNotifications({ notifications, onRemove }: LotteryNotificationsProps) {
    const navigate = useNavigate();

    const handleNotificationClick = () => {
        navigate("/mypage", { state: { activeTab: "lottery" } });
    };

    return (
        <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-3 max-w-md pointer-events-none">
            <AnimatePresence>
                {notifications.map((notification) => {
                    const isWinner = notification.rank > 0;

                    return (
                        <motion.div
                            key={notification.id}
                            initial={{ x: 400, opacity: 0, scale: 0.8 }}
                            animate={{ x: 0, opacity: 1, scale: 1 }}
                            exit={{ x: 400, opacity: 0, scale: 0.8 }}
                            transition={{
                                type: "spring",
                                stiffness: 300,
                                damping: 25,
                            }}
                            className="pointer-events-auto"
                        >
                            <div
                                onClick={handleNotificationClick}
                                className={`
                                    relative overflow-hidden rounded-xl shadow-2xl cursor-pointer
                                    transition-all duration-300 hover:scale-105 hover:shadow-3xl
                                    ${isWinner
                                        ? "bg-gradient-to-br from-amber-400 via-orange-400 to-amber-500 border-2 border-amber-500"
                                        : "bg-gradient-to-br from-slate-100 to-slate-200 border-2 border-slate-300"
                                    }
                                `}
                            >
                                {/* Shine Effect for Winners */}
                                {isWinner && (
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shine"></div>
                                )}

                                <div className="relative p-5">
                                    {/* Header */}
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            {isWinner ? (
                                                <>
                                                    <Sparkles size={24} className="text-white animate-pulse" />
                                                    <span className="text-base font-bold text-white uppercase tracking-wide">
                                                        {notification.rank}등 당첨!
                                                    </span>
                                                </>
                                            ) : (
                                                <>
                                                    <span className="text-2xl">🎫</span>
                                                    <span className="text-base font-bold text-slate-600 uppercase tracking-wide">
                                                        낙첨
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onRemove(notification.id);
                                            }}
                                            className={`
                                                p-1.5 rounded-full transition-colors
                                                ${isWinner ? "hover:bg-white/20 text-white" : "hover:bg-slate-300 text-slate-500"}
                                            `}
                                        >
                                            <X size={18} />
                                        </button>
                                    </div>

                                    {/* Prize Amount (Winners Only) */}
                                    {isWinner && (
                                        <div className="mb-3">
                                            <span className="text-3xl font-black text-white drop-shadow-md">
                                                ₩{notification.prizeAmount.toLocaleString()}
                                            </span>
                                        </div>
                                    )}

                                    {/* Numbers */}
                                    <div className="flex gap-2">
                                        {notification.userNumbers.map((num, idx) => (
                                            <div
                                                key={idx}
                                                className={`
                                                    w-10 h-10 flex items-center justify-center rounded-full text-sm font-bold shadow-md
                                                    ${isWinner
                                                        ? notification.winningNumbers.includes(num)
                                                            ? "bg-white text-amber-600 ring-2 ring-white/50"
                                                            : "bg-amber-600/50 text-white"
                                                        : notification.winningNumbers.includes(num)
                                                            ? "bg-slate-400 text-white ring-2 ring-slate-500"
                                                            : "bg-white text-slate-600 border border-slate-300"
                                                    }
                                                `}
                                            >
                                                {num}
                                            </div>
                                        ))}
                                    </div>

                                    {/* Time */}
                                    <div className="mt-3 text-xs opacity-70">
                                        <span className={isWinner ? "text-white" : "text-slate-500"}>
                                            {new Date(notification.purchasedAt).toLocaleTimeString("ko-KR", {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    );
                })}
            </AnimatePresence>

            <style>{`
                @keyframes shine {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                .animate-shine {
                    animation: shine 3s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
