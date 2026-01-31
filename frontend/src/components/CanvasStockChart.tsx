import { useEffect, useRef, useState, useMemo } from 'react';
import { createChart, ColorType, AreaSeries } from 'lightweight-charts';

interface CanvasStockChartProps {
    data: { time: string; value: number }[];
    currentPrice?: number;
    color?: string;
}

export const CanvasStockChart = ({
    data,
    currentPrice,
    color = '#3b82f6',
}: CanvasStockChartProps) => {
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<ReturnType<typeof createChart> | null>(null);
    const seriesRef = useRef<any>(null);

    // Tooltip State
    const [tooltipData, setTooltipData] = useState<{
        price: number;
        dateStr: string;
        x: number;
        y: number;
        visible: boolean;
    } | null>(null);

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

        // Subscribe to Crosshair Move for Custom Tooltip
        chart.subscribeCrosshairMove((param) => {
            if (
                param.point === undefined ||
                !param.time ||
                param.point.x < 0 ||
                param.point.x > chartContainerRef.current!.clientWidth ||
                param.point.y < 0 ||
                param.point.y > chartContainerRef.current!.clientHeight
            ) {
                setTooltipData(null);
            } else {
                const dateStr = param.time as string;
                const price = param.seriesData.get(areaSeries) as number | undefined;

                if (price !== undefined) {
                    setTooltipData({
                        price,
                        dateStr,
                        x: param.point.x,
                        y: param.point.y,
                        visible: true
                    });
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
        // We assume the current price belongs to the last time point in the data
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

            {/* Custom Tooltip Overlay */}
            {tooltipData && (
                <div
                    className="absolute bg-white/95 backdrop-blur-sm border border-slate-200 shadow-lg px-3 py-2 rounded-lg pointer-events-none z-50 flex flex-col gap-1 min-w-[120px]"
                    style={{
                        left: Math.min(tooltipData.x + 15, (chartContainerRef.current?.clientWidth || 500) - 140),
                        top: Math.max(10, tooltipData.y - 40),
                        fontFamily: "'VT323', monospace"
                    }}
                >
                    <div className="text-slate-500 text-xs font-bold border-b border-slate-100 pb-1 mb-1">
                        {tooltipData.dateStr}
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400 font-bold uppercase">PRICE</span>
                        <div className="text-lg font-bold text-slate-800 tabular-nums">
                            ₩{Math.round(tooltipData.price).toLocaleString()}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
