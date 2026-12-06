"""Original miniature score, room/city ambience and material Foley. No downloads."""
import json, wave
from pathlib import Path
import numpy as np
ROOT = Path('.cache/audio')
SR = 48000
p = json.loads(Path('references/timeline.json').read_text(encoding='utf8'))
N = p['duration'] * 800
rng = np.random.default_rng(14326)

def save(name, a):
    with wave.open(str(ROOT / name), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes())

def place(a, start, signal, amp=0.1, pan=0):
    j = max(0, round(start * SR))
    m = min(len(signal), N - j)
    if m <= 0:
        return
    a[j:j + m, 0] += signal[:m] * amp * np.sqrt((1 - pan) / 2)
    a[j:j + m, 1] += signal[:m] * amp * np.sqrt((1 + pan) / 2)

def pluck(freq, duration=0.5, damp=8):
    t = np.arange(round(duration * SR), dtype=np.float32) / SR
    return (np.sin(2 * np.pi * freq * t) + 0.32 * np.sin(2 * np.pi * freq * 2.01 * t) + 0.12 * np.sin(2 * np.pi * freq * 3 * t)) * np.exp(-t * damp) * np.minimum(t / 0.004, 1)
music = np.zeros((N, 2), np.float32)
beat = 60 / 92
# Sparse pizzicato bass and tuned wood leave space for speech.
for n in range(int(N / SR / beat)):
    sec = n * beat
    chord = [48, 53, 55, 48][n // 16 % 4]
    if n % 2 == 0:
        place(music, sec, pluck(440 * 2 ** ((chord - 12 - 69) / 12), 0.85, 7), 0.026, -0.12)
    if n % 4 in (0, 3):
        note = chord + [12, 16, 19, 24][n // 3 % 4]
        place(music, sec, pluck(440 * 2 ** ((note - 69) / 12), 0.48, 11), 0.022, 0.23)
    tick = pluck(940 if n % 4 else 480, 0.075, 80)
    place(music, sec, tick, 0.008, (n % 3 - 1) * 0.2)
# Two near-silent breaths precede the reveal and ABR decision.
breaths = [(p['scenes'][0]['from'] / 60 + 9.25, 10.15), (p['scenes'][8]['from'] / 60 - 0.8, p['scenes'][8]['from'] / 60 + 0.2)]
for a, b in breaths:
    ia, ib = (round(a * SR), round(b * SR))
    music[ia:ib] *= 0.07
fade = np.minimum(np.arange(N, dtype=np.float32) / (SR * 1.2), 1) * np.minimum((N - np.arange(N, dtype=np.float32)) / (SR * 3), 1)
music *= fade[:, None]
save('music.wav', music)
del music
amb = np.zeros((N, 2), np.float32)
cues = []
# Environments overlap by 0.65 seconds for J/L sound bridges.
for i, s in enumerate(p['scenes']):
    a = max(0, s['from'] / 60 - 0.65)
    end = min(N / SR, (s['from'] + s['duration']) / 60 + 0.65)
    m = round((end - a) * SR)
    t = np.arange(m, dtype=np.float32) / SR
    noise = rng.normal(0, 1, m).astype(np.float32)
    # Smooth ventilation noise avoids masking consonants.
    kernel = np.ones(64, dtype=np.float32) / 64
    air = np.convolve(noise, kernel, 'same')
    server = i in (2, 4, 5)
    outside = i in (3, 7)
    signal = air * (0.018 if outside else 0.011) + np.sin(t * 2 * np.pi * (83 if server else 61)) * (0.0008 if server else 0.00025)
    envelope = np.minimum(t / 0.65, 1) * np.minimum((end - a - t) / 0.65, 1)
    signal *= envelope
    place(amb, a, signal, 1, -0.15 if i % 2 else 0.15)
    cues.append({'type': 'ambience', 'chapter': i + 1, 'from': a, 'to': end, 'material': 'city air' if outside else 'server ventilation' if server else 'studio room tone', 'bridge': '.65 s overlap J/L'})
for a, b in breaths:
    amb[round(a * SR):round(b * SR)] *= 0.1
save('ambience.wav', amb)
del amb
effects = np.zeros((N, 2), np.float32)
important = {'press', 'authenticate', 'warn', 'recover', 'sample', 'convert', 'compress', 'segment', 'order', 'fetch', 'cache', 'upgrade', 'downgrade', 'switch', 'decode', 'reply', 'fill', 'process', 'split', 'secure', 'loss'}
last = {}
for i, shot in enumerate(p['shots']):
    action = shot['action']
    if action not in important:
        continue
    sec = shot['from'] / 60 + 0.55
    if shot['id'] == '01.1.1':
        sec = 1.35
    if action in last and sec - last[action] < 2:
        continue
    last[action] = sec
    t = np.arange(round(SR * (0.32 if action not in ('compress', 'fill') else 0.6)), dtype=np.float32) / SR
    noise = rng.normal(0, 1, len(t)).astype(np.float32)
    if action in ('press', 'authenticate', 'segment', 'order'):
        sound = (noise * 0.5 + np.sin(2 * np.pi * 720 * t) * 0.5) * np.exp(-t * 65)
        material = 'plastic switch' if action == 'press' else 'metal latch' if action == 'authenticate' else 'wood/paper mechanism'
    elif action in ('warn', 'downgrade'):
        sound = np.sin(2 * np.pi * (460 * t - 170 * t * t)) * np.exp(-t * 13)
        material = 'soft status tone'
    elif action in ('compress', 'fill', 'fetch', 'cache'):
        sound = np.convolve(noise, np.ones(12) / 12, 'same') * np.sin(np.pi * t / (len(t) / SR)) ** 2
        material = 'soft mechanism / cable motion'
    else:
        sound = pluck(620 + i % 5 * 130, len(t) / SR, 18)
        material = 'glass / small control'
    amp = 0.037 if action == 'press' else 0.017 if action == 'warn' else 0.023
    place(effects, sec, sound, amp, (i % 3 - 1) * 0.24)
    cues.append({'type': 'foley', 'shot': shot['id'], 'chapter': shot['chapter'] + 1, 'from': sec, 'to': sec + len(sound) / SR, 'action': action, 'material': material})
save('effects.wav', effects)
(ROOT / 'sound-cues.json').write_text(json.dumps({'original': True, 'rate': SR, 'samples': N, 'nearSilences': breaths, 'cues': cues}, ensure_ascii=False, indent=2), encoding='utf8')
print(json.dumps({'foley': sum((c['type'] == 'foley' for c in cues)), 'ambiences': 12, 'samples': N}))
