import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PATCH_NOTE_VERSION = 'v2.0.1'; // 패치 버전을 변경하면 다시 표시됩니다
const STORAGE_KEY = 'patchNotesDismissed';

export function PatchNotesPopup() {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        // localStorage에서 확인한 버전 가져오기
        const dismissedVersion = localStorage.getItem(STORAGE_KEY);

        // 현재 패치노트를 확인하지 않았다면 표시
        if (dismissedVersion !== PATCH_NOTE_VERSION) {
            // 약간의 딜레이 후 팝업 표시 (더 자연스러운 UX)
            const timer = setTimeout(() => setIsVisible(true), 500);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleClose = () => {
        setIsVisible(false);
    };

    const handleDontShowAgain = () => {
        localStorage.setItem(STORAGE_KEY, PATCH_NOTE_VERSION);
        setIsVisible(false);
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100]"
                        onClick={handleClose}
                    />

                    {/* Popup Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: "spring", duration: 0.5 }}
                        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-2xl max-h-[80vh] bg-white rounded-2xl shadow-2xl overflow-hidden z-[101]"
                    >
                        {/* Header */}
                        <div className="relative bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
                            <p className="text-blue-100 text-sm">{PATCH_NOTE_VERSION} 업데이트</p>
                            <button
                                onClick={handleClose}
                                className="absolute top-4 right-4 p-1 hover:bg-white/20 rounded-lg transition-colors"
                            >
                                <X size={24} />
                            </button>
                            <h2 className="text-2xl font-bold mb-2">📢 패치노트</h2>
                        </div>

                        {/* Content */}
                        <div className="p-6 overflow-y-auto max-h-[50vh] custom-scrollbar">
                            <div className="space-y-6">
                                {/* 중요 공지 - 수익률 로직 변경 */}
                                <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-400 rounded-xl p-2 shadow-lg">
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-3xl animate-pulse">⚠️</span>
                                        <h3 className="text-xl font-black text-red-700">중요 변경사항</h3>
                                    </div>
                                    <div className="bg-white/80 rounded-lg p-4 border border-red-200 space-y-3">
                                        <div>
                                            <p className="text-lg font-bold text-red-600 mb-2 flex items-center gap-2">
                                                <span className="text-2xl">📊</span>
                                                수익률(ROI) 계산 방식이 변경되었습니다
                                            </p>
                                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
                                                <div className="flex items-start gap-2">
                                                    <span className="text-blue-600 font-bold text-sm mt-0.5">•</span>
                                                    <div className="flex-1">
                                                        <p className="text-sm font-semibold text-gray-600">
                                                            계산식: 수익금 / 초기 자본 × 100
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-2">
                                                    <span className="text-amber-600 font-bold text-sm mt-0.5">•</span>
                                                    <div className="flex-1">
                                                        <p className="text-sm font-semibold text-gray-800">로또 당첨금 제외</p>
                                                        <p className="text-xs text-gray-600 mt-1">
                                                            로또 당첨금은 시드머니로만 반영됩니다
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-300 rounded-lg p-4 shadow-sm">
                                            <div className="flex items-center gap-2 mb-3">
                                                <span className="text-xl">💡</span>
                                                <h4 className="text-sm font-bold text-blue-900">계산 예시</h4>
                                            </div>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex items-center gap-2">
                                                    <span className="bg-white px-2 py-1 rounded border border-blue-200 text-amber-600 font-semibold min-w-[100px] text-center">복권 당첨금</span>
                                                    <span className="text-gray-700">500만원</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="bg-white px-2 py-1 rounded border border-blue-200 text-blue-600 font-semibold min-w-[100px] text-center">초기 자본</span>
                                                    <span className="text-gray-700">1,000만원</span>
                                                </div>
                                                <div className="border-t-2 border-blue-200 my-2"></div>
                                                <div className="flex items-center gap-2">
                                                    <span className="bg-white px-2 py-1 rounded border border-blue-200 text-green-600 font-semibold min-w-[100px] text-center">총 시드머니</span>
                                                    <span className="text-gray-700 font-medium">1,200만원</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="bg-white px-2 py-1 rounded border border-blue-200 text-purple-600 font-semibold min-w-[100px] text-center">주식 수익금</span>
                                                    <span className="text-gray-700 font-medium">200만원</span>
                                                </div>
                                                <div className="border-t-2 border-blue-300 my-3"></div>
                                                <div className="bg-white rounded-lg p-2 border-2 border-blue-400">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-gray-700 font-semibold">ROI 계산:</span>
                                                        <code className="text-base bg-gray-50 px-2 py-1 rounded-lg border">200만 ÷ 1,000만 × 100</code>
                                                    </div>
                                                    <div className="flex items-center justify-between mt-2 pt-2 border-t">
                                                        <span className="text-lg font-bold text-gray-800">최종 ROI:</span>
                                                        <span className="text-lg font-black text-blue-600">+20%</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* 새로운 기능 */}
                                <section>
                                    <h3 className="text-lg font-bold text-gray-800 mb-2 flex items-center gap-2">
                                        <span className="text-2xl">✨</span> 새로운 기능
                                    </h3>
                                    <ul className="space-y-2 ml-6">
                                        <li className="text-gray-700 flex items-start gap-2">
                                            <span className="text-blue-500">•</span>
                                            <span>뉴스 피드에서 뉴스 클릭 시 해당 종목 상세페이지로 이동</span>
                                        </li>
                                        <li className="text-gray-700 flex items-start gap-2">
                                            <span className="text-blue-500">•</span>
                                            <span>클릭커 시스템 도입</span>
                                        </li>
                                    </ul>
                                </section>

                                {/* 개선 사항 */}
                                <section>
                                    <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                                        <span className="text-2xl">🔧</span> 개선 사항
                                    </h3>
                                    <ul className="space-y-2 ml-6">
                                        <li className="text-gray-700 flex items-start gap-2">
                                            <span className="text-green-500">•</span>
                                            <span>방송 페이지 팝업 알림 중복 문제 해결</span>
                                        </li>
                                        <li className="text-gray-700 flex items-start gap-2">
                                            <span className="text-green-500">•</span>
                                            <span>로또 슬롯머신 애니메이션 개선</span>
                                        </li>
                                    </ul>
                                </section>

                                {/* 버그 수정 */}
                                <section>
                                    <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                                        <span className="text-2xl">🐛</span> 버그 수정
                                    </h3>
                                    <ul className="space-y-2 ml-6">
                                        <li className="text-gray-700 flex items-start gap-2">
                                            <span className="text-red-500">•</span>
                                            <span>총 자산/예수금 표시 오류 수정</span>
                                        </li>
                                        <li className="text-gray-700 flex items-start gap-2">
                                            <span className="text-red-500">•</span>
                                            <span>닉네임 입력 후 게임 날짜 변경 시 초기화 문제 해결</span>
                                        </li>
                                    </ul>
                                </section>

                                {/* 공지사항 */}
                                <section className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                                    <h3 className="text-lg font-bold text-amber-800 mb-2 flex items-center gap-2">
                                        <span className="text-2xl">📌</span> 공지사항
                                    </h3>
                                    <p className="text-amber-700 text-sm">
                                        주식 거래 게임을 즐겨주셔서 감사합니다!
                                        더 나은 서비스를 제공하기 위해 지속적으로 업데이트하고 있습니다.
                                        문의사항이나 버그 제보는 관리자에게 연락해주세요.
                                    </p>
                                </section>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="border-t border-gray-200 p-4 flex justify-between items-center bg-gray-50">
                            <button
                                onClick={handleDontShowAgain}
                                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-200 rounded-lg transition-colors"
                            >
                                다시 보지 않기
                            </button>
                            <button
                                onClick={handleClose}
                                className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-md"
                            >
                                확인
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
