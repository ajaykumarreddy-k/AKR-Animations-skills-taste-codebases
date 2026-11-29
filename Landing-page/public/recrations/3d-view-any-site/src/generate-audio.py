import os
import sys
import wave
import numpy as np

out_wav = sys.argv[1] if len(sys.argv) > 1 else 'work/soundtrack.wav'
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 14.50
SR = 48000
N = int(round(SR * DUR))
t = np.linspace(0, DUR, N, endpoint=False)
rng = np.random.default_rng(42)

def smoothstep(a, b, x):
    u = np.clip((x - a) / max(1e-6, (b - a)), 0.0, 1.0)
    return u * u * (3.0 - 2.0 * u)

# Scale timeline markers proportionally to DUR (default 14.50s)
s = DUR / 14.50
t_rise_mid = 8.50 * s
t_dive_mid = 9.72 * s
t_impact = 9.97 * s

freqs = [73.42, 110.00, 164.81, 185.00, 220.00]
pad_l = np.zeros(N)
pad_r = np.zeros(N)
for i, f in enumerate(freqs):
    det = 1.0 + (0.0018 if i % 2 == 0 else -0.0016)
    amp = 0.065 / (1.0 + 0.25 * i)
    ph1, ph2 = rng.uniform(0, 2 * np.pi, size=2)
    lfo = 0.85 + 0.15 * np.sin(2 * np.pi * (0.14 + 0.03 * i) * t + ph1)
    pad_l += amp * lfo * np.sin(2 * np.pi * f * t + ph1)
    pad_r += amp * lfo * np.sin(2 * np.pi * (f * det) * t + ph2)

pad_env = smoothstep(0.0, 1.1 * s, t) * (1.0 - 0.35 * smoothstep(t_impact, DUR, t)) * (1.0 - smoothstep(DUR - 1.1, DUR, t))
pad_l *= pad_env
pad_r *= pad_env

def lowpass(x, alpha):
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y

air_l = lowpass(rng.standard_normal(N), 0.035)
air_r = lowpass(rng.standard_normal(N), 0.035)
whoosh_env = (
    np.exp(-0.5 * ((t - t_rise_mid) / (0.42 * s)) ** 2) * 0.18 +
    np.exp(-0.5 * ((t - t_dive_mid) / (0.18 * s)) ** 2) * 0.24
)

t_imp = np.maximum(0.0, t - t_impact)
imp_mask = (t >= t_impact).astype(float)
sub_freq = 58.0 * np.exp(-t_imp * 3.5) + 34.0
sub_impact = imp_mask * np.exp(-t_imp * 2.8) * np.sin(2 * np.pi * sub_freq * t_imp) * 0.28
chime_l = imp_mask * np.exp(-t_imp * 1.4) * np.sin(2 * np.pi * 587.33 * t_imp) * 0.045
chime_r = imp_mask * np.exp(-t_imp * 1.35) * np.sin(2 * np.pi * 880.00 * t_imp) * 0.035

mix_l = pad_l + air_l * whoosh_env + sub_impact + chime_l
mix_r = pad_r + air_r * whoosh_env + sub_impact + chime_r

peak = max(np.max(np.abs(mix_l)), np.max(np.abs(mix_r)), 1e-6)
scale = min(1.0, 0.85 / peak)
pcm_l = np.clip(mix_l * scale * 32767.0, -32767, 32767).astype(np.int16)
pcm_r = np.clip(mix_r * scale * 32767.0, -32767, 32767).astype(np.int16)
stereo = np.column_stack((pcm_l, pcm_r)).tobytes()

os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
with wave.open(out_wav, 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(stereo)

print(f'[3/4] Generated {out_wav} ({DUR:.2f}s, 48kHz stereo)')
