import React from 'react';
import { Check, Plug } from 'lucide-react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SPRING_CRISP } from '../../motion';
import { ClipLine, EyebrowPill, LogoTile, revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../whyTheme';

const AI_APPS = [
  { id: 'chatgpt', name: 'ChatGPT', logo: 'ai-logos/chatgpt-with-name.png' },
  { id: 'gemini', name: 'Gemini', logo: 'ai-logos/gemini-with-name.png' },
  { id: 'grok', name: 'Grok', logo: 'ai-logos/grok-with-name.png' },
  { id: 'muse', name: 'Muse', logo: 'ai-logos/muse-with-name.png' },
] as const;

const SWITCH_INTERVAL = 54; // 4 apps evenly paced across the 216-frame scene

/**
 * Beat 5 (11.8s–15.4s): Reason 03 — AI connected via MCP with real named logos
 * for ChatGPT, Gemini, Grok, and Muse.
 */
export const WhyScene5Mcp: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = revealProgress(frame, 4, 22);
  const plugIn = spring({ frame: frame - 18, fps, config: SPRING_CRISP });

  const activeIdx = Math.min(
    AI_APPS.length - 1,
    Math.floor(frame / SWITCH_INTERVAL)
  );
  const activeApp = AI_APPS[activeIdx];
  const localFrame = frame - activeIdx * SWITCH_INTERVAL;

  const swapIn = spring({
    frame: Math.max(0, localFrame),
    fps,
    config: SPRING_CRISP,
  });

  const CHECKS = [
    'Read, draft, and edit docs',
    'Every change asks first',
    'Turn off anytime',
  ] as const;

  return (
    <Stage>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 38,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 14,
          }}
        >
          <div style={{ opacity: headerIn }}>
            <EyebrowPill text="03 · AI Connected" />
          </div>
          <ClipLine progress={headerIn}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 68,
                fontWeight: 700,
                letterSpacing: '-0.045em',
                lineHeight: 1.04,
                color: LIGHT_THEME.text,
              }}
            >
              Use AI on your notes.{' '}
              <span style={{ color: LIGHT_THEME.brand[600] }}>Stay in control.</span>
            </div>
          </ClipLine>
        </div>

        {/* Clean bridge row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
          <div
            style={{
              width: 380,
              height: 158,
              borderRadius: 20,
              backgroundColor: LIGHT_THEME.surface,
              border: `1.5px solid ${LIGHT_THEME.brand[200]}`,
              boxShadow: '0 22px 54px -26px rgba(109, 63, 224, 0.24)',
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              padding: '0 32px',
            }}
          >
            <LogoTile size={64} radius={16} />
            <div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: LIGHT_THEME.text,
                  letterSpacing: '-0.03em',
                }}
              >
                WriterMD
              </div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  color: LIGHT_THEME.brand[600],
                }}
              >
                MCP v4.0
              </div>
            </div>
          </div>

          <div
            style={{
              width: 220,
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                height: 2,
                backgroundImage: `repeating-linear-gradient(90deg, ${LIGHT_THEME.brand[400]} 0 9px, transparent 9px 18px)`,
                opacity: 0.75,
              }}
            />
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                backgroundColor: LIGHT_THEME.brand[600],
                boxShadow: '0 14px 32px -10px rgba(109, 63, 224, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${interpolate(plugIn, [0, 1], [0.75, 1])})`,
                zIndex: 2,
              }}
            >
              <Plug size={32} color="#FFFFFF" strokeWidth={2.2} />
            </div>
          </div>

          {/* Right card displaying the named transparent PNG logo */}
          <div
            style={{
              width: 380,
              height: 158,
              borderRadius: 20,
              backgroundColor: LIGHT_THEME.surface,
              border: `1.5px solid ${LIGHT_THEME.borderStrong}`,
              boxShadow: '0 22px 54px -26px rgba(27, 22, 38, 0.16)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '0 28px',
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: LIGHT_THEME.muted,
              }}
            >
              Connected App
            </span>
            <div
              style={{
                height: 64,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `translateY(${interpolate(swapIn, [0, 1], [14, 0])}px) scale(${interpolate(swapIn, [0, 1], [0.94, 1])})`,
                opacity: interpolate(swapIn, [0, 0.35, 1], [0, 0.9, 1]),
              }}
            >
              <Img
                src={staticFile(activeApp.logo)}
                style={{
                  maxHeight: 54,
                  maxWidth: 260,
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                }}
              />
            </div>
          </div>
        </div>

        {/* All 4 supported AI app chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {AI_APPS.map((app, idx) => {
            const isActive = idx === activeIdx;
            return (
              <div
                key={app.id}
                style={{
                  padding: '8px 18px',
                  borderRadius: 999,
                  backgroundColor: isActive ? LIGHT_THEME.brand[50] : LIGHT_THEME.surface,
                  border: `1.5px solid ${isActive ? LIGHT_THEME.brand[400] : LIGHT_THEME.border}`,
                  fontFamily: FONTS.sans,
                  fontSize: 15,
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? LIGHT_THEME.brand[600] : LIGHT_THEME.muted,
                }}
              >
                {app.name}
              </div>
            );
          })}
        </div>

        {/* 3 crisp control ticks */}
        <div style={{ display: 'flex', gap: 16 }}>
          {CHECKS.map((item, idx) => {
            const p = revealProgress(frame, 42 + idx * 14, 18);
            return (
              <div
                key={item}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 16px',
                  borderRadius: 999,
                  backgroundColor: LIGHT_THEME.surface,
                  border: `1px solid ${LIGHT_THEME.border}`,
                  fontSize: 15,
                  fontWeight: 500,
                  color: LIGHT_THEME.text,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 12}px)`,
                }}
              >
                <Check size={15} strokeWidth={2.5} color={LIGHT_THEME.brand[600]} />
                {item}
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
};
