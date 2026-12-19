import React, { useState, useMemo } from 'react';
import { Sparkles, Palette, MousePointerClick, Zap, Wrench, Search, X, ChevronDown, ChevronRight } from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { Footer } from '../components/home/Footer';
import {
  CHANGELOG_RELEASES,
  CHANGELOG_SECTIONS,
  ChangelogSectionId,
} from '../data/changelogData';

type FilterType = 'all' | ChangelogSectionId;

const SECTION_ICONS: Record<ChangelogSectionId, React.ReactNode> = {
  'new-features': <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-400" />,
  ui: <Palette className="w-4 h-4 text-brand-600 dark:text-brand-400" />,
  ux: <MousePointerClick className="w-4 h-4 text-brand-600 dark:text-brand-400" />,
  performance: <Zap className="w-4 h-4 text-brand-600 dark:text-brand-400" />,
  fixes: <Wrench className="w-4 h-4 text-brand-600 dark:text-brand-400" />,
};

export const ChangelogPage: React.FC = () => {
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedReleases, setExpandedReleases] = useState<Record<string, boolean>>({});

  const release = CHANGELOG_RELEASES[0];
  const previousReleases = CHANGELOG_RELEASES.slice(1);

  const togglePreviousRelease = (version: string) => {
    setExpandedReleases((prev) => ({ ...prev, [version]: !prev[version] }));
  };

  const sectionCounts = useMemo(() => {
    const counts: Record<ChangelogSectionId, number> = {
      'new-features': 0,
      ui: 0,
      ux: 0,
      performance: 0,
      fixes: 0,
    };
    if (!release) return counts;
    for (const item of release.items) {
      counts[item.section] += 1;
    }
    return counts;
  }, [release]);

  const groupedSections = useMemo(() => {
    if (!release) return [];
    const query = searchQuery.trim().toLowerCase();

    return CHANGELOG_SECTIONS.filter(
      (sec) => selectedFilter === 'all' || sec.id === selectedFilter
    )
      .map((sec) => {
        const items = release.items.filter((item) => {
          if (item.section !== sec.id) return false;
          if (!query) return true;
          return (
            item.title.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            (item.badge && item.badge.toLowerCase().includes(query))
          );
        });
        return { ...sec, items };
      })
      .filter((sec) => sec.items.length > 0);
  }, [release, selectedFilter, searchQuery]);

  const totalVisibleItems = useMemo(
    () => groupedSections.reduce((sum, s) => sum + s.items.length, 0),
    [groupedSections]
  );

  const jumpToSection = (sectionId: ChangelogSectionId) => {
    setSelectedFilter('all');
    requestAnimationFrame(() => {
      const el = document.getElementById(`section-${sectionId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  if (!release) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] font-sans selection:bg-brand-500/20">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        {/* Release Hero Card */}
        <header className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)] uppercase tracking-wider">
              <span>Changelog</span>
              <span>/</span>
              <span className="text-[var(--text)] font-semibold">{release.versionLabel}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-sm text-[11px] font-mono font-semibold bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/25">
                {release.tag === 'Major' ? 'Major Update' : 'Latest Release'}
              </span>
              <time
                dateTime={release.date}
                className="px-2.5 py-0.5 rounded-sm text-[11px] font-mono text-[var(--muted)] bg-[var(--elevated)] border border-[var(--border)]"
              >
                {release.date}
              </time>
            </div>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--text)]">
              {release.versionLabel} — {release.title}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
              {release.summary}
            </p>
          </div>

          {/* Release Summary Strip */}
          {release.metrics && release.metrics.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {release.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="px-3.5 py-2.5 rounded-sm bg-[var(--elevated)] border border-[var(--border)]"
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                    {metric.label}
                  </div>
                  <div className="text-sm font-mono font-semibold text-[var(--text)] mt-0.5">
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Section Quick Jump */}
          <div className="pt-2 border-t border-[var(--border)] flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-[var(--muted)] mr-1">Sections:</span>
            {CHANGELOG_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => jumpToSection(sec.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] bg-[var(--elevated)] border border-[var(--border)] hover:border-brand-500 transition-colors cursor-pointer"
              >
                <span>{sec.label}</span>
                <span className="text-[10px] font-mono text-[var(--muted)]">
                  {sectionCounts[sec.id]}
                </span>
              </button>
            ))}
          </div>
        </header>

        {/* Filter Tabs & Search Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border)] rounded-md p-2.5">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 md:pb-0">
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                selectedFilter === 'all'
                  ? 'bg-brand-600 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--elevated)]'
              }`}
            >
              All ({release.items.length})
            </button>

            {CHANGELOG_SECTIONS.map((sec) => {
              const isSelected = selectedFilter === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedFilter(sec.id)}
                  className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-brand-600 text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--elevated)]'
                  }`}
                >
                  {sec.label} ({sectionCounts[sec.id]})
                </button>
              );
            })}
          </div>

          <div className="relative md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${release.versionLabel} changes...`}
              className="w-full pl-8 pr-8 py-1.5 rounded-sm bg-[var(--elevated)] border border-[var(--border-strong)] text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Structured Sections */}
        {totalVisibleItems === 0 ? (
          <div className="py-16 text-center space-y-3 border border-dashed border-[var(--border-strong)] bg-[var(--surface)] rounded-md px-4">
            <p className="text-sm font-semibold text-[var(--text)]">
              No matching changes found
            </p>
            <p className="text-xs text-[var(--muted)]">
              Try a different search word or reset the filter to view all {release.versionLabel} updates.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedFilter('all');
                setSearchQuery('');
              }}
              className="mt-2 px-3.5 py-1.5 rounded-sm text-xs font-semibold bg-brand-600 hover:bg-brand-500 text-white cursor-pointer"
            >
              Show All Changes
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {groupedSections.map((section) => (
              <section
                key={section.id}
                id={`section-${section.id}`}
                className="scroll-mt-24 space-y-4"
              >
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-sm bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center shrink-0">
                      {SECTION_ICONS[section.id]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base sm:text-lg font-semibold text-[var(--text)]">
                          {section.label}
                        </h2>
                        <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-mono font-medium bg-[var(--elevated)] border border-[var(--border)] text-[var(--muted)]">
                          {section.items.length}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {section.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {section.items.map((item, idx) => (
                    <article
                      key={`${section.id}-${idx}`}
                      className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--border-strong)] transition-colors"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[var(--text)] leading-snug">
                            {item.title}
                          </h3>
                          {item.badge && (
                            <span className="shrink-0 px-2 py-0.5 rounded-sm text-[10px] font-mono font-medium text-[var(--muted)] bg-[var(--elevated)] border border-[var(--border)]">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* Previous Releases (Collapsible) */}
        {previousReleases.length > 0 && (
          <section className="pt-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
              <h2 className="text-base sm:text-lg font-semibold text-[var(--text)]">
                Previous Releases
              </h2>
              <span className="text-xs font-mono text-[var(--muted)]">
                {previousReleases.length} {previousReleases.length === 1 ? 'version' : 'versions'}
              </span>
            </div>

            <div className="space-y-3">
              {previousReleases.map((prevRel) => {
                const isExpanded = Boolean(expandedReleases[prevRel.version]);
                return (
                  <div
                    key={prevRel.version}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => togglePreviousRelease(prevRel.version)}
                      aria-expanded={isExpanded}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[var(--elevated)]/60 transition-colors cursor-pointer"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-sm text-xs font-mono font-semibold bg-[var(--elevated)] border border-[var(--border)] text-[var(--text)]">
                            {prevRel.versionLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded-sm text-[11px] font-mono text-[var(--muted)] border border-[var(--border)]">
                            {prevRel.tag}
                          </span>
                          <span className="text-xs font-mono text-[var(--muted)]">
                            {prevRel.date}
                          </span>
                          <span className="text-xs font-mono text-[var(--muted)]">
                            • {prevRel.items.length} items
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-semibold text-[var(--text)] truncate">
                          {prevRel.title}
                        </h3>
                      </div>

                      <span className="shrink-0 w-7 h-7 rounded-sm border border-[var(--border)] bg-[var(--elevated)] flex items-center justify-center text-[var(--muted)]">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-3 border-t border-[var(--border)] space-y-5 bg-[var(--bg)]/40">
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                          {prevRel.summary}
                        </p>

                        {prevRel.metrics && prevRel.metrics.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {prevRel.metrics.map((m) => (
                              <span
                                key={m.label}
                                className="px-2.5 py-1 rounded-sm text-[11px] font-mono bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]"
                              >
                                <span className="text-[var(--muted)]">{m.label}:</span> {m.value}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="space-y-4">
                          {CHANGELOG_SECTIONS.map((sec) => {
                            const secItems = prevRel.items.filter((item) => item.section === sec.id);
                            if (secItems.length === 0) return null;
                            return (
                              <div key={sec.id} className="space-y-2.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)]">
                                  {SECTION_ICONS[sec.id]}
                                  <span>{sec.label}</span>
                                  <span className="text-[10px] font-mono text-[var(--muted)]">
                                    ({secItems.length})
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                  {secItems.map((item, idx) => (
                                    <article
                                      key={`${prevRel.version}-${sec.id}-${idx}`}
                                      className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-1"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <h4 className="text-xs sm:text-sm font-semibold text-[var(--text)]">
                                          {item.title}
                                        </h4>
                                        {item.badge && (
                                          <span className="shrink-0 px-1.5 py-0.5 rounded-sm text-[10px] font-mono text-[var(--muted)] bg-[var(--elevated)] border border-[var(--border)]">
                                            {item.badge}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                                        {item.description}
                                      </p>
                                    </article>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
};
