import {
  EditorState,
  StateEffect,
  StateField,
  TransactionSpec,
} from '@codemirror/state';
import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';
import {
  Decoration,
  DecorationSet,
  EditorView,
  ViewPlugin,
  ViewUpdate,
} from '@codemirror/view';

export type LintRuleId =
  | 'skipped-heading-level'
  | 'inconsistent-list-indentation'
  | 'unclosed-code-fence'
  | 'undefined-link-reference'
  | 'empty-link-target';

export type LintRulesConfig = Record<LintRuleId, boolean>;

export const DEFAULT_LINT_RULES: LintRulesConfig = {
  'skipped-heading-level': true,
  'inconsistent-list-indentation': true,
  'unclosed-code-fence': true,
  'undefined-link-reference': true,
  'empty-link-target': true,
};

export const LINT_RULE_META: Record<
  LintRuleId,
  { label: string; description: string }
> = {
  'skipped-heading-level': {
    label: 'Skipped Heading Level',
    description: 'Flags heading jumps like H2 -> H4.',
  },
  'inconsistent-list-indentation': {
    label: 'Inconsistent List Indentation',
    description: 'Flags odd or mixed-tab indentation in nested lists.',
  },
  'unclosed-code-fence': {
    label: 'Unclosed Code Fence',
    description: 'Flags fenced code blocks missing a closing ``` or ~~~.',
  },
  'undefined-link-reference': {
    label: 'Undefined Link Reference',
    description: 'Flags [text][ref] links without a matching [ref]: definition.',
  },
  'empty-link-target': {
    label: 'Empty Link Target',
    description: 'Flags [text]() links with an empty destination.',
  },
};

export interface LintQuickFix {
  label: string;
  apply: (state: EditorState) => TransactionSpec | null;
}

export interface LintIssue {
  id: string;
  ruleId: LintRuleId;
  severity: 'warning' | 'error';
  message: string;
  from: number;
  to: number;
  line: number;
  col: number;
  quickFix?: LintQuickFix;
}

const setLintIssuesEffect = StateEffect.define<LintIssue[]>();

const lintDecorationsField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    decorations = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setLintIssuesEffect)) {
        const decos = effect.value
          .filter((issue) => issue.from < issue.to && issue.to <= tr.state.doc.length)
          .sort((a, b) => a.from - b.from || a.to - b.to)
          .map((issue) =>
            Decoration.mark({
              class:
                issue.severity === 'error'
                  ? 'cm-lint-error'
                  : 'cm-lint-warning',
              attributes: { title: `${issue.message}` },
            }).range(issue.from, issue.to)
          );
        return Decoration.set(decos, true);
      }
    }
    return decorations;
  },
  provide: (field) => EditorView.decorations.from(field),
});

function getLineCol(state: EditorState, pos: number): { line: number; col: number } {
  const clamped = Math.max(0, Math.min(pos, state.doc.length));
  const line = state.doc.lineAt(clamped);
  return { line: line.number, col: clamped - line.from + 1 };
}

function isRuleEnabled(
  rules: Partial<LintRulesConfig> | undefined,
  ruleId: LintRuleId
): boolean {
  if (!rules) return true;
  return rules[ruleId] !== false;
}

/**
 * Pure, incremental AST-aware Markdown linter using CodeMirror's syntaxTree(state).
 */
export function analyzeMarkdownLint(
  state: EditorState,
  enabledRules?: Partial<LintRulesConfig>
): LintIssue[] {
  const issues: LintIssue[] = [];
  const tree = ensureSyntaxTree(state, state.doc.length, 250) ?? syntaxTree(state);
  const codeRanges: Array<{ from: number; to: number }> = [];
  const definedRefs = new Set<string>();

  let prevHeadingLevel = 0;

  // Single AST pass to collect code ranges, link definitions, headings, code fences, and empty links
  tree.iterate({
    enter(node) {
      const name = node.name;

      if (
        name === 'FencedCode' ||
        name === 'CodeBlock' ||
        name === 'InlineCode' ||
        name === 'CodeText'
      ) {
        codeRanges.push({ from: node.from, to: node.to });

        if (name === 'FencedCode' && isRuleEnabled(enabledRules, 'unclosed-code-fence')) {
          const firstLine = state.doc.lineAt(node.from);
          const openMatch = firstLine.text.match(/^\s*(`{3,}|~{3,})/);
          if (openMatch) {
            const fence = openMatch[1];
            const fenceChar = fence[0];
            const fenceLen = fence.length;
            const lastLine = state.doc.lineAt(node.to);
            const closeRegex = new RegExp(`^\\s*${fenceChar}{${fenceLen},}\\s*$`);
            const isClosed =
              lastLine.number > firstLine.number && closeRegex.test(lastLine.text);

            if (!isClosed) {
              const { line, col } = getLineCol(state, firstLine.from);
              const closingFence = `\n${fenceChar.repeat(fenceLen)}`;
              issues.push({
                id: `unclosed-fence-${firstLine.from}`,
                ruleId: 'unclosed-code-fence',
                severity: 'error',
                message: `Unclosed code fence (${fenceChar.repeat(fenceLen)})`,
                from: firstLine.from,
                to: Math.min(firstLine.to, state.doc.length),
                line,
                col,
                quickFix: {
                  label: `Add closing ${fenceChar.repeat(fenceLen)}`,
                  apply: (s) => ({
                    changes: {
                      from: s.doc.length,
                      to: s.doc.length,
                      insert: closingFence,
                    },
                  }),
                },
              });
            }
          }
        }
        return false; // do not descend into code blocks for prose rules
      }

      // Link reference definition [id]: url
      if (name === 'LinkReference') {
        const text = state.sliceDoc(node.from, node.to);
        const match = text.match(/^\s*\[([^\]]+)\]:/);
        if (match) {
          definedRefs.add(match[1].trim().toLowerCase());
        }
      }

      // 1. Skipped heading level
      if (
        name.startsWith('ATXHeading') &&
        isRuleEnabled(enabledRules, 'skipped-heading-level')
      ) {
        const level = Number(name.replace('ATXHeading', ''));
        if (!Number.isNaN(level) && level >= 1 && level <= 6) {
          if (prevHeadingLevel > 0 && level > prevHeadingLevel + 1) {
            const targetLevel = prevHeadingLevel + 1;
            const lineObj = state.doc.lineAt(node.from);
            const { line, col } = getLineCol(state, node.from);
            const hashMatch = lineObj.text.match(/^(\s*)(#{1,6})/);
            if (hashMatch) {
              const hashFrom = lineObj.from + hashMatch[1].length;
              const hashTo = hashFrom + hashMatch[2].length;
              issues.push({
                id: `heading-skip-${node.from}`,
                ruleId: 'skipped-heading-level',
                severity: 'warning',
                message: `Heading level skipped from H${prevHeadingLevel} to H${level}`,
                from: node.from,
                to: Math.min(node.to, lineObj.to),
                line,
                col,
                quickFix: {
                  label: `Change to H${targetLevel}`,
                  apply: () => ({
                    changes: {
                      from: hashFrom,
                      to: hashTo,
                      insert: '#'.repeat(targetLevel),
                    },
                  }),
                },
              });
            }
          }
          prevHeadingLevel = level;
        }
      }

      // 5. Empty link target [text]() or ![alt]()
      if (
        (name === 'Link' || name === 'Image') &&
        isRuleEnabled(enabledRules, 'empty-link-target')
      ) {
        const linkFrom = node.from;
        const linkTo = node.to;
        const raw = state.sliceDoc(linkFrom, linkTo);
        const emptyMatch = raw.match(/^(!?)\[([^\]]*)\]\(\s*\)$/);
        if (emptyMatch) {
          const { line, col } = getLineCol(state, linkFrom);
          const innerLabel = emptyMatch[2];
          issues.push({
            id: `empty-link-${linkFrom}`,
            ruleId: 'empty-link-target',
            severity: 'warning',
            message: `Empty link target for "${innerLabel || 'link'}"`,
            from: linkFrom,
            to: linkTo,
            line,
            col,
            quickFix: {
              label: 'Unwrap empty link',
              apply: () => ({
                changes: {
                  from: linkFrom,
                  to: linkTo,
                  insert: innerLabel,
                },
              }),
            },
          });
        }
      }
    },
  });

  const isInsideCode = (pos: number) =>
    codeRanges.some((r) => pos >= r.from && pos <= r.to);

  // Also collect reference definitions by line in case Lezer didn't emit LinkReference
  for (let i = 1; i <= state.doc.lines; i++) {
    const lineObj = state.doc.line(i);
    if (isInsideCode(lineObj.from)) continue;
    const defMatch = lineObj.text.match(/^\s{0,3}\[([^\]^]+)\]:\s*\S*/);
    if (defMatch) {
      definedRefs.add(defMatch[1].trim().toLowerCase());
    }
  }

  // 2. Inconsistent list indentation
  if (isRuleEnabled(enabledRules, 'inconsistent-list-indentation')) {
    const indentStack: number[] = [];
    for (let i = 1; i <= state.doc.lines; i++) {
      const lineObj = state.doc.line(i);
      if (isInsideCode(lineObj.from)) {
        indentStack.length = 0;
        continue;
      }
      const listMatch = lineObj.text.match(/^([ \t]*)([-*+]|\d+[.)])\s+/);
      if (!listMatch) {
        if (lineObj.text.trim() === '') {
          // blank line doesn't necessarily reset, wait for non-list block
        } else if (!/^\s+/.test(lineObj.text)) {
          indentStack.length = 0;
        }
        continue;
      }

      const rawIndent = listMatch[1];
      const hasTab = rawIndent.includes('\t');
      const spaceLen = rawIndent.replace(/\t/g, '  ').length;

      while (indentStack.length > 0 && spaceLen < indentStack[indentStack.length - 1]) {
        indentStack.pop();
      }

      const parentIndent = indentStack.length > 0 ? indentStack[indentStack.length - 1] : 0;
      const isRoot = indentStack.length === 0;
      let expectedIndent: number | null = null;

      if (hasTab) {
        expectedIndent = Math.round(spaceLen / 2) * 2;
      } else if (isRoot && spaceLen > 0 && spaceLen < 4) {
        expectedIndent = 0;
      } else if (spaceLen > parentIndent) {
        const delta = spaceLen - parentIndent;
        if (delta % 2 !== 0 || delta > 4) {
          expectedIndent = parentIndent + 2;
        }
      }

      if (expectedIndent !== null && (hasTab || expectedIndent !== spaceLen)) {
        const { line, col } = getLineCol(state, lineObj.from);
        const fixIndent = ' '.repeat(expectedIndent);
        issues.push({
          id: `list-indent-${lineObj.from}`,
          ruleId: 'inconsistent-list-indentation',
          severity: 'warning',
          message: hasTab
            ? 'Tab character in list indentation (use spaces)'
            : `Inconsistent list indentation (${spaceLen} spaces; expected ${expectedIndent})`,
          from: lineObj.from,
          to: Math.max(lineObj.from + 1, lineObj.from + rawIndent.length),
          line,
          col,
          quickFix: {
            label: `Normalize to ${expectedIndent} spaces`,
            apply: () => ({
              changes: {
                from: lineObj.from,
                to: lineObj.from + rawIndent.length,
                insert: fixIndent,
              },
            }),
          },
        });
        indentStack.push(expectedIndent);
      } else {
        if (indentStack.length === 0 || spaceLen > parentIndent) {
          indentStack.push(spaceLen);
        }
      }
    }
  }

  // 4. Undefined link reference ([text][ref] or [ref][])
  if (isRuleEnabled(enabledRules, 'undefined-link-reference')) {
    const refRegex = /\[([^\]\n]+)\]\[([^\]\n]*)\]/g;
    for (let i = 1; i <= state.doc.lines; i++) {
      const lineObj = state.doc.line(i);
      if (isInsideCode(lineObj.from)) continue;
      // Skip link definition lines themselves
      if (/^\s{0,3}\[[^\]]+\]:/.test(lineObj.text)) continue;

      refRegex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = refRegex.exec(lineObj.text)) !== null) {
        const pos = lineObj.from + match.index;
        if (isInsideCode(pos)) continue;

        const labelText = match[1].trim();
        const refId = (match[2].trim() || labelText).toLowerCase();
        if (!refId || refId.startsWith('^')) continue; // ignore footnotes

        if (!definedRefs.has(refId)) {
          const { line, col } = getLineCol(state, pos);
          const displayRef = match[2].trim() || labelText;
          issues.push({
            id: `undef-ref-${pos}`,
            ruleId: 'undefined-link-reference',
            severity: 'warning',
            message: `Undefined link reference "[${displayRef}]"`,
            from: pos,
            to: pos + match[0].length,
            line,
            col,
            quickFix: {
              label: `Add [${displayRef}]: definition`,
              apply: (s) => ({
                changes: {
                  from: s.doc.length,
                  to: s.doc.length,
                  insert: `\n\n[${displayRef}]: https://example.com`,
                },
              }),
            },
          });
        }
      }
    }
  }

  return issues.sort((a, b) => a.line - b.line || a.col - b.col);
}

/**
 * Applies all quick fixes sequentially into a single atomic TransactionSpec.
 */
export function computeFixAllLintTransaction(
  state: EditorState,
  enabledRules?: Partial<LintRulesConfig>
): TransactionSpec | null {
  let current = state;
  const maxSteps = 50;

  for (let step = 0; step < maxSteps; step++) {
    const issues = analyzeMarkdownLint(current, enabledRules);
    const fixable = issues.find((i) => Boolean(i.quickFix));
    if (!fixable || !fixable.quickFix) break;
    const spec = fixable.quickFix.apply(current);
    if (!spec) break;
    const nextState = current.update(spec).state;
    if (nextState.doc.toString() === current.doc.toString()) break;
    current = nextState;
  }

  const nextDoc = current.doc.toString();
  if (nextDoc === state.doc.toString()) return null;

  return {
    changes: {
      from: 0,
      to: state.doc.length,
      insert: nextDoc,
    },
  };
}

export interface MarkdownLinterOptions {
  enabledRef: { current: boolean };
  rulesRef: { current: LintRulesConfig };
  onIssuesChangeRef: { current: ((issues: LintIssue[]) => void) | undefined };
  debounceMs?: number;
}

export function createMarkdownLinterExtension(options: MarkdownLinterOptions) {
  const debounceMs = options.debounceMs ?? 350;

  const plugin = ViewPlugin.fromClass(
    class {
      private timer: ReturnType<typeof setTimeout> | null = null;

      constructor(private view: EditorView) {
        this.scheduleLint(50);
      }

      update(update: ViewUpdate) {
        if (update.docChanged) {
          this.scheduleLint(debounceMs);
        }
      }

      scheduleLint(delay: number) {
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => {
          this.timer = null;
          if (!options.enabledRef.current) {
            this.view.dispatch({ effects: setLintIssuesEffect.of([]) });
            options.onIssuesChangeRef.current?.([]);
            return;
          }
          const issues = analyzeMarkdownLint(
            this.view.state,
            options.rulesRef.current
          );
          this.view.dispatch({ effects: setLintIssuesEffect.of(issues) });
          options.onIssuesChangeRef.current?.(issues);
        }, delay);
      }

      destroy() {
        if (this.timer) clearTimeout(this.timer);
      }
    }
  );

  return [lintDecorationsField, plugin];
}
