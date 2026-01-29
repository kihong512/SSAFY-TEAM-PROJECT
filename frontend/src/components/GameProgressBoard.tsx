import { useState, useEffect } from "react";

interface GameProgressBoardProps {
    gameStartTime: number;
}

export const GameProgressBoard = ({ gameStartTime }: GameProgressBoardProps) => {
    const [elapsed, setElapsed] = useState(0);

    // Constants
    const TOTAL_GAME_HOURS = 104;
    const TOTAL_SECONDS = TOTAL_GAME_HOURS * 3600;
    const DAY_IN_SECONDS = 28.443;

    useEffect(() => {
        const timer = setInterval(() => {
            const now = Date.now();
            const diff = Math.max(0, (now - gameStartTime) / 1000);
            setElapsed(Math.min(diff, TOTAL_SECONDS));
        }, 100);

        return () => clearInterval(timer);
    }, [gameStartTime]);

    // Progress calculations
    const dayProgress = ((elapsed % DAY_IN_SECONDS) / DAY_IN_SECONDS) * 100;
    const nextDaySeconds = Math.ceil(DAY_IN_SECONDS - (elapsed % DAY_IN_SECONDS));

    return (
        <div
            className="h-3 w-full bg-white/80 backdrop-blur-sm border border-[var(--color-border)] rounded-full relative overflow-hidden shadow-[0_0_10px_var(--shadow-primary)]"
            title={`Daily Cycle Progress: ${dayProgress.toFixed(1)}% | Next day in ${nextDaySeconds}s`}
        >
            {/* Filling Bar */}
            <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[var(--color-secondary)] via-[var(--color-primary)] to-[var(--color-primary-light)] transition-all duration-100 ease-linear"
                style={{ width: `${dayProgress}%` }}
            />

            {/* Glint Effect */}
            <div className="absolute inset-0 w-full h-full bg-[linear-gradient(90deg,transparent_0%,rgba(58, 161, 235, 0.95)_50%,transparent_100%)] translate-x-[-100%] animate-[shimmer_2s_infinite]" />

            {/* Text */}
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[10px] font-mono font-bold text-[var(--color-text-primary)] drop-shadow-[0_1px_1px_rgba(58, 161, 235, 0.95)] tracking-wider z-10">
                    DAILY CYCLE: {dayProgress.toFixed(1)}%
                </span>
            </div>
        </div>
    );
};
