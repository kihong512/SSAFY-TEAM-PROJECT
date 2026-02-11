import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Sparkles, Trophy, Coins } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

interface LotteryResultModalProps {
    isOpen: boolean;
    onClose: () => void;
    result: {
        ticketId: number;
        userNumbers: number[];
        winningNumbers: number[];
        rank: number;
        prizeAmount: number;
        purchasedAt: string;
    } | null;
}

export function LotteryResultModal({ isOpen, onClose, result }: LotteryResultModalProps) {
    const navigate = useNavigate();

    if (!result) return null;

    const handleViewHistory = () => {
        onClose();
        navigate("/mypage", { state: { activeTab: "lottery" } });
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 border-2 border-amber-400 max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-center text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-orange-600">
                        🎉 축하합니다! 🎉
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Rank Display */}
                    <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 200, damping: 15 }}
                        className="flex items-center justify-center"
                    >
                        <div className="relative">
                            <div className="absolute inset-0 bg-amber-500/30 blur-2xl rounded-full animate-pulse"></div>
                            <div className="relative flex items-center gap-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-8 py-4 rounded-2xl shadow-2xl">
                                <Trophy size={32} className="animate-bounce" />
                                <span className="text-4xl font-black">{result.rank}등!</span>
                            </div>
                        </div>
                    </motion.div>

                    {/* Prize Amount */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-center"
                    >
                        <div className="flex items-center justify-center gap-2 mb-2">
                            <Coins size={20} className="text-amber-600" />
                            <span className="text-sm font-bold text-amber-700 uppercase tracking-wide">당첨금</span>
                        </div>
                        <div className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-600 via-orange-600 to-amber-600 animate-pulse">
                            ₩{result.prizeAmount.toLocaleString()}
                        </div>
                    </motion.div>

                    {/* Numbers Comparison */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-amber-200"
                    >
                        <div className="space-y-3">
                            {/* User Numbers */}
                            <div>
                                <p className="text-xs font-bold text-slate-600 mb-2">내 번호</p>
                                <div className="flex gap-2 justify-center">
                                    {result.userNumbers.map((num, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: 0.4 + idx * 0.05 }}
                                            className={`w-10 h-10 flex items-center justify-center rounded-full text-sm font-bold shadow-md ${result.winningNumbers.includes(num)
                                                    ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white ring-2 ring-amber-600 scale-110"
                                                    : "bg-slate-200 text-slate-600"
                                                }`}
                                        >
                                            {num}
                                        </motion.div>
                                    ))}
                                </div>
                            </div>

                            {/* Winning Numbers */}
                            <div>
                                <p className="text-xs font-bold text-slate-600 mb-2">당첨 번호</p>
                                <div className="flex gap-2 justify-center">
                                    {result.winningNumbers.map((num, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ scale: 0, rotate: 180 }}
                                            animate={{ scale: 1, rotate: 0 }}
                                            transition={{ delay: 0.6 + idx * 0.05 }}
                                            className="w-10 h-10 flex items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-sm font-bold shadow-md"
                                        >
                                            {num}
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Confetti Effect Background */}
                    <div className="fixed inset-0 pointer-events-none">
                        {[...Array(20)].map((_, i) => (
                            <motion.div
                                key={i}
                                initial={{ y: -20, x: Math.random() * window.innerWidth, opacity: 1 }}
                                animate={{
                                    y: window.innerHeight + 20,
                                    rotate: Math.random() * 360,
                                    opacity: 0,
                                }}
                                transition={{
                                    duration: Math.random() * 2 + 2,
                                    delay: Math.random() * 0.5,
                                    repeat: Infinity,
                                }}
                                className="absolute w-3 h-3 rounded-full"
                                style={{
                                    backgroundColor: ["#FCD34D", "#F59E0B", "#EF4444", "#3B82F6"][Math.floor(Math.random() * 4)],
                                }}
                            />
                        ))}
                    </div>

                    {/* Buttons */}
                    <div className="flex gap-3 pt-4">
                        <Button
                            onClick={onClose}
                            variant="outline"
                            className="flex-1 border-amber-300 hover:bg-amber-50"
                        >
                            닫기
                        </Button>
                        <Button
                            onClick={handleViewHistory}
                            className="flex-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold shadow-lg"
                        >
                            <Sparkles size={16} className="mr-2" />
                            복권 기록 보기
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
