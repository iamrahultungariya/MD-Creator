import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import {
  PieChart,
  BarChart,
  LineChart,
  RadarChart,
  ScatterChart,
} from 'echarts/charts';
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import type { ChartSpec } from '../types';
import { buildEChartsOption } from './chartOptions';
import { useLiveBlockContext } from '../LiveBlockContext';

echarts.use([
  PieChart,
  BarChart,
  LineChart,
  RadarChart,
  ScatterChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  SVGRenderer,
]);

interface EChartBlockProps {
  spec: ChartSpec;
}

export const EChartBlock: React.FC<EChartBlockProps> = ({ spec }) => {
  const { theme } = useLiveBlockContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  const isDark = theme === 'dark';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: 'svg' });
    instanceRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart) return;

    const option = buildEChartsOption(spec, {
      isDark,
      includeTitle: false,
      interactiveTooltip: true,
    });

    chart.setOption(option, true);
    requestAnimationFrame(() => chart.resize());
  }, [spec, isDark]);

  return (
    <div className="my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-4 shadow-2xs transition-colors">
      {spec.title ? (
        <h4 className="text-sm font-semibold mb-2 text-[var(--text)]">
          {spec.title}
        </h4>
      ) : null}
      <div ref={containerRef} className="w-full" style={{ width: '100%', height: 280 }} />
    </div>
  );
};
