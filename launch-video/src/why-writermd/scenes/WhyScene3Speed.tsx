import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE_CAMERA, SPRING_SMOOTH } from '../../motion';
import { ClipLine, EyebrowPill, revealProgress, Stage } from '../../mcp/components/McpPrimitives';
import { FONTS, LIGHT_THEME } from '../whyTheme';

/**
 * Beat 3 (5.4s–8.6s): Reason 01 — Speed & Focus, using real WriterMD editor screenshot.
 */
export const WhyScene3Speed: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const textIn = revealProgress(frame, 4, 22);
  const subIn = revealProgress(frame, 22, 22);
  const shotIn = spring({ frame: frame - 8, fps, config: SPRING_SMOOTH });
  const pan = interpolate(frame, [0, 192], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_CAMERA,
  });

  return (
    <Stage>
      <div
        style={{
          width: 1620,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 52,
        }}
      >
        <div style={{ width: 460, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ opacity: textIn }}>
            <EyebrowPill text="01 · Speed & Focus" />
          </div>

          <ClipLine progress={textIn}>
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
              Opens in
              <br />
              <span style={{ color: LIGHT_THEME.brand[600] }}>a blink.</span>
            </div>
          </ClipLine>

          <ClipLine progress={subIn}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 23,
                lineHeight: 1.45,
                color: LIGHT_THEME.muted,
              }}
            >
              No spinners. No clutter. Just type and see it styled instantly.
            </div>
          </ClipLine>
        </div>

        {/* Real WriterMD editor screenshot — full uncropped aspect ratio */}
        <div
          style={{
            width: 1080,
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
            border: `1.5px solid ${LIGHT_THEME.borderStrong}`,
            boxShadow:
              '0 32px 80px -26px rgba(27, 22, 38, 0.22), 0 10px 26px -12px rgba(109, 63, 224, 0.14)',
            transform: `translateY(${interpolate(shotIn, [0, 1], [34, 0])}px) scale(${1 + pan * 0.015})`,
            flexShrink: 0,
            display: 'flex',
          }}
        >
          <Img
            src={staticFile('editor-split-preview.jpg')}
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
            }}
          />
        </div>
      </div>
    </Stage>
  );
};
