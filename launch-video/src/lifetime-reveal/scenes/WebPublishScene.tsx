import React from 'react';
import { Check, Copy, Globe, Lock, Shield, Unlock } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AppCanvas } from '../components/AppCanvas';
import { dollyTransform, fadeBand, reveal, SpecularSweep } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import { EASE_OUT_EXPO, FONTS, PUBLISHED_URL, SPRING_CRISP, TOKENS } from '../tokens';

/**
 * Scene 5 — Live Web Publishing (shareable links & password protection)
 */
export const WebPublishScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(
    frame,
    SCENES.publish.start - 6,
    SCENES.publish.start + 26,
    SCENES.publish.end - 30,
    SCENES.publish.end + 4
  );

  if (opacity <= 0.005) return null;

  const published = frame >= CUES.publishToggleClick;
  const pwdEnabled = frame >= CUES.passwordToggleClick;
  const copied = frame >= CUES.copyLinkClick;
  const unlocked = frame >= CUES.previewUnlock;

  const dotCount = pwdEnabled
    ? Math.min(8, Math.max(0, Math.floor((frame - CUES.passwordTypeStart) / 6)))
    : 0;

  const pubKnob = interpolate(frame, [CUES.publishToggleClick, CUES.publishToggleClick + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const pwdKnob = interpolate(frame, [CUES.passwordToggleClick, CUES.passwordToggleClick + 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const copyPulse =
    frame >= CUES.copyLinkClick && frame <= CUES.copyLinkClick + 16
      ? spring({ frame: frame - CUES.copyLinkClick, fps, config: SPRING_CRISP })
      : 0;

  const unlockReveal = reveal(frame, CUES.previewUnlock, 26);
  const m = LAYOUT.publishModal;
  const p = LAYOUT.publishPreview;
  const headerFade = reveal(frame, SCENES.publish.start + 10, 26);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: dollyTransform(frame, SCENES.publish.start, SCENES.publish.end, 0.992, 1.008, 6, -3),
      }}
    >
      {/* Caption strip */}
      <div
        style={{
          position: 'absolute',
          left: m.x,
          top: 132,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          opacity: headerFade,
          transform: `translateY(${(1 - headerFade) * 10}px)`,
        }}
      >
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: TOKENS.brand[600],
            padding: '4px 10px',
            borderRadius: 6,
            backgroundColor: TOKENS.brand[50],
            border: `1px solid ${TOKENS.brand[200]}`,
          }}
        >
          03 / PUBLISHING
        </span>
        <span
          style={{
            fontFamily: FONTS.sans,
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: '-0.025em',
            color: TOKENS.text,
          }}
        >
          Live Web Publishing · Shareable &amp; Password-Protected
        </span>
      </div>

      {/* Left: Publish Controls Modal */}
      <AppCanvas
        style={{
          position: 'absolute',
          left: m.x,
          top: m.y,
          width: m.w,
          height: m.h,
          padding: '38px 44px',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                backgroundColor: TOKENS.brand[50],
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Globe size={20} color={TOKENS.brand[600]} strokeWidth={2} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 21,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: TOKENS.text,
                }}
              >
                Publish to Web
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 13.5, color: TOKENS.muted }}>
                Share any document as a clean, hosted page.
              </div>
            </div>
          </div>

          {/* Toggle 1: Publish to Web — aligned to LAYOUT.publishToggle (x:766, y:334) */}
          <div
            style={{
              marginTop: 42,
              padding: '20px 20px',
              borderRadius: 12,
              border: `1px solid ${published ? TOKENS.emerald.border : TOKENS.border}`,
              backgroundColor: published ? TOKENS.emerald.bg : TOKENS.elevated,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              height: 76,
            }}
          >
            <div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 15, fontWeight: 600, color: TOKENS.text }}>
                Public Web Link
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 12.5, color: TOKENS.muted }}>
                {published ? 'Live · Instant updates on save' : 'Currently private on your device'}
              </div>
            </div>
          </div>

          {/* Live URL Pill */}
          <div
            style={{
              marginTop: 14,
              padding: '13px 16px',
              borderRadius: 10,
              backgroundColor: TOKENS.subtle,
              border: `1px solid ${TOKENS.border}`,
              fontFamily: FONTS.mono,
              fontSize: 13,
              color: published ? TOKENS.brand[700] : TOKENS.textSubtle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: published ? reveal(frame, CUES.publishUrlIn, 20) : 0.45,
            }}
          >
            <span>{published ? PUBLISHED_URL : 'Turn on to generate link…'}</span>
            {published && (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: TOKENS.emerald.text,
                  backgroundColor: '#FFFFFF',
                  padding: '3px 8px',
                  borderRadius: 999,
                  border: `1px solid ${TOKENS.emerald.border}`,
                }}
              >
                LIVE
              </span>
            )}
          </div>

          {/* Toggle 2: Password Protection — aligned to LAYOUT.passwordToggle (x:766, y:506) */}
          <div
            style={{
              marginTop: 22,
              padding: '20px 20px',
              borderRadius: 12,
              border: `1px solid ${pwdEnabled ? TOKENS.brand[200] : TOKENS.border}`,
              backgroundColor: pwdEnabled ? TOKENS.brand[50] : TOKENS.elevated,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              height: 76,
            }}
          >
            <div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 15, fontWeight: 600, color: TOKENS.text }}>
                Password Protection
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 12.5, color: TOKENS.muted }}>
                Require a passphrase before viewing
              </div>
            </div>
          </div>

          {/* Masked Password Field */}
          <div
            style={{
              marginTop: 14,
              height: 50,
              padding: '0 16px',
              borderRadius: 10,
              backgroundColor: '#FFFFFF',
              border: `1px solid ${pwdEnabled ? TOKENS.brand[300] : TOKENS.border}`,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              opacity: pwdEnabled ? 1 : 0.42,
            }}
          >
            <Lock size={15} color={pwdEnabled ? TOKENS.brand[600] : TOKENS.muted} />
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 18,
                letterSpacing: '0.24em',
                color: TOKENS.text,
              }}
            >
              {'•'.repeat(dotCount)}
            </span>
            {pwdEnabled && dotCount < 8 && (
              <span
                style={{
                  width: 2,
                  height: 18,
                  backgroundColor: TOKENS.brand[600],
                  display: 'inline-block',
                }}
              />
            )}
          </div>
        </div>

        {/* Bottom Copy Button spacer */}
        <div style={{ height: 54 }} />
      </AppCanvas>

      {/* Absolute Toggle 1 (EXACT LAYOUT.publishToggle) */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.publishToggle.x,
          top: LAYOUT.publishToggle.y,
          width: LAYOUT.publishToggle.w,
          height: LAYOUT.publishToggle.h,
          borderRadius: 999,
          backgroundColor: published ? TOKENS.emerald.dot : TOKENS.borderStrong,
          padding: 3,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 2px 6px rgba(20,17,28,0.2)',
            transform: `translateX(${pubKnob * 28}px)`,
          }}
        />
      </div>

      {/* Absolute Toggle 2 (EXACT LAYOUT.passwordToggle) */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.passwordToggle.x,
          top: LAYOUT.passwordToggle.y,
          width: LAYOUT.passwordToggle.w,
          height: LAYOUT.passwordToggle.h,
          borderRadius: 999,
          backgroundColor: pwdEnabled ? TOKENS.brand[600] : TOKENS.borderStrong,
          padding: 3,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 2px 6px rgba(20,17,28,0.2)',
            transform: `translateX(${pwdKnob * 28}px)`,
          }}
        />
      </div>

      {/* Absolute Copy Share Link Button (EXACT LAYOUT.copyLinkBtn) */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.copyLinkBtn.x,
          top: LAYOUT.copyLinkBtn.y,
          width: LAYOUT.copyLinkBtn.w,
          height: LAYOUT.copyLinkBtn.h,
          transform: `scale(${1 - 0.03 * Math.sin(Math.min(1, copyPulse) * Math.PI)})`,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 12,
            backgroundColor: copied ? TOKENS.emerald.dot : TOKENS.brand[600],
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            fontFamily: FONTS.sans,
            fontSize: 15.5,
            fontWeight: 600,
            boxShadow: TOKENS.shadow.brandBtn,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {copied ? (
            <>
              <Check size={17} strokeWidth={2.5} />
              <span>Share Link Copied</span>
            </>
          ) : (
            <>
              <Copy size={16} strokeWidth={2.2} />
              <span>Copy Share Link</span>
            </>
          )}
          <SpecularSweep frame={frame} start={CUES.copyLinkClick + 4} duration={32} />
        </div>
      </div>

      {/* Right: Live Reader Preview (Password Gate → Unlocked Published Page) */}
      <AppCanvas
        style={{
          position: 'absolute',
          left: p.x,
          top: p.y,
          width: p.w,
          height: p.h,
          backgroundColor: TOKENS.elevated,
        }}
      >
        {/* Minimal Reader URL Bar */}
        <div
          style={{
            height: 52,
            backgroundColor: TOKENS.surface,
            borderBottom: `1px solid ${TOKENS.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 22px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONTS.mono, fontSize: 12.5, color: TOKENS.textSecondary }}>
            {unlocked ? (
              <Unlock size={13} color={TOKENS.emerald.dot} />
            ) : (
              <Lock size={13} color={TOKENS.brand[600]} />
            )}
            <span>{PUBLISHED_URL}</span>
          </div>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 11,
              fontWeight: 700,
              color: unlocked ? TOKENS.emerald.text : TOKENS.muted,
            }}
          >
            {unlocked ? 'VERIFIED' : pwdEnabled ? 'LOCKED' : 'PREVIEW'}
          </span>
        </div>

        {/* Content body: smooth transition from Password Gate to Published Article */}
        <div style={{ flex: 1, position: 'relative', padding: '56px 64px', overflow: 'hidden' }}>
          {/* Unlocked Article */}
          <div
            style={{
              opacity: unlocked ? unlockReveal : pwdEnabled ? 0.14 : 0.92,
              transform: `scale(${unlocked ? 0.98 + unlockReveal * 0.02 : 1})`,
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: FONTS.mono,
                fontSize: 11,
                fontWeight: 700,
                color: TOKENS.brand[600],
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              Published with WriterMD
            </div>
            <div
              style={{
                marginTop: 14,
                fontFamily: FONTS.serif,
                fontSize: 40,
                fontWeight: 600,
                lineHeight: 1.16,
                color: TOKENS.text,
                letterSpacing: '-0.025em',
              }}
            >
              Q4 Product Roadmap
            </div>
            <div
              style={{
                marginTop: 22,
                fontFamily: FONTS.serif,
                fontSize: 16.5,
                lineHeight: 1.75,
                color: TOKENS.textSecondary,
              }}
            >
              This document is live on a private shareable URL. Recipients can read crisp
              formatting on any device with zero login required—protected by your passphrase.
            </div>
            <div
              style={{
                marginTop: 32,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 16,
              }}
            >
              {[
                ['Instant Deploy', 'Zero build step or Git push'],
                ['Revoke Anytime', 'Flip off in one click'],
              ].map(([t, d]) => (
                <div
                  key={t}
                  style={{
                    padding: '18px 20px',
                    borderRadius: 12,
                    backgroundColor: '#FFFFFF',
                    border: `1px solid ${TOKENS.border}`,
                  }}
                >
                  <div style={{ fontFamily: FONTS.sans, fontSize: 14.5, fontWeight: 600, color: TOKENS.text }}>
                    {t}
                  </div>
                  <div style={{ marginTop: 4, fontFamily: FONTS.sans, fontSize: 13, color: TOKENS.muted }}>
                    {d}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Password Gate Overlay when locked */}
          {pwdEnabled && !unlocked && (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: 390,
                padding: '32px 30px',
                borderRadius: 16,
                backgroundColor: '#FFFFFF',
                border: `1px solid ${TOKENS.border}`,
                boxShadow: TOKENS.shadow.modal,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  backgroundColor: TOKENS.brand[50],
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Shield size={22} color={TOKENS.brand[600]} strokeWidth={2} />
              </div>
              <div
                style={{
                  marginTop: 16,
                  fontFamily: FONTS.sans,
                  fontSize: 18,
                  fontWeight: 600,
                  color: TOKENS.text,
                }}
              >
                Password Protected
              </div>
              <div style={{ marginTop: 6, fontFamily: FONTS.sans, fontSize: 13.5, color: TOKENS.muted }}>
                Enter passphrase to view this document.
              </div>
              <div
                style={{
                  marginTop: 18,
                  height: 44,
                  borderRadius: 10,
                  border: `1px solid ${TOKENS.brand[200]}`,
                  backgroundColor: TOKENS.elevated,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  letterSpacing: '0.24em',
                  color: TOKENS.text,
                }}
              >
                {'•'.repeat(dotCount)}
              </div>
            </div>
          )}
        </div>
      </AppCanvas>
    </div>
  );
};
