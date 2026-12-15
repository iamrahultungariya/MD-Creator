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
import { DEFAULT_CHART_PALETTE } from './chartParser';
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

    const textColor = isDark ? '#d4d4d4' : '#404040';
    const mutedColor = isDark ? '#a3a3a3' : '#737373';
    const splitLineColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    const firstSeries = spec.series[0];

    const palette =
      spec.colors && spec.colors.length > 0
        ? spec.colors
        : spec.series.map((s, idx) => s.color || DEFAULT_CHART_PALETTE[idx % DEFAULT_CHART_PALETTE.length]);
    const customColors =
      spec.type === 'pie' || spec.type === 'donut' || spec.type === 'radar'
        ? [...palette, ...DEFAULT_CHART_PALETTE]
        : spec.series[0]?.color
        ? palette
        : DEFAULT_CHART_PALETTE;

    let option: Record<string, unknown> = {
      backgroundColor: 'transparent',
      color: customColors,
      tooltip: {
        trigger: spec.type === 'pie' || spec.type === 'donut' ? 'item' : 'axis',
        backgroundColor: isDark ? '#171717' : '#ffffff',
        borderColor: isDark ? '#262626' : '#e5e5e5',
        textStyle: { color: textColor, fontSize: 12 },
      },
      legend:
        spec.series.length > 1 || spec.type === 'pie' || spec.type === 'donut'
          ? {
              bottom: 0,
              textStyle: { color: mutedColor, fontSize: 11 },
            }
          : undefined,
    };

    if (spec.type === 'pie' || spec.type === 'donut') {
      option = {
        ...option,
        series: [
          {
            name: firstSeries?.name || 'Data',
            type: 'pie',
            radius: spec.type === 'donut' ? ['44%', '72%'] : '70%',
            center: ['50%', '46%'],
            label: { color: textColor, fontSize: 11 },
            data: spec.labels.map((name, idx) => ({
              name,
              value: firstSeries?.values[idx] ?? 0,
            })),
          },
        ],
      };
    } else if (spec.type === 'radar') {
      const maxVal = Math.max(...spec.series.flatMap((s) => s.values), 10);
      option = {
        ...option,
        tooltip: { trigger: 'item' },
        radar: {
          indicator: spec.labels.map((name) => ({ name, max: Math.ceil(maxVal * 1.1) })),
          axisName: { color: mutedColor, fontSize: 11 },
          splitLine: { lineStyle: { color: splitLineColor } },
          splitArea: { show: false },
        },
        series: [
          {
            type: 'radar',
            data: spec.series.map((s) => ({
              name: s.name,
              value: s.values,
            })),
          },
        ],
      };
    } else if (spec.type === 'scatter') {
      option = {
        ...option,
        grid: { left: 44, right: 20, top: 20, bottom: 36 },
        xAxis: {
          type: 'category',
          data: spec.labels,
          axisLabel: { color: mutedColor, fontSize: 11 },
          axisLine: { lineStyle: { color: splitLineColor } },
        },
        yAxis: {
          type: 'value',
          axisLabel: { color: mutedColor, fontSize: 11 },
          splitLine: { lineStyle: { color: splitLineColor } },
        },
        series: spec.series.map((s) => ({
          name: s.name,
          type: 'scatter',
          symbolSize: 11,
          data: s.values,
        })),
      };
    } else if (spec.type === 'hbar') {
      option = {
        ...option,
        grid: { left: 80, right: 24, top: 16, bottom: 32 },
        xAxis: {
          type: 'value',
          axisLabel: { color: mutedColor, fontSize: 11 },
          splitLine: { lineStyle: { color: splitLineColor } },
        },
        yAxis: {
          type: 'category',
          data: spec.labels,
          axisLabel: { color: mutedColor, fontSize: 11 },
          axisLine: { lineStyle: { color: splitLineColor } },
        },
        series: spec.series.map((s) => ({
          name: s.name,
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: { borderRadius: [0, 4, 4, 0] },
          data: s.values,
        })),
      };
    } else {
      const isLineLike = spec.type === 'line' || spec.type === 'area';
      option = {
        ...option,
        grid: { left: 44, right: 20, top: 20, bottom: spec.series.length > 1 ? 44 : 28 },
        xAxis: {
          type: 'category',
          data: spec.labels,
          axisLabel: { color: mutedColor, fontSize: 11 },
          axisLine: { lineStyle: { color: splitLineColor } },
        },
        yAxis: {
          type: 'value',
          axisLabel: { color: mutedColor, fontSize: 11 },
          splitLine: { lineStyle: { color: splitLineColor } },
        },
        series: spec.series.map((s) => ({
          name: s.name,
          type: isLineLike ? 'line' : 'bar',
          smooth: spec.style.smooth,
          lineStyle: isLineLike ? { width: spec.style.thickness } : undefined,
          areaStyle: spec.type === 'area' || spec.style.area ? { opacity: 0.16 } : undefined,
          barMaxWidth: 32,
          itemStyle: !isLineLike ? { borderRadius: [4, 4, 0, 0] } : undefined,
          data: s.values,
        })),
      };
    }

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
