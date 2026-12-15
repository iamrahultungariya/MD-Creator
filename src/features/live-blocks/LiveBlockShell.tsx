import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface LiveBlockErrorBoundaryProps {
  blockName: string;
  rawSource?: string;
  children: React.ReactNode;
}

interface LiveBlockErrorBoundaryState {
  error: Error | null;
}

export class LiveBlockErrorBoundary extends React.Component<
  LiveBlockErrorBoundaryProps,
  LiveBlockErrorBoundaryState
> {
  constructor(props: LiveBlockErrorBoundaryProps) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): LiveBlockErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: LiveBlockErrorBoundaryProps): void {
    if (prevProps.rawSource !== this.props.rawSource && this.state.error) {
      this.setState({ error: null });
    }
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return (
        <LiveBlockSyntaxError
          blockName={this.props.blockName}
          error={this.state.error.message}
          rawSource={this.props.rawSource}
        />
      );
    }
    return this.props.children;
  }
}

interface LiveBlockSyntaxErrorProps {
  blockName: string;
  error: string;
  rawSource?: string;
}

export const LiveBlockSyntaxError: React.FC<LiveBlockSyntaxErrorProps> = ({
  blockName,
  error,
  rawSource,
}) => {
  return (
    <div className="my-4 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 p-3.5 text-xs">
      <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>{blockName} syntax issue: {error}</span>
      </div>
      {rawSource ? (
        <pre className="mt-2.5 p-2.5 rounded bg-black/5 dark:bg-white/5 text-[11px] font-mono overflow-x-auto text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">
          {rawSource}
        </pre>
      ) : null}
    </div>
  );
};

interface LiveBlockShellProps {
  blockName: string;
  rawSource?: string;
  loadingLabel?: string;
  children: React.ReactNode;
}

export const LiveBlockShell: React.FC<LiveBlockShellProps> = ({
  blockName,
  rawSource,
  loadingLabel = 'Loading interactive block...',
  children,
}) => {
  return (
    <LiveBlockErrorBoundary blockName={blockName} rawSource={rawSource}>
      <React.Suspense
        fallback={
          <div className="my-4 p-5 rounded-xl border border-[var(--border)] bg-[var(--elevated)] flex items-center justify-center gap-2 text-xs font-mono text-[var(--muted)]">
            <span className="w-2 h-2 rounded-full bg-[#8257F5] animate-pulse" />
            <span>{loadingLabel}</span>
          </div>
        }
      >
        {children}
      </React.Suspense>
    </LiveBlockErrorBoundary>
  );
};
