import React from 'react';
import { ArrowRight, Check, Cloud, FileText, Globe, History } from 'lucide-react';
import { useCurrentFrame } from 'remotion';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import {
  APP_URL,
  CLOUD_STORAGE_GB,
  FONTS,
  LAUNCH_CODE,
  LIFETIME_PRICE,
  TOKENS,
} from '../tokens';
import { fadeBand, reveal, SpecularSweep } from '../components/motionHelpers';

const FEATURES = [
  { icon: FileText, title: 'PDF Export Studio + .docx', desc: 'Print-ready PDFs & editable Word files' },
  { icon: Cloud, title: `${CLOUD_STORAGE_GB} Encrypted Cloud Sync`, desc: 'Seamless backup across devices' },
  { icon: Globe, title: 'Live Web Publishing', desc: 'Shareable & password-protected links' },
  { icon: History, title: 'Snapshots & Diff History', desc: 'Visual diffs & one-click restore' },
] as const;

export const ClosingScene: React.FC = () => {
  const frame = useCurrentFrame();

  const opacity = fadeBand(
    frame,
    SCENES.close.start + 12,
    SCENES.close.start + 46,
    SCENES.close.end + 10,
    SCENES.close.end + 30
  );

  if (opacity <= 0.005) return null;

  const titleIn = reveal(frame, SCENES.close.start + 32, 30);
  const gridIn = reveal(frame, CUES.closeGridIn, 28);
  const ctaIn = reveal(frame, CUES.closeCtaIn, 28);

  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      {/* Title below centered logo (logo sits at y=310, wordmark below it) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 438,
          transform: `translate(-50%, ${(1 - titleIn) * 14}px)`,
          opacity: titleIn,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            borderRadius: 999,
            backgroundColor: TOKENS.gold[50],
            border: `1px solid ${TOKENS.gold[200]}`,
            fontFamily: FONTS.mono,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: TOKENS.gold.text,
            textTransform: 'uppercase',
            marginBottom: 14,
          }}
        >
          Lifetime License · {LIFETIME_PRICE} one-time
        </div>
        <div
          style={{
            fontFamily: FONTS.serif,
            fontStyle: 'italic',
            fontSize: 30,
            color: TOKENS.muted,
          }}
        >
          Pay once. Keep every v3.x update.
        </div>
      </div>

      {/* 2x2 Summary Strip of the exact 4 Lifetime-exclusive features */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 562,
          transform: `translate(-50%, ${(1 - gridIn) * 16}px)`,
          opacity: gridIn,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 14,
          width: 820,
        }}
      >
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '15px 18px',
                borderRadius: 14,
                backgroundColor: TOKENS.surface,
                border: `1px solid ${TOKENS.border}`,
                boxShadow: '0 8px 22px -14px rgba(20, 17, 28, 0.14)',
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  backgroundColor: TOKENS.brand[50],
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} color={TOKENS.brand[600]} strokeWidth={2.1} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: FONTS.sans, fontSize: 14.5, fontWeight: 600, color: TOKENS.text }}>
                  {f.title}
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 12.5, color: TOKENS.muted }}>
                  {f.desc}
                </div>
              </div>
              <Check size={16} color={TOKENS.emerald.dot} strokeWidth={2.5} />
            </div>
          );
        })}
      </div>

      {/* Primary CTA Button */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.finalCtaBtn.x,
          top: LAYOUT.finalCtaBtn.y,
          width: LAYOUT.finalCtaBtn.w,
          height: LAYOUT.finalCtaBtn.h,
          opacity: ctaIn,
          transform: `translateY(${(1 - ctaIn) * 14}px)`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 14,
            backgroundColor: TOKENS.brand[600],
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            fontFamily: FONTS.sans,
            fontSize: 16.5,
            fontWeight: 600,
            boxShadow: TOKENS.shadow.brandBtn,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <span>Get Lifetime ({LIFETIME_PRICE})</span>
          <ArrowRight size={17} strokeWidth={2.3} />
          <SpecularSweep frame={frame} start={CUES.closeCtaIn + 24} duration={44} />
        </div>
      </div>

      {/* Clean Trust & Promo Footnote */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 850,
          transform: 'translateX(-50%)',
          opacity: ctaIn,
          fontFamily: FONTS.mono,
          fontSize: 12.5,
          color: TOKENS.muted,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          whiteSpace: 'nowrap',
        }}
      >
        <span>7-day refund</span>
        <span>·</span>
        <span>10% off with code <strong style={{ color: TOKENS.text }}>{LAUNCH_CODE}</strong></span>
        <span>·</span>
        <span>{APP_URL}/pricing</span>
      </div>
    </div>
  );
};
