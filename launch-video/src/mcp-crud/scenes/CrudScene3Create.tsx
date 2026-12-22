import React from 'react';
import { Check, FilePlus2, ShieldCheck } from 'lucide-react';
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
const MODAL_RECT = { left: 970, top: 186, width: 500, height: 392 } as const;
const BTN_CREATE = {
  left: MODAL_RECT.left + 292,
  top: MODAL_RECT.top + 324,
  width: 182,
  height: 44,
} as const;

const CLICK_CREATE_FRAME = 170;

const CURSOR_POINTS: CursorPoint[] = [
  { frame: 102, x: 860, y: 480 },
  { frame: CLICK_CREATE_FRAME - 18, ...centerOf(BTN_CREATE) },
  { frame: CLICK_CREATE_FRAME + 40, ...centerOf(BTN_CREATE) },
];

export const CrudScene3Create: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const msgIn = revealProgress(frame, 8, 22);
  const toolIn = revealProgress(frame, 42, 22);
  const cardIn = spring({ frame: frame - 82, fps, config: SPRING_SMOOTH });
  const doneIn = revealProgress(frame, CLICK_CREATE_FRAME + 12, 24);
  const created = frame >= CLICK_CREATE_FRAME;
  const press =
    frame >= CLICK_CREATE_FRAME && frame < CLICK_CREATE_FRAME + 12 ? 0.94 : 1;

  return (
    <Stage>
      <ChatGptShell
        activeStep="create"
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
                border: `1px solid ${created ? LIGHT_THEME.brand[400] : '#D4D4D4'}`,
                boxShadow:
                  '0 24px 64px -22px rgba(27, 22, 38, 0.24), 0 6px 18px -10px rgba(27, 22, 38, 0.1)',
                overflow: 'hidden',
                opacity: interpolate(frame, [80, 100], [0, 1], {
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
                  backgroundColor: created ? LIGHT_THEME.brand[50] : '#FFFFFF',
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
                  {created ? <Check size={17} strokeWidth={2.5} /> : <FilePlus2 size={17} />}
                </div>
                <div>
                  <div style={{ fontSize: 15.5, fontWeight: 600, color: '#171717' }}>
                    {created ? 'Document created' : 'Create document'}
                  </div>
                  <div style={{ fontSize: 12, color: '#737373' }}>
                    {created
                      ? 'Saved locally inside WriterMD.'
                      : 'ChatGPT wants to create a new note'}
                  </div>
                </div>
              </div>

              {/* Body */}
              <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    borderRadius: 10,
                    border: '1px solid #E5E5E5',
                    backgroundColor: '#FAFAFA',
                    padding: '11px 14px',
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 10,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      color: '#737373',
                    }}
                  >
                    Proposed title
                  </div>
                  <div style={{ fontSize: 16.5, fontWeight: 600, color: '#171717', marginTop: 3 }}>
                    Q1 Launch Plan
                  </div>
                </div>

                <div
                  style={{
                    borderRadius: 10,
                    border: '1px solid #E5E5E5',
                    backgroundColor: '#FAFAFA',
                    padding: '12px 14px',
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    lineHeight: 1.55,
                    whiteSpace: 'pre-line',
                    color: '#404040',
                  }}
                >
                  # Q1 Launch Plan{'\n'}
                  ## Milestones{'\n'}
                  - [ ] Finalize docs — May 10{'\n'}
                  - [ ] Ship v4.0 release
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
                  Nothing is written until you approve.
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: 200,
                  top: 324,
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

            {/* EXACT LOCKED BUTTON: Create document */}
            <button
              type="button"
              style={{
                position: 'absolute',
                left: BTN_CREATE.left,
                top: BTN_CREATE.top,
                width: BTN_CREATE.width,
                height: BTN_CREATE.height,
                borderRadius: 8,
                border: 'none',
                backgroundColor: created ? '#171717' : LIGHT_THEME.brand[600],
                color: '#FFFFFF',
                fontFamily: FONTS.sans,
                fontSize: 13.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                opacity: interpolate(frame, [80, 100], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
                transform: `scale(${press})`,
              }}
            >
              <Check size={14} strokeWidth={2.5} />
              {created ? 'Created' : 'Create document'}
            </button>

            <CursorOverlay
              points={CURSOR_POINTS}
              clickFrames={[CLICK_CREATE_FRAME]}
            />
          </>
        }
      >
        <UserBubble
          text="Create a new doc called 'Q1 Launch Plan' with goals and a checklist."
          style={{
            maxWidth: 590,
            alignSelf: 'flex-start',
            opacity: msgIn,
            transform: `translateY(${(1 - msgIn) * 16}px)`,
          }}
        />

        <ToolCallPill
          toolName="create_document"
          statusText={created ? 'Saved locally in WriterMD' : 'Waiting for approval'}
          done={created}
          style={{
            opacity: toolIn,
            transform: `translateY(${(1 - toolIn) * 12}px)`,
          }}
        />

        <div
          style={{
            maxWidth: 560,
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
            Done — “Q1 Launch Plan” is saved in WriterMD.
          </div>
          <div style={{ fontSize: 14, color: '#525252', lineHeight: 1.45 }}>
            Your milestones and checklist are ready in your local workspace.
          </div>
        </div>
      </ChatGptShell>
    </Stage>
  );
};
