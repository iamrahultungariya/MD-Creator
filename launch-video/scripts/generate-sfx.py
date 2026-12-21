"""
Frame-synced tactile SFX generator for WriterMDFreeReveal (52.0s @ 60fps).
Synthesizes crisp, minimal, realistic UI foley (mouse click, mechanical key tap,
subtle pop, soft air transition, toggle switch, clean two-note approval chime).
Zero AI-slop synth pads or noisy background tracks.
"""

import math
import os
import random
import struct
import wave

SR = 48000
FPS = 60
TOTAL_FRAMES = 3120
TOTAL_SAMPLES = int((TOTAL_FRAMES / FPS) * SR)

# Mirrors launch-video/src/free-reveal/timeline.ts SFX_CUES exactly
SFX_CUES = [
    # Intro
    (24, "soft_pop", 0.42),

    # Hero transition
    (186, "whoosh", 0.28),
    (204, "soft_pop", 0.24),
    (382, "click", 0.85),

    # Mimo
    (432, "whoosh", 0.28),
    (650, "click", 0.80),
    (705, "soft_pop", 0.36),
    (830, "approve", 0.62),

    # Editor
    (970, "whoosh", 0.26),
    (1055, "key", 0.62),
    (1072, "soft_pop", 0.24),
    (1097, "key", 0.40),
    (1104, "key", 0.36),
    (1111, "key", 0.44),
    (1135, "click", 0.72),
    (1179, "key", 0.38),
    (1186, "key", 0.35),
    (1205, "click", 0.70),
    (1249, "key", 0.40),
    (1256, "key", 0.36),
    (1275, "click", 0.70),
    (1340, "soft_pop", 0.32),
    (1455, "toggle", 0.62),
    (1510, "soft_pop", 0.22),

    # Export
    (1690, "click", 0.82),
    (1700, "soft_pop", 0.30),
    (1865, "click", 0.84),
    (1882, "approve", 0.56),

    # MCP
    (2112, "whoosh", 0.28),
    (2210, "toggle", 0.70),
    (2305, "soft_pop", 0.44),
    (2515, "click", 0.82),
    (2535, "approve", 0.68),

    # Close
    (2718, "whoosh", 0.28),
    (2880, "soft_pop", 0.30),
]


def make_click(rng: random.Random) -> list[float]:
    """Crisp, damped tactile mouse click (~28ms)."""
    n = int(0.032 * SR)
    out = []
    for i in range(n):
        t = i / SR
        # Sharp transient + subtle wood/plastic body resonance
        env_hi = math.exp(-t * 360.0)
        env_lo = math.exp(-t * 140.0)
        noise = (rng.random() * 2 - 1) * env_hi * 0.45
        body = math.sin(2 * math.pi * 1650 * t) * env_lo * 0.35
        thump = math.sin(2 * math.pi * 240 * t) * math.exp(-t * 190.0) * 0.28
        out.append((noise + body + thump) * 0.65)
    return out


def make_key(rng: random.Random) -> list[float]:
    """Soft mechanical laptop key tap (~42ms)."""
    n = int(0.045 * SR)
    pitch = rng.uniform(520, 680)
    out = []
    for i in range(n):
        t = i / SR
        attack = min(1.0, t / 0.0018)
        env = attack * math.exp(-t * 115.0)
        snap = (rng.random() * 2 - 1) * math.exp(-t * 280.0) * 0.34
        tone = math.sin(2 * math.pi * pitch * t) * env * 0.26
        out.append((snap + tone) * 0.68)
    return out


def make_toggle(rng: random.Random) -> list[float]:
    """Clean dual-step switch toggle (~68ms)."""
    part1 = make_click(rng)
    part2 = [s * 0.62 for s in make_key(rng)]
    gap = int(0.022 * SR)
    out = [0.0] * max(len(part1), gap + len(part2))
    for i, s in enumerate(part1):
        out[i] += s
    for i, s in enumerate(part2):
        out[gap + i] += s
    return out


def make_soft_pop() -> list[float]:
    """Gentle rounded UI appear pop (~90ms)."""
    n = int(0.095 * SR)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        freq = 320.0 + 210.0 * (1.0 - math.exp(-t * 45.0))
        phase += 2 * math.pi * freq / SR
        env = math.sin(min(1.0, t / 0.008) * math.pi / 2) * math.exp(-t * 42.0)
        out.append(math.sin(phase) * env * 0.24)
    return out


def make_whoosh(rng: random.Random) -> list[float]:
    """Subtle low-passed air brush transition (~260ms)."""
    n = int(0.28 * SR)
    out = []
    lp = 0.0
    for i in range(n):
        u = i / n
        env = math.sin(math.pi * u) ** 1.8
        raw = rng.random() * 2 - 1
        # Moving low-pass cutoff gives airy calm sweep
        alpha = 0.03 + 0.09 * math.sin(math.pi * u)
        lp += alpha * (raw - lp)
        out.append(lp * env * 0.34)
    return out


def make_approve() -> list[float]:
    """Warm, minimal two-note confirmation chime (~240ms)."""
    n = int(0.26 * SR)
    out = [0.0] * n
    notes = [(0.0, 587.33, 0.22), (0.068, 880.0, 0.20)]  # D5 -> A5 (clean fifth)
    for start_s, freq, amp in notes:
        s0 = int(start_s * SR)
        for i in range(s0, n):
            t = (i - s0) / SR
            attack = min(1.0, t / 0.006)
            env = attack * math.exp(-t * 14.0)
            out[i] += (
                math.sin(2 * math.pi * freq * t) * 0.85
                + math.sin(2 * math.pi * freq * 2 * t) * 0.15
            ) * env * amp
    return out


def main():
    rng = random.Random(42)
    mix = [0.0] * TOTAL_SAMPLES

    for frame, kind, gain in SFX_CUES:
        start = int((frame / FPS) * SR)
        if kind == "click":
            buf = make_click(rng)
        elif kind == "key":
            buf = make_key(rng)
        elif kind == "toggle":
            buf = make_toggle(rng)
        elif kind == "soft_pop":
            buf = make_soft_pop()
        elif kind == "whoosh":
            buf = make_whoosh(rng)
        elif kind == "approve":
            buf = make_approve()
        else:
            continue

        for i, s in enumerate(buf):
            idx = start + i
            if 0 <= idx < TOTAL_SAMPLES:
                mix[idx] += s * gain

    # Soft peak limit so output never clips
    peak = max((abs(x) for x in mix), default=1.0)
    scale = 0.88 / peak if peak > 0.88 else 1.0

    out_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "public",
        "audio",
        "free-reveal-sfx.wav",
    )
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for x in mix:
            v = max(-1.0, min(1.0, x * scale))
            iv = int(v * 32767)
            frames.extend(struct.pack("<hh", iv, iv))
        wf.writeframes(bytes(frames))

    print(f"Generated frame-synced SFX track: {out_path} ({TOTAL_SAMPLES / SR:.1f}s, peak={peak:.3f})")


if __name__ == "__main__":
    main()
