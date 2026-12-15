import React, { useState, useMemo } from 'react';
import { Navbar } from '../components/home/Navbar';
import { Footer } from '../components/home/Footer';
import { CHANGELOG_RELEASES, ChangelogItem } from '../data/changelogData';
import { APP_VERSION_LABEL } from '../config/version';

type FilterType = 'all' | 'added' | 'performance' | 'changed';

export const ChangelogPage: React.FC = () => {
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter items within releases
  const filteredReleases = useMemo(() => {
    return CHANGELOG_RELEASES.map((release) => {
      const query = searchQuery.trim().toLowerCase();

      // Check if release itself matches query
      const matchesReleaseHeader =
        release.title.toLowerCase().includes(query) ||
        release.summary.toLowerCase().includes(query) ||
        release.version.includes(query);

      const items = release.items.filter((item) => {
        // Filter by category
        if (selectedFilter !== 'all') {
          if (selectedFilter === 'features' as any) {
            if (item.type !== 'added') return false;
          } else if (item.type !== selectedFilter) {
            return false;
          }
        }

        // Filter by text query
        if (!query) return true;
        return (
          matchesReleaseHeader ||
          item.title.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          (item.badge && item.badge.toLowerCase().includes(query))
        );
      });

      return {
        ...release,
        items,
        hasMatches: items.length > 0 || (matchesReleaseHeader && selectedFilter === 'all'),
      };
    }).filter((r) => r.hasMatches);
  }, [selectedFilter, searchQuery]);

  const scrollToRelease = (version: string) => {
    const el = document.getElementById(`release-${version}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getItemTypeBadge = (type: ChangelogItem['type']) => {
    switch (type) {
      case 'added':
        return (
          <span className="px-2 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider font-semibold bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/25">
            New
          </span>
        );
      case 'performance':
        return (
          <span className="px-2 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider font-semibold bg-[var(--elevated)] text-[var(--text-secondary)] border border-[var(--border-strong)]">
            Speed
          </span>
        );
      case 'changed':
        return (
          <span className="px-2 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider font-semibold bg-[var(--elevated)] text-[var(--text-secondary)] border border-[var(--border)]">
            Improved
          </span>
        );
      case 'removed':
        return (
          <span className="px-2 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider font-semibold bg-[var(--subtle)] text-[var(--muted)] border border-[var(--border)]">
            Simplified
          </span>
        );
      case 'fixed':
        return (
          <span className="px-2 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider font-semibold bg-[var(--elevated)] text-[var(--text)] border border-[var(--border-strong)]">
            Fixed
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] font-sans selection:bg-brand-500/20">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
        {/* Page Header */}
        <header className="space-y-4 border-b border-[var(--border)] pb-8">
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)] uppercase tracking-wider">
            <span>Explore</span>
            <span>/</span>
            <span className="text-[var(--text)] font-semibold">Changelog</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-4">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[var(--text)]">
              Release Notes &amp; Updates
            </h1>

            <div className="inline-flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-sm text-xs font-mono font-medium bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]">
                Current: <strong className="font-semibold text-[var(--text)]">{APP_VERSION_LABEL}</strong>
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            A chronological record of new writing features, speed improvements, and workspace enhancements across WriterMD.
          </p>

          {/* Quick Version Anchor Jump Links */}
          <div className="pt-2 flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-mono text-[var(--muted)] mr-1">Jump to:</span>
            {CHANGELOG_RELEASES.map((r) => (
              <button
                key={r.version}
                type="button"
                onClick={() => scrollToRelease(r.version)}
                className="px-2.5 py-1 rounded-sm text-xs font-mono text-[var(--text-secondary)] hover:text-brand-600 dark:hover:text-brand-400 bg-[var(--surface)] border border-[var(--border)] hover:border-brand-500 transition-colors cursor-pointer"
              >
                {r.versionLabel}
              </button>
            ))}
          </div>
        </header>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border)] rounded-md p-2">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Updates' },
                { id: 'added', label: 'New Features' },
                { id: 'performance', label: 'Speed & Polish' },
                { id: 'changed', label: 'Improvements' },
              ] as const
            ).map((tab) => {
              const isSelected = selectedFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-brand-600 text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--elevated)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="relative sm:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search release notes..."
              className="w-full px-3 py-1.5 rounded-sm bg-[var(--elevated)] border border-[var(--border-strong)] text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-[var(--focus-ring)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Releases Timeline */}
        <div className="space-y-8">
          {filteredReleases.length === 0 ? (
            <div className="py-16 text-center space-y-2 border border-dashed border-[var(--border-strong)] bg-[var(--surface)] rounded-md">
              <p className="text-sm font-semibold text-[var(--text)]">
                No matching release items found
              </p>
              <p className="text-xs text-[var(--muted)]">
                Try searching for a different term or resetting the category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedFilter('all');
                  setSearchQuery('');
                }}
                className="mt-3 px-3 py-1.5 rounded-sm text-xs font-semibold bg-brand-600 hover:bg-brand-500 text-white cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            filteredReleases.map((release) => (
              <article
                key={release.version}
                id={`release-${release.version}`}
                className="scroll-mt-24 rounded-md border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6 transition-colors duration-150"
              >
                {/* Release Header */}
                <header className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-sm bg-[var(--elevated)] border border-[var(--border)] text-[var(--text)]">
                        {release.versionLabel}
                      </span>
                      {release.tag === 'Latest' && (
                        <span className="px-2 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider font-bold bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/25">
                          Latest Release
                        </span>
                      )}
                      {release.tag === 'Major' && (
                        <span className="px-2 py-0.5 rounded-sm text-[10px] font-mono uppercase tracking-wider font-bold bg-[var(--elevated)] text-[var(--text)] border border-[var(--border-strong)]">
                          Major Release
                        </span>
                      )}
                    </div>

                    <time
                      dateTime={release.date}
                      className="text-xs font-mono text-[var(--muted)]"
                    >
                      {release.date}
                    </time>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--text)]">
                    {release.title}
                  </h2>

                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {release.summary}
                  </p>
                </header>

                {/* Key Metrics Strip (If provided) */}
                {release.metrics && release.metrics.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 pb-1">
                    {release.metrics.map((metric) => (
                      <div
                        key={metric.label}
                        className="px-3 py-2 rounded-sm bg-[var(--elevated)] border border-[var(--border)] space-y-0.5"
                      >
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] font-medium truncate">
                          {metric.label}
                        </div>
                        <div className="text-xs sm:text-sm font-mono font-semibold text-[var(--text)] truncate">
                          {metric.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Grouped Change Items */}
                <div className="space-y-3 pt-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-[var(--muted)] font-semibold px-1">
                    Changes in this release ({release.items.length})
                  </div>

                  <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                    {release.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="py-3.5 first:pt-3 last:pb-1 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4"
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {getItemTypeBadge(item.type)}
                            <h3 className="text-xs font-semibold text-[var(--text)]">
                              {item.title}
                            </h3>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-0.5">
                            {item.description}
                          </p>
                        </div>

                        {item.badge && (
                          <span className="self-start sm:self-center shrink-0 px-2 py-0.5 rounded-sm text-[10px] font-mono font-medium text-[var(--muted)] bg-[var(--elevated)] border border-[var(--border)]">
                            {item.badge}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};
