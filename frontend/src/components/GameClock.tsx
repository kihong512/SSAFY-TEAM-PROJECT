import { useState, useEffect } from 'react';
import { Calendar, Clock } from "lucide-react";

interface GameClockProps {
    startDate?: Date; // Game start date (e.g., 1990-01-01)
    dayCount?: number; // Current day count (D+XX)
}

export function GameClock({ startDate = new Date('1999-01-01'), dayCount = 1 }: GameClockProps) {
    const [currentTime, setCurrentTime] = useState(new Date(startDate));

    useEffect(() => {
        setCurrentTime(startDate);
    }, [startDate]);

    const formattedDate = currentTime.toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).replace(/\./g, '.').slice(0, -1); // 1999.01.01

    return (
        // Glassmorphic Capsule Container matching Header.tsx style
        <div className="flex items-center justify-between select-none
            bg-white/90 backdrop-blur-xl border border-white/50
            h-12 md:h-16 px-2 md:px-4
            shadow-[0_4px_20px_rgba(0,0,0,0.05)] rounded-2xl
            w-auto shrink-0"
        >
            <div className="flex items-center gap-2 md:gap-3 w-full justify-between">

                {/* Left: Label Icon */}
                <div className="flex flex-col items-center justify-center shrink-0 pl-1">
                    <span className="text-[7px] md:text-[9px] font-bold text-gray-400 tracking-wider mb-0.5">DATE</span>
                    <Calendar className="w-4 h-4 md:w-5 md:h-5 text-gray-500" />
                </div>

                {/* Right: Digital Display Inset */}
                <div className="flex flex-col items-end justify-center bg-[#f1f5f9] shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] border border-slate-200 rounded-lg px-2 md:px-4 py-1 ml-1 h-[80%] min-w-[100px] md:min-w-[140px]">
                    <div className="flex items-center gap-1 md:gap-2">
                        <span className="font-pixel text-base md:text-2xl text-[#1e293b] font-bold tracking-tight drop-shadow-sm">
                            {formattedDate}
                        </span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5 opacity-80">
                        <Clock className="w-2 h-2 md:w-3 md:h-3 text-blue-500 animate-pulse" />
                        <span className="font-pixel text-[9px] md:text-xs text-blue-600 font-bold">
                            D+{dayCount}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
