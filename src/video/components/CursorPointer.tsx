import React from "react";

export interface CursorPointerProps {
  /** X coordinate as percentage (0-100) or pixels inside the canvas */
  x: number | string;
  /** Y coordinate as percentage (0-100) or pixels inside the canvas */
  y: number | string;
  isClicking?: boolean;
  clickRippleProgress?: number; // 0 to 1
  className?: string;
  color?: "dark" | "light";
}

/**
 * Pixel-Perfect Studio Cursor Pointer
 * Hotspot is anchored precisely at (0, 0) - the sharp arrow tip.
 * Positioned ABSOLUTE within the composition canvas so scaling/zooming never breaks cursor alignment.
 */
export const CursorPointer: React.FC<CursorPointerProps> = ({
  x,
  y,
  isClicking = false,
  clickRippleProgress = 0,
  className = "",
  color = "dark",
}) => {
  const leftStyle = typeof x === "number" ? `${x}px` : x;
  const topStyle = typeof y === "number" ? `${y}px` : y;

  return (
    <div
      className={`absolute z-50 pointer-events-none select-none ${className}`}
      style={{
        left: leftStyle,
        top: topStyle,
        willChange: "transform, left, top",
      }}
    >
      {/* Click Shockwave Ripple - Emanates exactly from the pointer tip (0, 0) */}
      {clickRippleProgress > 0 && clickRippleProgress < 1 && (
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            left: 0,
            top: 0,
            width: 56,
            height: 56,
            transform: `translate(-50%, -50%) scale(${0.2 + clickRippleProgress * 1.6})`,
            backgroundColor: "rgba(168, 85, 247, 0.25)",
            border: "1.5px solid rgba(168, 85, 247, 0.7)",
            opacity: Math.max(0, 1 - clickRippleProgress * 1.2),
            boxShadow: "0 0 16px rgba(168, 85, 247, 0.5)",
          }}
        />
      )}

      {/* High-Precision SVG Pointer with Natural Press Scale */}
      <div
        style={{
          transform: isClicking ? "scale(0.85) translate(1px, 1px)" : "scale(1.0)",
          transformOrigin: "0 0",
          transition: "transform 70ms cubic-bezier(0.16, 1, 0.3, 1)",
          filter: "drop-shadow(0 4px 10px rgba(0, 0, 0, 0.5))",
        }}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {color === "dark" ? (
            /* macOS Dark Arrow with Crisp White Border */
            <path
              d="M1 1L8.5 22.5L12 14L20.5 10.5L1 1Z"
              fill="#0F172A"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          ) : (
            /* Crisp White Arrow with Subtle Obsidian Border */
            <path
              d="M1 1L8.5 22.5L12 14L20.5 10.5L1 1Z"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </div>
    </div>
  );
};
