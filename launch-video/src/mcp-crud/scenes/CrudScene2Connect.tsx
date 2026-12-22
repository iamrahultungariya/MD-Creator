import React from 'react';
import { FileText, Search } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_SMOOTH } from '../../motion';
import { revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../crudTheme';
import {
  ChatGptShell,
  ToolCallPill,
  UserBubble,
} from '../components/ChatGptShell';

const DOCS = [
  { title: 'Q1 Launch Outline', tag: 'Product', updated: 'Updated 2h ago' },
  { title: 'Weekly Standup Notes', tag: 'Team', updated: 'Updated yesterday' },
  { title: 'Launch Draft v0', tag: 'Draft', updated: 'Updated 3w ago' },
] as const;

export const CrudScene2Connect: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const winIn = spring({ frame: frame - 2, fps, config: SPRING_SMOOTH });
  const msgIn = revealProgress(frame, 20, 22);
  const toolIn = revealProgress(frame, 52, 22);
  const replyIn = revealProgress(frame, 84, 24);

  return (
    <Stage>
      <div
        style={{
          opacity: interpolate(frame, [0, 18], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          }),
          transform: `translateY(${interpolate(winIn, [0, 1], [32, 0])}px) scale(${interpolate(winIn, [0, 1], [0.97, 1])})`,
        }}
      >
        <ChatGptShell activeStep="connect">
          <UserBubble
            text="Show my project docs from WriterMD."
            style={{
              opacity: msgIn,
              transform: `translateY(${(1 - msgIn) * 16}px)`,
            }}
          />

          <ToolCallPill
            toolName="list_documents"
            statusText="Found 3 notes"
            done={frame >= 76}
            style={{
              opacity: toolIn,
              transform: `translateY(${(1 - toolIn) * 12}px)`,
            }}
          />

          <div
            style={{
              opacity: replyIn,
              transform: `translateY(${(1 - replyIn) * 16}px)`,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              maxWidth: 740,
            }}
          >
            <div style={{ fontSize: 16.5, color: '#404040', lineHeight: 1.5 }}>
              Here are the documents available in your local WriterMD workspace:
            </div>

            <div
              style={{
                borderRadius: 12,
                border: '1px solid #E5E5E5',
                backgroundColor: '#FFFFFF',
                overflow: 'hidden',
              }}
            >
              {DOCS.map((doc, idx) => {
                const rowIn = revealProgress(frame, 92 + idx * 12, 20);
                return (
                  <div
                    key={doc.title}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      borderBottom: idx < DOCS.length - 1 ? '1px solid #F0F0F0' : 'none',
                      opacity: rowIn,
                      transform: `translateX(${(1 - rowIn) * -12}px)`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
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
                      <span style={{ fontSize: 15.5, fontWeight: 600, color: '#171717' }}>
                        {doc.title}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 11,
                          color: '#525252',
                          backgroundColor: '#F5F5F5',
                          border: '1px solid #E5E5E5',
                          padding: '2px 8px',
                          borderRadius: 999,
                        }}
                      >
                        #{doc.tag}
                      </span>
                      <span style={{ fontSize: 12.5, color: '#737373' }}>
                        {doc.updated}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                fontSize: 12.5,
                color: '#737373',
              }}
            >
              <Search size={13.5} color={LIGHT_THEME.brand[600]} />
              Read directly from this browser — your notes stay local.
            </div>
          </div>
        </ChatGptShell>
      </div>
    </Stage>
  );
};
