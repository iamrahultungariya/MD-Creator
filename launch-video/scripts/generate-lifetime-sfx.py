"""
Frame-synced tactile SFX generator for WriterMDLifetimeReveal (54.0s @ 60fps).
Mirrors launch-video/src/lifetime-reveal/timeline.ts SFX_CUES exactly.
Clean, restrained studio foley (click, key, toggle, soft_pop, whoosh, approve, lock, paper).
"""

import math
import os
import random
import struct
import wave

SR = 48000
FPS = 60
TOTAL_FRAMES = 3240
TOTAL_SAMPLES = int((TOTAL_FRAMES / FPS) * SR)

SFX_CUES = [
    # Intro
    (24, "soft_pop", 0.42),

    # Hero
    (186, "whoosh", 0.30),
    (204, "soft_pop", 0.25),
    (432, "click", 0.84),

    # Export Studio
    (492, "whoosh", 0.32),
    (690, "click", 0.78),
    (830, "click", 0.84),
    (930, "paper", 0.56),
    (968, "approve", 0.68),

    # Cloud Sync
    (1152, "whoosh", 0.30),
    (1380, "click", 0.82),
    (1396, "lock", 0.48),
    (1560, "approve", 0.72),

    # Live Web Publishing
    (1752, "whoosh", 0.30),
    (1885, "toggle", 0.72),
    (1922, "soft_pop", 0.32),
    (2020, "toggle", 0.70),
    (2052, "key", 0.44),
    (2059, "key", 0.40),
    (2066, "key", 0.46),
    (2073, "key", 0.42),
    (2080, "key", 0.38),
    (2087, "key", 0.44),
    (2150, "click", 0.82),
    (2188, "lock", 0.52),
    (2206, "approve", 0.66),

    # Version Snapshots & Diff History
    (2352, "whoosh", 0.30),
    (2495, "click", 0.78),
    (2520, "soft_pop", 0.34),
    (2685, "click", 0.84),
    (2712, "approve", 0.74),

    # Close
    (2896, "whoosh", 0.30),
    (2970, "soft_pop", 0.24),
    (3040, "approve", 0.46),
]


def make_click(rng: random.Random) -> list[float]:
    n = int(0.032 * SR)
    out = []
    for i in range(n):
        t = i / SR
        env_hi = math.exp(-t * 360.0)
        env_lo = math.exp(-t * 140.0)
        noise = (rng.random() * 2 - 1) * env_hi * 0.45
        body = math.sin(2 * math.pi * 1650 * t) * env_lo * 0.35
        thump = math.sin(2 * math.pi * 240 * t) * math.exp(-t * 190.0) * 0.28
        out.append((noise + body + thump) * 0.65)
    return out


def make_key(rng: random.Random) -> list[float]:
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
    n = int(0.28 * SR)
    out = []
    lp = 0.0
    for i in range(n):
        u = i / n
        env = math.sin(math.pi * u) ** 1.8
        raw = rng.random() * 2 - 1
        alpha = 0.03 + 0.09 * math.sin(math.pi * u)
        lp += alpha * (raw - lp)
        out.append(lp * env * 0.34)
    return out


def make_paper(rng: random.Random) -> list[float]:
    """Crisp soft paper slide cue for PDF export (~170ms)."""
    n = int(0.17 * SR)
    out = []
    lp = 0.0
    hp_prev = 0.0
    for i in range(n):
        u = i / n
        env = (math.sin(math.pi * u) ** 1.3) * math.exp(-u * 1.4)
        raw = rng.random() * 2 - 1
        lp += 0.28 * (raw - lp)
        hp = lp - hp_prev
        hp_prev = lp * 0.92
        out.append(hp * env * 0.42)
    return out


def make_lock() -> list[float]:
    """Subtle crystalline precision lock chime (~180ms)."""
    n = int(0.19 * SR)
    out = [0.0] * n
    for start_s, freq, amp in [(0.0, 987.77, 0.14), (0.045, 1318.51, 0.16)]:  # B5 -> E6
        s0 = int(start_s * SR)
        for i in range(s0, n):
            t = (i - s0) / SR
            attack = min(1.0, t / 0.004)
            env = attack * math.exp(-t * 22.0)
            out[i] += math.sin(2 * math.pi * freq * t) * env * amp
    return out


def make_approve() -> list[float]:
    """Warm, clean two-note fifth chord (~280ms)."""
    n = int(0.28 * SR)
    out = [0.0] * n
    notes = [(0.0, 587.33, 0.22), (0.068, 880.0, 0.20)]  # D5 -> A5
    for start_s, freq, amp in notes:
        s0 = int(start_s * SR)
        for i in range(s0, n):
            t = (i - s0) / SR
            attack = min(1.0, t / 0.006)
            env = attack * math.exp(-t * 13.5)
            out[i] += (
                math.sin(2 * math.pi * freq * t) * 0.85
                + math.sin(2 * math.pi * freq * 2 * t) * 0.15
            ) * env * amp
    return out


def main():
    rng = random.Random(2026)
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
        elif kind == "paper":
            buf = make_paper(rng)
        elif kind == "lock":
            buf = make_lock()
        elif kind == "approve":
            buf = make_approve()
        else:
            continue

        for i, s in enumerate(buf):
            idx = start + i
            if 0 <= idx < TOTAL_SAMPLES:
                mix[idx] += s * gain

    peak = max((abs(x) for x in mix), default=1.0)
    scale = 0.88 / peak if peak > 0.88 else 1.0

    out_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "public",
        "audio",
        "lifetime-reveal-sfx.wav",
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

    print(f"Generated Lifetime SFX track: {out_path} ({TOTAL_SAMPLES / SR:.1f}s, peak={peak:.3f})")


if __name__ == "__main__":
    main()
