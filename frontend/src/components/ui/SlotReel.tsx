interface SlotReelProps {
    prev: number;
    current: number;
    next: number;
    isSpinning: boolean;
}

export function SlotReel({ prev, current, next, isSpinning }: SlotReelProps) {
    return (
        <div className="relative w-10 lg:w-16 h-12 lg:h-12 bg-white rounded border-2 border-amber-200 overflow-hidden shadow-inner inset-shadow-sm">
            <div
                className={`flex flex-col items-center justify-center transition-transform ${isSpinning ? 'animate-slot-spin' : 'duration-500 ease-out'
                    }`}
                style={{
                    transform: isSpinning ? 'translateY(0)' : 'translateY(-33.33%)',
                }}
            >
                {/* 이전 숫자 */}
                <div className="h-10 lg:h-10 flex items-center justify-center text-amber-900/20 text-sm lg:text-base font-bold">
                    {prev}
                </div>
                {/* 현재 숫자 (당첨선 위치) */}
                <div className="h-10 lg:h-10 flex items-center justify-center relative">
                    {/* 글로우 효과 배경 */}
                    <div className="absolute inset-0 bg-yellow-400/20 blur-md animate-pulse"></div>
                    <span className="relative text-amber-600 text-2xl lg:text-3xl font-black drop-shadow-sm" style={{ textShadow: '0 1px 2px rgba(251, 191, 36, 0.5)' }}>
                        {current}
                    </span>
                </div>
                {/* 다음 숫자 */}
                <div className="h-10 lg:h-10 flex items-center justify-center text-amber-900/20 text-sm lg:text-base font-bold">
                    {next}
                </div>
            </div>
        </div>
    );
}