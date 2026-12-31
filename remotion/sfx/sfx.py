"""Синтез звуковых эффектов для стиль-меню. Пишет wav (48 кГц, моно) и peaks.json."""
import json, sys, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
SR = 48000
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.standard_normal(int(d * SR))

def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "bandpass", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "highpass", fs=SR, output="sos"), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, "lowpass", fs=SR, output="sos"), x)
def sweep_bp(x, f0, f1, q=1.5, blocks=64):
    """Полосовой фильтр, частота плывёт f0→f1 (по блокам с перекрытием)."""
    n = len(x); out = np.zeros(n); B = n // blocks + 1; win = np.hanning(2 * B)
    for k in range(blocks + 1):
        a = max(0, k * B - B); b = min(n, k * B + B)
        if b <= a: continue
        fc = f0 * (f1 / f0) ** (k / blocks); seg = bp(x[a:b], fc / q, min(fc * q, SR / 2 - 100))
        w = win[(a - (k * B - B)):(a - (k * B - B)) + (b - a)]; out[a:b] += seg * w
    return out
def osc(freq, d, kind="sin"):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (int(d * SR),)) if np.ndim(freq) == 0 else freq
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sin": return np.sin(ph)
    if kind == "tri": return 2 / np.pi * np.arcsin(np.sin(ph))
    if kind == "sq": return np.tanh(4 * np.sin(ph))
def env_ad(d, a=0.005, dec=10.0):
    t = T(d); return np.minimum(1, t / a) * np.exp(-t * dec)
def verb(x, size=0.6, mix=0.25):
    ir = noise(size) * np.exp(-T(size) * (6 / size)); ir = lp(ir, 6000); ir /= np.sqrt((ir ** 2).sum())
    w = np.convolve(x, ir)[: len(x) + int(size * SR)]
    return np.concatenate([x, np.zeros(int(size * SR))])[: len(w)] * (1 - mix) + w * mix
def pad_to(x, d): n = int(d * SR); return np.pad(x, (0, max(0, n - len(x))))[:n]
def at(base, x, t): i = int(t * SR); e = min(len(base), i + len(x)); base[i:e] += x[: e - i]; return base
def fadeout(x, d=0.02): n = int(d * SR); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x
def bell(f, d, partials=((1, 1), (2.76, .5), (5.4, .25), (8.9, .12)), dec=4):
    t = T(d); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * dec * (1 + r / 3)) for r, a in partials)
def marimba(f, d=0.6):
    t = T(d); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)) * np.exp(-t * 7) * np.minimum(1, t / .002)

S = {}
# --- переходы ---
d = .55; x = sweep_bp(noise(d), 250, 2600, 1.6); S["whoosh"] = x * np.sin(np.linspace(0, np.pi, len(x))) ** 2
d = .28; x = sweep_bp(noise(d), 900, 6000, 1.4); S["swipe"] = x * np.sin(np.linspace(0, np.pi, len(x))) ** 3
d = 1.6; t = T(d); r = (t / d) ** 2
S["riser"] = sweep_bp(noise(d), 300, 5000, 1.3) * r * .9 + .35 * osc(220 * 2 ** (2.5 * t / d), d, "tri") * r
x = verb(np.concatenate([noise(.04) * np.linspace(1, 0, int(.04 * SR)), np.zeros(int(.3 * SR))]), 1.0, .9)
x = x[::-1]; S["reverse"] = fadeout(x[-int(1.1 * SR):] * np.linspace(0, 1, int(1.1 * SR)) ** 1.5, .01)
g = np.zeros(int(.42 * SR))
for k in range(9):
    s = rng.uniform(0, .38); dd = rng.uniform(.015, .05); f = rng.choice([180, 440, 880, 1760, 3000])
    at(g, (osc(f, dd, "sq") * .6 + noise(dd) * .4) * rng.uniform(.4, 1), s)
S["glitch"] = g
d = .7; t = T(d); f = 330 * (1 - t / d) ** 1.6 + 8
S["tapestop"] = (osc(f, d, "tri") + .5 * osc(f * 1.5, d, "tri") + .3 * osc(f * 2, d, "sin")) * np.minimum(1, (d - t) / .05) * .6

# --- появление ---
t = T(.09); S["pop"] = np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t * 30) + 180) / SR) * np.exp(-t * 45)
t = T(.1); S["bubble"] = np.sin(2 * np.pi * np.cumsum(350 + 1400 * (t / .1) ** 1.5) / SR) * np.sin(np.pi * t / .1) ** 1.5
t = T(.035); S["click"] = (hp(noise(.035), 2000) * .5 + np.sin(2 * np.pi * 3200 * t)) * np.exp(-t * 220)
tw = np.zeros(int(1.35 * SR)); s = .02
for k in range(11):
    dd = .05; key = bp(noise(dd), 1200, 5000) * env_ad(dd, .0005, 120) + .8 * np.sin(2 * np.pi * 140 * T(dd)) * env_ad(dd, .001, 70)
    at(tw, key * rng.uniform(.7, 1), s); s += rng.uniform(.07, .13)
S["typewriter"] = tw
S["ding"] = verb(bell(2100, 1.2, dec=2.5), .8, .2)
d = .38; x = hp(noise(d), 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * 38 * T(d)) ** 2)
S["paper"] = x * np.sin(np.linspace(0, np.pi, len(x))) ** 2
sh = np.zeros(int(.22 * SR))
for s, a in ((0, 1), (.075, .7)):
    dd = .04; at(sh, (bp(noise(dd), 800, 7000) * env_ad(dd, .0005, 90) + .6 * np.sin(2 * np.pi * 220 * T(dd)) * env_ad(dd, .001, 80)) * a, s)
S["shutter"] = sh

# --- акценты ---
sp = np.zeros(int(1.0 * SR))
for k in range(14):
    f = rng.uniform(2200, 6500); at(sp, np.sin(2 * np.pi * f * T(.35)) * env_ad(.35, .002, 14) * rng.uniform(.3, .8), k * .055 + rng.uniform(0, .03))
S["sparkle"] = verb(sp, .7, .35)
ch = np.zeros(int(1.1 * SR))
for k, f in enumerate((1046.5, 1318.5, 1568)): at(ch, marimba(f, .7), k * .09)
S["chime"] = verb(ch, .5, .2)
d = 1.3; t = T(d); f = 45 + 110 * np.exp(-t * 18)
S["impact"] = verb(np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 3.2) + lp(noise(d), 900) * np.exp(-t * 25) * .8, 1.0, .25)
d = 1.1; t = T(d); f = 160 * (35 / 160) ** (t / d)
S["subdrop"] = np.tanh(4 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .2)
co = np.zeros(int(.6 * SR)); at(co, marimba(659.3, .5), 0); at(co, marimba(987.8, .5), .11); S["correct"] = co
wr = np.zeros(int(.6 * SR))
for s in (0, .22): at(wr, (osc(110, .18, "sq") + osc(113, .18, "sq")) * .4 * np.minimum(1, (.18 - T(.18)) / .02), s)
S["wrong"] = lp(wr, 2500)
tk = np.zeros(int(2.0 * SR))
for k in range(8): at(tk, bp(noise(.03), 1800 if k % 2 == 0 else 1300, 6000) * env_ad(.03, .0005, 160), k * .25)
S["ticktock"] = tk

# --- юмор ---
d = .45; t = T(d); m = .5 + .5 * np.sin(2 * np.pi * (3 + 6 * t / d) * t)
x = np.zeros(len(t)); B = 256
nz = noise(d)
for i in range(0, len(t), B):
    fc = 400 + 2600 * m[i]; x[i:i + B] = bp(nz[i:i + B + 0], fc / 1.5, fc * 1.5)[: len(x[i:i + B])]
S["scratch"] = lp(x, 6000) * np.minimum(1, (d - t) / .05) * 1.2
d = .7; t = T(d); f = 300 + 170 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3) + 180 * t
S["boing"] = np.tanh(2 * osc(f, d, "sin")) * np.exp(-t * 4) * np.minimum(1, t / .005)
hb = np.zeros(int(1.7 * SR))
for s in (0, .85):
    for o, a in ((0, 1), (.22, .7)): at(hb, np.tanh(3 * np.sin(2 * np.pi * 70 * T(.18))) * env_ad(.18, .004, 22) * a, s + o)
S["heartbeat"] = lp(hb, 700)

# --- интерфейс ---
nt = np.zeros(int(.8 * SR)); at(nt, marimba(880, .6), 0); at(nt, marimba(1318.5, .6), .13); S["notify"] = verb(nt, .4, .15)
se = sweep_bp(noise(.22), 600, 4000, 1.4) * np.sin(np.linspace(0, np.pi, int(.22 * SR))) ** 2 * .6
S["sent"] = at(pad_to(se, .45), marimba(1568, .25) * .6, .17)

out = {}
for k, x in S.items():
    x = np.asarray(x, dtype=float); x -= x.mean()
    fi, fo = int(.001 * SR), int(.008 * SR); x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo)
    x = x / (np.abs(x).max() + 1e-9) * 0.89                     # −1 дБ пик
    rms = np.sqrt((x ** 2).mean()); lim = 0.18                  # длинные громкие звуки — тише
    if rms > lim: x *= lim / rms
    sf.write(f"{OUT}/{k}.wav", x.astype(np.float32), SR)
    n = 36; b = np.array_split(np.abs(x), n); pk = np.array([c.max() for c in b]); pk = pk / (pk.max() + 1e-9)
    out[k] = {"d": round(len(x) / SR, 2), "pk": "".join(str(min(9, int(v * 9.99))) for v in pk)}
json.dump(out, open(f"{OUT}/peaks.json", "w"), ensure_ascii=False, indent=0)
print(len(S), "sounds")
