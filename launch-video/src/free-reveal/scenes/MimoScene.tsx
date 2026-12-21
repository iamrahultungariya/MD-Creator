import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Check, FileText, Wand2 } from 'lucide-react';
import { AppCanvas } from '../components/AppCanvas';
import { fadeBand, fadeUpStyle, reveal } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { SAMPLE_DOC } from '../sampleDocument';
import { CUES, SCENES } from '../timeline';
import { EASE_OUT_EXPO, FONTS, SPRING_CRISP, TOKENS } from '../tokens';

/**
 * Scene 3 (0:07–0:16, frames 420–960):
 * Mimo — your writing companion.
 * Uses ONLY the official Mimo PNG mascot (zero star/Sparkles icons).
 * Clean, focused document view matching the Polish interaction directly.
 */
export const MimoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(frame, SCENES.mimo.start, SCENES.mimo.start + 26, SCENES.mimo.end - 26, SCENES.mimo.end);
  if (opacity <= 0.005) return null;

  const canvas = LAYOUT.mimoCanvas;
  const polishBtn = LAYOUT.mimoPolishBtn;
  const acceptBtn = LAYOUT.mimoAcceptBtn;

  const panelIn = reveal(frame, SCENES.mimo.start + 10, 32);
  const collapseOut = interpolate(frame, [SCENES.mimo.end - 32, SCENES.mimo.end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const diffIn = interpolate(frame, [CUES.mimoDiffAppear, CUES.mimoDiffAppear + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const isAccepted = frame >= CUES.mimoAcceptClick + 6;
  const acceptPop = isAccepted
    ? spring({ frame: frame - (CUES.mimoAcceptClick + 6), fps, config: SPRING_CRISP })
    : 0;

  const polishPressed = frame >= CUES.mimoPolishClick && frame <= CUES.mimoPolishClick + 14;
  const polishActive = frame >= CUES.mimoPolishClick;

  // Dynamic official Mimo mascot state based on what Mimo is doing
  const mimoMascotSrc = isAccepted
    ? 'mimo/excited.png'
    : polishActive
      ? 'mimo/activity_improving.png'
      : 'mimo/happy.png';

  const relPolish = {
    left: polishBtn.x - canvas.x,
    top: polishBtn.y - canvas.y,
    width: polishBtn.w,
    height: polishBtn.h,
  };
  const relAccept = {
    left: acceptBtn.x - canvas.x,
    top: acceptBtn.y - canvas.y,
    width: acceptBtn.w,
    height: acceptBtn.h,
  };

  return (
    <div style={{ position: 'absolute', inset: 0, opacity, pointerEvents: 'none' }}>
      {/* Section Header with official Mimo PNG beside "Meet Mimo." */}
      <div
        style={{
          position: 'absolute',
          left: 160,
          right: 160,
          top: 106,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          ...fadeUpStyle(frame, SCENES.mimo.start + 14, 28, 16),
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Img
            src={staticFile('mimo/hero.png')}
            style={{ width: 52, height: 52, objectFit: 'contain' }}
          />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: 40,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                color: TOKENS.text,
              }}
            >
              Meet Mimo.
            </span>
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: 40,
                fontWeight: 500,
                letterSpacing: '-0.03em',
                color: TOKENS.brand[600],
              }}
            >
              Your writing companion.
            </span>
          </div>
        </div>

        <span
          style={{
            fontFamily: FONTS.sans,
            fontSize: 18,
            color: TOKENS.muted,
          }}
        >
          Made to support your thinking.
        </span>
      </div>

      {/* Main Frameless App Canvas */}
      <div
        style={{
          position: 'absolute',
          left: canvas.x,
          top: canvas.y,
          width: canvas.w,
          height: canvas.h,
          transform: `translateY(${(1 - panelIn) * 32}px)`,
        }}
      >
        <AppCanvas style={{ width: '100%', height: '100%', flexDirection: 'row' }}>
          {/* LEFT: Clean, Focused Shared Document View (no clutter / no unused feature boxes) */}
          <div
            style={{
              flex: 1,
              backgroundColor: TOKENS.surface,
              borderRight: `1px solid ${TOKENS.border}`,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Compact App Top Bar */}
            <div
              style={{
                height: 54,
                borderBottom: `1px solid ${TOKENS.border}`,
                padding: '0 28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: TOKENS.elevated,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FileText size={16} color={TOKENS.muted} />
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 15,
                    fontWeight: 600,
                    color: TOKENS.text,
                  }}
                >
                  {SAMPLE_DOC.title}
                </span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    color: TOKENS.textSubtle,
                  }}
                >
                  {SAMPLE_DOC.fileName}
                </span>
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 600,
                  color: TOKENS.muted,
                  backgroundColor: TOKENS.surface,
                  border: `1px solid ${TOKENS.border}`,
                  borderRadius: 6,
                  padding: '3px 9px',
                }}
              >
                BYOK · Local Key
              </span>
            </div>

            {/* Realistic Document Body */}
            <div style={{ padding: '48px 58px', maxWidth: 820 }}>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: TOKENS.textSubtle,
                  marginBottom: 14,
                }}
              >
                Draft · Local-first
              </div>
              <h1
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 40,
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  color: TOKENS.text,
                  margin: '0 0 26px',
                }}
              >
                # {SAMPLE_DOC.title}
              </h1>

              {/* Selected Paragraph — transitions smoothly into polished text after Accept */}
              <div
                style={{
                  position: 'relative',
                  padding: '20px 22px',
                  borderRadius: 10,
                  backgroundColor: isAccepted ? TOKENS.emerald.bg : TOKENS.brand[50],
                  border: `1px solid ${isAccepted ? TOKENS.emerald.border : TOKENS.brand[200]}`,
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 21,
                    lineHeight: 1.68,
                    color: TOKENS.text,
                  }}
                >
                  {isAccepted ? SAMPLE_DOC.paragraphAfter : SAMPLE_DOC.paragraphBefore}
                </div>

                {/* Status Chip */}
                <div
                  style={{
                    position: 'absolute',
                    top: -12,
                    right: 16,
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '2px 9px',
                    borderRadius: 999,
                    backgroundColor: isAccepted ? TOKENS.emerald.dot : TOKENS.brand[600],
                    color: '#FFFFFF',
                    transform: isAccepted ? `scale(${0.92 + 0.08 * acceptPop})` : 'scale(1)',
                  }}
                >
                  {isAccepted ? 'Applied' : 'Selected'}
                </div>
              </div>

              {/* Natural continuation lines so the document feels real & complete */}
              <div style={{ marginTop: 34 }}>
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 22,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: TOKENS.text,
                    marginBottom: 12,
                  }}
                >
                  ## Goals for this release
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    fontFamily: FONTS.sans,
                    fontSize: 17,
                    color: TOKENS.textSecondary,
                    lineHeight: 1.5,
                  }}
                >
                  <div>- Keep every free feature clear and easy to try immediately</div>
                  <div>- Highlight local-first privacy with zero forced sign-ups</div>
                  <div>- Walk through editing, exporting, and MCP approval step by step</div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Mimo Companion Panel (collapses softly at scene end) */}
          <div
            style={{
              width: 580,
              backgroundColor: TOKENS.elevated,
              display: 'flex',
              flexDirection: 'column',
              transform: `translateX(${collapseOut * 48}px)`,
              opacity: 1 - collapseOut * 0.6,
              position: 'relative',
            }}
          >
            {/* Panel Header with Official Mimo PNG (zero star icon) */}
            <div
              style={{
                height: 54,
                borderBottom: `1px solid ${TOKENS.border}`,
                padding: '0 22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: TOKENS.surface,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Img
                  src={staticFile(mimoMascotSrc)}
                  style={{ width: 32, height: 32, objectFit: 'contain' }}
                />
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 15,
                    fontWeight: 600,
                    color: TOKENS.text,
                  }}
                >
                  Mimo
                </span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                    color: TOKENS.brand[700],
                    backgroundColor: TOKENS.brand[50],
                    border: `1px solid ${TOKENS.brand[200]}`,
                    borderRadius: 5,
                    padding: '2px 7px',
                  }}
                >
                  Companion
                </span>
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  color: TOKENS.textSubtle,
                }}
              >
                Your Gemini key
              </span>
            </div>

            {/* Selected Passage Preview */}
            <div style={{ padding: '26px 26px 0' }}>
              <div
                style={{
                  backgroundColor: TOKENS.surface,
                  border: `1px solid ${TOKENS.border}`,
                  borderRadius: 10,
                  padding: '16px 18px',
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                    color: TOKENS.textSubtle,
                    marginBottom: 8,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  Selected Paragraph
                </div>
                <div
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 14,
                    lineHeight: 1.55,
                    color: TOKENS.textSecondary,
                  }}
                >
                  “{SAMPLE_DOC.paragraphBefore.slice(0, 108)}...”
                </div>
              </div>

              <div
                style={{
                  marginTop: 18,
                  fontFamily: FONTS.sans,
                  fontSize: 13,
                  color: TOKENS.muted,
                }}
              >
                Quick actions
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <div
                  style={{
                    height: 36,
                    padding: '0 14px',
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.border}`,
                    backgroundColor: TOKENS.surface,
                    display: 'flex',
                    alignItems: 'center',
                    fontFamily: FONTS.sans,
                    fontSize: 13,
                    fontWeight: 500,
                    color: TOKENS.textSecondary,
                  }}
                >
                  Summarize
                </div>
                <div
                  style={{
                    height: 36,
                    padding: '0 14px',
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.border}`,
                    backgroundColor: TOKENS.surface,
                    display: 'flex',
                    alignItems: 'center',
                    fontFamily: FONTS.sans,
                    fontSize: 13,
                    fontWeight: 500,
                    color: TOKENS.textSecondary,
                  }}
                >
                  Explain
                </div>
              </div>
            </div>

            {/* Inline Diff Card (appears after Polish runs) */}
            <div
              style={{
                position: 'absolute',
                left: 26,
                right: 26,
                top: 334,
                opacity: diffIn,
                transform: `translateY(${(1 - diffIn) * 18}px)`,
                backgroundColor: TOKENS.surface,
                border: `1px solid ${TOKENS.border}`,
                borderRadius: 10,
                overflow: 'hidden',
                boxShadow: TOKENS.shadow.card,
              }}
            >
              <div
                style={{
                  padding: '10px 14px',
                  borderBottom: `1px solid ${TOKENS.border}`,
                  backgroundColor: TOKENS.elevated,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 12,
                    fontWeight: 600,
                    color: TOKENS.text,
                  }}
                >
                  Suggested edit · Polish
                </span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    color: TOKENS.emerald.text,
                  }}
                >
                  -14 words
                </span>
              </div>
              <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 6,
                    backgroundColor: TOKENS.diff.delBg,
                    border: `1px solid ${TOKENS.diff.delBorder}`,
                    fontFamily: FONTS.sans,
                    fontSize: 12.5,
                    lineHeight: 1.45,
                    color: TOKENS.diff.delText,
                    textDecoration: 'line-through',
                  }}
                >
                  {SAMPLE_DOC.paragraphBefore.slice(0, 96)}...
                </div>
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 6,
                    backgroundColor: TOKENS.diff.addBg,
                    border: `1px solid ${TOKENS.diff.addBorder}`,
                    fontFamily: FONTS.sans,
                    fontSize: 12.5,
                    lineHeight: 1.45,
                    color: TOKENS.diff.addText,
                  }}
                >
                  {SAMPLE_DOC.paragraphAfter}
                </div>
              </div>
            </div>
          </div>

          {/* EXACT COORDINATE-LOCKED BUTTON: Polish (mimoPolishBtn) */}
          <div
            style={{
              position: 'absolute',
              left: relPolish.left,
              top: relPolish.top,
              width: relPolish.width,
              height: relPolish.height,
              borderRadius: 8,
              border: `1px solid ${polishActive ? TOKENS.brand[600] : TOKENS.brand[300]}`,
              backgroundColor: polishActive ? TOKENS.brand[600] : TOKENS.brand[50],
              color: polishActive ? '#FFFFFF' : TOKENS.brand[700],
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontFamily: FONTS.sans,
              fontSize: 13.5,
              fontWeight: 600,
              transform: `scale(${polishPressed ? 0.94 : 1})`,
              zIndex: 10,
            }}
          >
            <Wand2 size={14} />
            <span>Polish</span>
          </div>

          {/* EXACT COORDINATE-LOCKED BUTTON: Accept Diff (mimoAcceptBtn) */}
          {diffIn > 0.05 && (
            <div
              style={{
                position: 'absolute',
                left: relAccept.left,
                top: relAccept.top,
                width: relAccept.width,
                height: relAccept.height,
                borderRadius: 8,
                backgroundColor: isAccepted ? TOKENS.emerald.dot : TOKENS.brand[600],
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                fontFamily: FONTS.sans,
                fontSize: 13,
                fontWeight: 600,
                opacity: diffIn,
                boxShadow: TOKENS.shadow.brandBtn,
                zIndex: 10,
              }}
            >
              <Check size={14} />
              <span>{isAccepted ? 'Accepted' : 'Accept'}</span>
            </div>
          )}
        </AppCanvas>
      </div>
    </div>
  );
};
