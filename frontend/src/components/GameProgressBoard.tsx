import { useState, useEffect, useRef } from "react";
import { useMarket } from "../context/MarketContext";

export const GameProgressBoard = () => {
    const { gameDate, gameSpeed } = useMarket();
    const [progress, setProgress] = useState(0);
    const [secondsLeft, setSecondsLeft] = useState(gameSpeed);
    const animationFrameRef = useRef<number | null>(null);

    useEffect(() => {
        // Reset animation whenever gameDate OR gameSpeed changes
        const startTime = Date.now();
        const duration = gameSpeed + 3; // Add 3s buffer to prevent waiting

        const animate = () => {
            const now = Date.now();
            const elapsedSeconds = (now - startTime) / 1000;

            // Calculate progress
            let newProgress = (elapsedSeconds / duration) * 100;

            // Cap at 99% until actual gameDate change signal comes
            // This prevents the bar from finishing prematurely if server lags
            if (newProgress >= 99.5) {
                newProgress = 99.5;
            }

            const timeLeft = Math.max(Math.ceil(duration - elapsedSeconds), 0);

            setProgress(newProgress);
            setSecondsLeft(timeLeft);

            // Continue animation if we haven't received the next date update
            // (Even if we hit 99%, we keep running to update timeLeft or just hold)
            animationFrameRef.current = requestAnimationFrame(animate);
        };

        // Cancel previous animation if any (to prevent multiple loops)
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }

        // Start animation
        animate();

        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [gameDate, gameSpeed]);

    return (
        <div
            className="h-1 md:h-1.5 w-full bg-gray-100/30 backdrop-blur-sm rounded-full relative overflow-hidden group"
            title={`Daily Cycle: ${progress.toFixed(1)}% (${secondsLeft}s left)`}
        >
            {/* Background Track with subtle border */}
            <div className="absolute inset-0 bg-white/20" />

            {/* Filling Bar with Glow */}
            <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-300 ease-linear shadow-[0_0_12px_rgba(59,130,246,0.6)]"
                style={{ width: `${progress}%` }}
            >
                {/* Leading Edge Highlight (Sparkle) */}
                <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-white/80 shadow-[0_0_8px_white]" />
            </div>

            {/* Subtle Shimmer Overlay */}
            <div className="absolute inset-0 w-full h-full bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.4)_50%,transparent_100%)] translate-x-[-100%] animate-[shimmer_2s_infinite] opacity-50" />
        </div>
    );
};
