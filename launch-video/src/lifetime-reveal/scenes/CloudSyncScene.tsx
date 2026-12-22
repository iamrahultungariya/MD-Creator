import React from 'react';
import { Check, Cloud, Laptop, Lock, RefreshCw, ShieldCheck, Smartphone } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AppCanvas } from '../components/AppCanvas';
import { dollyTransform, fadeBand, reveal, SpecularSweep } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import { CLOUD_STORAGE_GB, EASE_OUT_EXPO, FONTS, SPRING_CRISP, TOKENS } from '../tokens';

/**
 * Scene 4 — Encrypted Cloud Sync (1 GB fair-use storage)
 * Shows two-device sync choreography with animated encrypted packets & storage bar.
 */
export const CloudSyncScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(
    frame,
    SCENES.sync.start - 6,
    SCENES.sync.start + 26,
    SCENES.sync.end - 30,
    SCENES.sync.end + 4
  );

  if (opacity <= 0.005) return null;

  const syncing = frame >= CUES.syncNowClick && frame < CUES.syncVerified;
  const verified = frame >= CUES.syncVerified;

  const pulseProgress =
    frame >= CUES.syncPulseStart
      ? interpolate(frame, [CUES.syncPulseStart, CUES.syncVerified - 6], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: EASE_OUT_EXPO,
        })
      : 0;

  const storageFill = interpolate(
    frame,
    [SCENES.sync.start + 40, CUES.syncMeterSettle],
    [0.18, 0.24],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_OUT_EXPO }
  );

  const btnPulse =
    frame >= CUES.syncNowClick && frame <= CUES.syncNowClick + 16
      ? spring({ frame: frame - CUES.syncNowClick, fps, config: SPRING_CRISP })
      : 0;

  const c = LAYOUT.syncCanvas;
  const headerFade = reveal(frame, SCENES.sync.start + 10, 26);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: dollyTransform(frame, SCENES.sync.start, SCENES.sync.end, 0.992, 1.008, 6, -3),
      }}
    >
      {/* Caption strip */}
      <div
        style={{
          position: 'absolute',
          left: c.x,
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
          02 / CLOUD SYNC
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
          Encrypted Sync Across Devices · {CLOUD_STORAGE_GB} Storage
        </span>
      </div>

      {/* Main Canvas */}
      <AppCanvas
        style={{
          position: 'absolute',
          left: c.x,
          top: c.y,
          width: c.w,
          height: c.h,
          padding: '46px 68px 40px',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Encryption Status Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 28,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                color: TOKENS.text,
              }}
            >
              Every note. Every device. Encrypted.
            </div>
            <div style={{ marginTop: 6, fontFamily: FONTS.sans, fontSize: 15, color: TOKENS.muted }}>
              Your local workspace stays instant offline and mirrors securely when online.
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '9px 16px',
              borderRadius: 999,
              backgroundColor: verified ? TOKENS.emerald.bg : TOKENS.subtle,
              border: `1px solid ${verified ? TOKENS.emerald.border : TOKENS.border}`,
              fontFamily: FONTS.mono,
              fontSize: 12.5,
              fontWeight: 600,
              color: verified ? TOKENS.emerald.text : TOKENS.textSecondary,
            }}
          >
            {verified ? (
              <ShieldCheck size={15} color={TOKENS.emerald.dot} strokeWidth={2.4} />
            ) : (
              <Lock size={14} color={TOKENS.brand[600]} strokeWidth={2.2} />
            )}
            <span>{verified ? 'All Devices Synced' : syncing ? 'Encrypting & Syncing…' : 'AES-256 Protected'}</span>
          </div>
        </div>

        {/* Center Choreography: Laptop ⇄ Encrypted Cloud Vault ⇄ Mobile */}
        <div
          style={{
            position: 'relative',
            height: 276,
            marginBottom: 88,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 36px',
          }}
        >
          {/* SVG Sync Paths behind cards */}
          <svg
            width="1392"
            height="276"
            viewBox="0 0 1392 310"
            style={{ position: 'absolute', left: 36, top: 0, pointerEvents: 'none' }}
          >
            <line
              x1="310"
              y1="155"
              x2="585"
              y2="155"
              stroke={TOKENS.borderStrong}
              strokeWidth="2"
              strokeDasharray="7 7"
            />
            <line
              x1="807"
              y1="155"
              x2="1082"
              y2="155"
              stroke={TOKENS.borderStrong}
              strokeWidth="2"
              strokeDasharray="7 7"
            />
            {/* Active illuminated paths */}
            <line
              x1="310"
              y1="155"
              x2={310 + 275 * Math.min(1, pulseProgress * 1.4)}
              y2="155"
              stroke={verified ? TOKENS.emerald.dot : TOKENS.brand[500]}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="807"
              y1="155"
              x2={807 + 275 * Math.max(0, (pulseProgress - 0.32) / 0.68)}
              y2="155"
              stroke={verified ? TOKENS.emerald.dot : TOKENS.brand[500]}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            {/* Animated Encrypted Packet Dots */}
            {syncing && (
              <>
                <circle
                  cx={310 + 275 * Math.min(1, pulseProgress * 1.4)}
                  cy="155"
                  r="7"
                  fill={TOKENS.brand[500]}
                />
                {pulseProgress > 0.32 && (
                  <circle
                    cx={807 + 275 * Math.min(1, (pulseProgress - 0.32) / 0.68)}
                    cy="155"
                    r="7"
                    fill={TOKENS.brand[500]}
                  />
                )}
              </>
            )}
          </svg>

          {/* Laptop Card */}
          <div
            style={{
              width: 310,
              padding: '26px 24px',
              borderRadius: 16,
              backgroundColor: TOKENS.surface,
              border: `1px solid ${verified ? TOKENS.emerald.border : TOKENS.border}`,
              boxShadow: TOKENS.shadow.card,
              zIndex: 2,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: TOKENS.brand[50],
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Laptop size={20} color={TOKENS.brand[600]} strokeWidth={2} />
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 700,
                  color: verified ? TOKENS.emerald.text : TOKENS.muted,
                }}
              >
                {verified ? '● SYNCED' : 'LOCAL READY'}
              </span>
            </div>
            <div
              style={{
                marginTop: 18,
                fontFamily: FONTS.sans,
                fontSize: 17,
                fontWeight: 600,
                color: TOKENS.text,
              }}
            >
              Windows Laptop
            </div>
            <div style={{ marginTop: 4, fontFamily: FONTS.mono, fontSize: 12, color: TOKENS.muted }}>
              42 notes · 3 folders
            </div>
            <div
              style={{
                marginTop: 16,
                padding: '9px 12px',
                borderRadius: 8,
                backgroundColor: TOKENS.elevated,
                border: `1px solid ${TOKENS.borderSubtle}`,
                fontFamily: FONTS.mono,
                fontSize: 11.5,
                color: TOKENS.textSecondary,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>q4-roadmap.md</span>
              <span style={{ color: TOKENS.emerald.text, fontWeight: 600 }}>v3</span>
            </div>
          </div>

          {/* Center Encrypted Cloud Vault Node */}
          <div
            style={{
              width: 222,
              height: 222,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: `1.5px solid ${verified ? TOKENS.emerald.border : TOKENS.brand[200]}`,
              boxShadow: syncing
                ? '0 0 0 18px rgba(130, 87, 245, 0.08), 0 24px 60px -20px rgba(109, 63, 224, 0.28)'
                : '0 24px 60px -20px rgba(109, 63, 224, 0.18)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              zIndex: 3,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 16,
                backgroundColor: verified ? TOKENS.emerald.bg : TOKENS.brand[50],
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {verified ? (
                <Check size={28} color={TOKENS.emerald.dot} strokeWidth={2.5} />
              ) : (
                <Cloud size={28} color={TOKENS.brand[600]} strokeWidth={2} />
              )}
            </div>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 15,
                fontWeight: 600,
                color: TOKENS.text,
              }}
            >
              Cloud Vault
            </div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 11,
                fontWeight: 600,
                color: verified ? TOKENS.emerald.text : TOKENS.brand[600],
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Lock size={11} />
              Encrypted
            </div>
          </div>

          {/* Mobile / Second Device Card */}
          <div
            style={{
              width: 310,
              padding: '26px 24px',
              borderRadius: 16,
              backgroundColor: TOKENS.surface,
              border: `1px solid ${verified ? TOKENS.emerald.border : TOKENS.border}`,
              boxShadow: TOKENS.shadow.card,
              zIndex: 2,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  backgroundColor: TOKENS.brand[50],
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Smartphone size={20} color={TOKENS.brand[600]} strokeWidth={2} />
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 700,
                  color: verified ? TOKENS.emerald.text : TOKENS.muted,
                }}
              >
                {verified ? '● UP TO DATE' : 'STANDBY'}
              </span>
            </div>
            <div
              style={{
                marginTop: 18,
                fontFamily: FONTS.sans,
                fontSize: 17,
                fontWeight: 600,
                color: TOKENS.text,
              }}
            >
              Phone &amp; Tablet
            </div>
            <div style={{ marginTop: 4, fontFamily: FONTS.mono, fontSize: 12, color: TOKENS.muted }}>
              {verified ? 'Synced · Just now' : 'Waiting for sync…'}
            </div>
            <div
              style={{
                marginTop: 16,
                padding: '9px 12px',
                borderRadius: 8,
                backgroundColor: TOKENS.elevated,
                border: `1px solid ${TOKENS.borderSubtle}`,
                fontFamily: FONTS.mono,
                fontSize: 11.5,
                color: TOKENS.textSecondary,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>q4-roadmap.md</span>
              <span style={{ color: verified ? TOKENS.emerald.text : TOKENS.muted, fontWeight: 600 }}>
                {verified ? 'v3' : 'v2'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Storage Meter */}
        <div
          style={{
            padding: '22px 26px',
            borderRadius: 14,
            backgroundColor: TOKENS.elevated,
            border: `1px solid ${TOKENS.border}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontFamily: FONTS.sans, fontSize: 14.5, fontWeight: 600, color: TOKENS.text }}>
              Encrypted Cloud Storage (Fair-use cap)
            </span>
            <span style={{ fontFamily: FONTS.mono, fontSize: 13.5, fontWeight: 700, color: TOKENS.brand[700] }}>
              {storageFill.toFixed(2)} GB / 1.00 GB
            </span>
          </div>
          <div
            style={{
              height: 10,
              borderRadius: 999,
              backgroundColor: TOKENS.borderSubtle,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${storageFill * 100}%`,
                height: '100%',
                borderRadius: 999,
                background: `linear-gradient(90deg, ${TOKENS.brand[500]}, ${TOKENS.brand[600]})`,
              }}
            />
          </div>
        </div>
      </AppCanvas>

      {/* Sync Now Button — anchored strictly to LAYOUT.syncNowBtn */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.syncNowBtn.x,
          top: LAYOUT.syncNowBtn.y,
          width: LAYOUT.syncNowBtn.w,
          height: LAYOUT.syncNowBtn.h,
          transform: `scale(${1 - 0.035 * Math.sin(Math.min(1, btnPulse) * Math.PI)})`,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 12,
            backgroundColor: verified ? TOKENS.emerald.dot : TOKENS.text,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 9,
            fontFamily: FONTS.sans,
            fontSize: 15,
            fontWeight: 600,
            boxShadow: TOKENS.shadow.obsidianBtn,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {verified ? (
            <>
              <Check size={17} strokeWidth={2.5} />
              <span>Synced Securely</span>
            </>
          ) : (
            <>
              <RefreshCw
                size={16}
                strokeWidth={2.2}
                style={{
                  transform: syncing ? `rotate(${(frame - CUES.syncNowClick) * 9}deg)` : 'none',
                }}
              />
              <span>{syncing ? 'Syncing…' : 'Sync Now'}</span>
            </>
          )}
          <SpecularSweep frame={frame} start={CUES.syncVerified} duration={34} />
        </div>
      </div>
    </div>
  );
};
