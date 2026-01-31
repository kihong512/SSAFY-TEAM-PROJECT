import { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { lotteryApi, type LotteryCurrentResponse, type LotteryParticipant, type LotteryWinner } from '../api/lotteryApi';
import { Ticket, Trophy, Users, Minus, Plus } from 'lucide-react';

export function LotterySection() {
    const { user, stompClient, refreshUser } = useUser();
    const [currentRound, setCurrentRound] = useState<LotteryCurrentResponse | null>(() => {
        const saved = localStorage.getItem('lottery_full_state');
        return saved ? JSON.parse(saved) : null;
    });
    const [participants, setParticipants] = useState<LotteryParticipant[]>([]);
    const [winners, setWinners] = useState<LotteryWinner[]>([]);
    const [buyQuantity, setBuyQuantity] = useState(1);
    const [activeTab, setActiveTab] = useState<'buy' | 'participants' | 'winners'>('buy');
    const [loading, setLoading] = useState(false);

    // Initial Data Fetch
    const refreshAllData = async () => {
        setLoading(true);
        try {
            const [roundData, participantsData, winnersData] = await Promise.all([
                lotteryApi.getCurrentRound(),
                lotteryApi.getParticipants(),
                lotteryApi.getRecentWinners()
            ]);
            setCurrentRound(roundData);
            setParticipants(participantsData.participants);
            setWinners(winnersData.winners);

            // Persistence
            localStorage.setItem('lottery_full_state', JSON.stringify(roundData));
            // Also update the simple round/sold keys for header compatibility
            localStorage.setItem('lottery_round', roundData.roundNumber.toString());
            localStorage.setItem('lottery_sold', roundData.soldTickets.toString());
        } catch (error) {
            console.error("Failed to fetch lottery data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshAllData();
    }, []);

    // WebSocket Subscription
    useEffect(() => {
        if (!stompClient || !stompClient.connected) return;

        const subscription = stompClient.subscribe('/topic/lottery/updates', (message) => {
            try {
                const data = JSON.parse(message.body);

                if (data.type === 'TICKET_PURCHASED') {
                    // Partial Update for performance
                    setCurrentRound(prev => prev ? {
                        ...prev,
                        soldTickets: data.soldTickets,
                        ticketsRemaining: data.availableTickets,
                        ticketPrice: data.ticketPrice || prev.ticketPrice // Update price if provided
                    } : null);

                    // Persistence
                    if (currentRound) {
                        const newState = {
                            ...currentRound,
                            soldTickets: data.soldTickets,
                            ticketsRemaining: data.availableTickets
                        };
                        localStorage.setItem('lottery_full_state', JSON.stringify(newState));
                        localStorage.setItem('lottery_sold', data.soldTickets.toString());
                    }

                    // Reload participants lazily or if tab is active
                    if (activeTab === 'participants') {
                        lotteryApi.getParticipants().then(res => setParticipants(res.participants));
                    }
                } else if (data.type === 'DRAWING_COMPLETED') {
                    // Full Refresh on Round End
                    refreshAllData();
                    refreshUser(); // Update user balance
                }
            } catch (e) {
                console.error("Lottery socket error:", e);
            }
        });

        return () => subscription.unsubscribe();
    }, [stompClient, activeTab]);


    const handleBuy = async () => {
        if (!currentRound) return;
        try {
            await lotteryApi.buyTickets(buyQuantity);
            alert(`${buyQuantity}장의 티켓을 구매했습니다!`);
            setBuyQuantity(1);
            refreshUser(); // Update balance immediately
            // Note: WebSocket will update the UI, but we can also fetch fresh data
            refreshAllData();
        } catch (error: any) {
            alert(`구매 실패: ${error.response?.data?.message || '알 수 없는 오류'}`);
        }
    };

    if (!currentRound && loading) return <div className="p-4 text-center">Loading Lottery...</div>;
    if (!currentRound) return null;

    return (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 flex flex-col h-full">
            {/* Header */}
            <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-4 text-white flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                    <Ticket className="w-6 h-6" />
                    <div>
                        <h2 className="font-bold text-lg leading-none">행운의 복권</h2>
                        <span className="text-xs opacity-90">작은 티켓으로 큰 행운을!</span>
                    </div>
                </div>
                <div className="text-right">
                    <span className="text-xs font-bold opacity-80 block mb-0.5">복권</span>
                    <div className="flex items-baseline justify-end gap-0.5">
                        <span className="text-2xl font-black leading-none">{currentRound.roundNumber}</span>
                        <span className="text-[9px] font-bold opacity-70">회차</span>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-100 shrink-0">
                <button
                    onClick={() => setActiveTab('buy')}
                    className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'buy' ? 'text-orange-500 border-b-2 border-orange-500 bg-orange-50' : 'text-gray-400 hover:bg-gray-50'}`}
                >
                    <Ticket size={16} /> 구매|₩{(buyQuantity * currentRound.ticketPrice).toLocaleString()}
                </button>
                <button
                    onClick={() => setActiveTab('participants')}
                    className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'participants' ? 'text-blue-500 border-b-2 border-blue-500 bg-blue-50' : 'text-gray-400 hover:bg-gray-50'}`}
                >
                    <Users size={16} /> 참여자 ({participants.length})
                </button>
                <button
                    onClick={() => setActiveTab('winners')}
                    className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'winners' ? 'text-purple-500 border-b-2 border-purple-500 bg-purple-50' : 'text-gray-400 hover:bg-gray-50'}`}
                >
                    <Trophy size={16} /> 당첨자
                </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto min-h-0 bg-gray-50/50 p-4">

                {/* 1. BUY TAB */}
                {activeTab === 'buy' && (
                    <div className="space-y-4 h-full flex flex-col">
                        {/* Status Cards */}
                        <div className="grid grid-cols-3 gap-2">
                            <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 text-center">
                                <span className="text-xs text-gray-500 block mb-1">총 수량</span>
                                <span className="text-lg font-bold text-gray-800">{currentRound.totalTickets}</span>
                            </div>
                            <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 text-center">
                                <span className="text-xs text-gray-500 block mb-1">판매됨</span>
                                <span className="text-lg font-bold text-orange-500">{currentRound.soldTickets}</span>
                            </div>
                            <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 text-center">
                                <span className="text-xs text-gray-500 block mb-1">남음</span>
                                <span className="text-lg font-bold text-green-500">{currentRound.ticketsRemaining}</span>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                            <div
                                className="bg-gradient-to-r from-yellow-400 to-orange-500 h-2.5 rounded-full transition-all duration-500"
                                style={{ width: `${(currentRound.soldTickets / currentRound.totalTickets) * 100}%` }}
                            ></div>
                        </div>

                        {/* Prize Info */}
                        <div className="bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-100 p-4 rounded-xl flex flex-col items-center justify-center flex-1 min-h-[120px]">
                            <span className="text-yellow-700 font-bold mb-1 text-sm">현재 총 상금 풀</span>
                            <span className="text-3xl font-black text-yellow-600 drop-shadow-sm">
                                ₩{currentRound.currentPool.toLocaleString()}
                            </span>
                            <span className="text-xs text-yellow-600/60 mt-2">
                                티켓 가격: <span className="font-bold">₩{currentRound.ticketPrice.toLocaleString()}</span>
                            </span>
                        </div>

                        {/* Purchase Controls */}
                        <div className="mt-auto bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-sm font-bold text-gray-600">수량</span>
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setBuyQuantity(p => Math.max(1, p - 1))}
                                        className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
                                    >
                                        <Minus size={14} />
                                    </button>
                                    <span className="font-bold text-lg w-8 text-center">{buyQuantity}</span>
                                    <button
                                        type="button"
                                        onClick={() => setBuyQuantity(p => Math.min(currentRound.ticketsRemaining, p + 1))}
                                        className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
                                    >
                                        <Plus size={14} />
                                    </button>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleBuy}
                                disabled={currentRound.ticketsRemaining === 0}
                                className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold py-3 rounded-lg shadow-md hover:shadow-lg transform active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {currentRound.ticketsRemaining === 0 ? '품절' : `구매|₩${(buyQuantity * currentRound.ticketPrice).toLocaleString()}`}
                            </button>
                        </div>
                    </div>
                )}

                {/* 2. PARTICIPANTS TAB */}
                {activeTab === 'participants' && (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                                <tr>
                                    <th className="p-3">사용자</th>
                                    <th className="p-3 text-center">티켓</th>
                                    <th className="p-3 text-right">시간</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {participants.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="p-8 text-center text-gray-400">참여자가 아직 없습니다. 첫 번째 주인공이 되어보세요!</td>
                                    </tr>
                                ) : (
                                    participants.map((p) => (
                                        <tr key={p.userId} className={p.nickname === user.nickname ? "bg-yellow-50" : ""}>
                                            <td className="p-3 font-medium text-gray-700">
                                                {p.nickname}
                                                {p.nickname === user.nickname && <span className="ml-1 text-[10px] bg-yellow-200 text-yellow-800 px-1 rounded">나</span>}
                                            </td>
                                            <td className="p-3 text-center">
                                                <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-xs font-bold">{p.ticketCount}</span>
                                            </td>
                                            <td className="p-3 text-right text-gray-400 text-xs">
                                                {new Date(p.participatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* 3. WINNERS TAB */}
                {activeTab === 'winners' && (
                    <div className="space-y-2">
                        {winners.length === 0 ? (
                            <div className="text-center p-8 text-gray-400">당첨자가 아직 없습니다.</div>
                        ) : (
                            winners.map((w) => (
                                <div key={`${w.roundNumber}-${w.winningTicketNumber}`} className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600 font-bold text-xs shrink-0">
                                            #{w.roundNumber}
                                        </div>
                                        <div>
                                            <div className="font-bold text-gray-800 text-sm">{w.nickname}</div>
                                            <div className="text-xs text-gray-400">Ticket #{w.winningTicketNumber}</div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-bold text-green-600 text-sm">+₩{w.prizeAmount.toLocaleString()}</div>
                                        <div className="text-[10px] text-gray-400">{new Date(w.drawTime).toLocaleDateString()}</div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Footer Status Bar */}
            <div className="bg-gray-50 border-t border-gray-100 p-2 text-center text-[10px] text-gray-400">
                Auto-draws at {currentRound.totalTickets} tickets • 50% Win • 50% Burn
            </div>
        </div >
    );
}
