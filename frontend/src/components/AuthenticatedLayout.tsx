
import { Outlet } from "react-router-dom";
import { Header } from "./Header";
import { GameProgressBoard } from "./GameProgressBoard";
import { Marquee } from "./ui/Marquee";

export function AuthenticatedLayout() {
    return (
        <div className="min-h-screen font-sans overflow-hidden flex flex-col relative select-none">
            {/* Global Background - Warm Pastel */}
            <div className="fixed inset-0 z-0 pointer-events-none bg-gradient-to-br from-[var(--color-bg-gradient-start)] via-[var(--color-bg-primary)] to-[var(--color-bg-gradient-end)]">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.5)_2px,transparent_2px),linear-gradient(90deg,rgba(255,255,255,0.5)_2px,transparent_2px)] bg-[size:60px_60px] opacity-40"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent"></div>
            </div>

            <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f5f5f5; border-left: 1px solid #fff; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #d0d0d0ff; border: 1px solid rgba(243, 244, 246, 0.5); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: #d0d0d0ff; }
        .font-rounded { font-family: 'Quicksand', sans-serif; }
      `}</style>

            {/* 메인 컨테이너 */}
            <div className="relative z-10 flex flex-col h-screen max-w-[1500px] mx-auto w-full p-2 md:p-4 gap-0.5 pb-14">

                {/* 상단 헤더 */}
                <Header />

                {/* Progress Bars Container */}
                <div className="flex flex-col gap-0.5 shrink-0">
                    <GameProgressBoard />
                </div>

                {/* 메인 콘텐츠 영역 */}
                <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-2">
                    <Outlet />
                </div>
            </div>

            {/* Fixed Bottom Marquee */}
            <div className="fixed bottom-0 left-0 right-0 z-50">
                <Marquee />
            </div>
        </div>
    );
}
