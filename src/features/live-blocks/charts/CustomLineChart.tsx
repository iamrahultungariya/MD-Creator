import React, { useMemo, useState } from 'react';
import type { ChartSpec } from '../types';
import { useLiveBlockContext } from '../LiveBlockContext';

interface CustomLineChartProps {
  spec: ChartSpec;
  rawSource: string;
}

function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function buildLinearPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

export const CustomLineChart: React.FC<CustomLineChartProps> = ({ spec }) => {
  const { theme } = useLiveBlockContext();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const { style } = spec;
  const series = spec.series[0];
  const values = series?.values || [];

  const isDark = theme === 'dark';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const labelFill = isDark ? '#a3a3a3' : '#737373';

  const width = 640;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 34, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { minVal, maxVal, ticks, points } = useMemo(() => {
    const rawMin = Math.min(...values, 0);
    const rawMax = Math.max(...values, 1);
    const span = rawMax - rawMin || 1;
    const minV = rawMin < 0 ? rawMin - span * 0.1 : 0;
    const maxV = rawMax + span * 0.1;
    const range = maxV - minV || 1;

    const tickVals = Array.from({ length: 5 }, (_, idx) => minV + (range * idx) / 4);
    const pts = values.map((v, i) => {
      const x =
        values.length === 1
          ? pad.left + plotW / 2
          : pad.left + (i / (values.length - 1)) * plotW;
      const y = pad.top + plotH - ((v - minV) / range) * plotH;
      return { x, y, val: v, label: spec.labels[i] ?? '' };
    });

    return { minVal: minV, maxVal: maxV, ticks: tickVals, points: pts };
  }, [values, spec.labels, plotW, plotH, pad.left, pad.top]);

  const linePath = useMemo(
    () => (style.smooth ? buildSmoothPath(points) : buildLinearPath(points)),
    [points, style.smooth]
  );

  const areaPath = useMemo(() => {
    if (!style.area || points.length === 0) return '';
    const baseline = pad.top + plotH;
    return `${linePath} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z`;
  }, [linePath, points, style.area, pad.top, plotH]);

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const xStep = Math.max(1, Math.ceil(points.length / 8));

  return (
    <div className="my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-4 shadow-2xs transition-colors">
      {spec.title ? (
        <h4 className="text-sm font-semibold mb-2 text-[var(--text)]">
          {spec.title}
        </h4>
      ) : null}

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal Grid + Y Ticks */}
          {ticks.map((tick, idx) => {
            const range = maxVal - minVal || 1;
            const y = pad.top + plotH - ((tick - minVal) / range) * plotH;
            return (
              <g key={idx}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={pad.left + plotW}
                  y2={y}
                  stroke={gridStroke}
                  strokeDasharray="3 3"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill={labelFill}
                  className="font-mono"
                >
                  {Math.abs(tick) >= 1000 ? `${(tick / 1000).toFixed(1)}k` : Math.round(tick * 10) / 10}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          {style.area && areaPath ? (
            <path d={areaPath} fill={style.color} fillOpacity={isDark ? 0.18 : 0.14} />
          ) : null}

          {/* Main Line */}
          <path
            d={linePath}
            fill="none"
            stroke={style.color}
            strokeWidth={style.thickness}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Hover Vertical Guide */}
          {hovered ? (
            <line
              x1={hovered.x}
              y1={pad.top}
              x2={hovered.x}
              y2={pad.top + plotH}
              stroke={style.color}
              strokeOpacity={0.4}
              strokeDasharray="3 3"
            />
          ) : null}

          {/* Data Points & Hit Targets */}
          {points.map((pt, idx) => {
            const isActive = hoverIdx === idx;
            return (
              <g key={idx}>
                {(style.points || isActive) && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? Math.max(5, style.thickness + 2) : Math.max(3, style.thickness)}
                    fill={isDark ? '#141417' : '#ffffff'}
                    stroke={style.color}
                    strokeWidth={2}
                  />
                )}
                {idx % xStep === 0 && (
                  <text
                    x={pt.x}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill={labelFill}
                    className="font-sans"
                  >
                    {pt.label.length > 10 ? `${pt.label.slice(0, 9)}…` : pt.label}
                  </text>
                )}
                <rect
                  x={pt.x - (plotW / Math.max(points.length, 1)) / 2}
                  y={pad.top}
                  width={Math.max(18, plotW / Math.max(points.length, 1))}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        {hovered ? (
          <div
            className="pointer-events-none absolute top-2 px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-[11px] font-mono shadow-sm"
            style={{
              left: `${Math.min(82, Math.max(8, (hovered.x / width) * 100))}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <span className="opacity-70 mr-1.5">{hovered.label}:</span>
            <span className="font-semibold tabular-nums">{hovered.val.toLocaleString()}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
