import { useEffect, useRef, useMemo, memo } from 'react';
import { createChart, ColorType, AreaSeries } from 'lightweight-charts';

interface CanvasStockChartProps {
    data: { time: string; value: number }[];
    currentPrice?: number;
    color?: string;
    valueFormatter?: (value: number) => string;
    invertYAxis?: boolean;
    tooltipLabel?: string;
}

export const CanvasStockChart = memo(({
    data,
    currentPrice,
    color = '#3b82f6',
    valueFormatter,
    invertYAxis = false,
    tooltipLabel = "VALUE",
}: CanvasStockChartProps) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<ReturnType<typeof createChart> | null>(null);
    const seriesRef = useRef<any>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);
    // Use ref to access latest props safely inside effect closure
    const tooltipLabelRef = useRef(tooltipLabel);

    useEffect(() => {
        tooltipLabelRef.current = tooltipLabel;
    }, [tooltipLabel]);

    // Sort data by time to prevent "Cannot update oldest data" error
    const sortedData = useMemo(() => {
        return [...data].sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
    }, [data]);

    const dataRef = useRef(sortedData);

    // Sync dataRef
    useEffect(() => {
        dataRef.current = sortedData;
    }, [sortedData]);

    // Determine Chart Color
    const chartColor = useMemo(() => {
        if (!sortedData || sortedData.length < 2) return color;
        const start = sortedData[0].value;
        const end = currentPrice ?? sortedData[sortedData.length - 1].value;
        return end >= start ? '#ef4444' : '#3b82f6';
    }, [sortedData, currentPrice, color]);

    // ...


    // Helper for relative time
    const getRelativeTime = (time: string, baseTime: string) => {
        const target = new Date(time);
        const base = new Date(baseTime);
        const diffTime = base.getTime() - target.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays <= 0) return "이번 달"; // or "현재"

        // Calculate precise month difference
        const monthDiff = (base.getFullYear() - target.getFullYear()) * 12 + (base.getMonth() - target.getMonth());

        if (diffDays <= 31) return `${diffDays}일 전`;

        if (monthDiff < 12) {
            return `${monthDiff}달 전`;
        }
        return `${Math.floor(monthDiff / 12)}년 전`;
    };

    useEffect(() => {
        if (!chartContainerRef.current) return;

        const handleResize = () => {
            if (chartContainerRef.current && chartRef.current) {
                chartRef.current.applyOptions({
                    width: chartContainerRef.current.clientWidth,
                    height: chartContainerRef.current.clientHeight
                });
            }
        };

        // 1. 윈도우 리사이즈 이벤트에 연결
        window.addEventListener('resize', handleResize);

        // Create Chart
        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: 'transparent' },
                textColor: '#64748B',
                fontFamily: "'GmarketSans'",
                attributionLogo: false, // Hide TradingView logo
            },
            grid: {
                vertLines: { color: '#E2E8F0', style: 0, visible: false },
                horzLines: { color: '#E2E8F0', style: 0, visible: true },
            },
            leftPriceScale: {
                visible: true,
                borderVisible: false,
                scaleMargins: {
                    top: 0.2,
                    bottom: 0.2,
                },
            },
            rightPriceScale: {
                visible: false,
            },
            timeScale: {
                visible: false, // Hide native axis
            },
            crosshair: {
                vertLine: {
                    width: 1,
                    color: '#94A3B8',
                    style: 3, // Dashed
                    labelVisible: false,
                },
                horzLine: {
                    color: '#94A3B8',
                    labelVisible: false,
                },
            },
            localization: {
                priceFormatter: valueFormatter || ((price: number) => '₩' + Math.round(price).toLocaleString()),
            },
            handleScroll: false,
            handleScale: false,
        });

        chartRef.current = chart;

        // Create Series (v5 API)
        const areaSeries = chart.addSeries(AreaSeries, {
            topColor: chartColor,
            bottomColor: 'rgba(255, 255, 255, 0)',
            lineColor: chartColor,
            priceLineColor: 'transparent',
            lineWidth: 2,
            crosshairMarkerRadius: 3,
            crosshairMarkerBorderColor: 'white',
            crosshairMarkerBackgroundColor: chartColor,
            priceLineVisible: false,
            lastValueVisible: false, // Hide current price label on axis
            priceScaleId: 'left', // Bind to left scale
        });

        seriesRef.current = areaSeries;

        // Set Data
        if (sortedData && sortedData.length > 0) {
            const uniqueData = sortedData.filter((item, index, self) =>
                index === 0 || item.time !== self[index - 1].time
            );

            areaSeries.setData(uniqueData as any);
            chart.timeScale().fitContent();
        }

        // Subscribe to Crosshair Move for Custom Tooltip (Direct DOM Manipulation)
        chart.subscribeCrosshairMove((param) => {
            if (!tooltipRef.current || !chartContainerRef.current) return;

            if (
                param.point === undefined ||
                !param.time ||
                param.point.x < 0 ||
                param.point.x > chartContainerRef.current.clientWidth ||
                param.point.y < 0 ||
                param.point.y > chartContainerRef.current.clientHeight
            ) {
                tooltipRef.current.style.display = 'none';
            } else {
                const dateStr = param.time as string;
                const dataPoint = param.seriesData.get(areaSeries) as { value: number } | undefined;
                const price = dataPoint?.value;

                // Calculate relative date for tooltip
                let displayDate = dateStr;
                const currentData = dataRef.current;
                if (currentData.length > 0) {
                    const lastTime = currentData[currentData.length - 1].time;
                    // Ensure both are strings
                    displayDate = getRelativeTime(String(dateStr), String(lastTime));
                }

                if (price !== undefined) {
                    tooltipRef.current.style.display = 'flex';

                    // Smart Position Logic
                    const tooltipWidth = 130;
                    const containerWidth = chartContainerRef.current.clientWidth;

                    let left = param.point.x + 15;
                    // If tooltip goes off right edge, move it to left of cursor
                    if (left + tooltipWidth > containerWidth) {
                        left = param.point.x - tooltipWidth - 15;
                    }

                    const top = Math.max(10, param.point.y - 40);

                    tooltipRef.current.style.left = `${left}px`;
                    tooltipRef.current.style.top = `${top}px`;

                    // Update Content
                    tooltipRef.current.innerHTML = `
                        <div class="text-slate-500 text-xs font-bold border-b border-slate-100 pb-1 mb-1">
                            ${displayDate}
                        </div>
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs text-slate-400 font-bold uppercase">${tooltipLabelRef.current}</span>
                            <div class="text-lg font-bold text-slate-800 tabular-nums">
                                ${valueFormatter ? valueFormatter(price) : '₩' + Math.round(price).toLocaleString()}
                            </div>
                        </div>
                    `;
                }
            }
        });

        // Resize Observer
        const resizeObserver = new ResizeObserver(() => handleResize());
        resizeObserver.observe(chartContainerRef.current);

        return () => {
            window.removeEventListener('resize', handleResize); // Cleanup window listener
            resizeObserver.disconnect();
            chart.remove();
        };
    }, []); // Only re-run if data length changes drastically or on mount? 
    // Actually, data is used inside tickMarkFormatter closure. 
    // If 'data' changes, we might need to recreate the chart or at least update the formatter?
    // Lightweight charts API doesn't easily support updating formatter closure without re-creating options or chart.
    // For simplicity, we can depend on empty array [] but use a ref for data if we want strictness, 
    // OR just depending on [] is fine if 'data' is populated initially.
    // However, since 'data' comes from props and can be async loaded, relying on [] might capture empty data in closure.
    // Better to depend on [data] or recreate chart when data arrives visually.
    // But recreating chart on every real-time update is bad.
    // Let's use a ref for data in the formatter to access latest data without re-running effect.

    // ... (logic continues)

    // Handle Data / Color Updates
    useEffect(() => {
        if (seriesRef.current && sortedData.length > 0) {
            const uniqueData = sortedData.filter((item, index, self) =>
                index === 0 || item.time !== self[index - 1].time
            );
            seriesRef.current.setData(uniqueData);

            if (chartRef.current) {
                chartRef.current.timeScale().fitContent();
            }
        }
    }, [sortedData]);

    // Handle Options Update (Localization)
    useEffect(() => {
        if (chartRef.current) {
            chartRef.current.applyOptions({
                localization: {
                    priceFormatter: valueFormatter || ((price: number) => '₩' + Math.round(price).toLocaleString()),
                },
            });
        }
    }, [valueFormatter]);

    // Handle Real-time Price Update
    useEffect(() => {
        if (!seriesRef.current || !sortedData.length || currentPrice === undefined) return;

        // 1. Update the latest bar with the current price
        const lastDataPoint = sortedData[sortedData.length - 1];
        if (lastDataPoint) {
            seriesRef.current.update({
                time: lastDataPoint.time,
                value: currentPrice
            });
        }

        // 2. Update colors dynamically if trend changes
        if (seriesRef.current) {
            seriesRef.current.applyOptions({
                topColor: chartColor,
                lineColor: chartColor,
                crosshairMarkerBackgroundColor: chartColor,
            });
        }

    }, [currentPrice, chartColor, sortedData]);


    return (
        <div className="relative w-full h-full group">
            <div ref={chartContainerRef} className="w-full h-full" />



            {/* Direct DOM Manipulation Tooltip */}
            <div
                ref={tooltipRef}
                className="absolute bg-white/95 backdrop-blur-sm border border-slate-200 shadow-lg px-3 py-2 rounded-lg pointer-events-none z-50 flex-col min-w-[120px]"
                style={{
                    display: 'none',
                    fontFamily: "'GmarketSans'",
                    transition: 'opacity 0.1s ease',
                }}
            />
        </div>
    );
});
