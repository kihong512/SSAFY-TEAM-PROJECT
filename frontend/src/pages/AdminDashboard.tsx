import { useState, useEffect, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import axiosClient from '../api/axiosConfig';
import { lotteryApi } from '../api/lotteryApi';
import { useUser } from '../context/UserContext';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { toast } from "sonner";
import { Shield, Settings, Play, Pause, RotateCcw, RefreshCw, FileText, Trash2, Plus, Pencil, Coins, Bell, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight } from 'lucide-react';



// --- Mock Types ---
interface Notice {
    id: number;
    title: string;
    content: string;
    createdAt: string;
    isActive: boolean;
}



export function AdminDashboard() {
    const { user } = useUser();

    const [gameDate, setGameDate] = useState("");
    const [gameSpeed, setGameSpeed] = useState(""); // UI State for input
    const [gameStatus, setGameStatus] = useState({ gameDate: '-', isPlaying: false, gameSpeed: 26 });
    const [logs, setLogs] = useState<string[]>(["관리자 대시보드 초기화됨..."]);
    const [users, setUsers] = useState<any[]>([]);

    // --- Pagination State ---
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const [userSearchQuery, setUserSearchQuery] = useState("");

    // --- New State for Notices & Requests ---
    const [notices, setNotices] = useState<Notice[]>([]); // Real Data


    // Modal state
    const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<{ id: number, nickname: string } | null>(null);
    const [adjustAmount, setAdjustAmount] = useState("");

    // Deposit Cash Modal State
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
    const [selectedUserForDeposit, setSelectedUserForDeposit] = useState<{ id: number, nickname: string } | null>(null);
    const [depositAmount, setDepositAmount] = useState("");

    // Notice Modal State
    const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
    const [currentNotice, setCurrentNotice] = useState<Partial<Notice>>({});

    // System Settings State
    const [initialCapital, setInitialCapital] = useState("");
    const [lotteryPrice, setLotteryPrice] = useState("");
    const [scheduledPrice, setScheduledPrice] = useState("");
    const [scheduledRound, setScheduledRound] = useState("");
    const [noticeEnabled, setNoticeEnabled] = useState(true);

    const logBoxRef = useRef<HTMLDivElement>(null);

    // Auto-scroll logs
    useEffect(() => {
        if (logBoxRef.current) {
            logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
        }
    }, [logs]);

    // WebSocket Connection
    useEffect(() => {
        // Initial Fetch
        fetchGameStatus();

        // WebSocket Setup
        // Use relative path for SockJS (it handles protocol/domain automatically)
        const WS_URL = import.meta.env.VITE_WS_URL || '/ws/ragohaltte';
        const socketFactory = () => new SockJS(WS_URL);

        const client = new Client({
            webSocketFactory: socketFactory,
            reconnectDelay: 5000,
            onConnect: () => {


                // 1. Subscribe to Game Date
                client.subscribe('/topic/game-date', (message) => {
                    setGameStatus(prev => ({ ...prev, gameDate: message.body }));
                });

                // 2. Subscribe to Game Status (Start/Stop)
                client.subscribe('/topic/game-status', (message) => {
                    const status = JSON.parse(message.body);
                    setGameStatus(prev => ({
                        ...prev,
                        isPlaying: status.isPlaying,
                        gameDate: status.gameDate || prev.gameDate,
                        // Update speed if provided in broadcast, otherwise keep local or default
                        gameSpeed: status.gameSpeed || prev.gameSpeed
                    }));
                });
            },
            onStompError: (frame) => {
                console.error('Admin WebSocket error:', frame.headers['message']);
            },
        });

        client.activate();

        return () => {

            client.deactivate();
        };
    }, []);

    const fetchSystemSettings = async () => {
        try {
            const res = await axiosClient.get('/admin/system/settings');
            if (res.data) {
                setInitialCapital(res.data.initialCapital);
                // setLotteryPrice used to be here, now fetch real-time price
                setNoticeEnabled(res.data.noticeEnabled ?? true);
                if (res.data.scheduledLotteryTicketPrice) setScheduledPrice(res.data.scheduledLotteryTicketPrice);
                if (res.data.scheduledLotteryRound) setScheduledRound(res.data.scheduledLotteryRound);
            }
            // Fetch Redis Price
            const price = await lotteryApi.getTicketPrice();
            setLotteryPrice(price.toString());
        } catch (e: any) {
            console.error("Failed to fetch system settings:", e);
        }
    };

    const toggleNoticeSystem = async () => {
        const newState = !noticeEnabled;

        try {
            // Update global notice system setting
            await axiosClient.put('/admin/system/settings', {
                noticeEnabled: newState
            });

            // Activate or deactivate all individual notices based on the new state
            if (newState) {
                // Get all inactive notices
                const inactiveNotices = notices.filter(n => !n.isActive);

                if (inactiveNotices.length > 0) {
                    // Activate all notices in parallel
                    await Promise.all(
                        inactiveNotices.map(notice =>
                            axiosClient.put(`/notices/${notice.id}`, {
                                title: notice.title,
                                content: notice.content,
                                isActive: true
                            })
                        )
                    );

                    addLog(`📢 전체 공지 시스템 활성화: ${inactiveNotices.length}개 공지 활성화됨`);
                    // Reload notices to reflect changes
                    loadNotices();
                } else {
                    addLog(`📢 전체 공지 시스템 활성화 (이미 모든 공지가 활성 상태)`);
                }
            } else {
                // Get all active notices
                const activeNotices = notices.filter(n => n.isActive);

                if (activeNotices.length > 0) {
                    // Deactivate all notices in parallel
                    await Promise.all(
                        activeNotices.map(notice =>
                            axiosClient.put(`/notices/${notice.id}`, {
                                title: notice.title,
                                content: notice.content,
                                isActive: false
                            })
                        )
                    );

                    addLog(`📢 전체 공지 시스템 비활성화: ${activeNotices.length}개 공지 비활성화됨`);
                    // Reload notices to reflect changes
                    loadNotices();
                } else {
                    addLog(`📢 전체 공지 시스템 비활성화 (이미 모든 공지가 비활성 상태)`);
                }
            }

            setNoticeEnabled(newState);
            toast.success(`공지 시스템 ${newState ? '활성화' : '비활성화'}됨`);
        } catch (error: any) {
            toast.error('설정 변경 실패');
            addLog(`❌ 공지 시스템 토글 실패: ${error.message}`);
        }
    };

    const fetchGameStatus = async () => {
        try {
            // axiosClient has baseURL='/api', so we just call '/admin/game/status'
            const res = await axiosClient.get(`/admin/game/status`);
            setGameStatus(res.data);
            // Sync input field with current game date on load
            if (res.data.gameDate) {
                setGameDate(res.data.gameDate);
            }
            if (res.data.gameSpeed) {
                setGameSpeed(res.data.gameSpeed.toString());
            }
        } catch (e) {
            console.error(e);
        }
    }

    const addLog = (message: string) => {
        const timestamp = new Date().toLocaleTimeString();
        setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
    };

    // --- Game Control ---
    const gameAction = async (action: string) => {
        try {
            await axiosClient.post(`/admin/game/${action}`);
            addLog(`✅ 게임 제어 명령 전송: ${action}`);
            toast.success(`게임 ${action} 명령 전송 완료`);
        } catch (e: any) {
            addLog(`❌ 게임 제어 실패: ${e.message}`);
            toast.error("게임 제어 실패");
        }
    };

    const setGameDateAction = async () => {
        if (!gameDate) return;
        try {
            await axiosClient.put(`/admin/game/date`, { date: gameDate });
            addLog(`✅ 게임 날짜 변경: ${gameDate}`);
            toast.success("날짜 변경 완료");
        } catch (e: any) {
            addLog(`❌ 날짜 변경 실패: ${e.message}`);
            toast.error("날짜 변경 실패");
        }
    };

    const setGameSpeedAction = async () => {
        if (!gameSpeed) return;
        try {
            await axiosClient.put(`/admin/game/speed`, { speed: parseInt(gameSpeed) });
            addLog(`✅ 게임 속도 변경: ${gameSpeed}초`);
            toast.success(`속도 변경 완료 (${gameSpeed}초)`);
            // Update local status display immediately
            setGameStatus(prev => ({ ...prev, gameSpeed: parseInt(gameSpeed) }));
        } catch (e: any) {
            addLog(`❌ 속도 변경 실패: ${e.message}`);
            toast.error("속도 변경 실패 (양의 정수 입력 필요)");
        }
    };

    // --- User Management ---
    const loadAllUsers = async () => {
        try {
            const res = await axiosClient.get(`/admin/users`);
            setUsers(res.data);
            addLog(`✅ 유저 목록 갱신: ${res.data.length}명`);
        } catch (e: any) {
            addLog(`❌ 유저 목록 조회 실패: ${e.message}`);
        }
    };

    useEffect(() => {
        loadAllUsers();
        loadNotices();
        fetchSystemSettings(); // Load settings
    }, []);

    // User Delete Modal State
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<{ id: number, nickname: string } | null>(null);

    const openDeleteModal = (id: number, nickname: string) => {
        setUserToDelete({ id, nickname });
        setIsDeleteModalOpen(true);
    };

    const confirmSoftDelete = async () => {
        if (!userToDelete) return;
        try {
            await axiosClient.delete(`/admin/users/${userToDelete.id}/soft`);
            addLog(`✅ 유저 Soft Delete 완료: ${userToDelete.nickname} (ID:${userToDelete.id})`);
            toast.success("유저 비활성화(Soft Delete) 완료");
            loadAllUsers();
            setIsDeleteModalOpen(false);
        } catch (e: any) {
            addLog(`❌ 유저 Soft Delete 실패: ${e.message}`);
            toast.error("비활성화 실패");
        }
    };

    const confirmHardDelete = async () => {
        if (!userToDelete) return;
        if (!confirm(`경고: 정말로 '${userToDelete.nickname}' 유저를 영구 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`)) return;

        try {
            await axiosClient.delete(`/admin/users/${userToDelete.id}/hard`);
            addLog(`🗑️ 유저 Hard Delete 완료: ${userToDelete.nickname} (ID:${userToDelete.id})`);
            toast.success("유저 영구 삭제(Hard Delete) 완료");
            loadAllUsers();
            setIsDeleteModalOpen(false);
        } catch (e: any) {
            addLog(`❌ 유저 Hard Delete 실패: ${e.message}`);
            toast.error("영구 삭제 실패 (연관 데이터 확인 필요)");
        }
    };


    const openBalanceModal = (user: { id: number, nickname: string }) => {
        setSelectedUser(user);
        setAdjustAmount("");
        setIsBalanceModalOpen(true);
    };

    const submitBalanceUpdate = async () => {
        if (!selectedUser || !adjustAmount) return;
        try {
            await axiosClient.post(`/users/${selectedUser.id}/balance`, null, {
                params: { amount: adjustAmount }
            });
            addLog(`✅ 유저(ID:${selectedUser.id}) 자금 추가 완료: ${Number(adjustAmount) >= 0 ? '+' : ''}${Number(adjustAmount).toLocaleString()}원 (총 잔액 및 초기 자금에 반영)`);
            toast.success("자금 추가 완료");
            setIsBalanceModalOpen(false);
            loadAllUsers();
        } catch (e: any) {
            addLog(`❌ 잔액 조정 실패: ${e.message}`);
            toast.error("잔액 조정 실패");
        }
    };

    // --- Deposit Cash (현금만 추가) ---
    const openDepositModal = (user: { id: number, nickname: string }) => {
        setSelectedUserForDeposit(user);
        setDepositAmount("");
        setIsDepositModalOpen(true);
    };

    const submitDepositCash = async () => {
        if (!selectedUserForDeposit || !depositAmount) return;
        try {
            await axiosClient.post(`/users/${selectedUserForDeposit.id}/deposit`, null, {
                params: { amount: depositAmount }
            });
            addLog(`✅ 유저(ID:${selectedUserForDeposit.id}) 현금 입금 완료: ${Number(depositAmount) >= 0 ? '+' : ''}${Number(depositAmount).toLocaleString()}원 (초기 자본금 변경 없음)`);
            toast.success("현금 입금 완료");
            setIsDepositModalOpen(false);
            loadAllUsers();
        } catch (e: any) {
            addLog(`❌ 현금 입금 실패: ${e.message}`);
            toast.error("현금 입금 실패");
        }
    };

    // --- Notice Management (Real API) ---
    const loadNotices = async () => {
        try {
            const res = await axiosClient.get(`/notices`);
            setNotices(res.data);
            addLog(`📢 공지사항 목록 갱신 완료`);
        } catch (e: any) {
            addLog(`❌ 공지사항 조회 실패: ${e.message}`);
        }
    };

    const handleSaveNotice = async () => {
        if (!currentNotice.content) {
            toast.error("내용을 입력하세요");
            return;
        }

        // Title is required by backend, so we use content as title for now
        // or a fixed string if length is an issue, but user said "short one-liner" so it's fine.
        const payload = {
            ...currentNotice,
            title: currentNotice.content,
            content: currentNotice.content
        };

        try {
            if (currentNotice.id) {
                // Update
                await axiosClient.put(`/notices/${currentNotice.id}`, payload);
                toast.success("공지사항 수정 완료");
                addLog(`📢 공지 수정됨: ${payload.content}`);
            } else {
                // Create
                await axiosClient.post(`/notices`, payload);
                toast.success("공지사항 등록 완료");
                addLog(`📢 새 공지 등록됨: ${payload.content}`);
            }
            setIsNoticeModalOpen(false);
            loadNotices(); // Refresh list
        } catch (e: any) {
            toast.error("공지사항 저장 실패");
            addLog(`❌ 공지사항 저장 실패: ${e.message}`);
        }
    };

    const handleDeleteNotice = async (id: number) => {
        if (!confirm("정말 삭제하시겠습니까?")) return;
        try {
            await axiosClient.delete(`/notices/${id}`);
            toast.success("공지사항 삭제 완료");
            addLog(`🗑️ 공지사항 삭제 (ID:${id})`);
            loadNotices();
        } catch (e: any) {
            toast.error("공지사항 삭제 실패");
            addLog(`❌ 삭제 실패: ${e.message}`);
        }
    };

    const handleToggleNotice = async (noticeId: number, currentStatus: boolean) => {
        try {
            // Get the notice details first
            const notice = notices.find(n => n.id === noticeId);
            if (!notice) return;

            await axiosClient.put(`/notices/${noticeId}`, {
                title: notice.title,
                content: notice.content,
                isActive: !currentStatus
            });

            toast.success(`공지사항 ${!currentStatus ? '활성화' : '비활성화'} 완료`);
            addLog(`📢 공지사항 상태 변경 (ID:${noticeId}): ${!currentStatus ? '활성화' : '비활성화'}`);
            
            // Reload notices to get the latest state
            const res = await axiosClient.get(`/notices`);
            const updatedNotices: Notice[] = res.data;
            setNotices(updatedNotices);

            // Auto-sync global toggle
            const allActive = updatedNotices.every(n => n.isActive);
            const allInactive = updatedNotices.every(n => !n.isActive);

            if (allActive && !noticeEnabled) {
                setNoticeEnabled(true);
                await axiosClient.put('/admin/system/settings', { noticeEnabled: true });
                addLog('📢 모든 공지가 활성화되어 전체 시스템이 활성화되었습니다.');
            } else if (allInactive && noticeEnabled) {
                setNoticeEnabled(false);
                await axiosClient.put('/admin/system/settings', { noticeEnabled: false });
                addLog('📢 모든 공지가 비활성화되어 전체 시스템이 비활성화되었습니다.');
            }

        } catch (e: any) {
            toast.error("공지사항 상태 변경 실패");
            addLog(`❌ 공지사항 상태 변경 실패: ${e.message}`);
        }
    };

    // --- System Settings Management ---
    const handleSaveSystemSettings = async () => {
        try {
            // 1. Legacy Settings (Capital, etc.)
            const payload: any = {
                initialCapital: parseFloat(initialCapital),
                // lotteryTicketPrice is removed from here if backend ignores it, or keep it for legacy record
            };

            if (scheduledPrice && scheduledRound) {
                payload.scheduledLotteryTicketPrice = parseFloat(scheduledPrice);
                payload.scheduledLotteryRound = parseInt(scheduledRound);
            }

            await axiosClient.put('/admin/system/settings', payload);

            // 2. Real-time Price Update (Redis)
            if (lotteryPrice) {
                await lotteryApi.updateTicketPrice(parseFloat(lotteryPrice));
            }

            toast.success("시스템 설정 저장 완료");

            let logMsg = `⚙️ 시스템 설정 변경: 자본금(${initialCapital}), 로또(${lotteryPrice})`;
            if (scheduledPrice && scheduledRound) {
                logMsg += ` | 예약: ${scheduledPrice}원 (Round ${scheduledRound}부터)`;
            }
            addLog(logMsg);
        } catch (e: any) {
            toast.error("설정 저장 실패");
            addLog(`❌ 설정 저장 실패: ${e.message}`);
        }
    };

    // --- Request Management (Mock) ---


    return (
        <div className="p-6 space-y-6 bg-gray-50 min-h-screen font-sans text-slate-800">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <Shield className="w-10 h-10 text-blue-600" />
                    <h1 className="text-3xl font-bold text-slate-800">관리자 대시보드</h1>
                </div>
                <div className="text-sm font-medium">관리자: <span className="text-blue-600">{user?.nickname || "Admin"}</span></div>
            </div>

            {/* Dashboard Content */}
            <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4 h-auto gap-2">
                    <TabsTrigger value="overview" className="text-sm px-4 py-3">
                        개요 & 제어 (Overview)
                    </TabsTrigger>
                    <TabsTrigger value="users" className="text-sm px-4 py-3">
                        유저 관리 (Users)
                    </TabsTrigger>
                    <TabsTrigger value="notices" className="text-sm px-4 py-3">
                        공지사항 (Notices)
                    </TabsTrigger>
                    <TabsTrigger value="settings" className="text-sm px-4 py-3">
                        시스템 설정 (Settings)
                    </TabsTrigger>
                </TabsList>

                {/* 1. Overview Tab */}
                <TabsContent value="overview" className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Game Control */}
                        <Card className="border-t-4 border-t-red-500 shadow-md">
                            <CardHeader className="bg-red-500 text-white rounded-t-lg py-3">
                                <CardTitle className="flex items-center gap-2"><Settings className="w-5 h-5" /> 게임 제어</CardTitle>
                            </CardHeader>
                            <CardContent className="p-6 space-y-6">
                                <div className="grid grid-cols-3 gap-2">
                                    <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={() => gameAction('start')}>
                                        <Play className="w-4 h-4 mr-1" /> 시작
                                    </Button>
                                    <Button className="bg-yellow-500 hover:bg-yellow-600 text-white" onClick={() => gameAction('stop')}>
                                        <Pause className="w-4 h-4 mr-1" /> 중지
                                    </Button>
                                    <Button className="bg-sky-500 hover:bg-sky-600 text-white" onClick={() => gameAction('resume')}>
                                        <RotateCcw className="w-4 h-4 mr-1" /> 재개
                                    </Button>
                                </div>
                                <div className="flex items-center gap-2 pt-4 border-t">
                                    <Label className="w-20">게임 날짜</Label>
                                    <Input type="date" value={gameDate} onChange={(e) => setGameDate(e.target.value)} />
                                    <Button variant="secondary" onClick={setGameDateAction}>변경</Button>
                                </div>
                                <div className="flex items-center gap-2 pt-2">
                                    <Label className="w-20">진행 속도</Label>
                                    <div className="flex items-center gap-2 w-full">
                                        <Input
                                            type="number"
                                            value={gameSpeed}
                                            onChange={(e) => setGameSpeed(e.target.value)}
                                            placeholder={`현재: ${gameStatus.gameSpeed}초`}
                                        />
                                        <span className="text-sm text-gray-500 whitespace-nowrap">초/일</span>
                                    </div>
                                    <Button variant="secondary" onClick={setGameSpeedAction}>변경</Button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* System Stats (Placeholder) */}
                        <Card className="border-t-4 border-t-purple-500 shadow-md">
                            <CardHeader className="bg-purple-500 text-white rounded-t-lg py-3">
                                <CardTitle className="flex items-center gap-2"><RefreshCw className="w-5 h-5" /> 실시간 현황</CardTitle>
                            </CardHeader>
                            <CardContent className="p-6 grid grid-cols-2 gap-4 text-center">
                                <div className="p-4 bg-gray-100 rounded-lg">
                                    <div className="text-2xl font-bold text-blue-600">{users.length}</div>
                                    <div className="text-sm text-gray-500">접속 유저</div>
                                </div>
                                <div className="p-4 bg-gray-100 rounded-lg">
                                    <div className={`text-2xl font-bold ${gameStatus.isPlaying ? 'text-green-600' : 'text-red-500'}`}>
                                        {gameStatus.isPlaying ? 'RUNNING' : 'PAUSED'}
                                    </div>
                                    <div className="text-sm text-gray-500">서버 상태</div>
                                </div>
                                <div className="p-4 bg-gray-100 rounded-lg col-span-2">
                                    <div className="text-xl font-bold text-purple-600">{gameStatus.gameDate}</div>
                                    <div className="text-sm text-gray-500">현재 게임 날짜</div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Logs */}
                    <Card className="bg-slate-950 text-green-400 border-none shadow-lg">
                        <CardHeader className="py-2 border-b border-slate-800">
                            <CardTitle className="flex items-center gap-2 text-sm"><FileText className="w-4 h-4" /> 시스템 로그</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 font-mono text-sm h-64 overflow-y-auto custom-scrollbar" ref={logBoxRef}>
                            {logs.map((log, index) => <div key={index} className="mb-1">{log}</div>)}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* 2. Users Tab */}
                <TabsContent value="users">
                    <Card className="shadow-md">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>등록된 유저 목록</CardTitle>
                            <Button variant="outline" size="sm" onClick={loadAllUsers}><RefreshCw className="mr-2 w-4 h-4" /> 새로고침</Button>
                        </CardHeader>
                        <CardContent>
                            {/* 유저 검색창 */}
                            <div className="mb-4 flex gap-2">
                                <Input
                                    placeholder="유저 검색 (ID 또는 닉네임)"
                                    value={userSearchQuery}
                                    onChange={(e) => {
                                        setUserSearchQuery(e.target.value);
                                        setCurrentPage(1); // 검색 시 첫 페이지로
                                    }}
                                    className="max-w-sm"
                                />
                            </div>
                            <div className="max-h-[600px] overflow-flow-y-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>ID</TableHead>
                                            <TableHead>닉네임</TableHead>
                                            <TableHead>자산 (Balance)</TableHead>
                                            <TableHead>수익률 (ROI)</TableHead>
                                            <TableHead className="text-right">관리</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {users
                                            .filter(u => {
                                                if (!userSearchQuery) return true;
                                                const query = userSearchQuery.toLowerCase();
                                                return (
                                                    u.id.toString().includes(query) ||
                                                    u.nickname.toLowerCase().includes(query)
                                                );
                                            })
                                            .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                                            .map(u => {
                                                const roi = u.roi ?? 0; // Use backend-calculated ROI

                                                // ROI 색상 (한국 주식 시장 컨벤션): 수익(양수)=빨간색, 손실(음수)=파란색, 변동없음(0)=회색
                                                const roiColor = roi > 0 ? "text-red-500" : roi < 0 ? "text-blue-500" : "text-gray-500";

                                                return (
                                                    <TableRow key={u.id}>
                                                        <TableCell>{u.id}</TableCell>
                                                        <TableCell className="font-bold">{u.nickname}</TableCell>
                                                        <TableCell>{Number(u.totalBalance).toLocaleString()}원</TableCell>
                                                        <TableCell className={roiColor}>{Number(roi).toFixed(2)}%</TableCell>
                                                        <TableCell className="flex justify-end gap-2">
                                                            <Button size="icon" variant="ghost" className="h-8 w-8 text-blue-600" onClick={() => openBalanceModal(u)} title="잔액 조정 (ROI 유지)">
                                                                <Coins className="w-4 h-4" />
                                                            </Button>
                                                            <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600" onClick={() => openDepositModal({ id: u.id, nickname: u.nickname })} title="현금 입금">
                                                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                    <rect x="2" y="5" width="20" height="14" rx="2"/>
                                                                    <line x1="2" y1="10" x2="22" y2="10"/>
                                                                </svg>
                                                            </Button>
                                                            <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" onClick={() => openDeleteModal(u.id, u.nickname)} title="삭제">
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination Controls */}
                            {(() => {
                                const filteredUsers = users.filter(u => {
                                    if (!userSearchQuery) return true;
                                    const query = userSearchQuery.toLowerCase();
                                    return (
                                        u.id.toString().includes(query) ||
                                        u.nickname.toLowerCase().includes(query)
                                    );
                                });
                                return filteredUsers.length > 0 && (
                                    <div className="py-4 flex items-center justify-center gap-2">
                                        <div className="flex items-center gap-1">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setCurrentPage(p => Math.max(1, p - 10))}
                                                disabled={currentPage === 1}
                                                title="10페이지 이전"
                                            >
                                                <ChevronsLeft className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                                disabled={currentPage === 1}
                                                title="이전 페이지"
                                            >
                                                <ChevronLeft className="h-4 w-4" />
                                            </Button>
                                        </div>

                                        <span className="text-sm font-medium mx-4 min-w-[100px] text-center">
                                            Page {currentPage} of {Math.ceil(filteredUsers.length / itemsPerPage)}
                                        </span>

                                        <div className="flex items-center gap-1">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setCurrentPage(p => Math.min(Math.ceil(filteredUsers.length / itemsPerPage), p + 1))}
                                                disabled={currentPage === Math.ceil(filteredUsers.length / itemsPerPage)}
                                                title="다음 페이지"
                                            >
                                                <ChevronRight className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                onClick={() => setCurrentPage(p => Math.min(Math.ceil(filteredUsers.length / itemsPerPage), p + 10))}
                                                disabled={currentPage === Math.ceil(filteredUsers.length / itemsPerPage)}
                                                title="10페이지 다음"
                                            >
                                                <ChevronsRight className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })()}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* 3. Notices Tab */}
                <TabsContent value="notices">
                    <Card className="shadow-md">
                        <CardHeader className="flex-col sm:flex-row gap-4">
                            <CardTitle className="flex items-center gap-2"><Bell className="w-5 h-5" /> 공지사항 관리</CardTitle>
                            <div className="flex items-center gap-3 sm:ml-auto flex-wrap">
                                <div className="flex items-center gap-2 px-3 py-1.5 bg-white border rounded-lg shadow-sm">
                                    <span className="text-sm font-medium text-gray-700">
                                        {noticeEnabled ? "✅ 활성화" : "❌ 비활성화"}
                                    </span>
                                    <Switch
                                        checked={noticeEnabled}
                                        onCheckedChange={toggleNoticeSystem}
                                    />
                                </div>
                                <Button onClick={() => { setCurrentNotice({}); setIsNoticeModalOpen(true); }}>
                                    <Plus className="w-4 h-4 mr-2" /> 공지 등록
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="mb-4 p-3 bg-blue-50 text-blue-800 text-sm rounded-lg border border-blue-200">
                                ℹ️ <strong>참고:</strong> 관리자는 설정과 무관하게 모든 공지를 볼 수 있습니다. 토글은 일반 유저에게 공지를 표시할지 여부를 제어합니다.
                            </div>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[100px]">ID</TableHead>
                                        <TableHead>제목</TableHead>
                                        <TableHead>작성일</TableHead>
                                        <TableHead className="w-[120px]">상태</TableHead>
                                        <TableHead className="text-right">관리</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {notices.map(notice => (
                                        <TableRow key={notice.id} className={!notice.isActive ? "opacity-50" : ""}>
                                            <TableCell>{notice.id}</TableCell>
                                            <TableCell className={!notice.isActive ? "text-gray-400" : ""}>{notice.content}</TableCell>
                                            <TableCell className={!notice.isActive ? "text-gray-400" : ""}>{notice.createdAt}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Switch
                                                        checked={notice.isActive}
                                                        onCheckedChange={() => handleToggleNotice(notice.id, notice.isActive)}
                                                    />
                                                    <span className="text-xs text-gray-500">
                                                        {notice.isActive ? "활성" : "비활성"}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button variant="ghost" size="icon" onClick={() => { setCurrentNotice(notice); setIsNoticeModalOpen(true); }}>
                                                    <Pencil className="w-4 h-4 text-gray-500" />
                                                </Button>
                                                <Button variant="ghost" size="icon" onClick={() => handleDeleteNotice(notice.id)}>
                                                    <Trash2 className="w-4 h-4 text-red-500" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* 4. System Settings Tab */}
                <TabsContent value="settings">
                    <Card className="shadow-md border-t-4 border-t-slate-500">
                        <CardHeader className="bg-slate-100 rounded-t-lg">
                            <CardTitle className="flex items-center gap-2"><Settings className="w-5 h-5 text-slate-600" /> 시스템 환경 설정</CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <div>
                                        <Label className="text-base font-bold text-slate-700">초기 지급 자본금 (Initial Capital)</Label>
                                        <p className="text-xs text-gray-500 mb-2">신규 게스트 생성 시 지급되는 초기 자산입니다.</p>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="number"
                                                value={initialCapital}
                                                onChange={(e) => setInitialCapital(e.target.value)}
                                                className="text-lg"
                                            />
                                            <span className="font-bold text-gray-600">KRW</span>
                                        </div>
                                    </div>
                                    <div className="p-4 bg-yellow-50 text-yellow-800 text-sm rounded-lg border border-yellow-200">
                                        💡 <strong>변경 시 주의사항</strong><br />
                                        이미 생성된 유저에게는 영향을 주지 않습니다.<br />
                                        변경 이후 생성되는 신규 게스트부터 적용됩니다.
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <Label className="text-base font-bold text-slate-700">복권 티켓 가격 (Lottery Price)</Label>
                                        <p className="text-xs text-gray-500 mb-2">복권 1장당 구매 가격입니다.</p>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="number"
                                                value={lotteryPrice}
                                                onChange={(e) => setLotteryPrice(e.target.value)}
                                                className="text-lg"
                                            />
                                            <span className="font-bold text-gray-600">KRW</span>
                                        </div>
                                    </div>
                                    <div className="p-4 bg-red-50 text-red-800 text-sm rounded-lg border border-red-200">
                                        ⚠️ <strong>즉시 반영 확인</strong><br />
                                        다음 라운드부터 적용됩니다. (현재 라운드 가격은 유지될 수 있습니다.)
                                    </div>
                                </div>
                            </div>

                            <div className="pt-6 border-t flex justify-end">
                                <Button size="lg" onClick={handleSaveSystemSettings} className="bg-slate-800 hover:bg-slate-900">
                                    <Settings className="w-4 h-4 mr-2" /> 설정 저장 및 적용
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>


            </Tabs>


            {/* Modals */}
            <Dialog open={isBalanceModalOpen} onOpenChange={setIsBalanceModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>잔액 조정</DialogTitle>
                        <DialogDescription>{selectedUser?.nickname}님의 자산을 조정합니다.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-3">
                        <Label>추가할 금액 (+/-)</Label>
                        <Input type="number" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder="0" />
                        <p className="text-xs text-gray-500">💡 입력한 금액만큼 총 잔액과 초기 자금 모두에 반영됩니다.</p>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsBalanceModalOpen(false)}>취소</Button>
                        <Button onClick={submitBalanceUpdate}>적용</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isNoticeModalOpen} onOpenChange={setIsNoticeModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{currentNotice.id ? "공지사항 수정" : "새 공지사항 등록"}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>공지 내용 (한 줄로 간결하게)</Label>
                            <Input
                                value={currentNotice.content || ''}
                                onChange={(e) => setCurrentNotice({ ...currentNotice, content: e.target.value })}
                                placeholder="예: 서버 점검이 예정되어 있습니다."
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsNoticeModalOpen(false)}>취소</Button>
                        <Button onClick={handleSaveNotice}>저장</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* User Delete Modal */}
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-red-600 font-bold flex items-center gap-2">
                            <Trash2 className="w-5 h-5" /> 유저 삭제 관리
                        </DialogTitle>
                        <DialogDescription>
                            <strong>{userToDelete?.nickname} (ID: {userToDelete?.id})</strong> 유저를 어떻게 처리하시겠습니까?
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-2 gap-4 py-4">
                        <div className="border border-orange-200 bg-orange-50 p-4 rounded-lg flex flex-col items-center text-center gap-2 hover:bg-orange-100 transition-colors cursor-pointer" onClick={confirmSoftDelete}>
                            <div className="p-3 bg-white rounded-full shadow-sm">
                                <Shield className="w-6 h-6 text-orange-500" />
                            </div>
                            <div>
                                <h4 className="font-bold text-orange-700">Soft Delete</h4>
                                <p className="text-xs text-orange-600 mt-1">계정 비활성화<br />(로그인 차단, 데이터 유지)</p>
                            </div>
                        </div>

                        <div className="border border-red-200 bg-red-50 p-4 rounded-lg flex flex-col items-center text-center gap-2 hover:bg-red-100 transition-colors cursor-pointer" onClick={confirmHardDelete}>
                            <div className="p-3 bg-white rounded-full shadow-sm">
                                <Trash2 className="w-6 h-6 text-red-500" />
                            </div>
                            <div>
                                <h4 className="font-bold text-red-700">Hard Delete</h4>
                                <p className="text-xs text-red-600 mt-1">영구 완전 삭제<br />(복구 불가)</p>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsDeleteModalOpen(false)}>취소</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Deposit Cash Modal */}
            <Dialog open={isDepositModalOpen} onOpenChange={setIsDepositModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>현금 입금</DialogTitle>
                        <DialogDescription>{selectedUserForDeposit?.nickname}님에게 현금을 입금합니다.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4 space-y-3">
                        <Label>입금할 금액 (+/-)</Label>
                        <Input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} placeholder="0" />
                        <p className="text-xs text-gray-500">💡 초기 자본금은 변경되지 않으며, 현금만 추가됩니다. (ROI 증가)</p>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsDepositModalOpen(false)}>취소</Button>
                        <Button onClick={submitDepositCash}>적용</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
