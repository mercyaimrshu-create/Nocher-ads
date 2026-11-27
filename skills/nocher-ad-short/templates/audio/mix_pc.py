# Soundtrack for the Nocher "VIP өрөө" (PC room) ad, adapted from mix_court.py. Scene A: light groove + card ding.
# Scene B (VIP room): no groove, low PC hum + a small room on the voices; the 1.0 s pause before "Би апп." is silent.
# (older header:)
# Scene A (phone): light groove under the dialogue, ducked. HARD CUT to scene B (empty court): no music at all,
# hall room tone, every court voice gets a big-hall echo, the lone ball bounces with the same law as the picture
# (shots.ts ballHeight). Bubble pops, card ding, end-card chime.
# (older header:)
# Light groove ducked under the dialogue; it stops (tape-stop) as the exact 1.0 s pause begins, stays out through
# "Чи биш..." and the frozen beat, and returns softly on "Чи цэцэг л авахад...". Card pop + flip SFX.
# (original header:) Soundtrack for the Nocher "3 цаг" ad: original synthesized lo-fi groove + CC0 SFX (noocher-salon-ad/public/sfx,
# see SFX_CREDITS_source.txt), timed from src/videos/nocher/timeline.json. Music stops with a tape-stop on the
# deadpan "Дотор нь хүнсний жагсаалт бий.", a low tension pad + riser carry the confession, the groove comes back
# brighter (with a bell melody) on the reveal, and rings out on the end card. Music is ducked under the voice.
# Writes public/nocher/mix.wav (48 kHz stereo, exact length).  Run: python3.14 mix.py
import json, os, wave
import numpy as np

SR = 48000; FPS = 30
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.environ.get("NOCHER_ROOT", os.getcwd())
TL = json.load(open(f"{ROOT}/src/videos/nocher_pc/timeline.json"))
TOTAL = TL["total"]; N = int(TOTAL / FPS * SR)
L = TL["lines"]
fs = lambda f: int(f / FPS * SR)

def rd(p):
    w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if w.getnchannels() == 2: a = a.reshape(-1, 2)
    else: a = np.stack([a, a], 1)
    return a
def place(buf, x, at, g=1.0):
    at = max(0, at); n = min(len(x), len(buf) - at)
    if n > 0: buf[at:at + n] += x[:n] * g
rng = np.random.default_rng(7)
def lp(x, a):  # one-pole low-pass
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y

# ---------------- music ----------------
BPM = 92; beat = 60 / BPM; bar = 4 * beat
CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]  # Fmaj7 Em7 Dm7 Cmaj7
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def ep(m, dur, vel=1.0):  # soft electric-piano pluck
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    env = np.exp(-t * 2.2) * (1 - np.exp(-t * 300))
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 5) + 0.12 * np.sin(6 * np.pi * f * t) * np.exp(-t * 8)
    return x * env * vel
def bass(m, dur):
    t = np.arange(int(dur * SR)) / SR; f = hz(m - 12)
    return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 1.6) * (1 - np.exp(-t * 200))
def kick():
    t = np.arange(int(0.35 * SR)) / SR; f = 50 + 70 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
def hat():
    n = rng.standard_normal(int(0.05 * SR)); n = n - lp(n, 0.5)
    return n * np.exp(-np.arange(len(n)) / SR * 90) * 0.5
def snap():
    n = rng.standard_normal(int(0.12 * SR)); n = lp(n, 0.35) - lp(n, 0.08)
    return n * np.exp(-np.arange(len(n)) / SR * 35)
def bell(m, dur=1.2):
    t = np.arange(int(dur * SR)) / SR; f = hz(m)
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 3.5)

def groove(a, b, bright=False):
    out = np.zeros((N, 2), np.float32); K, H, S = kick(), hat(), snap()
    t0 = a / SR; nb = int((b - a) / SR / beat) + 1
    mel = [72, 76, 79, 77, 76, 74, 72, 71]
    for k in range(nb):
        at = a + int(k * beat * SR)
        if at >= b: break
        ch = CH[(k // 4) % 4]
        if k % 2 == 0:
            for i, m in enumerate(ch): place(out, np.stack([ep(m, 1.6, 0.16)] * 2, 1) * [[0.8 + 0.1 * i, 1.0 - 0.1 * i]], at)
        if k % 4 in (0, 2): place(out, np.stack([bass(ch[0], 1.0)] * 2, 1), at, 0.32)
        if k % 4 in (0, 2): place(out, np.stack([K] * 2, 1), at, 0.42)
        if k % 4 in (1, 3): place(out, np.stack([S] * 2, 1) * [[0.9, 1.0]], at, 0.16)
        for h in (0, 0.5): place(out, np.stack([H] * 2, 1) * [[1.0, 0.7]], at + int(h * beat * SR), 0.09)
        if bright and k % 2 == 0: place(out, np.stack([bell(mel[(k // 2) % 8])] * 2, 1), at, 0.07)
    del t0
    return out

mus = np.zeros((N, 2), np.float32)
STOP = fs(TL["scene_b"])                       # music ends hard on the cut to the court
REVEAL = fs(TL["reveal_f"])

A = groove(0, STOP)
A[STOP - int(0.008 * SR):STOP] *= np.linspace(1, 0, int(0.008 * SR))[:, None]
A[STOP:] = 0
mus += A
CARD = fs(TL["card"][0])
place(mus, np.stack([bell(77, 2.0)] * 2, 1), CARD, 0.08)   # one soft chime on the logo, no music in the second half

# ---------------- voice + ducking ----------------
# voices placed per clip; court lines (index >= 6) get a big-hall echo (exponential noise IR, 1.8 s, pre-delay 35 ms)
VD = f"{ROOT}/noocher-ad/pc/voice"
def clip_files(i):
    out = []
    for stem in L[i]["files"]:
        p = f"{VD}/{stem}.wav"
        out.append(p if os.path.exists(p) else f"{VD}/placeholder/{stem}.wav")
    return out
ir_n = int(1.8 * SR); tt = np.arange(ir_n) / SR
irL = rng.standard_normal(ir_n) * np.exp(-tt * 3.6); irR = rng.standard_normal(ir_n) * np.exp(-tt * 3.6)
pre = int(0.035 * SR); irL[:pre] = 0; irR[:pre] = 0
irL = lp(irL.astype(np.float32), 0.25); irR = lp(irR.astype(np.float32), 0.25)
irL /= np.sqrt(np.sum(irL ** 2)); irR /= np.sqrt(np.sum(irR ** 2))
def hall(x, wet=0.42):
    n = len(x) + ir_n
    F = lambda a: np.fft.rfft(a, 1 << (n - 1).bit_length())
    yl = np.fft.irfft(F(x) * F(irL))[:n]; yr = np.fft.irfft(F(x) * F(irR))[:n]
    dry = np.concatenate([x, np.zeros(ir_n)])
    return np.stack([dry + wet * yl, dry + wet * yr], 1).astype(np.float32)
voice = np.zeros((N, 2), np.float32)
for t0, dur, i in TL["voice_clips"]:
    parts = [rd(p)[:, 0] for p in clip_files(i)]
    x = np.zeros(max(len(p) for p in parts), np.float32)
    for p in parts: x[:len(p)] += p * (0.8 if len(parts) > 1 else 1.0)
    y = hall(x, wet=0.1) if i >= 5 else np.stack([x, x], 1)   # VIP room: a little room
    place(voice, y, int(round(t0 * SR)))
venv = np.abs(voice[:, 0]); win = int(0.05 * SR)
venv = np.convolve(venv, np.ones(win) / win, "same")
act = (venv > 0.01).astype(np.float32)
act = np.convolve(act, np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = 1 - 0.55 * np.clip(act * 1.5, 0, 1)
mus *= duck[:, None]

# ---------------- SFX ----------------
S = lambda n: rd(f"{HERE}/src/{n}.wav")
sfx = np.zeros((N, 2), np.float32)
cues = [
    ("fs-447910-plop", L[1]["a"] - 2, 0.35),
    ("fs-571513-soft-notifications-bell-ding-d", TL["card_in"], 0.5),
    ("fs-683101-quick-woosh", L[4]["a"] - 3, 0.3),
    ("fs-683096-woosh", TL["pull"][0], 0.3), ("fs-349504-triangle-open-04", TL["card"][0] + 3, 0.3),
]
for name, f, g in cues: place(sfx, S(name), fs(f), g)
# scene B: low PC fan hum, silent in the 1.0 s pause too (only hum)
SB = fs(TL["scene_b"]); PULL0 = fs(TL["pull"][0]); n = PULL0 - SB; tt = np.arange(n) / SR
hum = (0.006 * np.sin(2 * np.pi * 120 * tt) + lp(rng.standard_normal(n).astype(np.float32), 0.05) * 0.01).astype(np.float32)
place(sfx, np.stack([hum, hum], 1), SB)
mix = voice * 1.0 + mus * 0.65 + sfx * 0.8
mix /= max(1e-6, np.abs(mix).max()) / 0.89
w = wave.open(f"{ROOT}/public/nocher/pc_mix_raw.wav", "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
open(f"{HERE}/cues_pc.md", "w").write("\n".join(f"- frame {f}: {n} (gain {g})" for n, f, g in cues) + f"\n- music: groove 0-{STOP/SR:.2f}s, hard stop on the cut to the VIP room, chime on the logo\n")
print("ok", N / SR, "s")
