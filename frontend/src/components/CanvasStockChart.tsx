import { useEffect, useRef, useMemo, memo } from 'react';
import { createChart, ColorType, AreaSeries } from 'lightweight-charts';

interface CanvasStockChartProps {
    data: { time: string; value: number }[];
    currentPrice?: number;
    color?: string;
}

export const CanvasStockChart = memo(({
    data,
    currentPrice,
    color = '#3b82f6',
}: CanvasStockChartProps) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<ReturnType<typeof createChart> | null>(null);
    const seriesRef = useRef<any>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);

    // Determine Chart Color
    const chartColor = useMemo(() => {
        if (!data || data.length < 2) return color;
        const start = data[0].value;
        const end = currentPrice ?? data[data.length - 1].value;
        return end >= start ? '#ef4444' : '#3b82f6';
    }, [data, currentPrice, color]);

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

        // Create Chart
        const chart = createChart(chartContainerRef.current, {
            layout: {
                background: { type: ColorType.Solid, color: 'transparent' },
                textColor: '#64748B',
                fontFamily: "'VT323', monospace",
            },
            grid: {
                vertLines: { color: '#E2E8F0', style: 0, visible: false },
                horzLines: { color: '#E2E8F0', style: 0, visible: true },
            },
            rightPriceScale: {
                borderVisible: false,
                scaleMargins: {
                    top: 0.1,
                    bottom: 0.1,
                },
            },
            timeScale: {
                borderVisible: false,
                timeVisible: true,
                secondsVisible: false,
            },
            crosshair: {
                vertLine: {
                    width: 1,
                    color: '#94A3B8',
                    style: 3, // Dashed
                    labelBackgroundColor: '#94A3B8',
                },
                horzLine: {
                    color: '#94A3B8',
                    labelBackgroundColor: '#94A3B8',
                },
            },
            localization: {
                priceFormatter: (price: number) => '₩' + Math.round(price).toLocaleString(),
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
            lineWidth: 2,
            crosshairMarkerRadius: 5,
            crosshairMarkerBorderColor: 'white',
            crosshairMarkerBackgroundColor: chartColor,
        });

        seriesRef.current = areaSeries;

        // Set Data
        if (data && data.length > 0) {
            const sortedData = [...data].sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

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
                const price = param.seriesData.get(areaSeries) as number | undefined;

                if (price !== undefined) {
                    tooltipRef.current.style.display = 'flex';

                    // Smart Position Logic
                    const tooltipWidth = 130;
                    const tooltipHeight = 60;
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
                            ${dateStr}
                        </div>
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs text-slate-400 font-bold uppercase">PRICE</span>
                            <div class="text-lg font-bold text-slate-800 tabular-nums">
                                ₩${Math.round(price).toLocaleString()}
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
            resizeObserver.disconnect();
            chart.remove();
        };
    }, []);

    // Handle Data / Color Updates
    useEffect(() => {
        if (seriesRef.current && data.length > 0) {
            const sortedData = [...data].sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
            const uniqueData = sortedData.filter((item, index, self) =>
                index === 0 || item.time !== self[index - 1].time
            );
            seriesRef.current.setData(uniqueData);

            if (chartRef.current) {
                chartRef.current.timeScale().fitContent();
            }
        }
    }, [data]);

    // Handle Real-time Price Update
    useEffect(() => {
        if (!seriesRef.current || !data.length || currentPrice === undefined) return;

        // 1. Update the latest bar with the current price
        const lastDataPoint = data[data.length - 1];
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

    }, [currentPrice, chartColor, data]);


    return (
        <div className="relative w-full h-full group">
            <div ref={chartContainerRef} className="w-full h-full" />

            {/* Direct DOM Manipulation Tooltip */}
            <div
                ref={tooltipRef}
                className="absolute bg-white/95 backdrop-blur-sm border border-slate-200 shadow-lg px-3 py-2 rounded-lg pointer-events-none z-50 flex-col min-w-[120px]"
                style={{
                    display: 'none',
                    fontFamily: "'VT323', monospace",
                    transition: 'opacity 0.1s ease',
                }}
            />
        </div>
    );
});
