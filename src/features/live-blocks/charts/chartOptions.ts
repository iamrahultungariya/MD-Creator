import type { ChartSpec } from '../types';
import { DEFAULT_CHART_PALETTE } from './chartParser';

export interface BuildChartOptionSettings {
  isDark: boolean;
  includeTitle?: boolean;
  interactiveTooltip?: boolean;
}

/**
 * Builds a deterministic ECharts option object for any ChartSpec.
 * Shared between live interactive EChartBlock previews and Typst SVG PDF exports.
 */
export function buildEChartsOption(
  spec: ChartSpec,
  { isDark, includeTitle = false, interactiveTooltip = true }: BuildChartOptionSettings,
): Record<string, unknown> {
  const textColor = isDark ? '#e5e7eb' : '#262626';
  const mutedColor = isDark ? '#a3a3a3' : '#525252';
  const splitLineColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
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
    animation: interactiveTooltip,
    backgroundColor: 'transparent',
    color: customColors,
    title:
      includeTitle && spec.title
        ? {
            text: spec.title,
            left: 12,
            top: 8,
            textStyle: { color: textColor, fontSize: 14, fontWeight: 600 },
          }
        : undefined,
    tooltip: interactiveTooltip
      ? {
          trigger: spec.type === 'pie' || spec.type === 'donut' ? 'item' : 'axis',
          backgroundColor: isDark ? '#171717' : '#ffffff',
          borderColor: isDark ? '#262626' : '#e5e5e5',
          textStyle: { color: textColor, fontSize: 12 },
        }
      : undefined,
    legend:
      spec.series.length > 1 || spec.type === 'pie' || spec.type === 'donut'
        ? {
            bottom: 4,
            textStyle: { color: mutedColor, fontSize: 11 },
          }
        : undefined,
  };

  const topOffset = includeTitle && spec.title ? 44 : 20;

  if (spec.type === 'pie' || spec.type === 'donut') {
    option = {
      ...option,
      series: [
        {
          name: firstSeries?.name || 'Data',
          type: 'pie',
          radius: spec.type === 'donut' ? ['44%', '70%'] : '68%',
          center: ['50%', includeTitle && spec.title ? '50%' : '46%'],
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
      tooltip: interactiveTooltip ? { trigger: 'item' } : undefined,
      radar: {
        center: ['50%', includeTitle && spec.title ? '54%' : '50%'],
        radius: '64%',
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
      grid: { left: 48, right: 20, top: topOffset, bottom: 36 },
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
      grid: { left: 84, right: 24, top: topOffset, bottom: 32 },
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
      grid: { left: 48, right: 20, top: topOffset, bottom: spec.series.length > 1 ? 44 : 30 },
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
        showSymbol: spec.style.points,
        lineStyle: isLineLike ? { width: spec.style.thickness } : undefined,
        areaStyle: spec.type === 'area' || spec.style.area ? { opacity: 0.16 } : undefined,
        barMaxWidth: 32,
        itemStyle: !isLineLike ? { borderRadius: [4, 4, 0, 0] } : undefined,
        data: s.values,
      })),
    };
  }

  return option;
}
