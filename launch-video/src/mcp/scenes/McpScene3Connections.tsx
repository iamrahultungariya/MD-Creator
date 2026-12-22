import React from 'react';
import { Plug } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE_OUT_EXPO, SPRING_CRISP, SPRING_SMOOTH } from '../../motion';
import { FONTS, LIGHT_THEME } from '../mcpTheme';
import {
  ClipLine,
  EyebrowPill,
  LogoTile,
  revealProgress,
  Stage,
} from '../components/McpPrimitives';

const APP_TARGETS = [
  {
    name: 'ChatGPT Web',
    note: 'Live plugin connection',
    start: 0,
    end: 90, // 1.5s @ 60fps
    accent: '#10A37F',
    accentBg: '#ECFDF5',
    accentBorder: '#A7F3D0',
  },
  {
    name: 'Gemini Web',
    note: 'Custom MCP connector',
    start: 90,
    end: 180, // 1.5s @ 60fps
    accent: '#4285F4',
    accentBg: '#EFF6FF',
    accentBorder: '#BFDBFE',
  },
  {
    name: 'More support coming soon',
    note: 'Built for the open MCP standard',
    start: 180,
    end: 360, // hold cleanly until transition
    accent: LIGHT_THEME.brand[600],
    accentBg: LIGHT_THEME.brand[50],
    accentBorder: LIGHT_THEME.brand[200],
  },
] as const;

/**
 * Scene 3 — Left: WriterMD MCP. Center: Plug icon + signal line.
 * Right: App name changes every 1.5s (90 frames): ChatGPT Web → Gemini Web → More support coming soon.
 */
export const McpScene3Connections: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = revealProgress(frame, 4, 24);
  const leftIn = spring({
    frame: frame - 8,
    fps,
    config: SPRING_SMOOTH,
  });
  const rightIn = spring({
    frame: frame - 14,
    fps,
    config: SPRING_SMOOTH,
  });
  const plugIn = spring({
    frame: frame - 20,
    fps,
    config: SPRING_CRISP,
  });

  // Shift timing start slightly after transition completes? Keep exact 90f intervals from scene start.
  const activeIdx = frame < 90 ? 0 : frame < 180 ? 1 : 2;
  const activeApp = APP_TARGETS[activeIdx];
  const localSwitch = frame - activeApp.start;

  const swapSpring = spring({
    frame: Math.max(0, localSwitch),
    fps,
    config: SPRING_CRISP,
  });

  // Smooth continuous pulse traveling left -> right along the connector
  const pulseT = (frame % 75) / 75;
  const pulseX = interpolate(pulseT, [0, 1], [0, 1]);
  const pulseOpacity = interpolate(pulseT, [0, 0.15, 0.85, 1], [0, 1, 1, 0]);

  return (
    <Stage>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 54,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            opacity: headerIn,
            transform: `translateY(${(1 - headerIn) * 16}px)`,
          }}
        >
          <EyebrowPill text="Works Where You Think" />
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 46,
              fontWeight: 600,
              letterSpacing: '-0.035em',
              color: LIGHT_THEME.text,
            }}
          >
            Plug in once. Stay connected.
          </div>
        </div>

        {/* Main Hub Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0,
            width: 1460,
          }}
        >
          {/* Left: WriterMD MCP */}
          <div
            style={{
              width: 440,
              height: 210,
              borderRadius: 22,
              backgroundColor: LIGHT_THEME.surface,
              border: `1.5px solid ${LIGHT_THEME.brand[200]}`,
              boxShadow:
                '0 24px 60px -24px rgba(109, 63, 224, 0.25), 0 8px 20px -10px rgba(27, 22, 38, 0.08)',
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              padding: '0 36px',
              opacity: interpolate(frame, [4, 24], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
              transform: `translateX(${interpolate(leftIn, [0, 1], [-40, 0])}px)`,
              flexShrink: 0,
            }}
          >
            <LogoTile size={76} radius={18} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: LIGHT_THEME.brand[600],
                }}
              >
                Source
              </span>
              <span
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 32,
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  color: LIGHT_THEME.text,
                }}
              >
                WriterMD MCP
              </span>
              <span
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 17,
                  color: LIGHT_THEME.muted,
                }}
              >
                Your local workspace
              </span>
            </div>
          </div>

          {/* Center: Connector line + Plug Icon */}
          <div
            style={{
              width: 300,
              height: 120,
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {/* Dashed rail */}
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: 2,
                backgroundImage: `repeating-linear-gradient(90deg, ${LIGHT_THEME.brand[400]} 0 10px, transparent 10px 20px)`,
                opacity: interpolate(plugIn, [0, 1], [0, 0.7]),
              }}
            />
            {/* Signal dot traveling left -> right */}
            <div
              style={{
                position: 'absolute',
                left: `${pulseX * 96}%`,
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: LIGHT_THEME.brand[500],
                boxShadow: `0 0 0 6px rgba(130, 87, 245, 0.22)`,
                opacity: pulseOpacity,
              }}
            />
            {/* Plug badge */}
            <div
              style={{
                width: 82,
                height: 82,
                borderRadius: 24,
                backgroundColor: LIGHT_THEME.brand[600],
                boxShadow: '0 18px 40px -12px rgba(109, 63, 224, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${interpolate(plugIn, [0, 1], [0.7, 1]) + interpolate(swapSpring, [0, 0.5, 1], [0, 0.08, 0])})`,
                zIndex: 2,
              }}
            >
              <Plug size={38} color="#FFFFFF" strokeWidth={2.1} />
            </div>
            {/* Directional chevron tip on right edge */}
            <div
              style={{
                position: 'absolute',
                right: -4,
                width: 0,
                height: 0,
                borderTop: '8px solid transparent',
                borderBottom: '8px solid transparent',
                borderLeft: `12px solid ${LIGHT_THEME.brand[500]}`,
                opacity: interpolate(plugIn, [0, 1], [0, 1]),
              }}
            />
          </div>

          {/* Right: Rotating AI App Card */}
          <div
            style={{
              width: 520,
              height: 210,
              borderRadius: 22,
              backgroundColor: LIGHT_THEME.surface,
              border: `1.5px solid ${activeApp.accentBorder}`,
              boxShadow:
                '0 24px 60px -24px rgba(27, 22, 38, 0.16), 0 8px 20px -10px rgba(27, 22, 38, 0.06)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 40px',
              position: 'relative',
              overflow: 'hidden',
              opacity: interpolate(frame, [10, 28], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
              transform: `translateX(${interpolate(rightIn, [0, 1], [40, 0])}px)`,
              flexShrink: 0,
            }}
          >
            {/* Subtle top progress indicator for the 1.5s switch */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                height: 4,
                backgroundColor: activeApp.accent,
                width: `${interpolate(
                  localSwitch,
                  [0, activeApp.end - activeApp.start],
                  [0, 100],
                  { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_OUT_EXPO }
                )}%`,
              }}
            />

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                width: '100%',
                transform: `translateY(${interpolate(swapSpring, [0, 1], [26, 0])}px)`,
                opacity: interpolate(swapSpring, [0, 0.4, 1], [0, 0.85, 1]),
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    backgroundColor: activeApp.accent,
                  }}
                />
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    fontWeight: 600,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: activeApp.accent,
                  }}
                >
                  {activeIdx < 2 ? 'Connected App' : 'Roadmap'}
                </span>
              </div>

              <ClipLine progress={interpolate(localSwitch, [0, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_OUT_EXPO })}>
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: activeIdx === 2 ? 32 : 40,
                    fontWeight: 600,
                    letterSpacing: '-0.035em',
                    lineHeight: 1.1,
                    color: LIGHT_THEME.text,
                  }}
                >
                  {activeApp.name}
                </div>
              </ClipLine>

              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 19,
                  color: LIGHT_THEME.muted,
                }}
              >
                {activeApp.note}
              </div>
            </div>
          </div>
        </div>

        {/* Subtle 3-dot step indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {APP_TARGETS.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <div
                key={item.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 16px',
                  borderRadius: 999,
                  backgroundColor: isActive ? item.accentBg : 'transparent',
                  border: `1px solid ${isActive ? item.accentBorder : LIGHT_THEME.border}`,
                  fontFamily: FONTS.sans,
                  fontSize: 15,
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? LIGHT_THEME.text : LIGHT_THEME.textSubtle,
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: isActive ? item.accent : LIGHT_THEME.borderStrong,
                  }}
                />
                {idx === 2 ? 'Coming soon' : item.name}
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
};
