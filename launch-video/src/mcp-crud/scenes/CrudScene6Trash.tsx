import React from 'react';
import { Check, RotateCcw, Trash2 } from 'lucide-react';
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
const MODAL_RECT = { left: 970, top: 210, width: 500, height: 344 } as const;
const BTN_TRASH = {
  left: MODAL_RECT.left + 292,
  top: MODAL_RECT.top + 276,
  width: 182,
  height: 44,
} as const;

const CLICK_TRASH_FRAME = 172;

const CURSOR_POINTS: CursorPoint[] = [
  { frame: 102, x: 860, y: 470 },
  { frame: CLICK_TRASH_FRAME - 18, ...centerOf(BTN_TRASH) },
  { frame: CLICK_TRASH_FRAME + 42, ...centerOf(BTN_TRASH) },
];

export const CrudScene6Trash: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const msgIn = revealProgress(frame, 8, 22);
  const toolIn = revealProgress(frame, 42, 22);
  const cardIn = spring({ frame: frame - 80, fps, config: SPRING_SMOOTH });
  const doneIn = revealProgress(frame, CLICK_TRASH_FRAME + 12, 24);
  const trashed = frame >= CLICK_TRASH_FRAME;
  const press =
    frame >= CLICK_TRASH_FRAME && frame < CLICK_TRASH_FRAME + 12 ? 0.94 : 1;

  return (
    <Stage>
      <ChatGptShell
        activeStep="trash"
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
                border: `1px solid ${trashed ? LIGHT_THEME.brand[400] : '#D4D4D4'}`,
                boxShadow:
                  '0 24px 64px -22px rgba(27, 22, 38, 0.24), 0 6px 18px -10px rgba(27, 22, 38, 0.1)',
                overflow: 'hidden',
                opacity: interpolate(frame, [78, 98], [0, 1], {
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
                  backgroundColor: trashed ? LIGHT_THEME.brand[50] : '#FFFFFF',
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    backgroundColor: trashed ? LIGHT_THEME.brand[50] : '#F5F5F5',
                    border: `1px solid ${trashed ? LIGHT_THEME.brand[200] : '#E5E5E5'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: trashed ? LIGHT_THEME.brand[600] : '#171717',
                  }}
                >
                  {trashed ? <Check size={17} strokeWidth={2.5} /> : <Trash2 size={17} />}
                </div>
                <div>
                  <div style={{ fontSize: 15.5, fontWeight: 600, color: '#171717' }}>
                    {trashed ? 'Moved to Trash' : 'Move to Trash'}
                  </div>
                  <div style={{ fontSize: 12, color: '#737373' }}>
                    {trashed
                      ? 'You can restore this doc anytime.'
                      : 'Reversible — no permanent delete'}
                  </div>
                </div>
              </div>

              {/* Body */}
              <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    borderRadius: 10,
                    border: '1px solid #E5E5E5',
                    backgroundColor: '#FAFAFA',
                    padding: '13px 15px',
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
                    Move to Trash (reversible)
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 600, color: '#171717', marginTop: 4 }}>
                    Launch Draft v0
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
                  <RotateCcw size={14} color={LIGHT_THEME.brand[600]} />
                  Permanent delete is never available over MCP.
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  left: 200,
                  top: 276,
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
                Deny
              </div>
            </div>

            {/* EXACT LOCKED BUTTON: Move to Trash */}
            <button
              type="button"
              style={{
                position: 'absolute',
                left: BTN_TRASH.left,
                top: BTN_TRASH.top,
                width: BTN_TRASH.width,
                height: BTN_TRASH.height,
                borderRadius: 8,
                border: 'none',
                backgroundColor: trashed ? LIGHT_THEME.brand[600] : '#171717',
                color: '#FFFFFF',
                fontFamily: FONTS.sans,
                fontSize: 13.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                opacity: interpolate(frame, [78, 98], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                }),
                transform: `scale(${press})`,
              }}
            >
              {trashed ? <Check size={14} strokeWidth={2.5} /> : <Trash2 size={14} />}
              {trashed ? 'In Trash' : 'Move to Trash'}
            </button>

            <CursorOverlay
              points={CURSOR_POINTS}
              clickFrames={[CLICK_TRASH_FRAME]}
            />
          </>
        }
      >
        <UserBubble
          text="Move the old draft 'Launch Draft v0' to Trash."
          style={{
            maxWidth: 580,
            alignSelf: 'flex-start',
            opacity: msgIn,
            transform: `translateY(${(1 - msgIn) * 16}px)`,
          }}
        />

        <ToolCallPill
          toolName="move_to_trash"
          statusText={trashed ? 'Moved safely to Trash' : 'Off by default · asks first'}
          done={trashed}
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
            Moved “Launch Draft v0” to Trash.
          </div>
          <div style={{ fontSize: 14, color: '#525252', lineHeight: 1.45 }}>
            Restore it anytime from WriterMD Trash.
          </div>
        </div>
      </ChatGptShell>
    </Stage>
  );
};
