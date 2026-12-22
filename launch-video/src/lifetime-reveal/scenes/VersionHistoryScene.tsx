import React from 'react';
import { Check, Clock, GitCompare, RotateCcw } from 'lucide-react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AppCanvas } from '../components/AppCanvas';
import { dollyTransform, fadeBand, reveal, SpecularSweep } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import { FONTS, SPRING_CRISP, TOKENS } from '../tokens';

const SNAPSHOTS = [
  { id: 'v3', label: 'Current draft', time: 'Today, 18:10', stats: '+14 / −3 lines' },
  { id: 'v2', label: 'Architecture metrics', time: 'Today, 15:42', stats: '+8 / −5 lines' },
  { id: 'v1', label: 'Initial release spec', time: 'Yesterday, 21:05', stats: 'Baseline' },
] as const;

/**
 * Scene 6 — Version Snapshots & Diff History
 */
export const VersionHistoryScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(
    frame,
    SCENES.history.start - 6,
    SCENES.history.start + 26,
    SCENES.history.end - 30,
    SCENES.history.end + 4
  );

  if (opacity <= 0.005) return null;

  const v2Selected = frame >= CUES.snapshotV2Click;
  const restored = frame >= CUES.restoreDone;
  const diffAlpha = v2Selected ? reveal(frame, CUES.diffReveal, 22) : 0.4;

  const restorePulse =
    frame >= CUES.restoreClick && frame <= CUES.restoreClick + 16
      ? spring({ frame: frame - CUES.restoreClick, fps, config: SPRING_CRISP })
      : 0;

  const c = LAYOUT.historyCanvas;
  const headerFade = reveal(frame, SCENES.history.start + 10, 26);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: dollyTransform(frame, SCENES.history.start, SCENES.history.end, 0.992, 1.008, 6, -3),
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
          04 / HISTORY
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
          Version Snapshots &amp; Visual Diff History
        </span>
      </div>

      {/* Main Split Canvas */}
      <AppCanvas
        style={{
          position: 'absolute',
          left: c.x,
          top: c.y,
          width: c.w,
          height: c.h,
          flexDirection: 'row',
        }}
      >
        {/* Left Rail: Snapshots Timeline */}
        <div
          style={{
            width: 450,
            borderRight: `1px solid ${TOKENS.border}`,
            backgroundColor: TOKENS.elevated,
            padding: '30px 34px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 26 }}>
            <Clock size={17} color={TOKENS.brand[600]} strokeWidth={2.2} />
            <span style={{ fontFamily: FONTS.sans, fontSize: 16, fontWeight: 600, color: TOKENS.text }}>
              Snapshots
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {SNAPSHOTS.map((snap, idx) => {
              const isSelected = (v2Selected && snap.id === 'v2') || (!v2Selected && idx === 0);
              return (
                <div
                  key={snap.id}
                  style={{
                    height: 86,
                    padding: '16px 18px',
                    borderRadius: 12,
                    backgroundColor: isSelected ? '#FFFFFF' : 'transparent',
                    border: `1px solid ${isSelected ? TOKENS.brand[300] : TOKENS.borderSubtle}`,
                    boxShadow: isSelected ? '0 10px 24px -14px rgba(109, 63, 224, 0.25)' : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 12,
                        fontWeight: 700,
                        color: isSelected ? TOKENS.brand[600] : TOKENS.textSecondary,
                      }}
                    >
                      {snap.id}
                      {restored && snap.id === 'v2' ? ' · RESTORED' : ''}
                    </span>
                    <span style={{ fontFamily: FONTS.mono, fontSize: 11, color: TOKENS.muted }}>
                      {snap.time}
                    </span>
                  </div>
                  <div
                    style={{
                      marginTop: 5,
                      fontFamily: FONTS.sans,
                      fontSize: 14.5,
                      fontWeight: 600,
                      color: TOKENS.text,
                    }}
                  >
                    {snap.label}
                  </div>
                  <div style={{ marginTop: 2, fontFamily: FONTS.mono, fontSize: 11, color: TOKENS.muted }}>
                    {snap.stats}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Visual Diff Viewer */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#FFFFFF' }}>
          {/* Diff Top Bar */}
          <div
            style={{
              height: 88,
              borderBottom: `1px solid ${TOKENS.border}`,
              padding: '0 36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <GitCompare size={18} color={TOKENS.brand[600]} strokeWidth={2.2} />
              <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 600, color: TOKENS.text }}>
                {v2Selected ? 'Comparing v2 ↔ Current (q4-roadmap.md)' : 'q4-roadmap.md · Current draft'}
              </span>
            </div>
            {/* Spacer for absolute Restore button */}
            <div style={{ width: 228 }} />
          </div>

          {/* Diff Lines */}
          <div
            style={{
              flex: 1,
              padding: '38px 42px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              fontFamily: FONTS.mono,
              fontSize: 14.5,
              lineHeight: 1.55,
              opacity: diffAlpha,
            }}
          >
            <div style={{ padding: '12px 16px', color: TOKENS.muted }}>
              &nbsp; ## Performance Targets
            </div>

            <div
              style={{
                padding: '14px 18px',
                borderRadius: 10,
                backgroundColor: TOKENS.diff.delBg,
                border: `1px solid ${TOKENS.diff.delBorder}`,
                color: TOKENS.diff.delText,
              }}
            >
              − Document open latency: 2.0s cold start (cloud-dependent)
            </div>
            <div
              style={{
                padding: '14px 18px',
                borderRadius: 10,
                backgroundColor: TOKENS.diff.addBg,
                border: `1px solid ${TOKENS.diff.addBorder}`,
                color: TOKENS.diff.addText,
              }}
            >
              + Document open latency: 0.4s instant local load (offline-first)
            </div>

            <div style={{ padding: '12px 16px', color: TOKENS.muted }}>
              &nbsp; ## Distribution &amp; Backup
            </div>

            <div
              style={{
                padding: '14px 18px',
                borderRadius: 10,
                backgroundColor: TOKENS.diff.delBg,
                border: `1px solid ${TOKENS.diff.delBorder}`,
                color: TOKENS.diff.delText,
              }}
            >
              − Export formats: manual copy-paste into Word
            </div>
            <div
              style={{
                padding: '14px 18px',
                borderRadius: 10,
                backgroundColor: TOKENS.diff.addBg,
                border: `1px solid ${TOKENS.diff.addBorder}`,
                color: TOKENS.diff.addText,
              }}
            >
              + Export formats: one-click PDF Studio &amp; native .docx
            </div>

            <div
              style={{
                padding: '14px 18px',
                borderRadius: 10,
                backgroundColor: TOKENS.diff.addBg,
                border: `1px solid ${TOKENS.diff.addBorder}`,
                color: TOKENS.diff.addText,
              }}
            >
              + Cloud backup: 1 GB encrypted sync + password-protected publishing
            </div>
          </div>

          {/* Bottom Confirmation Strip */}
          {restored && (
            <div
              style={{
                margin: '0 42px 32px',
                padding: '14px 18px',
                borderRadius: 12,
                backgroundColor: TOKENS.emerald.bg,
                border: `1px solid ${TOKENS.emerald.border}`,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontFamily: FONTS.sans,
                fontSize: 14.5,
                fontWeight: 600,
                color: TOKENS.emerald.text,
                opacity: reveal(frame, CUES.restoreDone, 18),
                transform: `translateY(${(1 - reveal(frame, CUES.restoreDone, 18)) * 10}px)`,
              }}
            >
              <Check size={17} strokeWidth={2.5} />
              <span>Snapshot v2 restored cleanly. Previous draft saved automatically.</span>
            </div>
          )}
        </div>
      </AppCanvas>

      {/* Restore Button — anchored strictly to LAYOUT.restoreBtn */}
      <div
        style={{
          position: 'absolute',
          left: LAYOUT.restoreBtn.x,
          top: LAYOUT.restoreBtn.y,
          width: LAYOUT.restoreBtn.w,
          height: LAYOUT.restoreBtn.h,
          transform: `scale(${1 - 0.035 * Math.sin(Math.min(1, restorePulse) * Math.PI)})`,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 10,
            backgroundColor: restored ? TOKENS.emerald.dot : TOKENS.text,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontFamily: FONTS.sans,
            fontSize: 14,
            fontWeight: 600,
            boxShadow: TOKENS.shadow.obsidianBtn,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {restored ? (
            <>
              <Check size={16} strokeWidth={2.5} />
              <span>Restored v2</span>
            </>
          ) : (
            <>
              <RotateCcw size={15} strokeWidth={2.2} />
              <span>Restore Snapshot</span>
            </>
          )}
          <SpecularSweep frame={frame} start={CUES.restoreDone} duration={32} />
        </div>
      </div>
    </div>
  );
};
