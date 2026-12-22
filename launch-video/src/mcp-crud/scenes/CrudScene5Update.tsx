import React from 'react';
import { Check, GitCompare, ShieldCheck } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CursorOverlay, type CursorPoint } from '../../components/CursorOverlay';
import { SPRING_SMOOTH } from '../../motion';
import { revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { centerOf, FONTS, LIGHT_THEME } from '../crudTheme';
import {
  ChatGptShell,
  ToolCallPill,
  UserBubble,
} from '../components/ChatGptShell';

// Single-source-of-truth locked button coordinate inside ChatGptShell (1520x780)
const MODAL_RECT = { left: 930, top: 168, width: 540, height: 424 } as const;
const BTN_APPLY = {
  left: MODAL_RECT.left + 336,
  top: MODAL_RECT.top + 356,
  width: 178,
  height: 44,
} as const;

const CLICK_APPLY_FRAME = 192;

const CURSOR_POINTS: CursorPoint[] = [
  { frame: 118, x: 840, y: 490 },
  { frame: CLICK_APPLY_FRAME - 18, ...centerOf(BTN_APPLY) },
  { frame: CLICK_APPLY_FRAME + 44, ...centerOf(BTN_APPLY) },
];

export const CrudScene5Update: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const msgIn = revealProgress(frame, 8, 22);
  const toolIn = revealProgress(frame, 44, 22);
  const cardIn = spring({ frame: frame - 88, fps, config: SPRING_SMOOTH });
  const doneIn = revealProgress(frame, CLICK_APPLY_FRAME + 12, 24);
  const updated = frame >= CLICK_APPLY_FRAME;
  const press =
    frame >= CLICK_APPLY_FRAME && frame < CLICK_APPLY_FRAME + 12 ? 0.94 : 1;

  return (
    <Stage>
      <ChatGptShell
        activeStep="update"
        overlay={
          <>
            <div
              style={{
                position: 'absolute',
                left: MODAL_RECT.left,
                top: MODAL_RECT.top,
                width: MODAL_RECT.width,
                height: MODAL_RECT.height,
                borderRadius: 14,
                backgroundColor: '#FFFFFF',
                border: `1px solid ${updated ? LIGHT_THEME.brand[400] : '#D4D4D4'}`,
                boxShadow:
                  '0 24px 64px -22px rgba(27, 22, 38, 0.24), 0 6px 18px -10px rgba(27, 22, 38, 0.1)',
                overflow: 'hidden',
                opacity: interpolate(frame, [84, 106], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
                transform: `translateY(${interpolate(cardIn, [0, 1], [28, 0])}px)`,
              }}
            >
              {/* Header */}
              <div
                style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid #EBEBEB',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  backgroundColor: updated ? LIGHT_THEME.brand[50] : '#FFFFFF',
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    backgroundColor: LIGHT_THEME.brand[50],
                    border: `1px solid ${LIGHT_THEME.brand[200]}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: LIGHT_THEME.brand[600],
                  }}
                >
                  {updated ? <Check size={17} strokeWidth={2.5} /> : <GitCompare size={17} />}
                </div>
                <div>
                  <div style={{ fontSize: 15.5, fontWeight: 600, color: '#171717' }}>
                    {updated ? 'Edits applied' : 'Review proposed edits'}
                  </div>
                  <div style={{ fontSize: 12, color: '#737373' }}>
                    Q1 Launch Plan · 1 section changed
                  </div>
                </div>
              </div>

              {/* Clean Monochrome / Violet Before & After Diff */}
              <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    borderRadius: 10,
                    border: '1px solid #E5E5E5',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      padding: '8px 14px',
                      backgroundColor: '#FAFAFA',
                      borderBottom: '1px solid #EBEBEB',
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: '#171717',
                    }}
                  >
                    1. Milestones
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                    <div
                      style={{
                        padding: '14px 14px',
                        borderRight: '1px solid #EBEBEB',
                        backgroundColor: '#F7F7F7',
                      }}
                    >
                      <div
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 10,
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
                          color: '#737373',
                          marginBottom: 8,
                        }}
                      >
                        Before
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 12,
                          lineHeight: 1.55,
                          whiteSpace: 'pre-line',
                          color: '#737373',
                          textDecoration: 'line-through',
                        }}
                      >
                        - Finalize docs — May 10{'\n'}
                        - Ship v4.0 release
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '14px 14px',
                        backgroundColor: LIGHT_THEME.brand[50],
                      }}
                    >
                      <div
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 10,
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
                          color: LIGHT_THEME.brand[600],
                          marginBottom: 8,
                        }}
                      >
                        After
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 12,
                          lineHeight: 1.55,
                          whiteSpace: 'pre-line',
                          color: '#171717',
                        }}
                      >
                        - Finalize docs — May 15{'\n'}
                        - Run QA checklist{'\n'}
                        - Ship v4.0 release
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    color: '#737373',
                  }}
                >
                  <ShieldCheck size={14} color={LIGHT_THEME.brand[600]} />
                  Recovery snapshot saved before editing.
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: 244,
                  top: 356,
                  width: 80,
                  height: 44,
                  borderRadius: 8,
                  border: '1px solid #E5E5E5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 13.5,
                  fontWeight: 500,
                  color: '#525252',
                }}
              >
                Reject
              </div>
            </div>

            {/* EXACT LOCKED BUTTON: Apply change */}
            <button
              type="button"
              style={{
                position: 'absolute',
                left: BTN_APPLY.left,
                top: BTN_APPLY.top,
                width: BTN_APPLY.width,
                height: BTN_APPLY.height,
                borderRadius: 8,
                border: 'none',
                backgroundColor: updated ? '#171717' : LIGHT_THEME.brand[600],
                color: '#FFFFFF',
                fontFamily: FONTS.sans,
                fontSize: 13.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                opacity: interpolate(frame, [84, 106], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
                transform: `scale(${press})`,
              }}
            >
              <Check size={14} strokeWidth={2.5} />
              {updated ? 'Applied cleanly' : 'Apply change'}
            </button>

            <CursorOverlay
              points={CURSOR_POINTS}
              clickFrames={[CLICK_APPLY_FRAME]}
            />
          </>
        }
      >
        <UserBubble
          text="Update the launch date to May 15 and add a QA step."
          style={{
            maxWidth: 550,
            alignSelf: 'flex-start',
            opacity: msgIn,
            transform: `translateY(${(1 - msgIn) * 16}px)`,
          }}
        />

        <ToolCallPill
          toolName="propose_document_edits"
          statusText={updated ? 'Updated safely' : 'Diff ready for review'}
          done={updated}
          style={{
            opacity: toolIn,
            transform: `translateY(${(1 - toolIn) * 12}px)`,
          }}
        />

        <div
          style={{
            maxWidth: 550,
            padding: '16px 20px',
            borderRadius: 12,
            backgroundColor: LIGHT_THEME.brand[50],
            border: `1px solid ${LIGHT_THEME.brand[200]}`,
            opacity: doneIn,
            transform: `translateY(${(1 - doneIn) * 14}px)`,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ fontSize: 15.5, fontWeight: 600, color: '#171717' }}>
            Updated “Q1 Launch Plan”.
          </div>
          <div style={{ fontSize: 14, color: '#525252', lineHeight: 1.45 }}>
            Date moved to May 15 and QA checklist step added.
          </div>
        </div>
      </ChatGptShell>
    </Stage>
  );
};
