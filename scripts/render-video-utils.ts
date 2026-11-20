export interface RenderArgs {
  film: "mimo" | "general";
  format: "landscape" | "shorts";
  fps: number;
  out: string;
}

export function parseRenderArgs(argv: string[]): RenderArgs {
  let film: "mimo" | "general" = "mimo";
  let format: "landscape" | "shorts" = "landscape";
  let fps = 30;
  let out = "dist/mdwriter-launch-30s.mp4";

  for (const arg of argv) {
    if (arg.startsWith("--film=")) {
      const val = arg.split("=")[1].toLowerCase();
      if (val === "mimo" || val === "general") {
        film = val;
      }
    } else if (arg.startsWith("--format=")) {
      const val = arg.split("=")[1].toLowerCase();
      if (val === "shorts" || val === "landscape") {
        format = val;
      }
    } else if (arg.startsWith("--fps=")) {
      const parsed = parseInt(arg.split("=")[1], 10);
      if (!isNaN(parsed) && parsed > 0) {
        fps = parsed;
      }
    } else if (arg.startsWith("--out=")) {
      out = arg.split("=")[1];
    }
  }

  return { film, format, fps, out };
}
