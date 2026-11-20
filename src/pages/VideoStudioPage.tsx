import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { LaunchTrailer30s } from "../video/LaunchTrailer30s.tsx";
import { ShortsLaunchTrailer } from "../video/ShortsLaunchTrailer.tsx";
import { MimoTrailer30s } from "../video/mimo/MimoTrailer30s.tsx";
import { MimoShortsTrailer } from "../video/mimo/MimoShortsTrailer.tsx";
import {
  TOTAL_FRAMES,
  VIDEO_FPS,
  SCENE_TIMINGS,
  getActiveScene,
} from "../video/constants.ts";
import {
  MIMO_SCENE_TIMINGS,
  getActiveMimoScene,
  MIMO_TOTAL_FRAMES,
} from "../video/mimo/mimoVideoConstants.ts";
import { Sparkles, Film } from "lucide-react";

export const VideoStudioPage: React.FC = () => {
  const [film, setFilm] = useState<"mimo" | "general">("mimo");
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [format, setFormat] = useState<"landscape" | "shorts">("landscape");
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  const totalFrames = film === "mimo" ? MIMO_TOTAL_FRAMES : TOTAL_FRAMES;
  const currentSceneTimings = film === "mimo" ? MIMO_SCENE_TIMINGS : SCENE_TIMINGS;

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
            if (next >= totalFrames) {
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
  }, [isPlaying, totalFrames]);

  const active = film === "mimo" ? getActiveMimoScene(frame) : getActiveScene(frame);
  const totalSeconds = (totalFrames / VIDEO_FPS).toFixed(1);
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

          {/* Film Selector Toggle */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/5 border border-white/10">
            <button
              onClick={() => {
                setFilm("mimo");
                setFrame(0);
                setIsPlaying(false);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                film === "mimo"
                  ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/30"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Mimo AI Feature Film (30s)</span>
            </button>
            <button
              onClick={() => {
                setFilm("general");
                setFrame(0);
                setIsPlaying(false);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                film === "general"
                  ? "bg-white/15 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>General Launch Film</span>
            </button>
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
          {film === "mimo" ? (
            format === "landscape" ? (
              <MimoTrailer30s frame={frame} fps={VIDEO_FPS} width={960} height={540} />
            ) : (
              <MimoShortsTrailer frame={frame} fps={VIDEO_FPS} width={360} height={640} />
            )
          ) : (
            format === "landscape" ? (
              <LaunchTrailer30s frame={frame} fps={VIDEO_FPS} width={960} height={540} />
            ) : (
              <ShortsLaunchTrailer frame={frame} fps={VIDEO_FPS} width={360} height={640} />
            )
          )}
        </div>

        {/* Scene Indicator Capsule */}
        <div className="mt-4 flex items-center gap-3 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-slate-300">
          <span className="text-purple-400 font-bold">
            Beat {active.sceneIndex + 1}/{currentSceneTimings.length}:
          </span>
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
              Frame {frame} / {totalFrames}
            </span>
          </div>

          <div className="relative w-full flex items-center">
            <input
              type="range"
              min={0}
              max={totalFrames - 1}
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
            {currentSceneTimings.map((s, idx) => (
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
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all flex items-center gap-2"
          >
            {isPlaying ? "⏸ Pause" : "▶ Play Film"}
          </button>
          <button
            onClick={() => setFrame((f) => Math.min(totalFrames - 1, f + VIDEO_FPS))}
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
