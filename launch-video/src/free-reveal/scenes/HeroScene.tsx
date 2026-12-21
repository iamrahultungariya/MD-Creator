import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { ClipLine, fadeBand, reveal } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import { FONTS, SPRING_CRISP, TOKENS } from '../tokens';

/**
 * Scene 2 (0:03–0:07, frames 180–420):
 * Connected hero transition — logo sits in top-left header, v4.1.0 top-right.
 * Center tagline reveals cleanly with ghost button `Let’s explore ↓`.
 */
export const HeroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(frame, SCENES.hero.start + 12, SCENES.hero.start + 34, SCENES.hero.end - 26, SCENES.hero.end);
  if (opacity <= 0.005) return null;

  const exitLift = interpolate(frame, [SCENES.hero.end - 28, SCENES.hero.end], [0, -36], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const line1 = reveal(frame, SCENES.hero.start + 26, 30);
  const line2 = reveal(frame, SCENES.hero.start + 40, 30);
  const sub = reveal(frame, SCENES.hero.start + 62, 28);
  const btn = reveal(frame, SCENES.hero.start + 82, 26);

  // Subtle hover tint as cursor reaches button
  const hoverProgress = interpolate(frame, [CUES.heroExploreClick - 22, CUES.heroExploreClick - 6], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Press feedback on exact click frame
  const clickSpring =
    frame >= CUES.heroExploreClick
      ? spring({ frame: frame - CUES.heroExploreClick, fps, config: SPRING_CRISP })
      : 0;
  const pressScale =
    frame >= CUES.heroExploreClick && frame <= CUES.heroExploreClick + 16
      ? 1 - 0.05 * Math.sin(Math.min(1, clickSpring) * Math.PI)
      : 1;

  const r = LAYOUT.heroExploreBtn;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: `translateY(${exitLift}px)`,
        pointerEvents: 'none',
      }}
    >
      {/* Centered Hero Copy Block */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 300,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <ClipLine progress={line1}>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 96,
              fontWeight: 600,
              letterSpacing: '-0.045em',
              lineHeight: 1.02,
              color: TOKENS.text,
            }}
          >
            Write freely.
          </div>
        </ClipLine>
        <ClipLine progress={line2}>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 96,
              fontWeight: 600,
              letterSpacing: '-0.045em',
              lineHeight: 1.02,
              color: TOKENS.brand[600],
              marginTop: 6,
            }}
          >
            Think clearly.
          </div>
        </ClipLine>

        <div
          style={{
            marginTop: 34,
            opacity: sub,
            transform: `translateY(${(1 - sub) * 16}px)`,
            fontFamily: FONTS.sans,
            fontSize: 27,
            fontWeight: 400,
            letterSpacing: '-0.015em',
            color: TOKENS.muted,
          }}
        >
          Your ideas deserve more than a blank page.
        </div>
      </div>

      {/* Exact Ghost CTA button anchored to LAYOUT.heroExploreBtn */}
      <div
        style={{
          position: 'absolute',
          left: r.x,
          top: r.y,
          width: r.w,
          height: r.h,
          borderRadius: 10,
          border: `1px solid ${hoverProgress > 0.3 ? TOKENS.brand[400] : TOKENS.borderStrong}`,
          backgroundColor:
            hoverProgress > 0.3 ? TOKENS.brand[50] : 'rgba(255, 255, 255, 0.92)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          fontFamily: FONTS.sans,
          fontSize: 19,
          fontWeight: 500,
          color: hoverProgress > 0.3 ? TOKENS.brand[700] : TOKENS.text,
          boxShadow:
            hoverProgress > 0.3
              ? '0 10px 24px -10px rgba(109, 63, 224, 0.25)'
              : '0 4px 12px -6px rgba(23, 23, 23, 0.08)',
          opacity: btn,
          transform: `translateY(${(1 - btn) * 18}px) scale(${pressScale})`,
        }}
      >
        <span>Let’s explore</span>
        <span style={{ fontSize: 19, lineHeight: 1 }}>↓</span>
      </div>
    </div>
  );
};
