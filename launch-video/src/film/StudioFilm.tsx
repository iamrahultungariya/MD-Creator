import React from 'react';
import {
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { EASE_CAMERA, EASE_OUT_EXPO } from '../motion';
import { FONTS, LIGHT_THEME } from '../theme';

export const FILM_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 60,
  durationInFrames: 1200,
} as const;

const NOTES = [
  {
    title: 'Sunday letter',
    body: 'The light was soft this morning, and the street was still.',
    tags: ['Letter', 'Home'],
    words: '12 words',
  },
  {
    title: 'Garden notes',
    body: 'Tomatoes along the fence. Water before noon.',
    tags: ['Garden', 'Home'],
    words: '7 words',
  },
  {
    title: 'Chapter one',
    body: 'She kept the letter in the book she never lent.',
    tags: ['Story'],
    words: '10 words',
  },
] as const;

const PAGE_LINES = [
  'The kettle clicks off.',
  'Rain starts, then thinks better of it.',
] as const;

function clampFade(
  frame: number,
  enter: number,
  shown: number,
  leave: number,
  gone: number,
) {
  return interpolate(frame, [enter, shown, leave, gone], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

function reveal(frame: number, start: number, duration = 32) {
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });
}

const ClipLine: React.FC<{
  progress: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ progress, children, style }) => (
  <div style={{ overflow: 'hidden' }}>
    <div
      style={{
        transform: `translateY(${(1 - progress) * 110}%)`,
        ...style,
      }}
    >
      {children}
    </div>
  </div>
);

const Paper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, FILM_CONFIG.durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.linear,
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: LIGHT_THEME.bg,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 980,
          height: 980,
          borderRadius: '50%',
          left: 180 + drift * 120,
          top: -120 - drift * 40,
          background:
            'radial-gradient(circle, rgba(130, 87, 245, 0.16) 0%, rgba(251, 250, 253, 0) 68%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 720,
          height: 720,
          borderRadius: '50%',
          right: 40 - drift * 80,
          bottom: -180,
          background:
            'radial-gradient(circle, rgba(158, 126, 255, 0.12) 0%, rgba(251, 250, 253, 0) 70%)',
          pointerEvents: 'none',
        }}
      />
      {children}
    </div>
  );
};

const LogoMark: React.FC<{ size: number }> = ({ size }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.24,
      backgroundColor: LIGHT_THEME.surface,
      border: `1px solid ${LIGHT_THEME.border}`,
      boxShadow:
        '0 24px 60px -18px rgba(109, 63, 224, 0.28), 0 8px 20px -8px rgba(27, 22, 38, 0.08)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: size * 0.14,
    }}
  >
    <Img
      src={staticFile('logo.png')}
      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
    />
  </div>
);

const NoteCard: React.FC<{
  title: string;
  body: string;
  tags: readonly string[];
  words: string;
  delay: number;
}> = ({ title, body, tags, words, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: frame - delay,
    fps,
    config: { damping: 32, stiffness: 120, mass: 1 },
  });
  const opacity = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        width: 620,
        backgroundColor: LIGHT_THEME.surface,
        border: `1px solid ${LIGHT_THEME.border}`,
        borderRadius: 16,
        padding: '22px 24px 18px',
        boxShadow: '0 16px 40px -24px rgba(27, 22, 38, 0.18)',
        opacity,
        transform: `translateY(${(1 - progress) * 36}px)`,
      }}
    >
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: LIGHT_THEME.brand[50],
            border: `1px solid ${LIGHT_THEME.brand[200]}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: 2,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M3 1.5h5.2L11.5 4.8V12a.5.5 0 0 1-.5.5H3a.5.5 0 0 1-.5-.5V2A.5.5 0 0 1 3 1.5Z"
              stroke={LIGHT_THEME.brand[600]}
              strokeWidth="1.2"
            />
            <path
              d="M8 1.6V4.6H11"
              stroke={LIGHT_THEME.brand[600]}
              strokeWidth="1.2"
            />
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontFamily: FONTS.sans,
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: '-0.02em',
              color: LIGHT_THEME.text,
            }}
          >
            {title}
          </div>
          <div
            style={{
              marginTop: 6,
              fontFamily: FONTS.sans,
              fontSize: 16,
              lineHeight: 1.45,
              color: LIGHT_THEME.muted,
            }}
          >
            {body}
          </div>
          <div
            style={{
              marginTop: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              {tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontFamily: FONTS.sans,
                    fontSize: 13,
                    fontWeight: 500,
                    color: LIGHT_THEME.textSecondary,
                    backgroundColor: LIGHT_THEME.elevated,
                    borderRadius: 999,
                    padding: '4px 10px',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: 13,
                color: LIGHT_THEME.textSubtle,
              }}
            >
              Edited just now · {words}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const StudioFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const hookOpacity = clampFade(frame, 0, 12, 156, 196);
  const brandOpacity = clampFade(frame, 168, 208, 360, 408);
  const vaultOpacity = clampFade(frame, 378, 428, 748, 798);
  const pageOpacity = clampFade(frame, 768, 818, 1048, 1096);
  const endOpacity = interpolate(frame, [1064, 1112], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const lineOne = reveal(frame, 10, 34);
  const lineTwo = reveal(frame, 36, 34);
  const rule = interpolate(frame, [72, 118], [0, 112], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const logoSpring = spring({
    frame: frame - 176,
    fps,
    config: { damping: 28, stiffness: 110, mass: 1 },
  });
  const brandTitle = reveal(frame, 198, 30);
  const brandSub = reveal(frame, 224, 30);

  const vaultLocal = Math.max(0, frame - 390);
  const vaultDrift = interpolate(vaultLocal, [0, 390], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_CAMERA,
  });
  const vaultTitle = reveal(frame, 400, 32);
  const vaultSub = reveal(frame, 424, 28);

  const pageLocal = Math.max(0, frame - 780);
  const pageDrift = interpolate(pageLocal, [0, 300], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_CAMERA,
  });
  const sheet = reveal(frame, 790, 36);
  const pageTitle = reveal(frame, 820, 28);
  const pageLineOne = reveal(frame, 858, 28);
  const pageLineTwo = reveal(frame, 900, 28);
  const pageCaption = reveal(frame, 948, 26);

  const endLogo = spring({
    frame: frame - 1076,
    fps,
    config: { damping: 28, stiffness: 110, mass: 1 },
  });
  const endTitle = reveal(frame, 1096, 28);
  const endButton = reveal(frame, 1120, 26);
  const endUrl = reveal(frame, 1144, 24);

  return (
    <Paper>
      <Stage opacity={hookOpacity}>
        <div style={{ textAlign: 'center' }}>
          <ClipLine progress={lineOne}>
            <div style={headline(104, LIGHT_THEME.text)}>A quiet place</div>
          </ClipLine>
          <ClipLine progress={lineTwo}>
            <div style={{ ...headline(104, LIGHT_THEME.brand[500]), marginTop: 4 }}>
              to write.
            </div>
          </ClipLine>
          <div
            style={{
              width: rule,
              height: 3,
              borderRadius: 999,
              backgroundColor: LIGHT_THEME.brand[500],
              margin: '36px auto 0',
            }}
          />
        </div>
      </Stage>

      <Stage opacity={brandOpacity}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              opacity: logoSpring,
              transform: `scale(${interpolate(logoSpring, [0, 1], [0.92, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })})`,
            }}
          >
            <LogoMark size={128} />
          </div>
          <ClipLine progress={brandTitle}>
            <div style={{ ...headline(76, LIGHT_THEME.text), marginTop: 28 }}>
              WriterMD
            </div>
          </ClipLine>
          <ClipLine progress={brandSub}>
            <div
              style={{
                marginTop: 16,
                fontFamily: FONTS.sans,
                fontSize: 28,
                fontWeight: 400,
                letterSpacing: '-0.02em',
                color: LIGHT_THEME.muted,
              }}
            >
              For the pages you want to keep.
            </div>
          </ClipLine>
        </div>
      </Stage>

      <Stage opacity={vaultOpacity}>
        <div
          style={{
            width: 1560,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            transform: `translateY(${16 - vaultDrift * 24}px) scale(${1 + vaultDrift * 0.04})`,
          }}
        >
          <div style={{ width: 560 }}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 15,
                fontWeight: 600,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: LIGHT_THEME.brand[600],
                marginBottom: 18,
                opacity: vaultTitle,
              }}
            >
              Documents
            </div>
            <ClipLine progress={vaultTitle}>
              <div style={headline(92, LIGHT_THEME.text)}>Your pages.</div>
            </ClipLine>
            <ClipLine progress={vaultSub}>
              <div
                style={{
                  marginTop: 18,
                  maxWidth: 420,
                  fontFamily: FONTS.sans,
                  fontSize: 24,
                  lineHeight: 1.4,
                  color: LIGHT_THEME.muted,
                }}
              >
                A letter, a chapter, a note from the garden.
              </div>
            </ClipLine>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {NOTES.map((note, index) => (
              <NoteCard
                key={note.title}
                {...note}
                delay={430 + index * 16}
              />
            ))}
          </div>
        </div>
      </Stage>

      <Stage opacity={pageOpacity}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            transform: `translateY(${18 - pageDrift * 16}px) scale(${0.985 + pageDrift * 0.03})`,
          }}
        >
          <div
            style={{
              opacity: pageCaption,
              transform: `translateY(${(1 - pageCaption) * 12}px)`,
              marginBottom: 28,
              fontFamily: FONTS.sans,
              fontSize: 16,
              fontWeight: 500,
              color: LIGHT_THEME.brand[600],
              backgroundColor: LIGHT_THEME.brand[50],
              border: `1px solid ${LIGHT_THEME.brand[200]}`,
              borderRadius: 999,
              padding: '8px 16px',
            }}
          >
            See it take shape.
          </div>
          <div
            style={{
              width: 860,
              minHeight: 460,
              backgroundColor: LIGHT_THEME.surface,
              border: `1px solid ${LIGHT_THEME.border}`,
              borderRadius: 20,
              boxShadow:
                '0 30px 80px -28px rgba(27, 22, 38, 0.16), 0 8px 24px -12px rgba(109, 63, 224, 0.12)',
              padding: '72px 84px',
              opacity: sheet,
              transform: `translateY(${(1 - sheet) * 28}px)`,
            }}
          >
            <ClipLine progress={pageTitle}>
              <div style={headline(64, LIGHT_THEME.text)}>Sunday</div>
            </ClipLine>
            <div
              style={{
                width: interpolate(pageTitle, [0, 1], [0, 72]),
                height: 3,
                borderRadius: 999,
                backgroundColor: LIGHT_THEME.brand[500],
                margin: '22px 0 32px',
              }}
            />
            <ClipLine progress={pageLineOne}>
              <div style={pageBody}>{PAGE_LINES[0]}</div>
            </ClipLine>
            <div style={{ height: 14 }} />
            <ClipLine progress={pageLineTwo}>
              <div style={pageBody}>{PAGE_LINES[1]}</div>
            </ClipLine>
          </div>
        </div>
      </Stage>

      <Stage opacity={endOpacity}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              opacity: endLogo,
              transform: `scale(${interpolate(endLogo, [0, 1], [0.94, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            })})`,
            }}
          >
            <LogoMark size={104} />
          </div>
          <ClipLine progress={endTitle}>
            <div style={{ ...headline(64, LIGHT_THEME.text), marginTop: 24 }}>
              WriterMD
            </div>
          </ClipLine>
          <div
            style={{
              marginTop: 28,
              opacity: endButton,
              transform: `translateY(${(1 - endButton) * 16}px)`,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 18,
                fontWeight: 600,
                color: '#FFFFFF',
                backgroundColor: LIGHT_THEME.brand[600],
                borderRadius: 8,
                padding: '14px 28px',
                boxShadow: '0 12px 28px -10px rgba(109, 63, 224, 0.55)',
              }}
            >
              Open Studio
            </div>
          </div>
          <div
            style={{
              marginTop: 18,
              opacity: endUrl,
              fontFamily: FONTS.sans,
              fontSize: 18,
              color: LIGHT_THEME.muted,
            }}
          >
            writermd.vercel.app
          </div>
        </div>
      </Stage>
    </Paper>
  );
};

const Stage: React.FC<{ opacity: number; children: React.ReactNode }> = ({
  opacity,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      opacity,
    }}
  >
    {children}
  </div>
);

function headline(size: number, color: string): React.CSSProperties {
  return {
    fontFamily: FONTS.sans,
    fontSize: size,
    fontWeight: 600,
    letterSpacing: '-0.045em',
    lineHeight: 1.02,
    color,
  };
}

const pageBody: React.CSSProperties = {
  fontFamily: FONTS.sans,
  fontSize: 32,
  fontWeight: 400,
  letterSpacing: '-0.02em',
  lineHeight: 1.35,
  color: LIGHT_THEME.textSecondary,
};
