import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, RotateCcw, Save } from 'lucide-react';
import {
  parseCalculatorBlock,
  updateCalculatorInputsInSource,
  type CalculatorInputField,
  type CalculatorOutputFormat,
} from './calculatorParser';
import { evaluateFormulaSet } from './mathEvaluator';
import { useLiveBlockContext } from '../LiveBlockContext';
import { LiveBlockShell, LiveBlockSyntaxError } from '../LiveBlockShell';

interface CalculatorBlockProps {
  rawSource: string;
}

function buildDefaultState(inputs: CalculatorInputField[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const field of inputs) {
    map[field.key] = field.defaultValue;
  }
  return map;
}

function formatOutputValue(
  val: number,
  format: CalculatorOutputFormat,
  currency: string,
  locale: string
): string {
  const safeVal = Number.isFinite(val) ? val : 0;
  const formattedNum = safeVal.toLocaleString(locale, {
    maximumFractionDigits: 2,
  });

  if (format === 'percent') return `${formattedNum}%`;
  if (format === 'number' || !currency) return formattedNum;
  return `${currency}${formattedNum}`;
}

const CalculatorInner: React.FC<{ rawSource: string }> = ({ rawSource }) => {
  const { theme, onUpdateFenceSource } = useLiveBlockContext();
  const parsed = useMemo(() => parseCalculatorBlock(rawSource), [rawSource]);

  const defaultValues = useMemo(
    () => (parsed.ok ? buildDefaultState(parsed.spec.inputs) : {}),
    [parsed]
  );

  const [values, setValues] = useState<Record<string, number>>(defaultValues);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setValues(defaultValues);
  }, [defaultValues]);

  if (!parsed.ok) {
    return (
      <LiveBlockSyntaxError
        blockName="Calculator"
        error={parsed.error}
        rawSource={rawSource}
      />
    );
  }

  const { spec } = parsed;
  const isDark = theme === 'dark';

  let computed: Record<string, number> = {};
  let evalError: string | null = null;
  try {
    computed = evaluateFormulaSet(spec.outputs, values);
  } catch (err) {
    evalError = err instanceof Error ? err.message : 'Formula evaluation error';
  }

  const isDirty = spec.inputs.some((f) => values[f.key] !== f.defaultValue);

  const handleSaveDefaults = () => {
    if (!onUpdateFenceSource) return;
    const nextRaw = updateCalculatorInputsInSource(rawSource, values);
    onUpdateFenceSource('calculator', rawSource, nextRaw);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1500);
  };

  const trackEmptyColor = isDark ? '#262626' : '#e5e5e5';

  return (
    <div className="my-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-2xs overflow-hidden transition-colors">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--elevated)] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center shrink-0 text-[#8257F5]">
            <Calculator className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold tracking-tight truncate text-[var(--text)]">
              {spec.title || 'Interactive Calculator'}
            </h4>
            {spec.subtitle ? (
              <p className="text-[11px] text-[var(--muted)] truncate">{spec.subtitle}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {spec.showReset && isDirty && (
            <button
              type="button"
              onClick={() => setValues(defaultValues)}
              className="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--subtle)] text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1 cursor-pointer transition-colors"
              title="Reset to Markdown defaults"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
          {spec.showSave && onUpdateFenceSource && (isDirty || savedNotice) && (
            <button
              type="button"
              onClick={handleSaveDefaults}
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Save className="w-3 h-3" />
              <span>{savedNotice ? 'Saved' : 'Save defaults'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div
        className={`p-4 sm:p-5 grid gap-5 ${
          spec.layout === 'stacked' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-12'
        }`}
      >
        {/* Inputs */}
        <div
          className={`space-y-3.5 ${
            spec.layout === 'stacked' ? '' : 'sm:col-span-7'
          }`}
        >
          {spec.inputs.map((field) => {
            const currentVal = values[field.key] ?? field.defaultValue;

            if (field.kind === 'slider') {
              const pct =
                field.max > field.min
                  ? ((currentVal - field.min) / (field.max - field.min)) * 100
                  : 0;
              return (
                <div
                  key={field.key}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--elevated)] p-3 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label className="font-medium text-[var(--text-secondary)]">
                      {field.label}
                    </label>
                    <span className="px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-xs font-mono font-semibold tabular-nums text-[var(--text)]">
                      {currentVal.toLocaleString(spec.locale)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={currentVal}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: Number.parseFloat(e.target.value),
                      }))
                    }
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#8257F5]"
                    style={{
                      background: `linear-gradient(to right, #8257F5 ${pct}%, ${trackEmptyColor} ${pct}%)`,
                    }}
                  />
                  <div className="flex justify-between text-[10px] font-mono text-[var(--text-subtle)] mt-1.5">
                    <span>{field.min.toLocaleString(spec.locale)}</span>
                    <span>{field.max.toLocaleString(spec.locale)}</span>
                  </div>
                </div>
              );
            }

            if (field.kind === 'toggle') {
              const isOn = currentVal === 1;
              return (
                <div
                  key={field.key}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--elevated)] px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {field.label}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isOn}
                    onClick={() =>
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: isOn ? 0 : 1,
                      }))
                    }
                    className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
                      isOn
                        ? 'bg-[#8257F5] justify-end'
                        : 'bg-[var(--border-strong)] justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                  </button>
                </div>
              );
            }

            if (field.kind === 'select') {
              return (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-xs font-medium text-[var(--text-secondary)]">
                    {field.label}
                  </label>
                  <select
                    value={currentVal}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: Number.parseFloat(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] text-xs font-medium outline-none focus:border-[var(--border-strong)] transition-colors"
                  >
                    {field.options.map((opt, idx) => (
                      <option key={idx} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            const isPercent = field.kind === 'percent';
            return (
              <div key={field.key} className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  {field.label}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={currentVal}
                    onChange={(e) => {
                      const num = Number.parseFloat(e.target.value);
                      setValues((prev) => ({
                        ...prev,
                        [field.key]: Number.isFinite(num) ? num : 0,
                      }));
                    }}
                    className={`w-full px-3 py-2 ${isPercent ? 'pr-7' : ''} rounded-lg border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)] text-xs font-mono tabular-nums outline-none focus:border-[var(--border-strong)] transition-colors`}
                  />
                  {isPercent ? (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[var(--muted)] pointer-events-none">
                      %
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* Outputs */}
        <div
          className={`space-y-2.5 ${
            spec.layout === 'stacked' ? '' : 'sm:col-span-5'
          }`}
        >
          {evalError ? (
            <div className="p-3 rounded-lg border border-amber-300/60 bg-amber-500/10 text-xs text-amber-600 dark:text-amber-300">
              {evalError}
            </div>
          ) : (
            spec.outputs.map((out, idx) => {
              const isHighlighted =
                out.highlight || (spec.outputs.every((o) => !o.highlight) && idx === 0);
              return (
                <div
                  key={out.key}
                  className={`rounded-lg border px-3.5 py-3 flex items-center justify-between gap-2 transition-colors ${
                    isHighlighted
                      ? 'border-[#8257F5]/35 bg-[#8257F5]/[0.06] dark:bg-[#8257F5]/[0.12]'
                      : 'border-[var(--border-subtle)] bg-[var(--elevated)]'
                  }`}
                >
                  <span
                    className={`text-xs font-medium ${
                      isHighlighted
                        ? 'text-[#6D3FE0] dark:text-[#BDA8FF]'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    {out.label}
                  </span>
                  <span className="text-base font-bold font-mono tabular-nums tracking-tight text-[var(--text)]">
                    {formatOutputValue(
                      computed[out.key] ?? 0,
                      out.format,
                      spec.currency,
                      spec.locale
                    )}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const CalculatorBlock: React.FC<CalculatorBlockProps> = ({ rawSource }) => {
  return (
    <LiveBlockShell blockName="Calculator" rawSource={rawSource}>
      <CalculatorInner rawSource={rawSource} />
    </LiveBlockShell>
  );
};
