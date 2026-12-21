import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { Code2, Download, Eye, FileText, Focus, Heading2, Table2 } from 'lucide-react';
import { AppCanvas } from '../components/AppCanvas';
import { fadeBand, fadeUpStyle, reveal } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { SAMPLE_DOC } from '../sampleDocument';
import { CUES, SCENES } from '../timeline';
import { EASE_OUT_EXPO, FONTS, TOKENS } from '../tokens';

/**
 * Scene 4 (0:16–0:27, frames 960–1620):
 * One editor. So many ways to flow.
 * - ALL toolbar buttons (Split, Focus, Export) are pixel-locked to LAYOUT rects inside the 58px bar (ZERO overlap!).
 * - Slash command menu `/` visibly triggers Heading 2, Table, AND Code Block sequentially!
 */
export const EditorScene: React.FC = () => {
  const frame = useCurrentFrame();

  const opacity = fadeBand(
    frame,
    SCENES.editor.start,
    SCENES.editor.start + 24,
    SCENES.editor.end - 18,
    SCENES.editor.end
  );
  if (opacity <= 0.005) return null;

  const canvas = LAYOUT.editorCanvas;
  const splitBtn = LAYOUT.editorSplitBtn;
  const focusBtn = LAYOUT.editorFocusBtn;
  const exportBtn = LAYOUT.editorExportBtn;

  const hasHeading = frame >= CUES.slashHeadingInsert;
  const hasTable = frame >= CUES.slashTableInsert;
  const hasCode = frame >= CUES.slashCodeInsert;
  const splitOpen = interpolate(frame, [CUES.splitPreviewOpen, CUES.splitPreviewOpen + 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
  const isFocusMode = frame >= CUES.focusModeClick;
  const metricsIn = reveal(frame, CUES.metricsReveal, 26);

  // Slash command menu appears for ALL 3 blocks (Heading 2, Table, Code Block)
  let slashActiveIdx = -1;
  let slashTyped = '';
  let slashMenuTop = 264;
  let slashStartFrame = 0;

  if (frame >= CUES.slashMenuOpen && frame < CUES.slashHeadingInsert) {
    slashActiveIdx = 0;
    slashTyped = frame >= CUES.slashHeadingInsert - 38 ? '/head' : '/';
    slashMenuTop = 248;
    slashStartFrame = CUES.slashMenuOpen;
  } else if (frame >= CUES.slashTableInsert - 38 && frame < CUES.slashTableInsert) {
    slashActiveIdx = 1;
    slashTyped = frame >= CUES.slashTableInsert - 20 ? '/table' : '/';
    slashMenuTop = 294;
    slashStartFrame = CUES.slashTableInsert - 38;
  } else if (frame >= CUES.slashCodeInsert - 38 && frame < CUES.slashCodeInsert) {
    slashActiveIdx = 2;
    slashTyped = frame >= CUES.slashCodeInsert - 20 ? '/code' : '/';
    slashMenuTop = 414;
    slashStartFrame = CUES.slashCodeInsert - 38;
  }

  const showSlashMenu = slashActiveIdx >= 0;
  const slashProgress = showSlashMenu
    ? interpolate(frame, [slashStartFrame, slashStartFrame + 12], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: EASE_OUT_EXPO,
      })
    : 0;

  const relSplit = {
    left: splitBtn.x - canvas.x,
    top: splitBtn.y - canvas.y,
    width: splitBtn.w,
    height: splitBtn.h,
  };
  const relFocus = {
    left: focusBtn.x - canvas.x,
    top: focusBtn.y - canvas.y,
    width: focusBtn.w,
    height: focusBtn.h,
  };
  const relExport = {
    left: exportBtn.x - canvas.x,
    top: exportBtn.y - canvas.y,
    width: exportBtn.w,
    height: exportBtn.h,
  };

  const labels = ['Slash commands', 'Live preview', 'Focus & typewriter modes'];

  const slashItems = [
    { icon: Heading2, title: 'Heading 2', desc: 'Sub-section heading', shortcut: '##' },
    { icon: Table2, title: 'Table', desc: 'Structured GFM table', shortcut: '/table' },
    { icon: Code2, title: 'Code Block', desc: 'Syntax-highlighted block', shortcut: '/code' },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, opacity, pointerEvents: 'none' }}>
      {/* Header Row */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          right: 120,
          top: 108,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          ...fadeUpStyle(frame, SCENES.editor.start + 12, 26, 16),
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 600, letterSpacing: '-0.03em', color: TOKENS.text }}>
            One editor.
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', color: TOKENS.brand[600] }}>
            So many ways to flow.
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {labels.map((l) => (
            <span
              key={l}
              style={{
                fontFamily: FONTS.sans,
                fontSize: 13,
                fontWeight: 500,
                color: TOKENS.textSecondary,
                backgroundColor: TOKENS.surface,
                border: `1px solid ${TOKENS.border}`,
                borderRadius: 999,
                padding: '5px 12px',
              }}
            >
              {l}
            </span>
          ))}
        </div>
      </div>

      {/* Main Frameless Editor Canvas */}
      <div
        style={{
          position: 'absolute',
          left: canvas.x,
          top: canvas.y,
          width: canvas.w,
          height: canvas.h,
        }}
      >
        <AppCanvas style={{ width: '100%', height: '100%' }}>
          {/* Toolbar (58px tall — buttons placed cleanly via absolute LAYOUT coords below) */}
          <div
            style={{
              height: 58,
              borderBottom: `1px solid ${TOKENS.border}`,
              backgroundColor: TOKENS.elevated,
              padding: '0 24px',
              display: 'flex',
              alignItems: 'center',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <FileText size={16} color={TOKENS.muted} />
              <span style={{ fontFamily: FONTS.sans, fontSize: 15, fontWeight: 600, color: TOKENS.text }}>
                {SAMPLE_DOC.title}
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  color: TOKENS.emerald.text,
                  backgroundColor: TOKENS.emerald.bg,
                  border: `1px solid ${TOKENS.emerald.border}`,
                  borderRadius: 999,
                  padding: '2px 8px',
                }}
              >
                Saved locally
              </span>
            </div>
          </div>

          {/* EXACT COORDINATE-LOCKED TOOLBAR BUTTONS (zero overlap, exact vertical center) */}
          <div
            style={{
              position: 'absolute',
              left: relSplit.left,
              top: relSplit.top,
              width: relSplit.width,
              height: relSplit.height,
              borderRadius: 7,
              border: `1px solid ${splitOpen > 0.2 ? TOKENS.brand[300] : TOKENS.border}`,
              backgroundColor: splitOpen > 0.2 ? TOKENS.brand[50] : TOKENS.surface,
              color: splitOpen > 0.2 ? TOKENS.brand[700] : TOKENS.textSecondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontFamily: FONTS.sans,
              fontSize: 13,
              fontWeight: 500,
              zIndex: 12,
            }}
          >
            <Eye size={14} />
            <span>Split</span>
          </div>

          <div
            style={{
              position: 'absolute',
              left: relFocus.left,
              top: relFocus.top,
              width: relFocus.width,
              height: relFocus.height,
              borderRadius: 7,
              border: `1px solid ${isFocusMode ? TOKENS.brand[500] : TOKENS.border}`,
              backgroundColor: isFocusMode ? TOKENS.brand[600] : TOKENS.surface,
              color: isFocusMode ? '#FFFFFF' : TOKENS.textSecondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontFamily: FONTS.sans,
              fontSize: 13,
              fontWeight: 500,
              zIndex: 12,
            }}
          >
            <Focus size={14} />
            <span>Focus</span>
          </div>

          <div
            style={{
              position: 'absolute',
              left: relExport.left,
              top: relExport.top,
              width: relExport.width,
              height: relExport.height,
              borderRadius: 7,
              border: `1px solid ${TOKENS.borderStrong}`,
              backgroundColor: TOKENS.surface,
              color: TOKENS.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontFamily: FONTS.sans,
              fontSize: 13,
              fontWeight: 600,
              zIndex: 12,
            }}
          >
            <Download size={14} />
            <span>Export</span>
          </div>

          {/* Editor Split Workspace */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
            {/* Source Markdown Pane */}
            <div
              style={{
                flex: 1,
                padding: '38px 46px',
                fontFamily: FONTS.mono,
                fontSize: 15.5,
                lineHeight: 1.75,
                color: TOKENS.text,
                borderRight: splitOpen > 0.05 ? `1px solid ${TOKENS.border}` : 'none',
                position: 'relative',
              }}
            >
              <div style={{ opacity: isFocusMode ? 0.28 : 1, fontWeight: 700, fontSize: 20, marginBottom: 14 }}>
                # {SAMPLE_DOC.title}
              </div>

              <div style={{ opacity: isFocusMode ? 0.28 : 1, color: TOKENS.textSecondary, marginBottom: 22, maxWidth: 680 }}>
                {SAMPLE_DOC.paragraphAfter}
              </div>

              {/* Heading inserted */}
              {hasHeading && (
                <div
                  style={{
                    color: TOKENS.brand[700],
                    fontWeight: 600,
                    marginBottom: 14,
                    opacity: isFocusMode ? 0.3 : 1,
                  }}
                >
                  ## {SAMPLE_DOC.heading}
                </div>
              )}

              {/* Table inserted */}
              {hasTable && (
                <div
                  style={{
                    color: TOKENS.textSecondary,
                    fontSize: 14,
                    lineHeight: 1.65,
                    marginBottom: 16,
                    opacity: isFocusMode ? 0.32 : 1,
                    whiteSpace: 'pre',
                  }}
                >
                  {`| Item            | Owner | Status   |\n| --------------- | ----- | -------- |\n| Release notes   | Maya  | Ready    |\n| Editor guide    | Rahul | Review   |`}
                </div>
              )}

              {/* Code Block inserted (stays bright in Focus / Typewriter mode!) */}
              {hasCode && (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 8,
                    backgroundColor: TOKENS.elevated,
                    border: `1px solid ${isFocusMode ? TOKENS.brand[300] : TOKENS.border}`,
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: TOKENS.text,
                    whiteSpace: 'pre',
                    maxWidth: 520,
                  }}
                >
                  {`\`\`\`ts\n${SAMPLE_DOC.codeSnippet}\n\`\`\``}
                </div>
              )}

              {/* Active `/` typing indicator for Heading, Table, OR Code Block */}
              {showSlashMenu && (
                <div style={{ color: TOKENS.brand[600], fontWeight: 600, marginTop: 2 }}>
                  {slashTyped}
                  <span
                    style={{
                      display: 'inline-block',
                      width: 2,
                      height: 18,
                      marginLeft: 2,
                      backgroundColor: TOKENS.brand[600],
                      verticalAlign: 'middle',
                      opacity: Math.floor(frame / 14) % 2 === 0 ? 1 : 0,
                    }}
                  />
                </div>
              )}

              {/* Reusable Slash Command Menu Overlay highlighting active item (0/1/2) */}
              {showSlashMenu && (
                <div
                  style={{
                    position: 'absolute',
                    left: 46,
                    top: slashMenuTop,
                    width: 356,
                    backgroundColor: TOKENS.surface,
                    border: `1px solid ${TOKENS.border}`,
                    borderRadius: 10,
                    boxShadow: TOKENS.shadow.modal,
                    padding: 8,
                    opacity: slashProgress,
                    transform: `translateY(${(1 - slashProgress) * 8}px)`,
                    zIndex: 20,
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 10.5,
                      fontWeight: 600,
                      letterSpacing: '0.06em',
                      color: TOKENS.textSubtle,
                      padding: '4px 10px 6px',
                      textTransform: 'uppercase',
                    }}
                  >
                    Slash Commands
                  </div>
                  {slashItems.map((item, idx) => {
                    const Icon = item.icon;
                    const active = idx === slashActiveIdx;
                    return (
                      <div
                        key={item.title}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '9px 10px',
                          borderRadius: 7,
                          backgroundColor: active ? TOKENS.brand[50] : 'transparent',
                          border: `1px solid ${active ? TOKENS.brand[200] : 'transparent'}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Icon size={15} color={active ? TOKENS.brand[600] : TOKENS.muted} />
                          <div>
                            <div style={{ fontFamily: FONTS.sans, fontSize: 13.5, fontWeight: 600, color: TOKENS.text }}>
                              {item.title}
                            </div>
                            <div style={{ fontFamily: FONTS.sans, fontSize: 11.5, color: TOKENS.muted }}>
                              {item.desc}
                            </div>
                          </div>
                        </div>
                        <span
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 11,
                            color: active ? TOKENS.brand[700] : TOKENS.textSubtle,
                            backgroundColor: active ? '#FFFFFF' : TOKENS.elevated,
                            border: `1px solid ${active ? TOKENS.brand[200] : TOKENS.border}`,
                            borderRadius: 4,
                            padding: '1px 6px',
                          }}
                        >
                          {item.shortcut}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT: Split Live Preview Pane */}
            {splitOpen > 0.02 && (
              <div
                style={{
                  width: 780 * splitOpen,
                  backgroundColor: TOKENS.surface,
                  padding: '38px 48px',
                  overflow: 'hidden',
                  opacity: splitOpen,
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 600,
                    color: TOKENS.brand[600],
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginBottom: 14,
                  }}
                >
                  Live Preview
                </div>
                <h1
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 34,
                    fontWeight: 600,
                    letterSpacing: '-0.03em',
                    color: TOKENS.text,
                    margin: '0 0 12px',
                  }}
                >
                  {SAMPLE_DOC.title}
                </h1>
                <p
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 17,
                    lineHeight: 1.65,
                    color: TOKENS.textSecondary,
                    margin: '0 0 22px',
                  }}
                >
                  {SAMPLE_DOC.paragraphAfter}
                </p>

                <h2
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 22,
                    fontWeight: 600,
                    letterSpacing: '-0.02em',
                    color: TOKENS.text,
                    margin: '0 0 12px',
                  }}
                >
                  {SAMPLE_DOC.heading}
                </h2>

                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    marginBottom: 20,
                    fontFamily: FONTS.sans,
                    fontSize: 14.5,
                  }}
                >
                  <thead>
                    <tr style={{ backgroundColor: TOKENS.elevated }}>
                      {['Item', 'Owner', 'Status'].map((h) => (
                        <th
                          key={h}
                          style={{
                            textAlign: 'left',
                            padding: '9px 12px',
                            border: `1px solid ${TOKENS.border}`,
                            fontWeight: 600,
                            color: TOKENS.text,
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {SAMPLE_DOC.tableRows.map((row) => (
                      <tr key={row.item}>
                        <td style={{ padding: '8px 12px', border: `1px solid ${TOKENS.border}`, color: TOKENS.text }}>
                          {row.item}
                        </td>
                        <td style={{ padding: '8px 12px', border: `1px solid ${TOKENS.border}`, color: TOKENS.muted }}>
                          {row.owner}
                        </td>
                        <td style={{ padding: '8px 12px', border: `1px solid ${TOKENS.border}` }}>
                          <span
                            style={{
                              fontFamily: FONTS.mono,
                              fontSize: 11.5,
                              padding: '2px 8px',
                              borderRadius: 999,
                              backgroundColor: row.status === 'Ready' || row.status === 'Approved' ? TOKENS.emerald.bg : TOKENS.brand[50],
                              color: row.status === 'Ready' || row.status === 'Approved' ? TOKENS.emerald.text : TOKENS.brand[700],
                            }}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 8,
                    backgroundColor: '#171717',
                    color: '#F5F5F5',
                    fontFamily: FONTS.mono,
                    fontSize: 13.5,
                    lineHeight: 1.6,
                    whiteSpace: 'pre',
                  }}
                >
                  {SAMPLE_DOC.codeSnippet}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Metrics & Vim Status Bar */}
          <div
            style={{
              height: 44,
              borderTop: `1px solid ${TOKENS.border}`,
              backgroundColor: TOKENS.elevated,
              padding: '0 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: metricsIn,
              transform: `translateY(${(1 - metricsIn) * 8}px)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontFamily: FONTS.mono, fontSize: 12, color: TOKENS.muted }}>
              <span><strong style={{ color: TOKENS.text }}>{SAMPLE_DOC.metrics.words}</strong> words</span>
              <span>{SAMPLE_DOC.metrics.readTime}</span>
              <span>Writing insights · Local</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: TOKENS.brand[700],
                  backgroundColor: TOKENS.brand[50],
                  border: `1px solid ${TOKENS.brand[200]}`,
                  borderRadius: 5,
                  padding: '2px 8px',
                }}
              >
                {SAMPLE_DOC.metrics.mode}
              </span>
            </div>
          </div>
        </AppCanvas>
      </div>
    </div>
  );
};
