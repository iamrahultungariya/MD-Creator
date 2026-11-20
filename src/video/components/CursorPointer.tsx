import React from "react";

export interface CursorPointerProps {
  x: number;
  y: number;
  isClicking?: boolean;
  clickRippleProgress?: number; // 0 to 1
  className?: string;
}

export const CursorPointer: React.FC<CursorPointerProps> = ({
  x,
  y,
  isClicking = false,
  clickRippleProgress = 0,
  className = "",
}) => {
  return (
    <div
      className={`pointer-events-none fixed z-50 transition-none ${className}`}
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${x}px, ${y}px, 0)`,
        willChange: "transform",
      }}
    >
      {/* Click Shockwave Ripple */}
      {clickRippleProgress > 0 && clickRippleProgress < 1 && (
        <div
          className="absolute rounded-full border border-purple-400 bg-purple-500/20 pointer-events-none"
          style={{
            left: 2,
            top: 2,
            width: 48,
            height: 48,
            transform: `translate(-50%, -50%) scale(${clickRippleProgress * 1.8})`,
            opacity: 1 - clickRippleProgress,
          }}
        />
      )}

      {/* Modern High-Precision SVG Cursor */}
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          transform: isClicking ? "scale(0.88)" : "scale(1.0)",
          transformOrigin: "top left",
          transition: "transform 80ms ease-out",
          filter: "drop-shadow(0 4px 12px rgba(0, 0, 0, 0.45))",
        }}
      >
        <path
          d="M3 3L10.5 21L13.5 13.5L21 10.5L3 3Z"
          fill="#0F172A"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
