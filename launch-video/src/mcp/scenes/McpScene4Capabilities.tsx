import React from 'react';
import {
  FilePlus2,
  FileText,
  GitCompare,
  LayoutGrid,
  Search,
  Trash2,
} from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE_OUT_EXPO, SPRING_SMOOTH } from '../../motion';
import { FONTS, LIGHT_THEME } from '../mcpTheme';
import { EyebrowPill, revealProgress, Stage } from '../components/McpPrimitives';

const CAPABILITIES = [
  {
    title: 'Search & Find',
    desc: 'Find notes by title, topic, or tag in seconds.',
    tag: 'Read',
    Icon: Search,
  },
  {
    title: 'Read & Outline',
    desc: 'Pull full documents, sections, or just headings.',
    tag: 'Fetch',
    Icon: FileText,
  },
  {
    title: 'Create & Add',
    desc: 'Draft new notes or add content to the top or bottom.',
    tag: 'Write',
    Icon: FilePlus2,
  },
  {
    title: 'Smart Edit',
    desc: 'Review before and after changes before anything saves.',
    tag: 'Update',
    Icon: GitCompare,
  },
  {
    title: 'Live Blocks',
    desc: 'Insert charts, tables, calculators, and diagrams.',
    tag: 'Build',
    Icon: LayoutGrid,
  },
  {
    title: 'Safe Trash',
    desc: 'Move a note to Trash anytime — always reversible.',
    tag: 'Delete',
    Icon: Trash2,
  },
] as const;

/**
 * Scene 4 — What you can do (6.0s = 360 visible frames).
 * Framer-style staggered card entrances revealing real WriterMD MCP capabilities.
 */
export const McpScene4Capabilities: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerProgress = revealProgress(frame, 4, 24);
  const subProgress = revealProgress(frame, 16, 26);

  return (
    <Stage>
      <div
        style={{
          width: 1480,
          display: 'flex',
          flexDirection: 'column',
          gap: 44,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              opacity: headerProgress,
              transform: `translateY(${(1 - headerProgress) * 14}px)`,
            }}
          >
            <EyebrowPill text="What You Can Do" />
          </div>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 56,
              fontWeight: 600,
              letterSpacing: '-0.04em',
              lineHeight: 1.06,
              color: LIGHT_THEME.text,
              opacity: headerProgress,
              transform: `translateY(${(1 - headerProgress) * 20}px)`,
            }}
          >
            Everything your notes need.
          </div>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 23,
              color: LIGHT_THEME.muted,
              opacity: subProgress,
              transform: `translateY(${(1 - subProgress) * 14}px)`,
            }}
          >
            Read, fetch, create, update, and tidy your documents from any connected AI app.
          </div>
        </div>

        {/* 2 x 3 Staggered Capability Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 24,
          }}
        >
          {CAPABILITIES.map((cap, idx) => {
            const delay = 36 + idx * 14;
            const enter = spring({
              frame: frame - delay,
              fps,
              config: SPRING_SMOOTH,
            });
            const opacity = interpolate(frame, [delay, delay + 18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: EASE_OUT_EXPO,
            });
            // Subtle sequential focus highlight after grid settles
            const pulseStart = 150 + idx * 32;
            const isHighlighted = frame >= pulseStart && frame < pulseStart + 36;
            const Icon = cap.Icon;

            return (
              <div
                key={cap.title}
                style={{
                  backgroundColor: LIGHT_THEME.surface,
                  border: `1.5px solid ${
                    isHighlighted ? LIGHT_THEME.brand[400] : LIGHT_THEME.border
                  }`,
                  borderRadius: 20,
                  padding: '28px 30px',
                  boxShadow: isHighlighted
                    ? '0 22px 50px -20px rgba(109, 63, 224, 0.24)'
                    : '0 14px 36px -22px rgba(27, 22, 38, 0.14)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  opacity,
                  transform: `translateY(${interpolate(enter, [0, 1], [34, 0]) + (isHighlighted ? -4 : 0)}px) scale(${interpolate(enter, [0, 1], [0.96, 1])})`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: LIGHT_THEME.brand[50],
                      border: `1px solid ${LIGHT_THEME.brand[200]}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: LIGHT_THEME.brand[600],
                    }}
                  >
                    <Icon size={22} strokeWidth={2.1} />
                  </div>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 12,
                      fontWeight: 600,
                      letterSpacing: '0.07em',
                      textTransform: 'uppercase',
                      color: isHighlighted ? LIGHT_THEME.brand[600] : LIGHT_THEME.muted,
                      backgroundColor: isHighlighted
                        ? LIGHT_THEME.brand[50]
                        : LIGHT_THEME.elevated,
                      border: `1px solid ${
                        isHighlighted ? LIGHT_THEME.brand[200] : LIGHT_THEME.border
                      }`,
                      borderRadius: 999,
                      padding: '4px 10px',
                    }}
                  >
                    {cap.tag}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 25,
                      fontWeight: 600,
                      letterSpacing: '-0.025em',
                      color: LIGHT_THEME.text,
                    }}
                  >
                    {cap.title}
                  </div>
                  <div
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 17,
                      lineHeight: 1.45,
                      color: LIGHT_THEME.muted,
                    }}
                  >
                    {cap.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
};
