import React from 'react';
import { Check, Clock, Power, ShieldCheck, Trash2 } from 'lucide-react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { CursorOverlay, type CursorPoint } from '../../components/CursorOverlay';
import { EASE_OUT_EXPO, SPRING_CRISP, SPRING_SMOOTH } from '../../motion';
import { FONTS, LIGHT_THEME } from '../mcpTheme';
import { EyebrowPill, revealProgress, Stage } from '../components/McpPrimitives';

/**
 * Single source of truth for the Scene 5 UI panel & interactive button boxes.
 * Every CursorOverlay target is computed strictly from these rects — zero guessed coordinates.
 */
const PANEL = { width: 760, height: 590 } as const;

const BTN_POWER = { left: 572, top: 86, width: 152, height: 42 } as const;
const BTN_TRUST = { left: 36, top: 344, width: 332, height: 76 } as const;
const BTN_REVIEW = { left: 592, top: 492, width: 120, height: 40 } as const;

function centerOf(r: { left: number; top: number; width: number; height: number }) {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

const CLICK_POWER_FRAME = 128;
const CLICK_TRUST_FRAME = 256;
const CLICK_APPROVE_FRAME = 392;

const CURSOR_POINTS: CursorPoint[] = [
  { frame: 48, x: 420, y: 260 },
  { frame: CLICK_POWER_FRAME - 14, ...centerOf(BTN_POWER) },
  { frame: CLICK_POWER_FRAME + 20, ...centerOf(BTN_POWER) },
  { frame: CLICK_TRUST_FRAME - 16, ...centerOf(BTN_TRUST) },
  { frame: CLICK_TRUST_FRAME + 24, ...centerOf(BTN_TRUST) },
  { frame: CLICK_APPROVE_FRAME - 16, ...centerOf(BTN_REVIEW) },
  { frame: CLICK_APPROVE_FRAME + 40, ...centerOf(BTN_REVIEW) },
];

const CONTROL_POINTS = [
  {
    title: 'Turn it off anytime',
    desc: 'Stop all AI requests with one click whenever you do not need it.',
    Icon: Power,
    activeFrom: 0,
    activeTo: 185,
  },
  {
    title: 'Auto-approve reads for 15 minutes',
    desc: 'Skip popups while reading. Edits still wait for your approval.',
    Icon: Clock,
    activeFrom: 185,
    activeTo: 320,
  },
  {
    title: 'Every change needs your approval',
    desc: 'Nothing gets edited until you review it and click approve.',
    Icon: ShieldCheck,
    activeFrom: 320,
    activeTo: 520,
  },
  {
    title: 'No permanent delete',
    desc: 'Trash is off by default and always reversible.',
    Icon: Trash2,
    activeFrom: 520,
    activeTo: 520,
  },
] as const;

/**
 * Scene 5 — User Power & Control (simple, non-technical words straight from McpPage.tsx).
 * Uses single-source-of-truth locked button rects so every cursor click lands dead-center.
 */
export const McpScene5Control: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = revealProgress(frame, 4, 24);
  const panelIn = spring({
    frame: frame - 10,
    fps,
    config: SPRING_SMOOTH,
  });

  // UI states driven directly by verified cursor clicks
  // Re-enables cleanly before the Trust reads & Approve steps so status stays logical
  const mcpTurnedOff = frame >= CLICK_POWER_FRAME && frame < 196;
  const trustActive = frame >= CLICK_TRUST_FRAME;
  const changeApproved = frame >= CLICK_APPROVE_FRAME;

  // Brief visual press feedback on each button
  const powerPress =
    frame >= CLICK_POWER_FRAME && frame < CLICK_POWER_FRAME + 12 ? 0.94 : 1;
  const trustPress =
    frame >= CLICK_TRUST_FRAME && frame < CLICK_TRUST_FRAME + 12 ? 0.96 : 1;
  const approvePress =
    frame >= CLICK_APPROVE_FRAME && frame < CLICK_APPROVE_FRAME + 12 ? 0.94 : 1;

  const toastIn = spring({
    frame: frame - 310,
    fps,
    config: SPRING_CRISP,
  });

  return (
    <Stage>
      <div
        style={{
          width: 1580,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 64,
        }}
      >
        {/* Left: Simple, non-technical control summary */}
        <div style={{ width: 620, display: 'flex', flexDirection: 'column', gap: 26 }}>
          <div
            style={{
              opacity: headerIn,
              transform: `translateY(${(1 - headerIn) * 16}px)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 14,
            }}
          >
            <EyebrowPill text="You Stay in Control" />
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 52,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                lineHeight: 1.06,
                color: LIGHT_THEME.text,
              }}
            >
              Your notes. Your rules.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {CONTROL_POINTS.map((item, idx) => {
              const delay = 24 + idx * 14;
              const enter = revealProgress(frame, delay, 24);
              const isFocused = frame >= item.activeFrom && frame < item.activeTo;
              const Icon = item.Icon;

              return (
                <div
                  key={item.title}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 16,
                    padding: '16px 20px',
                    borderRadius: 16,
                    backgroundColor: isFocused
                      ? LIGHT_THEME.surface
                      : 'rgba(255,255,255,0.55)',
                    border: `1.5px solid ${
                      isFocused ? LIGHT_THEME.brand[400] : LIGHT_THEME.border
                    }`,
                    boxShadow: isFocused
                      ? '0 14px 36px -20px rgba(109, 63, 224, 0.24)'
                      : 'none',
                    opacity: enter,
                    transform: `translateX(${(1 - enter) * -18}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      backgroundColor: isFocused
                        ? LIGHT_THEME.brand[50]
                        : LIGHT_THEME.elevated,
                      border: `1px solid ${
                        isFocused ? LIGHT_THEME.brand[200] : LIGHT_THEME.border
                      }`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: isFocused
                        ? LIGHT_THEME.brand[600]
                        : LIGHT_THEME.textSecondary,
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <Icon size={18} strokeWidth={2.2} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 21,
                        fontWeight: 600,
                        letterSpacing: '-0.02em',
                        color: LIGHT_THEME.text,
                      }}
                    >
                      {item.title}
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.sans,
                        fontSize: 16,
                        lineHeight: 1.4,
                        color: LIGHT_THEME.muted,
                      }}
                    >
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Faithful WriterMD MCP UI panel + EXACT coordinate-locked CursorOverlay */}
        <div
          style={{
            width: PANEL.width,
            height: PANEL.height,
            position: 'relative',
            borderRadius: 20,
            backgroundColor: LIGHT_THEME.surface,
            border: `1.5px solid ${LIGHT_THEME.border}`,
            boxShadow:
              '0 32px 80px -26px rgba(27, 22, 38, 0.2), 0 10px 26px -12px rgba(109, 63, 224, 0.14)',
            overflow: 'hidden',
            opacity: interpolate(frame, [6, 26], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: EASE_OUT_EXPO,
            }),
            transform: `translateY(${interpolate(panelIn, [0, 1], [32, 0])}px)`,
            flexShrink: 0,
          }}
        >
          {/* Window chrome header (48px tall) */}
          <div
            style={{
              height: 48,
              borderBottom: `1px solid ${LIGHT_THEME.border}`,
              backgroundColor: LIGHT_THEME.elevated,
              display: 'flex',
              alignItems: 'center',
              padding: '0 20px',
              gap: 10,
            }}
          >
            <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#F87171' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#FBBF24' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', backgroundColor: '#34D399' }} />
            <div
              style={{
                marginLeft: 18,
                padding: '4px 14px',
                borderRadius: 8,
                backgroundColor: LIGHT_THEME.surface,
                border: `1px solid ${LIGHT_THEME.border}`,
                fontFamily: FONTS.mono,
                fontSize: 12,
                color: LIGHT_THEME.muted,
              }}
            >
              writermd.vercel.app/mcp
            </div>
          </div>

          {/* Page Header title */}
          <div
            style={{
              position: 'absolute',
              left: 36,
              top: 82,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <Img
              src={staticFile('logo.png')}
              style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'contain' }}
            />
            <div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: '-0.025em',
                  color: LIGHT_THEME.text,
                  lineHeight: 1.1,
                }}
              >
                WriterMD MCP
              </div>
              <div style={{ fontSize: 12, color: LIGHT_THEME.muted, marginTop: 3 }}>
                Control every connection and approval
              </div>
            </div>
          </div>

          {/* EXACT LOCKED BUTTON 1: Turn off MCP / Enable MCP */}
          <button
            type="button"
            style={{
              position: 'absolute',
              left: BTN_POWER.left,
              top: BTN_POWER.top,
              width: BTN_POWER.width,
              height: BTN_POWER.height,
              borderRadius: 8,
              border: mcpTurnedOff
                ? 'none'
                : `1.5px solid ${LIGHT_THEME.borderStrong}`,
              backgroundColor: mcpTurnedOff
                ? LIGHT_THEME.brand[600]
                : LIGHT_THEME.surface,
              color: mcpTurnedOff ? '#FFFFFF' : LIGHT_THEME.text,
              fontFamily: FONTS.sans,
              fontSize: 13,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              transform: `scale(${powerPress})`,
              boxShadow: mcpTurnedOff
                ? '0 8px 20px -6px rgba(109, 63, 224, 0.45)'
                : 'none',
            }}
          >
            <Power size={14} strokeWidth={2.2} />
            {mcpTurnedOff ? 'Enable MCP' : 'Turn off MCP'}
          </button>

          {/* Status Strip */}
          <div
            style={{
              position: 'absolute',
              left: 36,
              top: 158,
              width: 688,
              height: 112,
              display: 'flex',
              gap: 16,
            }}
          >
            <div
              style={{
                flex: 1,
                borderRadius: 12,
                border: `1px solid ${LIGHT_THEME.border}`,
                backgroundColor: LIGHT_THEME.elevated,
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: LIGHT_THEME.muted,
                }}
              >
                MCP Status
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    backgroundColor: mcpTurnedOff ? '#9A93AD' : '#10B981',
                  }}
                />
                <span style={{ fontSize: 18, fontWeight: 600, color: LIGHT_THEME.text }}>
                  {mcpTurnedOff ? 'Off' : 'Enabled'}
                </span>
              </div>
              <span style={{ fontSize: 12, color: LIGHT_THEME.muted }}>
                {mcpTurnedOff
                  ? 'All incoming requests are stopped.'
                  : 'Connected AI apps can ask for approval.'}
              </span>
            </div>

            <div
              style={{
                flex: 1,
                borderRadius: 12,
                border: `1px solid ${LIGHT_THEME.border}`,
                backgroundColor: LIGHT_THEME.elevated,
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: LIGHT_THEME.muted,
                }}
              >
                Document Privacy
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={17} color={LIGHT_THEME.brand[600]} />
                <span style={{ fontSize: 17, fontWeight: 600, color: LIGHT_THEME.text }}>
                  Stays on this device
                </span>
              </div>
              <span style={{ fontSize: 12, color: LIGHT_THEME.muted }}>
                Permanent delete is never allowed.
              </span>
            </div>
          </div>

          {/* Section label */}
          <div
            style={{
              position: 'absolute',
              left: 36,
              top: 304,
              fontFamily: FONTS.mono,
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: LIGHT_THEME.muted,
            }}
          >
            Connected app permissions — ChatGPT Web
          </div>

          {/* EXACT LOCKED BUTTON 2: Trust reads (15m) */}
          <button
            type="button"
            style={{
              position: 'absolute',
              left: BTN_TRUST.left,
              top: BTN_TRUST.top,
              width: BTN_TRUST.width,
              height: BTN_TRUST.height,
              borderRadius: 12,
              border: `1.5px solid ${trustActive ? '#6EE7B7' : LIGHT_THEME.border}`,
              backgroundColor: trustActive ? '#ECFDF5' : LIGHT_THEME.elevated,
              padding: '0 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              textAlign: 'left',
              transform: `scale(${trustPress})`,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: trustActive ? '#047857' : LIGHT_THEME.muted,
                }}
              >
                <Clock size={13} />
                Trust reads (15m)
              </div>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 13,
                  fontWeight: trustActive ? 600 : 400,
                  color: trustActive ? '#065F46' : LIGHT_THEME.muted,
                }}
              >
                {trustActive ? 'Active · 15m left' : 'Edits stay manual'}
              </div>
            </div>
            <span
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                backgroundColor: trustActive ? '#10B981' : '#9A93AD',
                flexShrink: 0,
              }}
            />
          </button>

          {/* Neighbor permission card: Move to Trash */}
          <div
            style={{
              position: 'absolute',
              left: 386,
              top: 344,
              width: 338,
              height: 76,
              borderRadius: 12,
              border: `1px solid ${LIGHT_THEME.border}`,
              backgroundColor: LIGHT_THEME.elevated,
              padding: '0 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: LIGHT_THEME.muted,
                }}
              >
                <Trash2 size={13} />
                Move to Trash
              </div>
              <div style={{ fontSize: 13, color: LIGHT_THEME.muted }}>
                Off by default
              </div>
            </div>
            <div
              style={{
                width: 18,
                height: 18,
                borderRadius: 4,
                border: `1.5px solid ${LIGHT_THEME.borderStrong}`,
                backgroundColor: LIGHT_THEME.surface,
              }}
            />
          </div>

          {/* Pending approval toast bar (always occupies fixed layout box at bottom) */}
          <div
            style={{
              position: 'absolute',
              left: 36,
              top: 468,
              width: 688,
              height: 88,
              borderRadius: 14,
              backgroundColor: changeApproved ? '#ECFDF5' : LIGHT_THEME.surface,
              border: `1.5px solid ${changeApproved ? '#6EE7B7' : LIGHT_THEME.borderStrong}`,
              boxShadow: '0 18px 42px -18px rgba(27, 22, 38, 0.18)',
              padding: '0 22px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              opacity: interpolate(frame, [308, 326], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
              transform: `translateY(${interpolate(toastIn, [0, 1], [16, 0])}px)`,
            }}
          >
            <Img
              src={staticFile('logo.png')}
              style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'contain' }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: LIGHT_THEME.text }}>
                {changeApproved ? 'Change approved' : 'Approval needed'}
              </div>
              <div style={{ fontSize: 12.5, color: LIGHT_THEME.muted }}>
                {changeApproved
                  ? 'Saved to your local document cleanly.'
                  : 'ChatGPT Web wants to update “Project Notes”.'}
              </div>
            </div>
          </div>

          {/* EXACT LOCKED BUTTON 3: Approve / Saved */}
          <button
            type="button"
            style={{
              position: 'absolute',
              left: BTN_REVIEW.left,
              top: BTN_REVIEW.top,
              width: BTN_REVIEW.width,
              height: BTN_REVIEW.height,
              borderRadius: 8,
              border: 'none',
              backgroundColor: changeApproved ? '#059669' : LIGHT_THEME.brand[600],
              color: '#FFFFFF',
              fontFamily: FONTS.sans,
              fontSize: 13,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              opacity: interpolate(frame, [308, 326], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              }),
              transform: `scale(${approvePress})`,
              boxShadow: changeApproved
                ? '0 8px 18px -6px rgba(5, 150, 105, 0.45)'
                : '0 8px 18px -6px rgba(109, 63, 224, 0.45)',
            }}
          >
            <Check size={14} strokeWidth={2.5} />
            {changeApproved ? 'Approved' : 'Approve'}
          </button>

          {/* Coordinate-locked CursorOverlay inside the exact same PANEL coordinate space */}
          <CursorOverlay
            points={CURSOR_POINTS}
            clickFrames={[CLICK_POWER_FRAME, CLICK_TRUST_FRAME, CLICK_APPROVE_FRAME]}
          />
        </div>
      </div>
    </Stage>
  );
};
