import React from 'react';
import {
  ArrowUp,
  Check,
  MessageSquare,
  PanelLeft,
  PenSquare,
  Plus,
} from 'lucide-react';
import { Img, staticFile } from 'remotion';
import { CHAT_WINDOW, FONTS, LIGHT_THEME } from '../crudTheme';

interface ChatGptShellProps {
  activeStep: 'connect' | 'create' | 'read' | 'update' | 'trash';
  composerText?: string;
  children: React.ReactNode;
  overlay?: React.ReactNode;
}

const STEP_LABEL: Record<ChatGptShellProps['activeStep'], string> = {
  connect: 'Connected',
  create: 'Create',
  read: 'Read',
  update: 'Update',
  trash: 'Move to Trash',
};

const SIDEBAR_CHATS = [
  { id: 'mcp', label: 'WriterMD Docs Helper', active: true },
  { id: 'notes', label: 'Q1 Launch Outline', active: false },
  { id: 'ideas', label: 'Weekly Standup Notes', active: false },
  { id: 'api', label: 'Release Checklist', active: false },
] as const;

/**
 * Refined, authentic ChatGPT interface layout paired with WriterMD's own
 * monochrome + Electric Violet design system (zero generic traffic-light dots,
 * zero Sparkles icon, zero rainbow badges).
 */
export const ChatGptShell: React.FC<ChatGptShellProps> = ({
  activeStep,
  composerText = 'Message ChatGPT',
  children,
  overlay,
}) => {
  return (
    <div
      style={{
        width: CHAT_WINDOW.width,
        height: CHAT_WINDOW.height,
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        border: `1px solid ${LIGHT_THEME.borderStrong}`,
        boxShadow:
          '0 32px 84px -28px rgba(27, 22, 38, 0.2), 0 8px 24px -12px rgba(27, 22, 38, 0.08)',
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        fontFamily: FONTS.sans,
      }}
    >
      {/* Left Sidebar — authentic light ChatGPT rail */}
      <div
        style={{
          width: CHAT_WINDOW.sidebarWidth,
          height: '100%',
          backgroundColor: '#F9F9F9',
          borderRight: '1px solid #EBEBEB',
          display: 'flex',
          flexDirection: 'column',
          padding: '14px 12px',
          flexShrink: 0,
        }}
      >
        {/* Top sidebar controls */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '4px 6px 14px',
            color: '#525252',
          }}
        >
          <PanelLeft size={18} strokeWidth={1.8} />
          <PenSquare size={17} strokeWidth={1.8} />
        </div>

        {/* New chat row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '9px 10px',
            borderRadius: 8,
            fontSize: 13.5,
            fontWeight: 500,
            color: '#171717',
            marginBottom: 16,
          }}
        >
          <Img
            src={staticFile('logo.png')}
            style={{ width: 20, height: 20, borderRadius: 5, objectFit: 'contain' }}
          />
          New chat
        </div>

        <div
          style={{
            fontSize: 11.5,
            fontWeight: 500,
            color: '#737373',
            padding: '0 10px 6px',
          }}
        >
          Today
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
          {SIDEBAR_CHATS.map((chat) => (
            <div
              key={chat.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                padding: '9px 10px',
                borderRadius: 8,
                backgroundColor: chat.active ? '#ECECEC' : 'transparent',
                fontSize: 13.5,
                fontWeight: chat.active ? 500 : 400,
                color: chat.active ? '#171717' : '#525252',
              }}
            >
              <MessageSquare
                size={14}
                strokeWidth={1.7}
                color={chat.active ? '#171717' : '#8A8A8A'}
              />
              <span
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {chat.label}
              </span>
            </div>
          ))}
        </div>

        {/* Bottom connected plugin footer — WriterMD branding */}
        <div
          style={{
            borderRadius: 10,
            backgroundColor: '#FFFFFF',
            border: `1px solid ${LIGHT_THEME.border}`,
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Img
            src={staticFile('logo.png')}
            style={{ width: 26, height: 26, borderRadius: 6, objectFit: 'contain' }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#171717' }}>
              WriterMD MCP
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                fontWeight: 500,
                color: LIGHT_THEME.brand[600],
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  backgroundColor: LIGHT_THEME.brand[600],
                }}
              />
              Connected
            </div>
          </div>
        </div>
      </div>

      {/* Main Conversation Pane */}
      <div
        style={{
          flex: 1,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          backgroundColor: '#FFFFFF',
        }}
      >
        {/* Authentic minimalist ChatGPT header */}
        <div
          style={{
            height: CHAT_WINDOW.headerHeight,
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
            borderBottom: '1px solid #F0F0F0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                fontSize: 16.5,
                fontWeight: 600,
                letterSpacing: '-0.02em',
                color: '#171717',
              }}
            >
              ChatGPT
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 9px',
                borderRadius: 999,
                backgroundColor: LIGHT_THEME.brand[50],
                border: `1px solid ${LIGHT_THEME.brand[200]}`,
                fontSize: 11.5,
                fontWeight: 600,
                color: LIGHT_THEME.brand[600],
              }}
            >
              <Img
                src={staticFile('logo.png')}
                style={{ width: 13, height: 13, borderRadius: 3, objectFit: 'contain' }}
              />
              WriterMD
            </span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 11px',
              borderRadius: 999,
              backgroundColor: '#F5F5F5',
              border: '1px solid #E5E5E5',
              fontFamily: FONTS.mono,
              fontSize: 11.5,
              fontWeight: 500,
              color: '#404040',
            }}
          >
            <Check size={12} strokeWidth={2.4} color={LIGHT_THEME.brand[600]} />
            {STEP_LABEL[activeStep]}
          </div>
        </div>

        {/* Conversation Body */}
        <div
          style={{
            flex: 1,
            padding: '28px 46px 114px',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            overflow: 'hidden',
          }}
        >
          {children}
        </div>

        {/* Authentic rounded pill ChatGPT composer */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            bottom: 24,
            width: 820,
            height: 58,
            borderRadius: 29,
            backgroundColor: '#FFFFFF',
            border: '1px solid #DFDFDF',
            boxShadow: '0 4px 18px -8px rgba(0, 0, 0, 0.08)',
            display: 'flex',
            alignItems: 'center',
            padding: '0 10px 0 16px',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#525252',
              flexShrink: 0,
            }}
          >
            <Plus size={18} strokeWidth={1.8} />
          </div>
          <div
            style={{
              flex: 1,
              fontSize: 15,
              color: '#8E8E8E',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {composerText}
          </div>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              backgroundColor: '#171717',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              flexShrink: 0,
            }}
          >
            <ArrowUp size={17} strokeWidth={2.2} />
          </div>
        </div>
      </div>

      {/* Exact coordinate overlay layer */}
      {overlay}
    </div>
  );
};

export const UserBubble: React.FC<{
  text: string;
  style?: React.CSSProperties;
}> = ({ text, style }) => (
  <div style={{ display: 'flex', justifyContent: 'flex-end', ...style }}>
    <div
      style={{
        maxWidth: 660,
        padding: '12px 18px',
        borderRadius: 20,
        backgroundColor: '#F4F4F4',
        fontSize: 16.5,
        fontWeight: 400,
        lineHeight: 1.45,
        color: '#171717',
      }}
    >
      {text}
    </div>
  </div>
);

export const ToolCallPill: React.FC<{
  toolName: string;
  statusText: string;
  done?: boolean;
  style?: React.CSSProperties;
}> = ({ toolName, statusText, done = false, style }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 9,
      padding: '7px 13px',
      borderRadius: 8,
      backgroundColor: done ? LIGHT_THEME.brand[50] : '#F5F5F5',
      border: `1px solid ${done ? LIGHT_THEME.brand[200] : '#E5E5E5'}`,
      width: 'fit-content',
      ...style,
    }}
  >
    <Img
      src={staticFile('logo.png')}
      style={{ width: 16, height: 16, borderRadius: 4, objectFit: 'contain' }}
    />
    <span
      style={{
        fontFamily: FONTS.mono,
        fontSize: 12.5,
        fontWeight: 600,
        color: done ? LIGHT_THEME.brand[600] : '#171717',
      }}
    >
      {toolName}
    </span>
    <span style={{ fontSize: 12.5, color: '#737373' }}>· {statusText}</span>
  </div>
);
