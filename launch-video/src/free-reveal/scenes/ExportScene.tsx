import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Check, Code2, Copy, Download, Eye, FileDown, FileText, Focus, Lock, Printer } from 'lucide-react';
import { AppCanvas } from '../components/AppCanvas';
import { fadeBand, fadeUpStyle } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { SAMPLE_DOC } from '../sampleDocument';
import { CUES, SCENES } from '../timeline';
import { EASE_OUT_EXPO, FONTS, SPRING_CRISP, TOKENS } from '../tokens';

/**
 * Scene 5 (0:27–0:35, frames 1620–2100):
 * - Toolbar buttons aligned cleanly via LAYOUT (zero overlap on divider line).
 * - Rich, crisp background document (source + rendered table + code block).
 * - ExportModal shows ONLY Free exports (.md, Copy Markdown, Copy HTML) as interactive rows.
 * - PDF Studio & Word (.docx) sit in solid, properly sized rows with LIFETIME badge.
 * - Professional bottom-right download toast slides in cleanly after clicking `.md`.
 */
export const ExportScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(
    frame,
    SCENES.export.start,
    SCENES.export.start + 22,
    SCENES.export.end - 22,
    SCENES.export.end
  );
  if (opacity <= 0.005) return null;

  const canvas = LAYOUT.editorCanvas;
  const modal = LAYOUT.exportModal;
  const mdRow = LAYOUT.exportMdOption;

  const modalIn = interpolate(frame, [CUES.exportModalOpen, CUES.exportModalOpen + 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const mdClicked = frame >= CUES.exportMdClick;
  const toastIn =
    frame >= CUES.exportCopyConfirm
      ? spring({ frame: frame - CUES.exportCopyConfirm, fps, config: SPRING_CRISP })
      : 0;

  const shrinkOut = interpolate(frame, [SCENES.export.end - 32, SCENES.export.end], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const freeOptions = [
    {
      key: '1',
      title: 'Markdown File (.md)',
      badge: 'FREE',
      desc: 'Standard markdown for Obsidian, GitHub, Notion and static sites',
      icon: FileDown,
      isPrimary: true,
    },
    {
      key: '2',
      title: 'Copy Markdown Text',
      badge: 'FREE',
      desc: 'Instantly copy raw markdown content with normalized formatting',
      icon: Copy,
      isPrimary: false,
    },
    {
      key: '3',
      title: 'Copy HTML',
      badge: 'FREE',
      desc: 'Clean formatted HTML ready to paste into blogs, emails, or CMS tools',
      icon: Code2,
      isPrimary: false,
    },
  ];

  const paidRows = [
    { title: 'PDF Export Studio', desc: 'Cover themes, TOC & print layout', icon: Printer },
    { title: 'Word Document (.docx)', desc: 'Editable Microsoft Word format', icon: FileText },
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, opacity, pointerEvents: 'none' }}>
      {/* Header */}
      <div
        style={{
          position: 'absolute',
          left: 120,
          right: 120,
          top: 108,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          ...fadeUpStyle(frame, SCENES.export.start + 8, 26, 14),
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 600, letterSpacing: '-0.03em', color: TOKENS.text }}>
            From first draft
          </span>
          <span style={{ fontFamily: FONTS.sans, fontSize: 40, fontWeight: 500, letterSpacing: '-0.03em', color: TOKENS.brand[600] }}>
            to final document.
          </span>
        </div>
        <span style={{ fontFamily: FONTS.sans, fontSize: 18, color: TOKENS.muted }}>
          Create. Preview. Export.
        </span>
      </div>

      {/* Rich Background Editor Canvas (crisp, not washed out) */}
      <div
        style={{
          position: 'absolute',
          left: canvas.x,
          top: canvas.y,
          width: canvas.w,
          height: canvas.h,
          transform: `scale(${1 - shrinkOut * 0.04})`,
        }}
      >
        <AppCanvas style={{ width: '100%', height: '100%' }}>
          {/* Toolbar matching EditorScene exactly */}
          <div
            style={{
              height: 58,
              borderBottom: `1px solid ${TOKENS.border}`,
              backgroundColor: TOKENS.elevated,
              padding: '0 24px',
              display: 'flex',
              alignItems: 'center',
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

          {/* Exact Toolbar Buttons (zero overlap with divider line) */}
          <div
            style={{
              position: 'absolute',
              left: LAYOUT.editorSplitBtn.x - canvas.x,
              top: LAYOUT.editorSplitBtn.y - canvas.y,
              width: LAYOUT.editorSplitBtn.w,
              height: LAYOUT.editorSplitBtn.h,
              borderRadius: 7,
              border: `1px solid ${TOKENS.border}`,
              backgroundColor: TOKENS.surface,
              color: TOKENS.textSecondary,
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
              left: LAYOUT.editorFocusBtn.x - canvas.x,
              top: LAYOUT.editorFocusBtn.y - canvas.y,
              width: LAYOUT.editorFocusBtn.w,
              height: LAYOUT.editorFocusBtn.h,
              borderRadius: 7,
              border: `1px solid ${TOKENS.border}`,
              backgroundColor: TOKENS.surface,
              color: TOKENS.textSecondary,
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
              left: LAYOUT.editorExportBtn.x - canvas.x,
              top: LAYOUT.editorExportBtn.y - canvas.y,
              width: LAYOUT.editorExportBtn.w,
              height: LAYOUT.editorExportBtn.h,
              borderRadius: 7,
              border: `1px solid ${TOKENS.brand[500]}`,
              backgroundColor: frame >= CUES.exportBtnClick ? TOKENS.brand[600] : TOKENS.surface,
              color: frame >= CUES.exportBtnClick ? '#FFFFFF' : TOKENS.text,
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

          {/* Full Rich Document Underneath (high clarity) */}
          <div style={{ flex: 1, display: 'flex', overflow: 'hidden', opacity: 0.78 }}>
            {/* Source Pane */}
            <div style={{ flex: 1, padding: '38px 46px', fontFamily: FONTS.mono, fontSize: 14.5, lineHeight: 1.72, color: TOKENS.text, borderRight: `1px solid ${TOKENS.border}` }}>
              <div style={{ fontWeight: 700, fontSize: 19, marginBottom: 12 }}># {SAMPLE_DOC.title}</div>
              <div style={{ color: TOKENS.textSecondary, marginBottom: 18 }}>{SAMPLE_DOC.paragraphAfter}</div>
              <div style={{ color: TOKENS.brand[700], fontWeight: 600, marginBottom: 10 }}>## {SAMPLE_DOC.heading}</div>
              <div style={{ color: TOKENS.textSecondary, fontSize: 13.5, whiteSpace: 'pre', marginBottom: 16 }}>
                {`| Item            | Owner | Status   |\n| --------------- | ----- | -------- |\n| Release notes   | Maya  | Ready    |\n| Editor guide    | Rahul | Review   |`}
              </div>
              <div style={{ padding: '12px 14px', borderRadius: 8, backgroundColor: TOKENS.elevated, border: `1px solid ${TOKENS.border}`, fontSize: 13.5, whiteSpace: 'pre', maxWidth: 460 }}>
                {`\`\`\`ts\n${SAMPLE_DOC.codeSnippet}\n\`\`\``}
              </div>
            </div>

            {/* Preview Pane */}
            <div style={{ width: 760, padding: '38px 46px', backgroundColor: TOKENS.surface }}>
              <div style={{ fontFamily: FONTS.mono, fontSize: 11, fontWeight: 600, color: TOKENS.brand[600], letterSpacing: '0.06em', marginBottom: 10 }}>
                LIVE PREVIEW
              </div>
              <h1 style={{ fontFamily: FONTS.sans, fontSize: 32, fontWeight: 600, color: TOKENS.text, margin: '0 0 12px' }}>
                {SAMPLE_DOC.title}
              </h1>
              <p style={{ fontFamily: FONTS.sans, fontSize: 16.5, lineHeight: 1.6, color: TOKENS.textSecondary, margin: '0 0 18px' }}>
                {SAMPLE_DOC.paragraphAfter}
              </p>
              <div style={{ padding: '14px 16px', borderRadius: 8, backgroundColor: '#171717', color: '#F5F5F5', fontFamily: FONTS.mono, fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre' }}>
                {SAMPLE_DOC.codeSnippet}
              </div>
            </div>
          </div>

          {/* Gentle scrim so document stays readable behind the modal */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: 'rgba(23, 23, 23, 0.16)',
              opacity: modalIn,
              zIndex: 15,
            }}
          />
        </AppCanvas>
      </div>

      {/* Real WriterMD ExportModal Card */}
      <div
        style={{
          position: 'absolute',
          left: modal.x,
          top: modal.y,
          width: modal.w,
          height: modal.h,
          backgroundColor: TOKENS.surface,
          border: `1px solid ${TOKENS.border}`,
          borderRadius: 12,
          boxShadow: TOKENS.shadow.modal,
          padding: '24px 32px',
          opacity: modalIn,
          transform: `translateY(${(1 - modalIn) * 20}px) scale(${0.96 + 0.04 * modalIn - shrinkOut * 0.05})`,
          zIndex: 30,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16, borderBottom: `1px solid ${TOKENS.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 8,
                backgroundColor: TOKENS.elevated,
                border: `1px solid ${TOKENS.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Download size={19} color={TOKENS.textSecondary} />
            </div>
            <div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 19, fontWeight: 700, color: TOKENS.text }}>
                Export Document
              </div>
              <div style={{ fontFamily: FONTS.sans, fontSize: 13, color: TOKENS.muted, marginTop: 1 }}>
                {SAMPLE_DOC.title}
              </div>
            </div>
          </div>

          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 11.5,
              color: TOKENS.muted,
              backgroundColor: TOKENS.elevated,
              border: `1px solid ${TOKENS.border}`,
              borderRadius: 5,
              padding: '3px 9px',
            }}
          >
            Ctrl+E
          </span>
        </div>

        {/* Free Export Options (Active Flow) */}
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 11 }}>
          {freeOptions.map((item) => {
            const Icon = item.icon;
            const selected = item.isPrimary && mdClicked;
            return (
              <div
                key={item.key}
                style={{
                  height: mdRow.h,
                  padding: '0 16px',
                  borderRadius: 9,
                  border: `1px solid ${selected ? TOKENS.brand[500] : TOKENS.border}`,
                  backgroundColor: selected ? TOKENS.brand[50] : TOKENS.elevated,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 8,
                      backgroundColor: selected ? TOKENS.brand[600] : TOKENS.surface,
                      border: `1px solid ${selected ? TOKENS.brand[600] : TOKENS.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={18} color={selected ? '#FFFFFF' : TOKENS.textSecondary} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontFamily: FONTS.sans, fontSize: 15, fontWeight: 600, color: TOKENS.text }}>
                        {item.title}
                      </span>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 10.5,
                          fontWeight: 700,
                          color: TOKENS.emerald.text,
                          backgroundColor: TOKENS.emerald.bg,
                          border: `1px solid ${TOKENS.emerald.border}`,
                          borderRadius: 4,
                          padding: '1px 6px',
                        }}
                      >
                        {item.badge}
                      </span>
                    </div>
                    <div style={{ fontFamily: FONTS.sans, fontSize: 12.5, color: TOKENS.muted, marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    color: TOKENS.muted,
                    backgroundColor: TOKENS.surface,
                    border: `1px solid ${TOKENS.border}`,
                    borderRadius: 5,
                    padding: '2px 8px',
                  }}
                >
                  {item.key}
                </span>
              </div>
            );
          })}
        </div>

        {/* Paid Formats — properly sized solid text rows with LIFETIME badge */}
        <div
          style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: `1px dashed ${TOKENS.borderStrong}`,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: TOKENS.textSubtle,
              marginBottom: 10,
            }}
          >
            Additional formats — require purchase
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {paidRows.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  style={{
                    height: 62,
                    padding: '0 16px',
                    borderRadius: 9,
                    border: `1px solid ${TOKENS.border}`,
                    backgroundColor: TOKENS.subtle,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        backgroundColor: TOKENS.surface,
                        border: `1px solid ${TOKENS.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon size={16} color={TOKENS.textSubtle} />
                    </div>
                    <div>
                      <div style={{ fontFamily: FONTS.sans, fontSize: 14, fontWeight: 600, color: TOKENS.textSecondary }}>
                        {p.title}
                      </div>
                      <div style={{ fontFamily: FONTS.sans, fontSize: 12, color: TOKENS.muted, marginTop: 1 }}>
                        {p.desc}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: FONTS.sans, fontSize: 11.5, color: TOKENS.muted }}>
                      Requires purchase
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontFamily: FONTS.mono,
                        fontSize: 10,
                        fontWeight: 700,
                        color: TOKENS.amber.text,
                        backgroundColor: TOKENS.amber.bg,
                        border: `1px solid ${TOKENS.amber.border}`,
                        borderRadius: 5,
                        padding: '3px 8px',
                      }}
                    >
                      <Lock size={10} />
                      LIFETIME
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 14, fontFamily: FONTS.sans, fontSize: 12.5, color: TOKENS.muted }}>
          Free local exports: .md, HTML &amp; TXT
        </div>
      </div>

      {/* Professional Bottom-Right Download Confirmation Toast */}
      {toastIn > 0.02 && (
        <div
          style={{
            position: 'absolute',
            right: 68,
            bottom: 52,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '14px 20px',
            borderRadius: 12,
            backgroundColor: TOKENS.surface,
            border: `1px solid ${TOKENS.emerald.border}`,
            boxShadow: TOKENS.shadow.modal,
            opacity: Math.min(1, toastIn * 1.2),
            transform: `translateY(${(1 - toastIn) * 26}px)`,
            zIndex: 60,
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              backgroundColor: TOKENS.emerald.bg,
              border: `1px solid ${TOKENS.emerald.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Check size={17} color={TOKENS.emerald.text} strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 14.5, fontWeight: 600, color: TOKENS.text }}>
              Downloaded {SAMPLE_DOC.fileName}
            </div>
            <div style={{ fontFamily: FONTS.sans, fontSize: 12.5, color: TOKENS.muted, marginTop: 1 }}>
              Saved to your device · Free export
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
