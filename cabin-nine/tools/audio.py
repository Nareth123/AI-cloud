"""Synthesises the whole soundtrack from cues.json. No samples used."""
import json, numpy as np, wave, sys
C = json.load(open('src/cues.json')); K = C['shots']; SR = 48000; D = C['duration']; N = SR * D
R = np.random.default_rng(1974); dry = np.zeros((N, 2)); wet = np.zeros((N, 2))
T = lambda d: np.arange(int(d * SR)) / SR
def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(F * (1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)) * (1 / (1 + (f / hi) ** 4)), len(x))
noise = lambda d, lo, hi: (lambda x: x / (np.std(x) + 1e-9))(band(R.standard_normal(int(d * SR)), lo, hi))
def put(x, t, g=1, pan=0, send=.3):
    i = int(t * SR); x = x[:max(0, N - i)]; s = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * g * 1.414
    dry[i:i + len(x)] += s; wet[i:i + len(x)] += s * send
def env(d, a, r): t = T(d); return np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1)
def curve(pts): return np.interp(np.arange(N) / SR, [p[0] for p in pts], [p[1] for p in pts])
t = np.arange(N) / SR
# night air: slow gusts through pines, muffled at the desk and indoors
gust = np.interp(t, np.arange(0, D + 2, 2), R.uniform(.45, 1, D // 2 + 1))
put(noise(D, 180, 1100) * gust * curve([(0, .8), (13.98, .8), (14, .15), (20.98, .15), (21, .9), (39, .9), (41, .3), (52, .3), (52.8, .55), (57, .4), (60.4, 0), (62.4, 0), (63.4, .15), (69.7, .15), (69.75, 0)]), 0, .034, 0, .2)
# crickets, which stop dead when the second lantern dies
for i, (f, p, rate) in enumerate([(4150, -.8, 2.1), (4420, .7, 1.7), (3890, .2, 2.6), (4680, -.3, 1.3)]):
    ph = (t * rate + i * .37) % 1; chirp = (ph < .42) * np.sin(np.pi * np.clip(ph / .42, 0, 1)) * (.5 + .5 * np.sin(2 * np.pi * 31 * t))
    put(np.sin(2 * np.pi * f * t) * chirp * curve([(0, 1), (13.98, 1), (14, .1), (20.98, .1), (21, 1), (26.18, 1), (26.22, 0)]), 0, .016, p, .25)
put(sum(np.sin(2 * np.pi * f * t) / k for k, f in [(1, 60), (2, 120), (3, 180)]) * curve([(14, 0), (14.02, 1), (20.98, 1), (21, 0), (62.4, 0), (63.4, 1), (69.7, 1), (69.75, 0)]), 0, .007, 0, 0)
# drone: slow detuned lows that climb until the television
for i, (f, p) in enumerate([(41.2, -.5), (43.6, .5), (61.7, 0), (87.3, -.3), (92.5, .4)]):
    lfo = .7 + .3 * np.sin(2 * np.pi * (.07 + i * .023) * t + i)
    put(np.sin(2 * np.pi * f * t + 1.5 * np.sin(2 * np.pi * .11 * t + i)) * lfo * curve([(0, 0), (4, .5), (12, .45), (21, .5), (31, .9), (39, 1.2), (43, 1), (51.8, 2), (52.1, 0), (60, 0), (62.4, 0), (66, .6), (69.6, 1.3), (69.75, 0)]), 0, .045, p, .3)
# high bowed cluster under the television
for i, f in enumerate([1244, 1318, 1397, 1480]):
    v = np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * (4.7 + i * .3) * t)) * (.7 + .3 * noise(D, 1, 6) * .5)
    put(v * curve([(33, 0), (39.4, .5), (41, .15), (46, .4), (51.8, 1.3), (51.95, 0)]), 0, .0085, i / 2 - .75, .6)
def bell(d):
    x = T(d); hits = np.zeros(len(x)); per = SR / 21
    for k in range(int(d * 21)): hits[int(k * per)] = 1
    ir = T(.5); r = sum(a * np.sin(2 * np.pi * f * ir) * np.exp(-ir * q) for f, a, q in [(1108, 1, 9), (1397, .8, 10), (2830, .45, 16), (3550, .35, 18), (5210, .2, 26)])
    y = np.convolve(hits, r)[:len(x) + SR // 3]; return y / np.abs(y).max()
for i, (a, d) in enumerate(C['rings']): put(bell(d), a, .2, -.35, .25)
def step(soft=1):
    x = T(.32); crackle = noise(.32, 1200, 7500) * (R.random(len(x)) > .8) * np.exp(-((x - .09) / .08) ** 2)
    return noise(.32, 60, 240) * np.exp(-x * 26) * .7 + crackle * .55 * soft
k = 0
while K['walk'] + k / C['stepHz'] < 31.8: put(step(), K['walk'] + .1 + k / C['stepHz'], .085, .12 * (-1) ** k, .35); k += 1
for a in (32.4, 33.1): put(step(), a, .07, 0, .35)
def thunk(d=1.2, f=70):
    x = T(d); return np.sin(2 * np.pi * f * x * (1 - .15 * x)) * np.exp(-x * 7) + noise(d, 300, 3000) * np.exp(-x * 60) * .35
for i, a in enumerate(C['lampsOut']): put(thunk(), a, .26 + .03 * i, 0, .7); put(noise(.35, 2500, 9000) * (R.random(int(.35 * SR)) > .985), a - .35, .12, 0, .4)
for a in (11.2, 11.65, 25.05): put(noise(.25, 2500, 9000) * (R.random(int(.25 * SR)) > .985), a, .09, 0, .4)
# the figure between the cabins
x = T(1.6); put(sum(np.sin(2 * np.pi * f * x) for f in (311, 330, 466, 494)) * np.exp(-x * 1.5) * np.clip(x / .02, 0, 1), 25.05, .05, -.5, .8)
# handle, creak (stick-slip pulses through wooden resonances)
for a in (C['handle'], C['handle'] + .55, C['handle'] + .8): put(noise(.12, 1200, 5200) * np.exp(-T(.12) * 45), a, .06, .1, .4)
def creak(d, f0, f1):
    x = T(d); f = f0 + (f1 - f0) * x / d + 9 * np.interp(x, np.linspace(0, d, 24), R.standard_normal(24)); ph = np.cumsum(f) / SR; p = np.diff(np.floor(ph), prepend=0)
    ir = T(.07); r = sum(a * np.sin(2 * np.pi * q * ir) * np.exp(-ir * z) for q, a, z in [(430, 1, 60), (910, .9, 75), (1630, .7, 90), (2480, .4, 120)])
    y = np.convolve(p, r)[:len(x)] * env(d, .1, .3); return y / np.abs(y).max()
a, b = C['doorOpen']; put(creak(.7, 38, 62), a, .13, -.1, .6); put(creak(b - a - 1.1, 26, 78), a + 1.1, .17, -.1, .6)
# television hiss, bursts, and one heavy footfall closer each time
hiss = noise(D, 1500, 9000); c = curve([(35.6, 0), (39.4, .5), (41, .55), (42.2, .12), (52.4, .16), (52.6, 0), (57.5, 0), (58.3, .5), (60.4, .7), (60.41, 0)])
for q in C['bursts']: c = np.maximum(c, np.interp(t, [q - .02, q, q + .22, q + .55], [0, .95, .95, 0]))
put(hiss * c, 0, .055, 0, .1); put(np.sin(2 * np.pi * 7867 * t) * (c > .02), 0, .0035, 0, 0)
for i, q in enumerate(C['bursts']): put(thunk(1.6, 46), q + .2, .22 + .1 * i, .3 - .1 * i, .8)
# breathing: right behind the clerk once the corridor proves empty
def breath(d, lo, hi): x = T(d); return noise(d, lo, hi) * np.sin(np.pi * x / d) ** 1.6 * (.75 + .25 * np.sin(2 * np.pi * 27 * x))
put(thunk(1, 64), C['lastLampOut'], .3, 0, .7)
for q, d, lo, hi, g in [(55.55, .8, 500, 2300, .03), (56.4, 1.0, 260, 1300, .055), (57.35, .8, 500, 2600, .06)]: put(breath(d, lo, hi), q, g, -.5, .05)
# scare: falling string cluster, sub hit and a voice-like shriek; cut dead at the black
d = K['black'] - C['scare']; x = T(d); s = np.zeros(len(x))
for f in [523, 554, 587, 622, 880, 932, 988, 1865, 1976]:
    ph = np.cumsum(f * (1 + .05 * x / d + .012 * np.sin(2 * np.pi * (6 + f % 3) * x))) / SR; s += (2 * (ph % 1) - 1)
s = band(s, 300, 6500); s /= np.abs(s).max(); swell = np.interp(x, [0, .01, .5, d], [0, 1, .6, 1]); put(s * swell, C['scare'], .42, 0, .35)
ph = np.cumsum(420 + 260 * np.clip(x / d, 0, 1) + 25 * noise(d, 8, 40)) / SR; v = band(2 * (ph % 1) - 1, 700, 3400); put(v / np.abs(v).max() * np.interp(x, [0, .5, .7, d], [0, 0, .8, 1]), C['scare'], .32, .1, .4)
put(np.sin(2 * np.pi * 38 * x + 6 * np.exp(-x * 9)) * np.exp(-x * 1.1), C['scare'], .5, 0, 0)
# reverb, then a hard cut on both blacks
ir = np.stack([band(R.standard_normal(int(2.4 * SR)), 120, 3800) for _ in 'LR'], 1) * np.exp(-T(2.4) * 2.7)[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); L = 1 << 22
rev = np.fft.irfft(np.fft.rfft(wet, L, 0) * np.fft.rfft(ir, L, 0), L, 0)[:N]; mix = dry + rev * .55
i = int(69.75 * SR); mix[i:] = 0; mix[:SR] *= np.linspace(0, 1, SR)[:, None]
i, j = int(60.4 * SR), int(61.6 * SR); mix[i:j] *= .12
mix = np.tanh(mix * 2.1) * .89
w = wave.open(sys.argv[1] if len(sys.argv) > 1 else 'soundtrack.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes()); w.close()
for a in range(0, D, 5): print(a, round(20 * np.log10(np.sqrt((mix[a * SR:(a + 5) * SR] ** 2).mean()) + 1e-9), 1), end=' dB | ')
