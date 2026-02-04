interface SlotReelProps {
    prev: number;
    current: number;
    next: number;
    isSpinning: boolean;
}

export function SlotReel({ prev, current, next, isSpinning }: SlotReelProps) {
    return (
        <div className="relative w-10 lg:w-16 h-12 lg:h-12 bg-gradient-to-b from-gray-800 to-gray-900 rounded border-2 border-purple-500/50 overflow-hidden shadow-lg">
            <div
                className={`flex flex-col items-center justify-center transition-transform ${isSpinning ? 'animate-slot-spin' : 'duration-500 ease-out'
                    }`}
                style={{
                    transform: isSpinning ? 'translateY(-100%)' : 'translateY(0)',
                }}
            >
                {/* 이전 숫자 */}
                <div className="h-12 lg:h-12 flex items-center justify-center text-white/30 text-sm lg:text-base font-bold">
                    {prev}
                </div>
                {/* 현재 숫자 (당첨선 위치) */}
                <div className="h-12 lg:h-12 flex items-center justify-center relative">
                    {/* 글로우 효과 배경 */}
                    <div className="absolute inset-0 bg-yellow-400/30 blur-xl animate-pulse"></div>
                    <span className="relative text-yellow-300 text-3xl lg:text-5xl font-black drop-shadow-[0_0_12px_rgba(253,224,71,1)] drop-shadow-[0_0_20px_rgba(253,224,71,0.8)] stroke-yellow-500" style={{ textShadow: '0 0 20px rgba(253, 224, 71, 1), 0 0 40px rgba(253, 224, 71, 0.6), 2px 2px 4px rgba(0,0,0,0.8)' }}>
                        {current}
                    </span>
                </div>
                {/* 다음 숫자 */}
                <div className="h-12 lg:h-12 flex items-center justify-center text-white/30 text-sm lg:text-base font-bold">
                    {next}
                </div>
            </div>
        </div>
    );
}