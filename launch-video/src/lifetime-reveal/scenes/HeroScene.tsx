import React from 'react';
import { ArrowRight, Cloud, FileText, Globe, History } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import {
  CLOUD_STORAGE_GB,
  FONTS,
  LIFETIME_PRICE,
  SPRING_CRISP,
  TOKENS,
} from '../tokens';
import { ClipLine, dollyTransform, fadeBand, reveal, SpecularSweep } from '../components/motionHelpers';

const PILLARS = [
  { icon: FileText, label: 'PDF Studio & .docx' },
  { icon: Cloud, label: `${CLOUD_STORAGE_GB} Encrypted Sync` },
  { icon: Globe, label: 'Live Web Publishing' },
  { icon: History, label: 'Snapshots & Diffs' },
] as const;

export const HeroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(
    frame,
    SCENES.hero.start + 12,
    SCENES.hero.start + 40,
    SCENES.hero.end - 30,
    SCENES.hero.end + 4
  );

  if (opacity <= 0.005) return null;

  const h1 = reveal(frame, SCENES.hero.start + 26, 30);
  const h2 = reveal(frame, SCENES.hero.start + 40, 30);
  const sub = reveal(frame, SCENES.hero.start + 56, 28);
  const btnReveal = reveal(frame, SCENES.hero.start + 74, 28);

  const clickPulse =
    frame >= CUES.heroExploreClick && frame <= CUES.heroExploreClick + 18
      ? spring({ frame: frame - CUES.heroExploreClick, fps, config: SPRING_CRISP })
      : 0;
  const btnScale = 1 - 0.045 * Math.sin(Math.min(1, clickPulse) * Math.PI);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: dollyTransform(frame, SCENES.hero.start, SCENES.hero.end, 0.99, 1.012, 8, -4),
      }}
    >
      {/* Centered Editorial Lock-up */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 230,
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          width: 1120,
        }}
      >
        {/* Eyebrow Price Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '7px 16px',
            borderRadius: 999,
            backgroundColor: TOKENS.surface,
            border: `1px solid ${TOKENS.border}`,
            boxShadow: '0 8px 24px -14px rgba(20, 17, 28, 0.14)',
            marginBottom: 34,
            opacity: reveal(frame, SCENES.hero.start + 18, 24),
            transform: `translateY(${(1 - reveal(frame, SCENES.hero.start + 18, 24)) * 12}px)`,
            fontFamily: FONTS.mono,
            fontSize: 13,
            color: TOKENS.textSecondary,
          }}
        >
          <span style={{ fontWeight: 700, color: TOKENS.brand[600] }}>{LIFETIME_PRICE}</span>
          <span style={{ color: TOKENS.borderStrong }}>·</span>
          <span>One-time payment</span>
          <span style={{ color: TOKENS.borderStrong }}>·</span>
          <span>No subscription</span>
        </div>

        <ClipLine progress={h1}>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 84,
              fontWeight: 600,
              letterSpacing: '-0.042em',
              lineHeight: 1.02,
              color: TOKENS.text,
            }}
          >
            Unlock the complete
          </div>
        </ClipLine>
        <ClipLine progress={h2}>
          <div
            style={{
              fontFamily: FONTS.serif,
              fontStyle: 'italic',
              fontSize: 86,
              fontWeight: 500,
              letterSpacing: '-0.028em',
              lineHeight: 1.08,
              color: TOKENS.brand[600],
            }}
          >
            WriterMD studio.
          </div>
        </ClipLine>

        <div
          style={{
            marginTop: 28,
            fontFamily: FONTS.sans,
            fontSize: 22,
            color: TOKENS.muted,
            lineHeight: 1.45,
            maxWidth: 680,
            opacity: sub,
            transform: `translateY(${(1 - sub) * 14}px)`,
          }}
        >
          Four cloud &amp; export capabilities built for writers who want to publish, sync, and
          ship without monthly fees.
        </div>

        {/* 4 Exclusive Feature Chips */}
        <div
          style={{
            marginTop: 42,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {PILLARS.map((item, idx) => {
            const p = reveal(frame, SCENES.hero.start + 64 + idx * 7, 24);
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '10px 16px',
                  borderRadius: 12,
                  backgroundColor: TOKENS.surface,
                  border: `1px solid ${TOKENS.border}`,
                  boxShadow: '0 6px 20px -12px rgba(20, 17, 28, 0.14)',
                  fontFamily: FONTS.sans,
                  fontSize: 14,
                  fontWeight: 500,
                  color: TOKENS.textSecondary,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 16}px)`,
                }}
              >
                <Icon size={16} color={TOKENS.brand[600]} strokeWidth={2} />
                {item.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* CTA Button — anchored strictly to LAYOUT.heroExploreBtn */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.heroExploreBtn.x,
          top: LAYOUT.heroExploreBtn.y,
          width: LAYOUT.heroExploreBtn.w,
          height: LAYOUT.heroExploreBtn.h,
          opacity: btnReveal,
          transform: `translateY(${(1 - btnReveal) * 14}px) scale(${btnScale})`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 14,
            backgroundColor: TOKENS.text,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            fontFamily: FONTS.sans,
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: '-0.01em',
            boxShadow: TOKENS.shadow.obsidianBtn,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <span>Explore Lifetime</span>
          <ArrowRight size={17} strokeWidth={2.2} />
          <SpecularSweep
            frame={frame}
            start={SCENES.hero.start + 120}
            duration={44}
            color="rgba(255, 255, 255, 0.28)"
          />
        </div>
      </div>
    </div>
  );
};
