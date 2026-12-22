import React from 'react';
import { Check, Download, FileCode2, FileText, Sparkles } from 'lucide-react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { AppCanvas } from '../components/AppCanvas';
import { dollyTransform, fadeBand, reveal, SpecularSweep } from '../components/motionHelpers';
import { LAYOUT } from '../coords';
import { CUES, SCENES } from '../timeline';
import { EASE_OUT_EXPO, FONTS, SPRING_CRISP, TOKENS } from '../tokens';

/**
 * Scene 3 — PDF Export Studio + Microsoft Word (.docx)
 * Exclusively showcases Lifetime export formats (NO free .md / .html / .txt).
 */
export const ExportStudioScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const opacity = fadeBand(
    frame,
    SCENES.export.start - 6,
    SCENES.export.start + 26,
    SCENES.export.end - 30,
    SCENES.export.end + 4
  );

  if (opacity <= 0.005) return null;

  const docxSelected = frame >= CUES.exportDocxTabClick;
  const exporting = frame >= CUES.exportRunClick;
  const pdfReady = frame >= CUES.exportPdfReady;
  const docxReady = frame >= CUES.exportDocxReady;

  const progressPct = exporting
    ? interpolate(frame, [CUES.exportRunClick + 8, CUES.exportDocxReady], [0, 100], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: EASE_OUT_EXPO,
      })
    : 0;

  const runBtnPulse =
    frame >= CUES.exportRunClick && frame <= CUES.exportRunClick + 16
      ? spring({ frame: frame - CUES.exportRunClick, fps, config: SPRING_CRISP })
      : 0;

  const paperFloat = spring({
    frame: frame - (SCENES.export.start + 18),
    fps,
    config: { damping: 28, stiffness: 120, mass: 0.9 },
  });

  const c = LAYOUT.exportCanvas;
  const headerFade = reveal(frame, SCENES.export.start + 10, 26);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: dollyTransform(frame, SCENES.export.start, SCENES.export.end, 0.992, 1.008, 6, -3),
      }}
    >
      {/* Subtle scene caption strip */}
      <div
        style={{
          position: 'absolute',
          left: c.x,
          top: 132,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          opacity: headerFade,
          transform: `translateY(${(1 - headerFade) * 10}px)`,
        }}
      >
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: TOKENS.brand[600],
            padding: '4px 10px',
            borderRadius: 6,
            backgroundColor: TOKENS.brand[50],
            border: `1px solid ${TOKENS.brand[200]}`,
          }}
        >
          01 / EXPORTS
        </span>
        <span
          style={{
            fontFamily: FONTS.sans,
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: '-0.025em',
            color: TOKENS.text,
          }}
        >
          PDF Export Studio &amp; Microsoft Word (.docx)
        </span>
      </div>

      {/* Main Frameless Studio Canvas */}
      <AppCanvas
        style={{
          position: 'absolute',
          left: c.x,
          top: c.y,
          width: c.w,
          height: c.h,
          flexDirection: 'row',
        }}
      >
        {/* Left: Live Print-Ready Paper Preview */}
        <div
          style={{
            flex: 1,
            backgroundColor: TOKENS.elevated,
            borderRight: `1px solid ${TOKENS.border}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 18,
            position: 'relative',
            padding: '28px 46px',
            overflow: 'hidden',
          }}
        >
          {/* Floating A4 Sheet */}
          <div
            style={{
              width: 560,
              height: 618,
              backgroundColor: '#FFFFFF',
              borderRadius: 8,
              border: `1px solid ${TOKENS.border}`,
              boxShadow:
                '0 32px 72px -26px rgba(20, 17, 28, 0.22), 0 8px 20px -10px rgba(20, 17, 28, 0.08)',
              padding: '38px 48px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              transform: `translateY(${(1 - paperFloat) * 28}px) scale(${0.97 + paperFloat * 0.03})`,
              opacity: paperFloat,
              position: 'relative',
            }}
          >
            {/* Format indicator ribbon inside preview */}
            <div
              style={{
                position: 'absolute',
                top: 22,
                right: 26,
                fontFamily: FONTS.mono,
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: docxSelected ? TOKENS.blue.text : TOKENS.brand[600],
                padding: '3px 8px',
                borderRadius: 5,
                backgroundColor: docxSelected ? TOKENS.blue.bg : TOKENS.brand[50],
                border: `1px solid ${docxSelected ? TOKENS.blue.border : TOKENS.brand[200]}`,
              }}
            >
              {docxSelected ? 'WORD (.DOCX)' : 'PDF · A4'}
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 10,
                  letterSpacing: '0.12em',
                  color: TOKENS.muted,
                  textTransform: 'uppercase',
                  marginBottom: 14,
                }}
              >
                Product Architecture Spec · Rev 4
              </div>
              <div
                style={{
                  fontFamily: FONTS.serif,
                  fontSize: 30,
                  fontWeight: 600,
                  lineHeight: 1.18,
                  color: TOKENS.text,
                  letterSpacing: '-0.02em',
                  paddingBottom: 16,
                  borderBottom: `1.5px solid ${TOKENS.text}`,
                }}
              >
                Designing Fast, Local-First Workspaces
              </div>

              <div
                style={{
                  marginTop: 22,
                  fontFamily: FONTS.serif,
                  fontSize: 13.5,
                  lineHeight: 1.72,
                  color: TOKENS.textSecondary,
                }}
              >
                Every document renders instantaneously from local storage with print-grade
                kerning, balanced margins, and crisp vector diagrams ready for stakeholder
                distribution.
              </div>

              {/* Clean styled metric table inside PDF */}
              <div
                style={{
                  marginTop: 26,
                  border: `1px solid ${TOKENS.border}`,
                  borderRadius: 6,
                  overflow: 'hidden',
                  fontFamily: FONTS.sans,
                  fontSize: 12,
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.4fr 1fr 0.8fr',
                    backgroundColor: TOKENS.subtle,
                    padding: '9px 14px',
                    fontWeight: 600,
                    color: TOKENS.textSecondary,
                    borderBottom: `1px solid ${TOKENS.border}`,
                  }}
                >
                  <span>Deliverable</span>
                  <span>Engine</span>
                  <span style={{ textAlign: 'right' }}>Status</span>
                </div>
                {[
                  ['Executive PDF', 'Studio Print', 'Typeset'],
                  ['Word Document', 'Native .docx', 'Editable'],
                  ['Vector Tables', 'Lossless SVG', 'Crisp'],
                ].map(([name, eng, st], i) => (
                  <div
                    key={name}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.4fr 1fr 0.8fr',
                      padding: '9px 14px',
                      borderBottom: i < 2 ? `1px solid ${TOKENS.borderSubtle}` : 'none',
                      color: TOKENS.textSecondary,
                    }}
                  >
                    <span style={{ fontWeight: 500, color: TOKENS.text }}>{name}</span>
                    <span style={{ fontFamily: FONTS.mono, fontSize: 11 }}>{eng}</span>
                    <span
                      style={{
                        textAlign: 'right',
                        fontFamily: FONTS.mono,
                        fontSize: 11,
                        color: TOKENS.emerald.text,
                        fontWeight: 600,
                      }}
                    >
                      {st}
                    </span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  marginTop: 26,
                  padding: '14px 18px',
                  borderLeft: `3px solid ${docxSelected ? TOKENS.blue.text : TOKENS.brand[500]}`,
                  backgroundColor: docxSelected ? '#F8FAFF' : TOKENS.brand[50],
                  borderRadius: '0 6px 6px 0',
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  fontSize: 13,
                  lineHeight: 1.55,
                  color: TOKENS.textSecondary,
                }}
              >
                “Client-ready formatting with zero manual layout cleanup in Word or Acrobat.”
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 14,
                borderTop: `1px solid ${TOKENS.borderSubtle}`,
                fontFamily: FONTS.mono,
                fontSize: 10.5,
                color: TOKENS.textSubtle,
              }}
            >
              <span>WriterMD Export Studio</span>
              <span>Page 1 of 4</span>
            </div>
          </div>

          {/* Exported Success Badges (clean row below A4 sheet — zero overlap) */}
          <div
            style={{
              height: 44,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
            }}
          >
            {pdfReady && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '9px 15px',
                  borderRadius: 10,
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${TOKENS.emerald.border}`,
                  boxShadow: TOKENS.shadow.card,
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  color: TOKENS.text,
                  transform: `translateY(${(1 - reveal(frame, CUES.exportPdfReady, 18)) * 10}px)`,
                  opacity: reveal(frame, CUES.exportPdfReady, 18),
                }}
              >
                <Check size={14} color={TOKENS.emerald.dot} strokeWidth={2.6} />
                <span>architecture-spec.pdf</span>
                <span style={{ color: TOKENS.emerald.text, fontWeight: 700 }}>Ready</span>
              </div>
            )}
            {docxReady && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '9px 15px',
                  borderRadius: 10,
                  backgroundColor: '#FFFFFF',
                  border: `1px solid ${TOKENS.blue.border}`,
                  boxShadow: TOKENS.shadow.card,
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  color: TOKENS.text,
                  transform: `translateY(${(1 - reveal(frame, CUES.exportDocxReady, 18)) * 10}px)`,
                  opacity: reveal(frame, CUES.exportDocxReady, 18),
                }}
              >
                <Check size={14} color={TOKENS.blue.text} strokeWidth={2.6} />
                <span>architecture-spec.docx</span>
                <span style={{ color: TOKENS.blue.text, fontWeight: 700 }}>Ready</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Studio Controls Panel (fixed width matching COORDS) */}
        <div
          style={{
            width: 644,
            backgroundColor: TOKENS.surface,
            padding: '44px 40px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: '-0.02em',
                  color: TOKENS.text,
                }}
              >
                Export Studio
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 999,
                  backgroundColor: TOKENS.gold[50],
                  border: `1px solid ${TOKENS.gold[200]}`,
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 700,
                  color: TOKENS.gold.text,
                }}
              >
                <Sparkles size={12} />
                LIFETIME
              </div>
            </div>

            <div
              style={{
                marginTop: 8,
                fontFamily: FONTS.sans,
                fontSize: 14,
                color: TOKENS.muted,
              }}
            >
              Print-ready PDFs and fully editable Microsoft Word files.
            </div>

            {/* Format Segmented Control — EXACTLY aligned to LAYOUT.exportDocxTab */}
            <div style={{ marginTop: 34 }}>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11.5,
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  color: TOKENS.muted,
                  textTransform: 'uppercase',
                  marginBottom: 10,
                }}
              >
                Format
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  padding: 4,
                  borderRadius: 12,
                  backgroundColor: TOKENS.subtle,
                  border: `1px solid ${TOKENS.border}`,
                  height: 52,
                }}
              >
                <div
                  style={{
                    borderRadius: 9,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    fontFamily: FONTS.sans,
                    fontSize: 14,
                    fontWeight: 600,
                    backgroundColor: !docxSelected ? '#FFFFFF' : 'transparent',
                    color: !docxSelected ? TOKENS.text : TOKENS.muted,
                    boxShadow: !docxSelected ? '0 2px 8px -2px rgba(20,17,28,0.12)' : 'none',
                  }}
                >
                  <FileText size={15} color={!docxSelected ? TOKENS.brand[600] : TOKENS.muted} />
                  PDF Studio
                </div>
                <div
                  style={{
                    borderRadius: 9,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    fontFamily: FONTS.sans,
                    fontSize: 14,
                    fontWeight: 600,
                    backgroundColor: docxSelected ? '#FFFFFF' : 'transparent',
                    color: docxSelected ? TOKENS.text : TOKENS.muted,
                    boxShadow: docxSelected ? '0 2px 8px -2px rgba(20,17,28,0.12)' : 'none',
                  }}
                >
                  <FileCode2 size={15} color={docxSelected ? TOKENS.blue.text : TOKENS.muted} />
                  Word (.docx)
                </div>
              </div>
            </div>

            {/* Clean Studio Settings */}
            <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[
                { label: 'Theme', value: 'Editorial Serif' },
                { label: 'Page Size', value: 'A4 (210 × 297 mm)' },
                { label: 'Typography', value: 'Literata + Geist Mono' },
                { label: 'Embedded Diagrams', value: 'Lossless Vector' },
              ].map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '15px 18px',
                    borderRadius: 12,
                    border: `1px solid ${TOKENS.border}`,
                    backgroundColor: TOKENS.elevated,
                  }}
                >
                  <span style={{ fontFamily: FONTS.sans, fontSize: 14, color: TOKENS.muted }}>
                    {row.label}
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 13,
                      fontWeight: 600,
                      color: TOKENS.text,
                    }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Export Button — aligned strictly to LAYOUT.exportRunBtn */}
          <div>
            {exporting && (
              <div style={{ marginBottom: 14 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontFamily: FONTS.mono,
                    fontSize: 11.5,
                    color: TOKENS.muted,
                    marginBottom: 7,
                  }}
                >
                  <span>{docxReady ? 'Exports complete' : 'Typesetting PDF & Word bundle…'}</span>
                  <span style={{ fontWeight: 700, color: TOKENS.brand[600] }}>
                    {Math.round(progressPct)}%
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: TOKENS.subtle,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${progressPct}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, ${TOKENS.brand[500]}, ${TOKENS.emerald.dot})`,
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            )}

            <div
              style={{
                height: 54,
                borderRadius: 12,
                backgroundColor: docxReady ? TOKENS.emerald.dot : TOKENS.brand[600],
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                fontFamily: FONTS.sans,
                fontSize: 15.5,
                fontWeight: 600,
                boxShadow: TOKENS.shadow.brandBtn,
                transform: `scale(${1 - 0.03 * Math.sin(Math.min(1, runBtnPulse) * Math.PI)})`,
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {docxReady ? (
                <>
                  <Check size={18} strokeWidth={2.5} />
                  <span>PDF &amp; .docx Exported</span>
                </>
              ) : (
                <>
                  <Download size={17} strokeWidth={2.2} />
                  <span>Export PDF &amp; Word (.docx)</span>
                </>
              )}
              <SpecularSweep frame={frame} start={CUES.exportDocxTabClick + 32} duration={36} />
            </div>
          </div>
        </div>
      </AppCanvas>
    </div>
  );
};
