"""
Gökpençe yenilgi sesi (synthwave / sci-fi "sistem çöktü" stinger'ı), tamamen sentezle üretilir: lisans derdi yok.

Yapı (~3.4 sn):
  0.00  kısa dijital arıza (bit-crush'lı gürültü cızırtısı)
  0.06  aşağı inen minör arpej: E4 → C4 → A3 (detune'lu süper-testere, kapanan filtre)
  0.78  son akor: A minör (A2 bas + A3/C4/E4 pad) + alt sinüs
  1.30  "güç kesildi": tüm karışım bant-durması gibi bir oktav aşağı yavaşlar, filtre kapanır
  sonda yankı kuyruğu
Çıktı: apps/client/assets/audio/sound_effects/gokpence-synth-game-over.wav (bank.ts: 'gokpence-synth-game-over')
Kullanım: python tools/ses/yenilgi.py
"""
import os
import numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter

SR = 44100
DUR = 3.6
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)


def saw(freq, phase0=0.0):
    ph = (np.cumsum(np.broadcast_to(freq, (N,)) / SR) + phase0) % 1.0
    # PolyBLEP ile yumuşatılmış testere (aliasing azaltır)
    dt = np.broadcast_to(freq, (N,)) / SR
    y = 2 * ph - 1
    m = ph < dt
    x = ph[m] / dt[m]
    y[m] -= x + x - x * x - 1
    m = ph > 1 - dt
    x = (ph[m] - 1) / dt[m]
    y[m] -= x * x + x + x + 1
    return y


def supersaw(f, voices=7, spread=0.012):
    out = np.zeros((2, N))
    for i in range(voices):
        d = (i - (voices - 1) / 2) / ((voices - 1) / 2)
        s = saw(f * (1 + d * spread), rng.random())
        pan = 0.5 + 0.45 * d
        out[0] += s * np.sqrt(1 - pan)
        out[1] += s * np.sqrt(pan)
    return out / voices


def env(start, attack, hold, release):
    e = np.zeros(N)
    a0 = int(start * SR)
    a1 = a0 + int(attack * SR)
    h1 = a1 + int(hold * SR)
    r1 = min(N, h1 + int(release * SR))
    e[a0:a1] = np.linspace(0, 1, a1 - a0)
    e[a1:h1] = 1
    if r1 > h1:
        e[h1:r1] = np.exp(-np.linspace(0, 6, r1 - h1))
    return e


def svf_lowpass(x, cutoff, q=0.9):
    """Zamanla değişen kesimli durum-değişken alçak geçiren (Chamberlin); x: (ch, N)."""
    out = np.zeros_like(x)
    f = 2 * np.sin(np.pi * np.clip(cutoff, 20, SR / 6) / SR)
    damp = 1 / q
    for c in range(x.shape[0]):
        lp = bp = 0.0
        xs = x[c]
        o = out[c]
        for i in range(N):
            hp = xs[i] - lp - damp * bp
            bp += f[i] * hp
            lp += f[i] * bp
            o[i] = lp
    return out


def reverb(x, wet=0.35, size=1.0):
    combs = [(1557, 0.84), (1617, 0.83), (1491, 0.85), (1422, 0.84), (1277, 0.86), (1356, 0.85)]
    out = np.zeros_like(x)
    for c in range(2):
        acc = np.zeros(N)
        for j, (d, g) in enumerate(combs):
            d = int((d + 23 * c) * size)
            a = np.zeros(d + 1)
            a[0] = 1
            a[d] = -g
            acc += lfilter([1], a, x[c])
        for d in (225, 556, 441):
            d += 7 * c
            b = np.zeros(d + 1)
            b[0] = -0.5
            b[d] = 1
            a = np.zeros(d + 1)
            a[0] = 1
            a[d] = -0.5
            acc = lfilter(b, a, acc)
        out[c] = acc / len(combs)
    return x * (1 - wet) + out * wet


def note(n):  # MIDI → Hz
    return 440 * 2 ** ((n - 69) / 12)


mix = np.zeros((2, N))

# 1) dijital arıza: bit-crush'lı gürültü + yüksek bip
g = env(0.0, 0.002, 0.05, 0.05)
crush = np.round(rng.uniform(-1, 1, N) * 4) / 4
hold = np.repeat(crush[::12], 12)[:N]
blip = np.sign(np.sin(2 * np.pi * 1760 * t)) * env(0.0, 0.001, 0.025, 0.02)
mix += 0.18 * (hold * g + 0.5 * blip)

# 2) aşağı inen arpej: E4, C4, A3 (her nota bir öncekinden kısa ve daha karanlık)
steps = [(76, 0.06), (72, 0.30), (69, 0.54)]  # E5, C5, A4; aşağıda bir oktav düşürülür (E4, C4, A3)
lead = np.zeros((2, N))
for k, (m, st) in enumerate(steps):
    e = env(st, 0.004, 0.16, 0.35)
    lead += supersaw(note(m - 12)) * e * (1 - 0.12 * k)
    lead += 0.35 * supersaw(note(m - 24), voices=3, spread=0.006) * e
cut = 5200 * np.exp(-t * 1.1) + 300
mix += 0.95 * svf_lowpass(lead, cut, q=1.4)

# 3) son akor: A minör pad + bas + alt sinüs
ch_env = env(0.78, 0.02, 0.6, 2.0)
pad = sum(supersaw(note(m), voices=5, spread=0.01) for m in (57, 60, 64)) / 3
bass = supersaw(note(45), voices=3, spread=0.004)
padcut = 3800 * np.exp(-np.maximum(0, t - 0.78) * 1.6) + 180
mix += 0.6 * svf_lowpass(pad * ch_env, padcut, q=1.1)
mix += 0.45 * svf_lowpass(bass * ch_env, padcut * 0.6, q=1.0)
sub = np.sin(2 * np.pi * np.cumsum(np.full(N, note(33))) / SR) * ch_env
mix += 0.35 * sub

# 4) yankı (karışıma), sonra "güç kesildi": t0'dan sonra okuma hızı 1 → 0.4e düşer (bant durması)
mix = reverb(mix, wet=0.3, size=1.1)
t0 = 1.30
rate = np.ones(N)
k = t > t0
rate[k] = 0.4 + 0.6 * np.exp(-(t[k] - t0) * 2.0)
pos = np.cumsum(rate) - rate[0]
idx = np.arange(N)
out = np.vstack([np.interp(pos, idx, mix[c]) for c in range(2)])

# kuyruğu söndür, yumuşak doyum, normalize
fade = np.ones(N)
f0 = int(2.6 * SR)
fade[f0:] = np.linspace(1, 0, N - f0) ** 2
out *= fade
out = np.tanh(out * 1.6) / np.tanh(1.6)
out /= np.max(np.abs(out)) / 0.89

here = os.path.dirname(os.path.abspath(__file__))
dst = os.path.join(here, '..', '..', 'apps', 'client', 'assets', 'audio', 'sound_effects', 'gokpence-synth-game-over.wav')
wavfile.write(os.path.normpath(dst), SR, (out.T * 32767).astype(np.int16))
print('yazıldı:', os.path.normpath(dst))
