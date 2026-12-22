import React from 'react';
import { Check, Clock, FileText } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_SMOOTH } from '../../motion';
import { revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../crudTheme';
import {
  ChatGptShell,
  ToolCallPill,
  UserBubble,
} from '../components/ChatGptShell';

const SUMMARY_POINTS = [
  'Core goal: Ship WriterMD MCP v4.0 smoothly.',
  'Next milestone: Finalize docs and review checklist.',
  'Action item: Confirm release date and QA sign-off.',
] as const;

export const CrudScene4Read: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const msgIn = revealProgress(frame, 8, 22);
  const trustIn = revealProgress(frame, 36, 22);
  const toolIn = revealProgress(frame, 58, 22);
  const cardIn = spring({ frame: frame - 88, fps, config: SPRING_SMOOTH });

  return (
    <Stage>
      <ChatGptShell activeStep="read">
        <UserBubble
          text="Read 'Q1 Launch Plan' and summarize the key milestones."
          style={{
            opacity: msgIn,
            transform: `translateY(${(1 - msgIn) * 16}px)`,
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <ToolCallPill
            toolName="read_document"
            statusText="Fetched outline & sections"
            done={frame >= 80}
            style={{
              opacity: toolIn,
              transform: `translateY(${(1 - toolIn) * 10}px)`,
            }}
          />

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 12px',
              borderRadius: 8,
              backgroundColor: '#F5F5F5',
              border: '1px solid #E5E5E5',
              fontSize: 12.5,
              fontWeight: 500,
              color: '#404040',
              opacity: trustIn,
            }}
          >
            <Clock size={13.5} color={LIGHT_THEME.brand[600]} />
            Trust reads (15m) · auto-approved
          </div>
        </div>

        {/* Summary Card */}
        <div
          style={{
            maxWidth: 780,
            borderRadius: 14,
            border: '1px solid #E5E5E5',
            backgroundColor: '#FFFFFF',
            padding: '22px 26px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            opacity: interpolate(frame, [84, 108], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
            transform: `translateY(${interpolate(cardIn, [0, 1], [22, 0])}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #F0F0F0',
              paddingBottom: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  backgroundColor: LIGHT_THEME.brand[50],
                  border: `1px solid ${LIGHT_THEME.brand[200]}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: LIGHT_THEME.brand[600],
                }}
              >
                <FileText size={15} />
              </div>
              <span style={{ fontSize: 17, fontWeight: 600, color: '#171717' }}>
                Summary · Q1 Launch Plan
              </span>
            </div>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 11,
                color: '#737373',
              }}
            >
              Read-only · No edits made
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {SUMMARY_POINTS.map((pt, idx) => {
              const pIn = revealProgress(frame, 108 + idx * 18, 22);
              return (
                <div
                  key={pt}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 11,
                    opacity: pIn,
                    transform: `translateX(${(1 - pIn) * -14}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      backgroundColor: LIGHT_THEME.brand[50],
                      border: `1px solid ${LIGHT_THEME.brand[200]}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Check size={12} strokeWidth={2.5} color={LIGHT_THEME.brand[600]} />
                  </div>
                  <span style={{ fontSize: 16, lineHeight: 1.45, color: '#404040' }}>
                    {pt}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </ChatGptShell>
    </Stage>
  );
};
