import React from 'react';
import { parseChartBlock } from './chartParser';
import { CustomLineChart } from './CustomLineChart';
import { LiveBlockShell, LiveBlockSyntaxError } from '../LiveBlockShell';

const LazyEChartBlock = React.lazy(() =>
  import('./EChartBlock').then((m) => ({ default: m.EChartBlock }))
);

interface ChartBlockProps {
  rawSource: string;
}

export const ChartBlock: React.FC<ChartBlockProps> = ({ rawSource }) => {
  const parsed = parseChartBlock(rawSource);

  if (!parsed.ok) {
    return (
      <LiveBlockSyntaxError
        blockName="Chart"
        error={parsed.error}
        rawSource={rawSource}
      />
    );
  }

  const { spec } = parsed;

  // Route single-series interactive line charts to WriterMD's Custom Line Chart engine
  if (spec.type === 'line' && spec.series.length === 1) {
    return (
      <LiveBlockShell blockName="Line Chart" rawSource={rawSource}>
        <CustomLineChart spec={spec} rawSource={rawSource} />
      </LiveBlockShell>
    );
  }

  return (
    <LiveBlockShell
      blockName="Chart"
      rawSource={rawSource}
      loadingLabel="Loading chart engine..."
    >
      <LazyEChartBlock spec={spec} />
    </LiveBlockShell>
  );
};
