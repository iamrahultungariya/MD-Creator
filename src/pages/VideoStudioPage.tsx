import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { LaunchTrailer30s } from "../video/LaunchTrailer30s.tsx";
import { ShortsLaunchTrailer } from "../video/ShortsLaunchTrailer.tsx";
import {
  TOTAL_FRAMES,
  VIDEO_FPS,
  SCENE_TIMINGS,
  getActiveScene,
} from "../video/constants.ts";

export const VideoStudioPage: React.FC = () => {
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [format, setFormat] = useState<"landscape" | "shorts">("landscape");
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      lastTimeRef.current = null;
      return;
    }

    const animate = (time: number) => {
      if (lastTimeRef.current != null) {
        const delta = (time - lastTimeRef.current) / 1000;
        const framesPassed = delta * VIDEO_FPS;
        if (framesPassed >= 1) {
          setFrame((prev) => {
            const next = prev + Math.floor(framesPassed);
            if (next >= TOTAL_FRAMES) {
              setIsPlaying(false);
              return 0;
            }
            return next;
          });
          lastTimeRef.current = time;
        }
      } else {
        lastTimeRef.current = time;
      }
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isPlaying]);

  const active = getActiveScene(frame);
  const totalSeconds = (TOTAL_FRAMES / VIDEO_FPS).toFixed(1);
  const currentSeconds = (frame / VIDEO_FPS).toFixed(2);

  return (
    <div className="min-h-screen bg-[#07080B] text-slate-100 flex flex-col font-sans select-none">
      {/* Top Navbar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0C0E14]/80 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm font-medium"
          >
            ← Back to App
          </Link>
          <div className="h-4 w-px bg-white/10" />
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shadow-[0_0_8px_#A855F7]" />
            <h1 className="font-bold text-base tracking-tight text-white">
              MD Writer Programmatic Motion Studio
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
              v2.3.0
            </span>
          </div>
        </div>

        {/* Format Selector */}
        <div className="flex items-center gap-2 p-1 rounded-xl bg-white/5 border border-white/10">
          <button
            onClick={() => setFormat("landscape")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              format === "landscape"
                ? "bg-purple-600 text-white shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            16:9 Landscape (1080p)
          </button>
          <button
            onClick={() => setFormat("shorts")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              format === "shorts"
                ? "bg-purple-600 text-white shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            9:16 Shorts / Reels
          </button>
        </div>
      </header>

      {/* Main Preview Viewport */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 overflow-hidden">
        <div
          className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black"
          style={{
            width: format === "landscape" ? "960px" : "360px",
            height: format === "landscape" ? "540px" : "640px",
            boxShadow: "0 25px 70px -15px rgba(0, 0, 0, 0.9), 0 0 50px rgba(124, 58, 237, 0.2)",
          }}
        >
          {format === "landscape" ? (
            <LaunchTrailer30s frame={frame} fps={VIDEO_FPS} width={960} height={540} />
          ) : (
            <ShortsLaunchTrailer frame={frame} fps={VIDEO_FPS} width={360} height={640} />
          )}
        </div>

        {/* Scene Indicator Capsule */}
        <div className="mt-4 flex items-center gap-3 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-slate-300">
          <span className="text-purple-400 font-bold">Scene {active.sceneIndex + 1}/8:</span>
          <span>{active.config.name}</span>
          <span className="text-slate-500">•</span>
          <span>{(active.progress * 100).toFixed(0)}%</span>
        </div>
      </main>

      {/* Bottom Timeline Controls */}
      <footer className="border-t border-white/10 bg-[#0C0E14] p-6 flex flex-col gap-4">
        {/* Scrubber with Scene Markers */}
        <div className="flex flex-col gap-1.5 max-w-5xl mx-auto w-full">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>
              {currentSeconds}s / {totalSeconds}s
            </span>
            <span className="text-purple-300 font-semibold">
              Frame {frame} / {TOTAL_FRAMES}
            </span>
          </div>

          <div className="relative w-full flex items-center">
            <input
              type="range"
              min={0}
              max={TOTAL_FRAMES - 1}
              value={frame}
              onChange={(e) => {
                setFrame(Number(e.target.value));
                if (isPlaying) setIsPlaying(false);
              }}
              className="w-full h-2 rounded-lg bg-slate-800 accent-purple-500 cursor-pointer"
            />
          </div>

          {/* Scene jumps */}
          <div className="flex justify-between text-[10px] font-mono text-slate-500 px-1 mt-1">
            {SCENE_TIMINGS.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => {
                  setFrame(s.startFrame);
                  setIsPlaying(false);
                }}
                className={`hover:text-purple-400 transition-colors ${
                  active.sceneIndex === idx ? "text-purple-400 font-bold" : ""
                }`}
              >
                {idx + 1}. {s.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Transport Buttons */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => setFrame(0)}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
            title="Rewind to start"
          >
            ⏮
          </button>
          <button
            onClick={() => setFrame((f) => Math.max(0, f - VIDEO_FPS))}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
            title="Back 1 second"
          >
            ⏪
          </button>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
          >
            {isPlaying ? "⏸ Pause" : "▶ Play Trailer"}
          </button>
          <button
            onClick={() => setFrame((f) => Math.min(TOTAL_FRAMES - 1, f + VIDEO_FPS))}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
            title="Forward 1 second"
          >
            ⏩
          </button>
        </div>
      </footer>
    </div>
  );
};
