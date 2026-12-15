import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useLiveBlockContext } from '../LiveBlockContext';

interface LiveLayoutProps {
  layoutType: string;
  cols?: string;
  label?: string;
  value?: string;
  delta?: string;
  status?: string;
  title?: string;
  children?: React.ReactNode;
}

const ColumnsBlock: React.FC<{ cols?: string; children?: React.ReactNode }> = ({
  cols,
  children,
}) => {
  const numCols = cols === '3' ? 3 : 2;
  return (
    <div
      className={`my-4 grid gap-4 grid-cols-1 ${
        numCols === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
      } [&>*]:min-w-0`}
    >
      {children}
    </div>
  );
};

const MetricCardBlock: React.FC<{
  label?: string;
  value?: string;
  delta?: string;
  children?: React.ReactNode;
}> = ({ label, value, delta, children }) => {
  const { theme } = useLiveBlockContext();
  const isDark = theme === 'dark';
  const isNegative = delta?.trim().startsWith('-');
  const isPositive = delta?.trim().startsWith('+');

  return (
    <div className="my-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-4 shadow-2xs transition-colors">
      {label ? (
        <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
          {label}
        </div>
      ) : null}
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold tracking-tight tabular-nums">
          {value ?? '—'}
        </span>
        {delta ? (
          <span
            className={`text-xs font-semibold tabular-nums px-2 py-0.5 rounded-full ${
              isPositive
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : isNegative
                ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                : 'bg-neutral-500/10 text-neutral-600 dark:text-neutral-300'
            }`}
          >
            {delta}
          </span>
        ) : null}
      </div>
      {children ? <div className="mt-2 text-xs opacity-80">{children}</div> : null}
    </div>
  );
};

const TabsBlock: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { theme } = useLiveBlockContext();
  const isDark = theme === 'dark';
  const [activeIdx, setActiveIdx] = useState(0);

  const tabElements = React.Children.toArray(children).filter((child): child is React.ReactElement<any> => {
    if (!React.isValidElement(child)) return false;
    const props = child.props as Record<string, unknown>;
    return props['data-live-layout'] === 'tab' || props.layoutType === 'tab';
  });

  if (tabElements.length === 0) {
    return <div className="my-4">{children}</div>;
  }

  const safeIdx = Math.min(activeIdx, tabElements.length - 1);

  return (
    <div className="my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] overflow-hidden shadow-2xs">
      <div className="flex items-center gap-1 px-3 pt-2 border-b border-[var(--border-subtle)] bg-[var(--elevated)] overflow-x-auto">
        {tabElements.map((tabEl, idx) => {
          const elProps = tabEl.props as Record<string, unknown>;
          const tabLabel = String(elProps['data-label'] || elProps.label || `Tab ${idx + 1}`);
          const active = idx === safeIdx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`px-3 py-1.5 text-xs font-medium rounded-t-md border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-[#8257F5] text-[var(--text)] bg-[var(--surface)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {tabLabel}
            </button>
          );
        })}
      </div>
      <div className="p-4 text-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
        {(tabElements[safeIdx].props as { children?: React.ReactNode }).children}
      </div>
    </div>
  );
};

const CollapsibleBlock: React.FC<{ title?: string; children?: React.ReactNode }> = ({
  title,
  children,
}) => {
  const { theme } = useLiveBlockContext();
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(false);

  return (
    <div className="my-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold cursor-pointer transition-colors hover:bg-[var(--elevated)] text-[var(--text)]"
      >
        <ChevronRight
          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${open ? 'rotate-90' : ''}`}
        />
        <span>{title || 'Details'}</span>
      </button>
      {open ? (
        <div className="px-4 py-3 border-t border-[var(--border-subtle)] text-sm [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
          {children}
        </div>
      ) : null}
    </div>
  );
};

const ProgressBlock: React.FC<{
  label?: string;
  value?: string;
  status?: string;
}> = ({ label, value, status }) => {
  const { theme } = useLiveBlockContext();
  const isDark = theme === 'dark';
  const numeric = Number.parseFloat(value || '0');
  const pct = Number.isFinite(numeric) ? Math.min(100, Math.max(0, numeric)) : 0;

  return (
    <div className="my-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] p-3.5 shadow-2xs">
      <div className="flex items-center justify-between gap-2 text-xs mb-2">
        <span className="font-semibold text-[var(--text)]">
          {label || 'Progress'}
        </span>
        <div className="flex items-center gap-2">
          {status ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--subtle)] text-[var(--text-secondary)]">
              {status}
            </span>
          ) : null}
          <span className="font-mono font-semibold tabular-nums text-[var(--muted)]">
            {pct}%
          </span>
        </div>
      </div>
      <div className="w-full h-2 rounded-full overflow-hidden bg-[var(--subtle)]">
        <div
          className="h-full rounded-full bg-[#8257F5] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export const LiveLayoutRenderer: React.FC<LiveLayoutProps> = ({
  layoutType,
  cols,
  label,
  value,
  delta,
  status,
  title,
  children,
}) => {
  switch (layoutType) {
    case 'columns':
      return <ColumnsBlock cols={cols}>{children}</ColumnsBlock>;
    case 'metric':
      return (
        <MetricCardBlock label={label} value={value} delta={delta}>
          {children}
        </MetricCardBlock>
      );
    case 'tabs':
      return <TabsBlock>{children}</TabsBlock>;
    case 'details':
      return <CollapsibleBlock title={title || label}>{children}</CollapsibleBlock>;
    case 'progress':
      return <ProgressBlock label={label} value={value} status={status} />;
    default:
      return <div>{children}</div>;
  }
};
