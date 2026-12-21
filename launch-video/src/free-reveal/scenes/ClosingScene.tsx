import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { FileDown, ShieldCheck, TerminalSquare } from 'lucide-react';
import { ClipLine, reveal } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import { APP_URL, EASE_OUT_EXPO, FONTS, SPRING_SMOOTH, TOKENS } from '../tokens';

/**
 * Scene 7 (0:45–0:52, frames 2700–3120):
 * Full-circle free-tier close.
 * Tactile 1-by-1 stacked card deck sequence (Mimo → Editor → Free Exports → MCP Control)
 * stacks cleanly in the center with layered depth, then smoothly clears as the
 * WriterMD logo glides back to center and the final CTA resolves.
 */
export const ClosingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < SCENES.close.start - 10) return null;

  const stackExit = interpolate(frame, [SCENES.close.start + 126, SCENES.close.start + 158], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const title1 = reveal(frame, SCENES.close.start + 150, 30);
  const sub = reveal(frame, SCENES.close.start + 174, 26);
  const cta = reveal(frame, CUES.closeCtaIn + 18, 26);
  const footer = reveal(frame, CUES.closeCtaIn + 40, 24);

  const btn = LAYOUT.finalCtaBtn;

  const stackCards = [
    {
      type: 'mimo' as const,
      title: 'Mimo Companion',
      sub: 'Polish drafts with your own Gemini key',
      tag: 'BYOK',
      enterFrame: SCENES.close.start + 8,
    },
    {
      type: 'editor' as const,
      title: 'Editor Flow',
      sub: 'Slash commands, live preview, Focus & Vim',
      tag: 'LOCAL-FIRST',
      enterFrame: SCENES.close.start + 30,
    },
    {
      type: 'export' as const,
      title: 'Free Exports',
      sub: 'Markdown (.md), styled HTML & TXT',
      tag: 'FREE',
      enterFrame: SCENES.close.start + 52,
    },
    {
      type: 'mcp' as const,
      title: 'MCP Control',
      sub: 'Approve every AI client access request',
      tag: 'PRIVATE',
      enterFrame: SCENES.close.start + 74,
    },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* 1-by-1 Stacked Feature Deck */}
      {stackExit < 0.99 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 560,
            transform: `translate(-50%, ${-stackExit * 28}px) scale(${1 - stackExit * 0.08})`,
            opacity: 1 - stackExit,
            width: 480,
            height: 150,
          }}
        >
          {stackCards.map((card, i) => {
            const p = spring({
              frame: frame - card.enterFrame,
              fps,
              config: SPRING_SMOOTH,
            });
            const visible = frame >= card.enterFrame;
            if (!visible) return null;

            // Count how many cards have landed on top of this one so older cards push gently back
            let cardsAbove = 0;
            for (let j = i + 1; j < stackCards.length; j++) {
              if (frame >= stackCards[j].enterFrame) {
                cardsAbove += Math.min(
                  1,
                  interpolate(frame, [stackCards[j].enterFrame, stackCards[j].enterFrame + 18], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                    easing: EASE_OUT_EXPO,
                  })
                );
              }
            }

            const yOffset = (1 - p) * 110 - cardsAbove * 18;
            const scale = 1 - cardsAbove * 0.045;
            const cardOpacity = interpolate(p, [0, 0.35], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }) * (1 - cardsAbove * 0.14);

            return (
              <div
                key={card.title}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  height: 98,
                  padding: '0 22px',
                  borderRadius: 14,
                  backgroundColor: TOKENS.surface,
                  border: `1px solid ${i === 3 ? TOKENS.brand[300] : TOKENS.border}`,
                  boxShadow: TOKENS.shadow.card,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transform: `translateY(${yOffset}px) scale(${scale})`,
                  transformOrigin: 'center top',
                  opacity: cardOpacity,
                  zIndex: i + 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      backgroundColor: card.type === 'mimo' ? 'transparent' : TOKENS.brand[50],
                      border: card.type === 'mimo' ? 'none' : `1px solid ${TOKENS.brand[200]}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {card.type === 'mimo' && (
                      <Img
                        src={staticFile('mimo/happy.png')}
                        style={{ width: 42, height: 42, objectFit: 'contain' }}
                      />
                    )}
                    {card.type === 'editor' && <TerminalSquare size={20} color={TOKENS.brand[600]} />}
                    {card.type === 'export' && <FileDown size={20} color={TOKENS.brand[600]} />}
                    {card.type === 'mcp' && <ShieldCheck size={20} color={TOKENS.brand[600]} />}
                  </div>
                  <div>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 17, fontWeight: 600, color: TOKENS.text }}>
                      {card.title}
                    </div>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 13.5, color: TOKENS.muted, marginTop: 2 }}>
                      {card.sub}
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: TOKENS.brand[700],
                    backgroundColor: TOKENS.brand[50],
                    border: `1px solid ${TOKENS.brand[200]}`,
                    borderRadius: 5,
                    padding: '3px 8px',
                  }}
                >
                  {card.tag}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Centered Final Message (sits cleanly beneath returned WriterMD logo at y=366) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 526,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <ClipLine progress={title1}>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 68,
              fontWeight: 600,
              letterSpacing: '-0.04em',
              lineHeight: 1.06,
              color: TOKENS.text,
            }}
          >
            Ideas deserve a better space.
          </div>
        </ClipLine>

        <div
          style={{
            marginTop: 22,
            opacity: sub,
            transform: `translateY(${(1 - sub) * 14}px)`,
            fontFamily: FONTS.sans,
            fontSize: 24,
            color: TOKENS.muted,
            letterSpacing: '-0.01em',
          }}
        >
          Start writing with WriterMD — free.
        </div>
      </div>

      {/* Exact CTA Button */}
      <div
        style={{
          position: 'absolute',
          left: btn.x,
          top: btn.y,
          width: btn.w,
          height: btn.h,
          borderRadius: 10,
          backgroundColor: TOKENS.brand[600],
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          fontFamily: FONTS.sans,
          fontSize: 19,
          fontWeight: 600,
          boxShadow: TOKENS.shadow.brandBtn,
          opacity: cta,
          transform: `translateY(${(1 - cta) * 16}px)`,
        }}
      >
        <span>Try WriterMD Free</span>
        <span style={{ fontSize: 19, lineHeight: 1 }}>↗</span>
      </div>

      {/* Clean URL Footer */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 806,
          transform: 'translateX(-50%)',
          opacity: footer,
          fontFamily: FONTS.mono,
          fontSize: 16,
          color: TOKENS.muted,
        }}
      >
        {APP_URL}
      </div>
    </div>
  );
};
