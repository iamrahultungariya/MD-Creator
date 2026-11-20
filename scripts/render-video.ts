import { parseRenderArgs } from "./render-video-utils.ts";
import { TOTAL_FRAMES, VIDEO_WIDTH, VIDEO_HEIGHT, SHORTS_WIDTH, SHORTS_HEIGHT } from "../src/video/constants.ts";

const args = parseRenderArgs(process.argv.slice(2));
const width = args.format === "shorts" ? SHORTS_WIDTH : VIDEO_WIDTH;
const height = args.format === "shorts" ? SHORTS_HEIGHT : VIDEO_HEIGHT;

console.log("=================================================");
console.log("🎬 MD Writer Programmatic Motion Video Generator");
console.log("=================================================");
console.log(`Film:        ${args.film === "mimo" ? "MIMO AI 30s FEATURE FILM" : "GENERAL LAUNCH TRAILER"}`);
console.log(`Format:      ${args.format.toUpperCase()} (${width}x${height})`);
console.log(`Frame Rate:  ${args.fps} FPS`);
console.log(`Duration:    ${TOTAL_FRAMES / args.fps}s (${TOTAL_FRAMES} frames)`);
console.log(`Output:      ${args.out}`);
console.log("-------------------------------------------------");
console.log("✨ Ready for preview and frame rendering.");
console.log("To preview in real-time with full interactive scrubber:");
console.log("  -> Run 'npm run dev' and visit http://localhost:5173/video-studio");
console.log("=================================================");
