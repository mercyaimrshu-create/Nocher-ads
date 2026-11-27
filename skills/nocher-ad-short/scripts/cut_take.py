#!/usr/bin/env python3
"""Split one ElevenLabs take (all of a character's lines, separated by [long pause]) into one wav per line,
then level-match every line to the same speech loudness.

usage: python3 cut_take.py <take.mp3|wav> <out_prefix> [expected_lines] [--min-gap 0.6] [--rms -19]
  e.g. python3 cut_take.py voice/nocher.mp3 voice/n 3   ->  voice/n0.wav voice/n1.wav voice/n2.wav

Why this exists:
- Cut points come from silence detection (pauses >= --min-gap s), so a line's own short breaths stay inside it.
- Each line is cut with -ss/-to BEFORE -i (input seeking). With output seeking an afade=out:st=X uses the source
  timestamps and silently mutes the whole clip; that bug once shipped four silent lines.
- Every line is matched to the same speech RMS (frames above -45 dB), capped at -1 dBFS peak. ElevenLabs voices
  differ by ~5-6 dB (Jessica is quieter than Bilguun); unmatched lines sound "bad" even when the mix is fine.
- It refuses to write anything if the number of pieces differs from expected_lines, so a merged or split
  line never slides every later caption onto the wrong audio.
"""
import os, re, subprocess, sys, wave
import numpy as np

SR = 48000

def silences(path, gap):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", f"silencedetect=noise=-40dB:d={gap}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", out)]
    en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
    return list(zip(st, en + [None] * (len(st) - len(en))))

def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                capture_output=True, text=True).stdout)

def level(path, target_db):
    w = wave.open(path); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768; w.close()
    fr = a[: len(a) // 480 * 480].reshape(-1, 480); r = np.sqrt((fr ** 2).mean(1)); sp = fr[r > 10 ** (-45 / 20)]
    g = min(10 ** (target_db / 20) / max(1e-6, np.sqrt((sp ** 2).mean())), 0.89 / max(1e-6, np.abs(a).max()))
    a = a * g
    w = wave.open(path, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
    return 20 * np.log10(g), float(np.abs(a).max())

def main():
    args = sys.argv[1:]
    gap = float(args[args.index("--min-gap") + 1]) if "--min-gap" in args else 0.6
    rms = float(args[args.index("--rms") + 1]) if "--rms" in args else -19.0
    pos = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or not args[i - 1].startswith("--"))]
    src, prefix = pos[0], pos[1]
    want = int(pos[2]) if len(pos) > 2 else None
    total = duration(src)
    sil = [(s, e) for s, e in silences(src, gap) if s > 0.05 and e is not None and e < total - 0.05]   # inner pauses only
    bounds, t = [], 0.0
    for s, e in sil: bounds.append((t, s + 0.08)); t = e - 0.08
    bounds.append((t, total))
    bounds = [(max(0, a), b) for a, b in bounds if b - a > 0.15]
    print(f"{src}: {total:.2f}s, {len(bounds)} pieces:", ", ".join(f"{a:.2f}-{b:.2f}" for a, b in bounds))
    if want and len(bounds) != want:
        sys.exit(f"expected {want} lines, found {len(bounds)}: change --min-gap (now {gap}) or regenerate the take")
    for k, (a, b) in enumerate(bounds):
        out = f"{prefix}{k}.wav"; d = b - a
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", src, "-ac", "1", "-ar", str(SR),
                        "-af", f"afade=t=in:d=0.01,afade=t=out:st={max(0, d - 0.05):.3f}:d=0.05", out], check=True)
        g, pk = level(out, rms)
        print(f"  {out}: {d:.2f}s gain {g:+.1f} dB peak {pk:.2f}")
        if pk < 0.05: sys.exit(f"{out} is (near) silent: check the cut")

if __name__ == "__main__":
    main()
