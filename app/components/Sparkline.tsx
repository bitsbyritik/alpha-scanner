'use client';

import { useEffect, useRef, useState } from 'react';
import type { UTCTimestamp } from 'lightweight-charts';

interface SparkPoint {
  time: number;
  value: number;
}

interface SparklineProps {
  address: string;
  positive?: boolean;
}

export default function Sparkline({ address, positive }: SparklineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<{ remove: () => void } | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let destroyed = false;

    async function init() {
      if (!containerRef.current) return;

      const res = await fetch(`/api/price-history/${address}`);
      const { data }: { data: SparkPoint[] } = await res.json();
      if (destroyed || !containerRef.current || data.length < 2) return;

      const lc = await import('lightweight-charts');
      if (destroyed || !containerRef.current) return;

      const upColor = '#00ff88';
      const downColor = '#ff3b5c';
      const color = positive !== false ? upColor : downColor;

      const chart = lc.createChart(containerRef.current, {
        width: 120,
        height: 40,
        layout: {
          background: { type: lc.ColorType.Solid, color: 'transparent' },
          textColor: 'transparent',
        },
        grid: { vertLines: { visible: false }, horzLines: { visible: false } },
        crosshair: { mode: lc.CrosshairMode.Hidden },
        rightPriceScale: { visible: false },
        leftPriceScale: { visible: false },
        timeScale: { visible: false, borderVisible: false },
        handleScroll: false,
        handleScale: false,
      });

      const series = chart.addSeries(lc.AreaSeries, {
        lineColor: color,
        topColor: `${color}33`,
        bottomColor: `${color}00`,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        crosshairMarkerVisible: false,
      });

      const chartData = data.map(p => ({ time: p.time as UTCTimestamp, value: p.value }));
      series.setData(chartData);
      chart.timeScale().fitContent();

      chartRef.current = chart;
      setLoaded(true);
    }

    init();

    return () => {
      destroyed = true;
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [address, positive]);

  return (
    <div className="relative" style={{ width: 120, height: 40 }}>
      {!loaded && (
        <div
          className="absolute inset-0 rounded skeleton"
          style={{ width: 120, height: 40 }}
        />
      )}
      <div ref={containerRef} style={{ width: 120, height: 40 }} />
    </div>
  );
}
