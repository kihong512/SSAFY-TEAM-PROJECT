import { useState, useEffect, useRef } from "react";
import { useMarket } from "../context/MarketContext";
import axios from "axios";
import { Sun } from "lucide-react";

export const GameProgressBoard = () => {
    const { gameDate } = useMarket();

    const [progress, setProgress] = useState(0);
    const [overrunMs, setOverrunMs] = useState(0); // Track how long we are "waiting" after 100%

    const [serverSync, setServerSync] = useState<{
        serverTime: number;
        dayStartTime: number;
        clientReceiveTime: number;
        latency: number;
        gameSpeed: number;
    } | null>(null);

    const animationFrameRef = useRef<number | null>(null);

    // 1. Fetch Server Status (Sync)
    const syncWithServer = async () => {
        try {
            const requestStartTime = Date.now();
            const res = await axios.get("/api/admin/game/status");
            const data = res.data;
            const clientReceiveTime = Date.now();

            const latency = Math.floor((clientReceiveTime - requestStartTime) / 2);

            if (data.serverTime && data.dayStartTime && data.gameSpeed) {
                setServerSync({
                    serverTime: data.serverTime,
                    dayStartTime: data.dayStartTime,
                    clientReceiveTime: clientReceiveTime,
                    latency: latency,
                    gameSpeed: data.gameSpeed
                });
            }
        } catch (error) {
            console.error("Failed to sync game status:", error);
        }
    };

    // Initial Sync & Periodic Re-sync
    useEffect(() => {
        syncWithServer();
        const intervalId = setInterval(syncWithServer, 2000);
        return () => clearInterval(intervalId);
    }, [gameDate]);

    // 2. Animation Loop
    useEffect(() => {
        if (!serverSync) return;

        const animate = () => {
            const now = Date.now();

            const timeSinceSync = now - serverSync.clientReceiveTime;
            const currentServerTime = serverSync.serverTime + timeSinceSync + serverSync.latency;
            const elapsedMs = currentServerTime - serverSync.dayStartTime;

            const activeGameSpeed = serverSync.gameSpeed;

            // Reduce buffer to minimum (50ms)
            const totalDurationMs = (activeGameSpeed * 1000) - 50;

            let newProgress = (elapsedMs / totalDurationMs) * 100;

            // Handle Overrun (Waiting Phase)
            if (newProgress > 100) {
                setOverrunMs(elapsedMs - totalDurationMs);
                newProgress = 100;
            } else {
                setOverrunMs(0);
                if (newProgress < 0) newProgress = 0;
            }

            setProgress(newProgress);

            animationFrameRef.current = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [serverSync]);

    // --- Visual Logic ---
    const getSkyColor = (p: number) => {
        if (p < 30) return "from-sky-300 to-blue-400";
        if (p < 60) return "from-blue-400 to-blue-500";
        if (p < 85) return "from-blue-400 to-orange-400";
        return "from-indigo-900 to-slate-900";
    };

    // Darkness Opacity based on WAIT TIME (Overrun)
    // Fades to black quickly over 1 second of waiting
    const darknessOpacity = Math.min(overrunMs / 1000, 0.9);

    // Tooltip Mouse Follower
    const tooltipRef = useRef<HTMLDivElement>(null);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (tooltipRef.current) {
            const rect = e.currentTarget.getBoundingClientRect();
            // Calculate X relative to the container
            const x = e.clientX - rect.left;
            tooltipRef.current.style.left = `${x}px`;
        }
    };

    return (
        <div
            className="relative w-full group cursor-help"
            onMouseMove={handleMouseMove}
        >
            <div
                className={`h-8 md:h-10 w-full rounded-full relative overflow-hidden transition-colors duration-1000 bg-gradient-to-r ${getSkyColor(progress)} shadow-inner border border-white/20`}
            >
                {/* Stars (Visible only at night) */}
                <div
                    className={`absolute inset-0 transition-opacity duration-1000 ${progress > 80 ? 'opacity-100' : 'opacity-0'}`}
                    style={{ backgroundImage: 'radial-gradient(white 1px, transparent 1px)', backgroundSize: '20px 20px', opacity: progress > 85 ? 0.8 : 0 }}
                />

                {/* Clouds (Parallax effect) */}
                <div className="absolute top-1 left-10 opacity-30 animate-[float_10s_linear_infinite]">
                    <div className="w-8 h-3 bg-white rounded-full blur-[2px]" />
                </div>
                <div className="absolute top-3 right-20 opacity-20 animate-[float_15s_linear_infinite_reverse]">
                    <div className="w-6 h-2 bg-white rounded-full blur-[2px]" />
                </div>

                {/* Sun / Moon Container */}
                <div
                    className="absolute top-1/2 w-6 h-6 md:w-8 md:h-8 will-change-transform"
                    style={{
                        left: `${progress}%`,
                        transform: `translate(-${progress}%, -50%)`,
                    }}
                >
                    {/* The Celestial Body */}
                    <div className={`w-full h-full rounded-full shadow-[0_0_15px_rgba(255,255,255,0.8)] transition-colors duration-500
                        ${progress > 85 ? 'bg-slate-200 shadow-[0_0_10px_white]' : 'bg-yellow-300 shadow-[0_0_20px_orange]'}
                    `}>
                        {progress > 85 && (
                            <div className="absolute top-1 left-2 w-2 h-2 bg-slate-400/30 rounded-full" />
                        )}
                    </div>
                </div>

                {/* Horizon Glow (Bottom) */}
                <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-white/20 to-transparent pointer-events-none" />

                {/* Darkness Overlay (Wait Phase) */}
                <div
                    className="absolute inset-0 bg-black pointer-events-none z-20 transition-opacity duration-300 ease-out flex items-center justify-center"
                    style={{ opacity: darknessOpacity }}
                >
                    {/* Loading Stars Animation (Only visible when dark) */}
                    {/* Loading Text Animation (Visible when dark) */}
                    {darknessOpacity > 0.3 && (
                        <div className="flex flex-col items-center justify-center animate-pulse">
                            <span className="text-white/90 text-sm font-bold tracking-widest drop-shadow-[0_0_5px_rgba(255,255,255,0.8)] animate-bounce">
                                다음 날로 넘어가는 중... 🌙
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Custom Tooltip */}
            <div
                ref={tooltipRef}
                className="absolute top-full mt-2 -translate-x-1/2 z-50 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-2 group-hover:translate-y-0 w-max"
                style={{ left: '50%' }} // Default center
            >
                <div className="bg-slate-900 shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 rounded-2xl p-4 backdrop-blur-xl">
                    <div className="flex items-center gap-2 mb-3 border-b border-white/10 pb-2">
                        <Sun className="text-yellow-400" size={16} fill="currentColor" />
                        <h3 className="font-bold text-xs text-yellow-200 tracking-wider">1일 타이머</h3>
                    </div>
                    <div className="text-[10px] text-slate-300 space-y-2 font-medium mb-1 leading-relaxed opacity-90 text-center">
                        <p>현재 진행률 <span className="text-white font-bold">{Math.round(progress)}%</span></p>
                        <p className="text-xs text-slate-400">과거의 하루가 지나가고 있습니다...</p>
                    </div>
                </div>
                {/* Arrow */}
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-b-slate-900" />
            </div>
        </div>
    );
};
