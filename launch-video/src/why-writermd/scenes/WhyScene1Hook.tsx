import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_CRISP } from '../../motion';
import { Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../whyTheme';

const PAINS = ['Slow to open', 'Locked in cloud', 'Disconnected AI'] as const;

/**
 * Beat 1 (0s–2.6s): Instant pattern-interrupt hook — readable on frame 0!
 * No slow blank fade-in so viewers stay past the 7-second drop-off cliff.
 */
export const WhyScene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const punch = spring({ frame, fps, config: SPRING_CRISP });

  return (
    <Stage>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          maxWidth: 1320,
          padding: '0 40px',
        }}
      >
        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 92,
            fontWeight: 700,
            letterSpacing: '-0.048em',
            lineHeight: 1.0,
            color: LIGHT_THEME.text,
            transform: `scale(${interpolate(punch, [0, 1], [0.94, 1])})`,
          }}
        >
          Still writing notes in
        </div>
        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 92,
            fontWeight: 700,
            letterSpacing: '-0.048em',
            lineHeight: 1.05,
            color: LIGHT_THEME.brand[600],
            transform: `scale(${interpolate(punch, [0, 1], [0.94, 1])})`,
          }}
        >
          slow, bloated apps?
        </div>

        {/* Fast rhythmic pain chips with animated strikethrough */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginTop: 46,
          }}
        >
          {PAINS.map((label, idx) => {
            const enter = spring({
              frame: frame - (16 + idx * 14),
              fps,
              config: SPRING_CRISP,
            });
            const strikeWidth = interpolate(
              frame,
              [78 + idx * 12, 96 + idx * 12],
              [0, 100],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
            );
            return (
              <div
                key={label}
                style={{
                  position: 'relative',
                  padding: '12px 24px',
                  borderRadius: 999,
                  backgroundColor: LIGHT_THEME.surface,
                  border: `1.5px solid ${LIGHT_THEME.borderStrong}`,
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 500,
                  color: LIGHT_THEME.textSecondary,
                  opacity: interpolate(enter, [0, 0.3, 1], [0, 0.9, 1]),
                  transform: `translateY(${interpolate(enter, [0, 1], [18, 0])}px)`,
                  overflow: 'hidden',
                }}
              >
                {label}
                <div
                  style={{
                    position: 'absolute',
                    left: 14,
                    top: '50%',
                    height: 2.5,
                    width: `calc(${strikeWidth}% - 28px)`,
                    backgroundColor: LIGHT_THEME.brand[600],
                    borderRadius: 999,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
};
