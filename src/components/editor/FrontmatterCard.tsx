import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sliders, Calendar, User, Tag, ChevronDown, FileText } from 'lucide-react';

interface FrontmatterCardProps {
  rawYaml: string;
}

type YamlValue = string | string[] | boolean;

function parseYaml(yaml: string): Record<string, YamlValue> {
  const lines = yaml.split(/\r?\n/);
  const result: Record<string, YamlValue> = {};
  let currentListKey: string | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    // Multi-line YAML list item: "  - value"
    const listItemMatch = rawLine.match(/^\s+-\s+(.*)$/);
    if (listItemMatch && currentListKey) {
      const item = listItemMatch[1].trim().replace(/^['"]|['"]$/g, '');
      if (item) {
        const existing = result[currentListKey];
        if (Array.isArray(existing)) {
          existing.push(item);
        } else {
          result[currentListKey] = [item];
        }
      }
      continue;
    }

    const kvMatch = rawLine.match(/^([a-zA-Z0-9_.-]+):\s*(.*)$/);
    if (!kvMatch) {
      currentListKey = null;
      continue;
    }

    const key = kvMatch[1].trim();
    let val = kvMatch[2].trim();

    if (val === '') {
      // Potentially followed by multi-line list items
      result[key] = [];
      currentListKey = key;
      continue;
    }

    currentListKey = null;

    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }

    if (val.startsWith('[') && val.endsWith(']')) {
      result[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
    } else if (val === 'true' || val === 'false') {
      result[key] = val === 'true';
    } else {
      result[key] = val;
    }
  }

  // Drop empty placeholder arrays if no items followed
  for (const k of Object.keys(result)) {
    if (Array.isArray(result[k]) && (result[k] as string[]).length === 0) {
      delete result[k];
    }
  }

  return result;
}

function formatKeyLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const FrontmatterCard: React.FC<FrontmatterCardProps> = ({ rawYaml }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const data = useMemo(() => parseYaml(rawYaml), [rawYaml]);
  const entries = useMemo(() => Object.entries(data), [data]);

  if (entries.length === 0) return null;

  const titleValue = typeof data.title === 'string' ? data.title : undefined;

  return (
    <div className="mb-7 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/90 shadow-xs overflow-hidden text-xs not-prose select-none transition-colors">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full px-4 py-2.5 flex items-center justify-between cursor-pointer bg-neutral-50/90 dark:bg-neutral-800/60 hover:bg-neutral-100/90 dark:hover:bg-neutral-800 transition-colors border-b border-transparent data-[expanded=true]:border-neutral-200/80 dark:data-[expanded=true]:border-neutral-800 text-left"
        data-expanded={isExpanded}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Sliders className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
          <span className="font-semibold text-neutral-800 dark:text-neutral-100">
            Metadata
          </span>
          {titleValue && (
            <span className="font-normal text-neutral-500 dark:text-neutral-400 truncate">
              · {titleValue}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400 shrink-0 ml-2">
          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-neutral-200/60 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300">
            {entries.length} {entries.length === 1 ? 'field' : 'fields'}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="frontmatter-content"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.04, 0.62, 0.23, 0.98] }}
            className="overflow-hidden"
          >
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 bg-white dark:bg-neutral-900/50">
              {entries.map(([key, value]) => {
                const lowerKey = key.toLowerCase();

                return (
                  <div
                    key={key}
                    className={`flex items-start gap-2.5 min-w-0 ${
                      Array.isArray(value) ? 'sm:col-span-2 pt-1' : ''
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 font-medium shrink-0 min-w-[76px] pt-0.5">
                      {lowerKey === 'author' && <User className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />}
                      {lowerKey === 'date' && <Calendar className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />}
                      {lowerKey === 'tags' && <Tag className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />}
                      {!['author', 'date', 'tags'].includes(lowerKey) && (
                        <FileText className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />
                      )}
                      <span>{formatKeyLabel(key)}</span>
                    </span>

                    <div className="min-w-0 flex-1">
                      {Array.isArray(value) ? (
                        <div className="flex flex-wrap gap-1.5">
                          {value.map((item, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-brand-50 dark:bg-brand-500/15 text-brand-700 dark:text-brand-300 border border-brand-200/70 dark:border-brand-500/25 text-[11px] font-medium font-mono"
                            >
                              {lowerKey === 'tags' ? `#${item}` : item}
                            </span>
                          ))}
                        </div>
                      ) : typeof value === 'boolean' || (lowerKey === 'draft' && (value === 'true' || value === 'false')) ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            value === true || value === 'true'
                              ? 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25'
                              : 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25'
                          }`}
                        >
                          {lowerKey === 'draft'
                            ? value === true || value === 'true'
                              ? 'Draft'
                              : 'Published'
                            : String(value)}
                        </span>
                      ) : (
                        <span
                          className={`text-neutral-900 dark:text-neutral-100 break-words ${
                            lowerKey === 'date' ? 'font-mono' : 'font-medium'
                          }`}
                        >
                          {String(value)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
