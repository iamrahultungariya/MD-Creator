export type LiveBlockTheme = 'light' | 'dark';

export interface LiveBlockContextValue {
  theme: LiveBlockTheme;
  /**
   * Replaces a fenced code block's inner content in the Markdown document.
   * Used by interactive blocks (e.g., Custom Line Chart style save, Calculator save defaults).
   */
  onUpdateFenceSource?: (language: string, previousRaw: string, nextRaw: string) => void;
}

export type ChartType =
  | 'line'
  | 'area'
  | 'pie'
  | 'donut'
  | 'bar'
  | 'hbar'
  | 'radar'
  | 'scatter';

export interface ChartSeries {
  name: string;
  values: number[];
  color?: string;
}

export interface ChartStyleOptions {
  color: string;
  thickness: number;
  smooth: boolean;
  area: boolean;
  points: boolean;
}

export interface ChartSpec {
  type: ChartType;
  title?: string;
  labels: string[];
  series: ChartSeries[];
  colors?: string[];
  style: ChartStyleOptions;
}

export type ChartParseResult =
  | { ok: true; spec: ChartSpec }
  | { ok: false; error: string };
