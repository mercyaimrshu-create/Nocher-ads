# Soundtrack for the Nocher "3 цаг" ad: original synthesized lo-fi groove + CC0 SFX (noocher-salon-ad/public/sfx,
# see SFX_CREDITS_source.txt), timed from src/videos/nocher/timeline.json. Music stops with a tape-stop on the
# deadpan "Дотор нь хүнсний жагсаалт бий.", a low tension pad + riser carry the confession, the groove comes back
# brighter (with a bell melody) on the reveal, and rings out on the end card. Music is ducked under the voice.
# Writes public/nocher/mix.wav (48 kHz stereo, exact length).  Run: python3.14 mix.py
import json, os, wave
import numpy as np

SR = 48000; FPS = 30
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.environ.get("NOCHER_ROOT", os.getcwd())
TL = json.load(open(f"{ROOT}/src/videos/nocher/timeline.json"))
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
STOP = fs(L[12]["a"] + 4)                      # tape-stop on the deadpan line
REVEAL = fs(L[15]["a"] - 3)
A = groove(0, STOP)
# tape stop: last 0.45 s before STOP slowed to a halt
ts = int(0.45 * SR); seg = A[STOP - ts:STOP].copy()
speed = np.linspace(1, 0.05, ts); pos = np.cumsum(speed); pos = pos / pos[-1] * (ts - 1) * 0.55
tape = np.stack([np.interp(pos, np.arange(ts), seg[:, c]) for c in (0, 1)], 1) * np.linspace(1, 0, ts)[:, None]
A[STOP - ts:STOP] = 0; A[STOP:] = 0
mus += A; place(mus, tape, STOP - ts)
# tension pad under the confession (low Dm, slow swell) from the guilt line to the reveal
pa, pb = fs(L[13]["a"] - 10), REVEAL
t = np.arange(pb - pa) / SR
pad = sum(np.sin(2 * np.pi * hz(m) * t + 0.3 * np.sin(2 * np.pi * 0.2 * t)) for m in (38, 45, 50, 53)) / 4
pad *= np.minimum(1, t / 1.5) * np.minimum(1, (pb - pa - np.arange(pb - pa)) / (0.3 * SR))
place(mus, np.stack([pad, pad], 1), pa, 0.12)
# groove returns, brighter, through to the end card; final chord rings out
CARD = fs(TL["card"][0])
B = groove(REVEAL, CARD, bright=True); mus += B
for i, m in enumerate([53, 57, 60, 64, 72]): place(mus, np.stack([ep(m, 2.6, 0.2)] * 2, 1), CARD + int(i * 0.03 * SR))
place(mus, np.stack([bell(77, 2.0)] * 2, 1), CARD, 0.1)

# ---------------- voice + ducking ----------------
v = rd(f"{ROOT}/public/nocher/voice.wav")[:N]; voice = np.zeros((N, 2), np.float32); voice[:len(v)] = v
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
    ("phone-buzz", 0, 0.5), ("phone-buzz", 10, 0.4), ("fs-447910-plop", L[1]["a"] - 2, 0.5),
    ("phone-buzz", L[3]["a"] + 30, 0.35), ("phone-buzz", L[4]["a"] + 12, 0.35), ("phone-buzz", L[4]["a"] + 20, 0.3),
    ("fs-683101-quick-woosh", L[11]["a"] - 3, 0.5),
    ("fs-685256-riser-sound-effect-short-wav", L[15]["a"] - 3 - int(2.4 * FPS), 0.35),
    ("fs-571513-soft-notifications-bell-ding-d", L[15]["a"] - 3, 0.6),
    ("kenney-interface-drop-002", L[15]["a"] + 12, 0.35), ("kenney-interface-drop-002", L[15]["a"] + 20, 0.32),
    ("kenney-interface-drop-002", L[15]["a"] + 28, 0.3), ("kenney-interface-drop-002", L[15]["a"] + 36, 0.3),
    ("fs-683096-woosh", TL["pull"][0], 0.35), ("fs-349504-triangle-open-04", TL["card"][0] + 3, 0.35),
]
for name, f, g in cues: place(sfx, S(name), fs(f), g)

mix = voice * 1.0 + mus * 0.9 + sfx * 0.7
mix /= max(1e-6, np.abs(mix).max()) / 0.89
w = wave.open(f"{ROOT}/public/nocher/mix_raw.wav", "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
open(f"{HERE}/cues.md", "w").write("\n".join(f"- frame {f}: {n} (gain {g})" for n, f, g in cues) + f"\n- music: groove 0-{STOP/SR:.2f}s, tape-stop, pad, groove {REVEAL/SR:.2f}s-{CARD/SR:.2f}s, final chord\n")
print("ok", N / SR, "s")
