import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Check, Clock, FileText, ShieldCheck } from 'lucide-react';
import { fadeBand, fadeUpStyle, reveal } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { SAMPLE_DOC } from '../sampleDocument';
import { CUES, SCENES } from '../timeline';
import { EASE_OUT_EXPO, FONTS, SPRING_CRISP, TOKENS } from '../tokens';

/**
 * Scene 6 (0:35–0:45, frames 2100–2700):
 * Your documents. Connected on your terms.
 * Left: Shared document card (`Product Launch Notes`).
 * Right: MCP enable toggle → real AI client request arrives → McpApprovalModal hero moment → Approve once.
 */
export const McpScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(
    frame,
    SCENES.mcp.start,
    SCENES.mcp.start + 24,
    SCENES.mcp.end - 22,
    SCENES.mcp.end
  );
  if (opacity <= 0.005) return null;

  const isEnabled = frame >= CUES.mcpToggleClick;
  const toggleThumb = isEnabled
    ? spring({ frame: frame - CUES.mcpToggleClick, fps, config: SPRING_CRISP })
    : 0;

  const modalIn = interpolate(frame, [CUES.mcpRequestArrive, CUES.mcpRequestArrive + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const isApproved = frame >= CUES.mcpApprovedDone;
  const approvedPop = isApproved
    ? spring({ frame: frame - CUES.mcpApprovedDone, fps, config: SPRING_CRISP })
    : 0;

  const clients = [
    { name: 'ChatGPT', src: 'ai-logos/chatgpt.png' },
    { name: 'Gemini', src: 'ai-logos/gemini.png' },
    { name: 'Grok', src: 'ai-logos/grok.png' },
    { name: 'Muse', src: 'ai-logos/muse.png' },
  ];

  const labels = [
    'Connect supported AI clients',
    'Approve document access',
    'Keep control of your documents',
  ];

  const toggle = LAYOUT.mcpToggle;
  const approve = LAYOUT.mcpApproveBtn;

  return (
    <div style={{ position: 'absolute', inset: 0, opacity, pointerEvents: 'none' }}>
      {/* Header */}
      <div
        style={{
          position: 'absolute',
          left: 140,
          right: 140,
          top: 108,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          ...fadeUpStyle(frame, SCENES.mcp.start + 10, 26, 14),
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 600, letterSpacing: '-0.03em', color: TOKENS.text }}>
            Your documents.
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', color: TOKENS.brand[600] }}>
            Connected on your terms.
          </span>
        </div>
        <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: TOKENS.muted }}>
          Local-only docs excluded
        </span>
      </div>

      {/* LEFT COLUMN: Shared Document Card + AI Client Logos + Labels */}
      <div
        style={{
          position: 'absolute',
          left: 140,
          top: 244,
          width: 600,
          ...fadeUpStyle(frame, SCENES.mcp.start + 18, 28, 20),
        }}
      >
        <div
          style={{
            backgroundColor: TOKENS.surface,
            border: `1px solid ${isApproved ? TOKENS.emerald.border : TOKENS.border}`,
            borderRadius: 14,
            padding: '28px 30px',
            boxShadow: TOKENS.shadow.card,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  backgroundColor: TOKENS.brand[50],
                  border: `1px solid ${TOKENS.brand[200]}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FileText size={16} color={TOKENS.brand[600]} />
              </div>
              <div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 17, fontWeight: 600, color: TOKENS.text }}>
                  {SAMPLE_DOC.title}
                </div>
                <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: TOKENS.muted }}>
                  {SAMPLE_DOC.fileName}
                </div>
              </div>
            </div>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 11,
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: 999,
                backgroundColor: isApproved ? TOKENS.emerald.bg : TOKENS.elevated,
                border: `1px solid ${isApproved ? TOKENS.emerald.border : TOKENS.border}`,
                color: isApproved ? TOKENS.emerald.text : TOKENS.muted,
              }}
            >
              {isApproved ? 'Outline shared' : 'Protected'}
            </span>
          </div>

          <div style={{ fontFamily: FONTS.sans, fontSize: 14.5, lineHeight: 1.6, color: TOKENS.textSecondary }}>
            {SAMPLE_DOC.paragraphAfter}
          </div>

          {/* Supported AI Client Logos */}
          <div style={{ marginTop: 24, paddingTop: 18, borderTop: `1px solid ${TOKENS.border}` }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: TOKENS.textSubtle, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Supported AI Clients
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {clients.map((c) => (
                <div
                  key={c.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: `1px solid ${TOKENS.border}`,
                    backgroundColor: TOKENS.elevated,
                  }}
                >
                  <Img src={staticFile(c.src)} style={{ width: 18, height: 18, objectFit: 'contain' }} />
                  <span style={{ fontFamily: FONTS.sans, fontSize: 13, fontWeight: 500, color: TOKENS.text }}>
                    {c.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Control Labels */}
        <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {labels.map((label, i) => {
            const p = reveal(frame, SCENES.mcp.start + 55 + i * 28, 24);
            return (
              <div
                key={label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  opacity: p,
                  transform: `translateY(${(1 - p) * 10}px)`,
                }}
              >
                <ShieldCheck size={16} color={TOKENS.brand[600]} />
                <span style={{ fontFamily: FONTS.sans, fontSize: 16, fontWeight: 500, color: TOKENS.textSecondary }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: MCP Enable Bar */}
      <div
        style={{
          position: 'absolute',
          left: 840,
          top: 244,
          width: 700,
          height: 120,
          backgroundColor: TOKENS.surface,
          border: `1px solid ${isEnabled ? TOKENS.brand[300] : TOKENS.border}`,
          borderRadius: 14,
          padding: '0 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: TOKENS.shadow.card,
          ...fadeUpStyle(frame, SCENES.mcp.start + 20, 26, 16),
        }}
      >
        <div>
          <div style={{ fontFamily: FONTS.sans, fontSize: 18, fontWeight: 600, color: TOKENS.text }}>
            WriterMD MCP Bridge
          </div>
          <div style={{ fontFamily: FONTS.sans, fontSize: 13.5, color: TOKENS.muted, marginTop: 4 }}>
            {isEnabled ? 'Listening for approval-controlled requests' : 'Enable to connect AI assistants'}
          </div>
        </div>
      </div>

      {/* EXACT COORDINATE-LOCKED TOGGLE: LAYOUT.mcpToggle */}
      <div
        style={{
          position: 'absolute',
          left: toggle.x,
          top: toggle.y,
          width: toggle.w,
          height: toggle.h,
          borderRadius: 999,
          backgroundColor: isEnabled ? TOKENS.brand[600] : TOKENS.borderStrong,
          padding: 4,
          zIndex: 20,
        }}
      >
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            transform: `translateX(${toggleThumb * 24}px)`,
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.16)',
          }}
        />
      </div>

      {/* HERO MOMENT: Real WriterMD McpApprovalModal */}
      {modalIn > 0.02 && (
        <div
          style={{
            position: 'absolute',
            left: 840,
            top: 400,
            width: 700,
            height: 452,
            backgroundColor: TOKENS.surface,
            border: `1px solid ${isApproved ? TOKENS.emerald.border : TOKENS.border}`,
            borderRadius: 14,
            boxShadow: TOKENS.shadow.modal,
            padding: '28px 32px',
            opacity: modalIn,
            transform: `translateY(${(1 - modalIn) * 24}px)`,
            zIndex: 18,
          }}
        >
          {/* Modal Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 18, borderBottom: `1px solid ${TOKENS.border}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 9,
                  backgroundColor: TOKENS.elevated,
                  border: `1px solid ${TOKENS.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Img src={staticFile('ai-logos/chatgpt.png')} style={{ width: 22, height: 22, objectFit: 'contain' }} />
              </div>
              <div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 18, fontWeight: 700, color: TOKENS.text }}>
                  Read document outline
                </div>
                <div style={{ fontFamily: FONTS.sans, fontSize: 13, color: TOKENS.muted, marginTop: 2 }}>
                  ChatGPT wants headings &amp; live block IDs (no full body)
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 6,
                backgroundColor: TOKENS.amber.bg,
                border: `1px solid ${TOKENS.amber.border}`,
                fontFamily: FONTS.mono,
                fontSize: 12,
                fontWeight: 600,
                color: TOKENS.amber.text,
              }}
            >
              <Clock size={12} />
              <span>1:54</span>
            </div>
          </div>

          {/* Scope Detail */}
          <div style={{ marginTop: 20, padding: '16px 18px', borderRadius: 10, backgroundColor: TOKENS.elevated, border: `1px solid ${TOKENS.border}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 11.5, color: TOKENS.muted }}>TARGET DOCUMENT</span>
              <span style={{ fontFamily: FONTS.sans, fontSize: 13.5, fontWeight: 600, color: TOKENS.text }}>
                {SAMPLE_DOC.title}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 11.5, color: TOKENS.muted }}>PERMISSION</span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 600, color: TOKENS.brand[700] }}>
                read_outline · one-time
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 11.5, color: TOKENS.muted }}>LOCAL-ONLY DOCS</span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 12, color: TOKENS.emerald.text }}>
                Excluded
              </span>
            </div>
          </div>

          {/* Deny Button (left of Approve) */}
          <div
            style={{
              position: 'absolute',
              left: 32,
              bottom: 40,
              width: 140,
              height: 44,
              borderRadius: 8,
              border: `1px solid ${TOKENS.borderStrong}`,
              backgroundColor: TOKENS.surface,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONTS.sans,
              fontSize: 14,
              fontWeight: 600,
              color: TOKENS.textSecondary,
            }}
          >
            Deny
          </div>
        </div>
      )}

      {/* EXACT COORDINATE-LOCKED APPROVE BUTTON: LAYOUT.mcpApproveBtn */}
      {modalIn > 0.05 && (
        <div
          style={{
            position: 'absolute',
            left: approve.x,
            top: approve.y,
            width: approve.w,
            height: approve.h,
            borderRadius: 8,
            backgroundColor: isApproved ? TOKENS.emerald.dot : TOKENS.brand[600],
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontFamily: FONTS.sans,
            fontSize: 14.5,
            fontWeight: 600,
            boxShadow: TOKENS.shadow.brandBtn,
            opacity: modalIn,
            transform: isApproved ? `scale(${0.95 + 0.05 * approvedPop})` : 'scale(1)',
            zIndex: 25,
          }}
        >
          <Check size={16} />
          <span>{isApproved ? 'Approved' : 'Approve once'}</span>
        </div>
      )}
    </div>
  );
};
