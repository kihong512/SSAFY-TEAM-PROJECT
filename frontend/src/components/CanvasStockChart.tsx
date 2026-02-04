import { useEffect, useRef, useMemo, memo } from 'react';
import { createChart, ColorType, AreaSeries } from 'lightweight-charts';

interface CanvasStockChartProps {
    data: { time: string; value: number }[];
    currentPrice?: number;
    color?: string;
    valueFormatter?: (value: number) => string;
    tooltipLabel?: string;
    averagePrice?: number; // [NEW] 평단가
}

export const CanvasStockChart = memo(({
    data,
    currentPrice,
    color,
    valueFormatter,
    tooltipLabel = "VALUE",
    averagePrice,
}: CanvasStockChartProps) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<ReturnType<typeof createChart> | null>(null);
    const seriesRef = useRef<any>(null);
    const priceLineRef = useRef<any>(null); // [NEW] Reference for PriceLine
    const tooltipRef = useRef<HTMLDivElement>(null);
    // Use ref to access latest props safely inside effect closure
    const tooltipLabelRef = useRef(tooltipLabel);
    const valueFormatterRef = useRef(valueFormatter);

    useEffect(() => {
        tooltipLabelRef.current = tooltipLabel;
        valueFormatterRef.current = valueFormatter;
    }, [tooltipLabel, valueFormatter]);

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
        if (color) return color; // Respect prop if provided

        if (!sortedData || sortedData.length < 2) return '#3b82f6';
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


        // Logic strict as user requested
        if (diffDays <= 30) {
            return `${diffDays <= 0 ? "오늘" : diffDays + "일 전"}`;
        }

        if (diffDays <= 365) {
            const m = Math.max(1, Math.floor(diffDays / 30));
            return `${m}달 전`;
        }

        // Cap at 1 year ago as per user request
        return "1년 전";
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
                fixLeftEdge: true,
                fixRightEdge: true,
                rightOffset: 5,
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
            handleScroll: {
                mouseWheel: true,
                pressedMouseMove: true,
                horzTouchDrag: true,
                vertTouchDrag: true,
            },
            handleScale: {
                axisPressedMouseMove: true,
                mouseWheel: true,
                pinch: true,
            },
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
                // Safely convert Time to string (YYYY-MM-DD)
                const timeToString = (t: any): string => {
                    if (typeof t === 'string') return t;
                    if (t && typeof t === 'object' && 'year' in t && 'month' in t && 'day' in t) {
                        return `${t.year}-${String(t.month).padStart(2, '0')}-${String(t.day).padStart(2, '0')}`;
                    }
                    return String(t);
                };

                const dateStr = timeToString(param.time);
                const dataPoint = param.seriesData.get(areaSeries) as { value: number } | undefined;
                const price = dataPoint?.value;

                // Calculate relative date for tooltip
                let displayDate = dateStr;
                const currentData = dataRef.current;

                // Helper for relative time (Moved inside or reuse existing)
                // We use the existing function but ensure inputs are valid
                if (currentData.length > 0) {
                    const lastTime = currentData[currentData.length - 1].time;
                    displayDate = getRelativeTime(dateStr, lastTime);
                } else {
                    // Fallback if dataRef empty (should not happen if chart visible)
                    displayDate = dateStr;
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
                                ${valueFormatterRef.current ? valueFormatterRef.current(price) : '₩' + Math.round(price).toLocaleString()}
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
    const prevDataLength = useRef(0);

    useEffect(() => {
        if (seriesRef.current && sortedData.length > 0) {
            const uniqueData = sortedData.filter((item, index, self) =>
                index === 0 || item.time !== self[index - 1].time
            );
            seriesRef.current.setData(uniqueData);

            seriesRef.current.setData(uniqueData);

            // Only fit content on INITIAL load
            if (chartRef.current && prevDataLength.current === 0) {
                chartRef.current.timeScale().fitContent();
            }
            // Always update length tracker
            prevDataLength.current = uniqueData.length;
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

    // Handle Average Price Line
    useEffect(() => {
        if (!seriesRef.current) return;

        // Clean up previous line if exists
        if (priceLineRef.current) {
            seriesRef.current.removePriceLine(priceLineRef.current);
            priceLineRef.current = null;
        }

        // Add new line if averagePrice exists
        if (averagePrice && averagePrice > 0) {
            priceLineRef.current = seriesRef.current.createPriceLine({
                price: averagePrice,
                color: '#8b5cf6', // Violet-500
                lineWidth: 2,
                lineStyle: 2, // Dashed
                axisLabelVisible: true,
                title: '평단가',
            });
        }
    }, [averagePrice]);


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
