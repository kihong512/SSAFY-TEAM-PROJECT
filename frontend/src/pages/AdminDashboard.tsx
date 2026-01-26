import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from "sonner";
import { Shield, User, Settings, Play, Pause, RotateCcw, RefreshCw, FileText, Trash2, Coins, Bell, MessageSquare, Plus, Pencil } from 'lucide-react';

const API_BASE = 'http://localhost:8080/api';

// --- Mock Types ---
interface Notice {
    id: number;
    title: string;
    content: string;
    createdAt: string;
    isActive: boolean;
}

interface UserRequest {
    id: number;
    username: string;
    type: 'BUG' | 'FEATURE' | 'INQUIRY';
    content: string;
    status: 'PENDING' | 'RESOLVED';
    createdAt: string;
}

export function AdminDashboard() {
    const [adminToken, setAdminToken] = useState("");
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [adminNickname, setAdminNickname] = useState("-");
    const [gameDate, setGameDate] = useState("");
    const [logs, setLogs] = useState<string[]>(["관리자 대시보드 초기화됨..."]);
    const [users, setUsers] = useState<any[]>([]);

    // --- Pagination State ---
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;


    // --- New State for Notices & Requests ---
    const [notices, setNotices] = useState<Notice[]>([
        { id: 1, title: "서버 점검 안내", content: "금일 오후 10시부터 점검이 있습니다.", createdAt: "2024-01-26", isActive: true },
        { id: 2, title: "신규 이벤트", content: "가입 시 100만 포인트 지급!", createdAt: "2024-01-25", isActive: true }
    ]);
    const [requests, setRequests] = useState<UserRequest[]>([
        { id: 1, username: "Guest_123", type: "INQUIRY", content: "로그인이 안돼요", status: "PENDING", createdAt: "2024-01-26 10:00" },
        { id: 2, username: "Trader_King", type: "BUG", content: "차트가 멈췄습니다", status: "RESOLVED", createdAt: "2024-01-25 15:30" }
    ]);

    // Modal state
    const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<{ id: number, nickname: string } | null>(null);
    const [adjustAmount, setAdjustAmount] = useState("");

    // Notice Modal State
    const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
    const [currentNotice, setCurrentNotice] = useState<Partial<Notice>>({});

    const logBoxRef = useRef<HTMLDivElement>(null);

    // Auto-scroll logs
    useEffect(() => {
        if (logBoxRef.current) {
            logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
        }
    }, [logs]);

    const addLog = (message: string) => {
        const timestamp = new Date().toLocaleTimeString();
        setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
    };

    // --- Auth ---
    const handleLogin = async () => {
        if (!adminToken) {
            toast.error("토큰을 입력하세요");
            return;
        }
        await verifyToken(adminToken);
    };

    const verifyToken = async (token: string) => {
        try {
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            const res = await axios.get(`${API_BASE}/users/me`);

            setAdminNickname(res.data.nickname);
            setAdminToken(token);
            setIsLoggedIn(true);
            addLog(`✅ 관리자 로그인 성공: ${res.data.nickname}`);
            toast.success("관리자 로그인 성공");
            loadAllUsers();
        } catch (e: any) {
            console.error(e);
            addLog(`❌ 로그인 실패: ${e.message}`);
            toast.error("유효하지 않은 토큰입니다.");
            setIsLoggedIn(false);
        }
    };

    const handleGuestLogin = async () => {
        try {
            const res = await axios.post(`${API_BASE}/users/guest`);
            const token = res.data.token;
            addLog(`👤 게스트 토큰 발급 완료`);
            await verifyToken(token);
        } catch (e: any) {
            addLog(`❌ 게스트 로그인 실패: ${e.message}`);
            toast.error("게스트 로그인 실패");
        }
    };

    // --- Game Control ---
    const gameAction = async (action: string) => {
        try {
            await axios.post(`${API_BASE}/admin/game/${action}`);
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
            await axios.put(`${API_BASE}/admin/game/date`, { date: gameDate });
            addLog(`✅ 게임 날짜 변경: ${gameDate}`);
            toast.success("날짜 변경 완료");
        } catch (e: any) {
            addLog(`❌ 날짜 변경 실패: ${e.message}`);
            toast.error("날짜 변경 실패");
        }
    };

    // --- User Management ---
    const loadAllUsers = async () => {
        if (!isLoggedIn) return;
        try {
            const res = await axios.get(`${API_BASE}/users`);
            setUsers(res.data);
            addLog(`✅ 유저 목록 갱신: ${res.data.length}명`);
        } catch (e: any) {
            addLog(`❌ 유저 목록 조회 실패: ${e.message}`);
        }
    };

    const deleteUser = async (id: number, nickname: string) => {
        if (!confirm(`정말 유저 '${nickname}' (ID: ${id}) 을 삭제하시겠습니까?`)) return;
        try {
            await axios.delete(`${API_BASE}/users/${id}`);
            addLog(`🗑️ 유저 삭제 완료: ${nickname} (ID:${id})`);
            toast.success("유저 삭제 완료");
            loadAllUsers();
        } catch (e: any) {
            addLog(`❌ 유저 삭제 실패: ${e.message}`);
            toast.error("유저 삭제 실패");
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
            await axios.post(`${API_BASE}/users/${selectedUser.id}/balance`, null, {
                params: { amount: adjustAmount }
            });
            addLog(`✅ 유저(ID:${selectedUser.id}) 잔액 조정 완료: ${adjustAmount}원`);
            toast.success("잔액 조정 완료");
            setIsBalanceModalOpen(false);
            loadAllUsers();
        } catch (e: any) {
            addLog(`❌ 잔액 조정 실패: ${e.message}`);
            toast.error("잔액 조정 실패");
        }
    };

    // --- Notice Management (Mock) ---
    const handleSaveNotice = () => {
        if (!currentNotice.title || !currentNotice.content) {
            toast.error("제목과 내용을 입력하세요");
            return;
        }

        if (currentNotice.id) {
            // Update
            setNotices(prev => prev.map(n => n.id === currentNotice.id ? { ...n, ...currentNotice } as Notice : n));
            toast.success("공지사항 수정 완료");
            addLog(`📢 공지사항 수정: ${currentNotice.title}`);
        } else {
            // Create
            const newNotice: Notice = {
                id: Date.now(),
                title: currentNotice.title,
                content: currentNotice.content,
                createdAt: new Date().toISOString().split('T')[0],
                isActive: true
            };
            setNotices(prev => [newNotice, ...prev]);
            toast.success("공지사항 등록 완료");
            addLog(`📢 공지사항 등록: ${newNotice.title}`);
        }
        setIsNoticeModalOpen(false);
    };

    const handleDeleteNotice = (id: number) => {
        if (!confirm("정말 삭제하시겠습니까?")) return;
        setNotices(prev => prev.filter(n => n.id !== id));
        toast.success("공지사항 삭제 완료");
        addLog(`🗑️ 공지사항 삭제 (ID:${id})`);
    };

    // --- Request Management (Mock) ---
    const handleResolveRequest = (id: number) => {
        setRequests(prev => prev.map(r => r.id === id ? { ...r, status: 'RESOLVED' } : r));
        toast.success("요청 처리 완료");
        addLog(`✅ 요청 처리 완료 (ID:${id})`);
    };

    return (
        <div className="p-6 space-y-6 bg-gray-50 min-h-screen font-sans text-slate-800">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <Shield className="w-10 h-10 text-blue-600" />
                    <h1 className="text-3xl font-bold text-slate-800">관리자 대시보드</h1>
                </div>
                {isLoggedIn && (
                    <div className="text-sm font-medium">관리자: <span className="text-blue-600">{adminNickname}</span></div>
                )}
            </div>

            {!isLoggedIn ? (
                <div className="flex justify-center items-center h-[50vh]">
                    <Card className="w-full max-w-md border-t-4 border-t-blue-500 shadow-lg">
                        <CardHeader className="text-center">
                            <CardTitle>관리자 로그인</CardTitle>
                            <CardDescription>시스템에 접근하려면 인증이 필요합니다.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Input
                                type="password"
                                placeholder="관리자 토큰"
                                value={adminToken}
                                onChange={(e) => setAdminToken(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                            />
                            <div className="flex flex-col gap-2">
                                <Button onClick={handleLogin} className="w-full bg-blue-600 hover:bg-blue-700">인증하기</Button>
                                <Button onClick={handleGuestLogin} variant="outline" className="w-full">게스트(Admin)로 빠른 시작</Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            ) : (
                <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="grid w-full grid-cols-4 mb-4">
                        <TabsTrigger value="overview">개요 & 제어 (Overview)</TabsTrigger>
                        <TabsTrigger value="users">유저 관리 (Users)</TabsTrigger>
                        <TabsTrigger value="notices">공지사항 (Notices)</TabsTrigger>
                        <TabsTrigger value="requests">요청 관리 (Requests)</TabsTrigger>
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
                                        <div className="text-2xl font-bold text-green-600">ON</div>
                                        <div className="text-sm text-gray-500">서버 상태</div>
                                    </div>
                                    {/* Add more stats here */}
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
                                            {users.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(u => {
                                                const initial = 10000000;
                                                const roi = u.roi !== undefined ? u.roi : ((u.totalBalance - initial) / initial * 100);
                                                return (
                                                    <TableRow key={u.id}>
                                                        <TableCell>{u.id}</TableCell>
                                                        <TableCell className="font-bold">{u.nickname}</TableCell>
                                                        <TableCell>{Number(u.totalBalance).toLocaleString()}원</TableCell>
                                                        <TableCell className={roi >= 0 ? "text-red-500" : "text-blue-500"}>{Number(roi).toFixed(2)}%</TableCell>
                                                        <TableCell className="flex justify-end gap-2">
                                                            <Button size="icon" variant="ghost" className="h-8 w-8 text-blue-600" onClick={() => openBalanceModal(u)}>
                                                                <Coins className="w-4 h-4" />
                                                            </Button>
                                                            <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" onClick={() => deleteUser(u.id, u.nickname)}>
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
                                {users.length > 0 && (
                                    <div className="py-4">
                                        <Pagination>
                                            <PaginationContent>
                                                <PaginationItem>
                                                    <PaginationPrevious
                                                        href="#"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            if (currentPage > 1) setCurrentPage(currentPage - 1);
                                                        }}
                                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                                                    />
                                                </PaginationItem>

                                                {Array.from({ length: Math.ceil(users.length / itemsPerPage) }).map((_, i) => (
                                                    <PaginationItem key={i}>
                                                        <PaginationLink
                                                            href="#"
                                                            isActive={currentPage === i + 1}
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                setCurrentPage(i + 1);
                                                            }}
                                                        >
                                                            {i + 1}
                                                        </PaginationLink>
                                                    </PaginationItem>
                                                ))}

                                                <PaginationItem>
                                                    <PaginationNext
                                                        href="#"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            if (currentPage < Math.ceil(users.length / itemsPerPage)) setCurrentPage(currentPage + 1);
                                                        }}
                                                        className={currentPage === Math.ceil(users.length / itemsPerPage) ? "pointer-events-none opacity-50" : ""}
                                                    />
                                                </PaginationItem>
                                            </PaginationContent>
                                        </Pagination>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* 3. Notices Tab */}
                    <TabsContent value="notices">
                        <Card className="shadow-md">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle className="flex items-center gap-2"><Bell className="w-5 h-5" /> 공지사항 관리</CardTitle>
                                <Button onClick={() => { setCurrentNotice({}); setIsNoticeModalOpen(true); }}>
                                    <Plus className="w-4 h-4 mr-2" /> 공지 등록
                                </Button>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[100px]">ID</TableHead>
                                            <TableHead>제목</TableHead>
                                            <TableHead>작성일</TableHead>
                                            <TableHead className="text-right">관리</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {notices.map(notice => (
                                            <TableRow key={notice.id}>
                                                <TableCell>{notice.id}</TableCell>
                                                <TableCell>{notice.title}</TableCell>
                                                <TableCell>{notice.createdAt}</TableCell>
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

                    {/* 4. Requests Tab */}
                    <TabsContent value="requests">
                        <Card className="shadow-md">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><MessageSquare className="w-5 h-5" /> 유저 요청 목록</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>유형</TableHead>
                                            <TableHead>요청자</TableHead>
                                            <TableHead>내용</TableHead>
                                            <TableHead>상태</TableHead>
                                            <TableHead className="text-right">처리</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {requests.map(req => (
                                            <TableRow key={req.id}>
                                                <TableCell>
                                                    <span className={`px-2 py-1 rounded text-xs font-bold ${req.type === 'BUG' ? 'bg-red-100 text-red-700' :
                                                        req.type === 'FEATURE' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                                                        }`}>
                                                        {req.type}
                                                    </span>
                                                </TableCell>
                                                <TableCell>{req.username}</TableCell>
                                                <TableCell>{req.content}</TableCell>
                                                <TableCell>
                                                    {req.status === 'RESOLVED' ? (
                                                        <span className="text-green-600 font-bold text-xs">처리완료</span>
                                                    ) : (
                                                        <span className="text-yellow-600 font-bold text-xs">대기중</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {req.status === 'PENDING' && (
                                                        <Button size="sm" onClick={() => handleResolveRequest(req.id)}>
                                                            완료 처리
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            )}

            {/* Modals */}
            <Dialog open={isBalanceModalOpen} onOpenChange={setIsBalanceModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>잔액 조정</DialogTitle>
                        <DialogDescription>{selectedUser?.nickname}님의 자산을 조정합니다.</DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        <Label>조정 금액 (+/-)</Label>
                        <Input type="number" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder="0" />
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
                            <Label>제목</Label>
                            <Input
                                value={currentNotice.title || ''}
                                onChange={(e) => setCurrentNotice({ ...currentNotice, title: e.target.value })}
                                placeholder="공지 제목"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>내용</Label>
                            <Textarea
                                value={currentNotice.content || ''}
                                onChange={(e) => setCurrentNotice({ ...currentNotice, content: e.target.value })}
                                placeholder="공지 내용 입력..."
                                rows={5}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsNoticeModalOpen(false)}>취소</Button>
                        <Button onClick={handleSaveNotice}>저장</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
