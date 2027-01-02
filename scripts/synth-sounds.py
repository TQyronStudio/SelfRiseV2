# The sound family of SelfRise (premium-design-plan.md 11.4) — see assets/sounds/README.md.
# One instrument, a warm glass marimba in a small bright room, eight gestures in
# C major pentatonic (C D E G A), so any two sounds may overlap.
#
#   python3 scripts/synth-sounds.py            writes assets/sounds/*.m4a and prints the measurements
#   python3 scripts/synth-sounds.py --measure  measures the files that are there
#
# Needs numpy, ffmpeg (loudness, EBU R128) and afconvert (AAC, part of macOS).
# The note onsets (ms) are matched by the taps in src/constants/feel.ts: change both.
import os, re, subprocess, sys, tempfile, wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
PEAK_MAX_DB = -3.5  # AAC may overshoot a little: stays under -3 dBFS after encoding
NOTES = {'C': 0, 'D': 2, 'E': 4, 'G': 7, 'A': 9}  # the pentatonic; nothing else is allowed


def hz(name):
    midi = 12 * (int(name[1]) + 1) + NOTES[name[0]]
    return 440 * 2 ** ((midi - 69) / 12)


# (ratio, level, seconds to -60 dB): a wooden-warm body under the inharmonic
# modes of a struck glass bar, which ring out within a few tens of milliseconds.
BODY = [(1.0, 1.0, 1.9), (2.003, 0.20, 1.0), (2.756, 0.14, 0.55), (4.07, 0.07, 0.34), (5.404, 0.04, 0.22)]
# The swell: the same glass, bowed — nearly pure, without the strike.
SOFT = [(1.0, 1.0, 2.4), (2.003, 0.16, 1.5), (3.01, 0.04, 0.9)]


def lowpass(x, cut):
    """Smooth 2nd-order-like roll-off in the frequency domain."""
    n = 2 * len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, n) / (1 + (f / cut) ** 2), n)[: len(x)]


def note(rng, total, name, at, amp, pan=0.0, attack=0.005, ring=1.0, partials=BODY, air=0.05):
    """One struck note, stereo, with a breath of air on the strike.

    The main tone is the same on both sides and only a quiet companion is detuned: with
    the whole tone detuned, a phone that sums to one speaker cancels it (measured).
    """
    f0, n0 = hz(name), int(SR * at / 1000)
    t = np.arange(int(SR * total) - n0) / SR
    out = np.zeros((2, int(SR * total)))
    rise = np.sin(np.pi / 2 * np.clip(t / attack, 0, 1)) ** 2
    # Higher bars ring shorter, as real ones do.
    scale = ring * (523.25 / f0) ** 0.45
    breath = lowpass(rng.standard_normal(len(t)), 2600) * np.exp(-t / 0.018)
    for ch, side in enumerate((-1, 1)):
        y = np.zeros(len(t))
        for ratio, level, t60 in partials:
            f = f0 * ratio
            if f > 14000:
                continue
            decay = np.exp(-6.91 * t / (t60 * scale))
            y += level * decay * (
                0.84 * np.sin(2 * np.pi * f * t)
                + 0.16 * np.sin(2 * np.pi * f * 2 ** (side * 4 / 1200) * t)
            )
        gain = np.sqrt(0.5 * (1 + side * pan))
        out[ch, n0:] = amp * gain * rise * (y + air * breath)
    return out


def room(rng, dry, wet, t60=1.1):
    """Early reflections, then a diffuse tail whose highs die first; left and right decorrelated."""
    n = int(SR * t60 * 1.1)
    t = np.arange(n) / SR
    out = np.zeros_like(dry)
    early = [(11, 0.30), (17, 0.24), (23, 0.20), (31, 0.15), (41, 0.11)]
    for ch in range(2):
        white = rng.standard_normal(n)
        dark, mid = lowpass(white, 900), lowpass(white, 3500)
        tail = (dark * np.exp(-6.91 * t / t60) + 0.5 * mid * np.exp(-6.91 * t / (t60 * 0.5)))
        tail *= np.clip((t - 0.018) / 0.045, 0, 1)
        tail /= np.sqrt(np.sum(tail ** 2))
        ir = tail
        for ms, g in early:
            ir[int(SR * (ms + 2.7 * ch) / 1000)] += g
        size = dry.shape[1] + n
        conv = np.fft.irfft(np.fft.rfft(dry[ch], size) * np.fft.rfft(ir, size), size)[: dry.shape[1]]
        out[ch] = dry[ch] + wet * conv
    return out


# name: (seconds, reverb, LUFS target, [(note, onset ms, level, pan, options)])
SWELL = dict(attack=0.11, partials=SOFT, air=0.015)
SOUNDS = {
    # The quick lift of a switched-on multiplier: a fifth up.
    'boost': (1.1, 0.30, -19, [('G5', 0, 0.8, -0.2, {}), ('D6', 90, 0.85, 0.2, {})]),
    # Trophies and streaks: one step, then the bright third opens.
    'celebrate': (1.7, 0.38, -18, [
        ('G5', 0, 0.75, -0.25, {}), ('C6', 140, 0.8, 0.0, {}), ('E6', 140, 0.5, 0.3, {}),
        ('C5', 140, 0.35, 0.0, {}),
    ]),
    # The rarest: opens over an octave and leaves a glint behind.
    'chapter': (2.8, 0.48, -18, [
        ('C5', 0, 0.75, -0.3, dict(ring=1.4)), ('G5', 110, 0.7, 0.1, dict(ring=1.4)),
        ('C6', 220, 0.8, 0.0, dict(ring=1.6)), ('E6', 220, 0.45, 0.35, dict(ring=1.6)),
        ('C4', 220, 0.35, 0.0, dict(ring=1.4)), ('G6', 520, 0.16, -0.4, dict(ring=1.8)),
        ('C7', 700, 0.08, 0.4, dict(ring=1.8)),
    ]),
    # A finished goal or challenge: a chord that settles.
    'complete': (2.0, 0.42, -18, [
        ('C5', 0, 0.8, -0.15, dict(ring=1.2)), ('G4', 0, 0.4, 0.0, dict(ring=1.2)),
        ('E5', 120, 0.65, 0.25, dict(ring=1.2)), ('G5', 120, 0.55, -0.25, dict(ring=1.2)),
        ('C6', 120, 0.22, 0.1, {}),
    ]),
    # A month's stone is born, once a month: a run up, a deep chord on the flash, and glints as the sparks fly.
    'birth': (3.2, 0.52, -17, [
        ('C5', 0, 0.42, -0.35, {}), ('G5', 120, 0.48, 0.25, {}), ('C6', 240, 0.54, -0.15, {}),
        ('C4', 360, 0.62, 0.0, dict(ring=1.7)), ('G4', 360, 0.42, -0.2, dict(ring=1.6)),
        ('C5', 360, 0.60, 0.1, dict(ring=1.6)), ('E6', 360, 0.62, 0.3, dict(ring=1.6)),
        ('G6', 360, 0.30, -0.35, dict(ring=1.6)), ('C7', 690, 0.13, 0.45, dict(ring=1.9)),
        ('G6', 880, 0.12, -0.45, dict(ring=1.9)), ('E7', 1120, 0.07, 0.2, dict(ring=2.0)),
    ]),
    # Sunrise: three bowed notes that rise into each other.
    'dayDone': (1.9, 0.50, -20, [
        ('C5', 0, 0.62, -0.25, SWELL), ('C4', 0, 0.35, 0.0, dict(SWELL, attack=0.35)),
        ('E5', 190, 0.66, 0.2, SWELL), ('G5', 380, 0.74, 0.0, SWELL), ('C6', 380, 0.12, 0.3, SWELL),
    ]),
    # A short crystalline run up.
    'levelUp': (1.25, 0.34, -19, [
        ('C6', 0, 0.6, -0.3, {}), ('E6', 80, 0.62, 0.0, {}), ('G6', 160, 0.66, 0.3, {}),
        ('G5', 160, 0.35, 0.0, {}),
    ]),
    # A tick, felt more than heard. Its target is the loudest 400 ms (too short for "integrated").
    'check': (0.24, 0.12, -31, [('C6', 0, 1.0, 0.0, dict(ring=0.16, attack=0.003, air=0.08))]),
}


def write_wav(path, y):
    with wave.open(path, 'w') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1).T * 32767).round().astype('<i2').tobytes())


def loudness(path):
    """(integrated LUFS, loudest 400 ms LUFS, true peak dBFS), padded so short sounds are measured whole."""
    log = subprocess.run(
        ['ffmpeg', '-hide_banner', '-i', path, '-af',
         'adelay=400:all=1,apad=pad_dur=0.5,ebur128=peak=true', '-f', 'null', '-'],
        capture_output=True, text=True).stderr
    integrated = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])
    momentary = max(float(m) for m in re.findall(r'M:\s*(-?[\d.]+)', log))
    peak = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', log)[-1])
    return integrated, momentary, peak


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True).stdout
    return np.frombuffer(raw, '<f4').reshape(-1, 2).T


def report(name, path):
    i, m, p = loudness(path)
    y = decode(path)
    mono = y.mean(axis=0)
    spec = np.abs(np.fft.rfft(mono)) ** 2
    f = np.fft.rfftfreq(len(mono), 1 / SR)
    rms = lambda a: 20 * np.log10(np.sqrt(np.mean(a ** 2)) + 1e-9)
    # What a phone with one speaker keeps of the stereo sound (0 dB = everything).
    mono_loss = rms(mono) - rms(y)
    print(f'{name:10s} {y.shape[1]/SR:4.2f} s  I {i:6.1f}  M {m:6.1f} LUFS  peak {p:5.1f} dBFS  '
          f'centroid {np.sum(f*spec)/np.sum(spec):5.0f} Hz  >4 kHz {100*spec[f>4000].sum()/spec.sum():4.2f} %  '
          f'in mono {mono_loss:4.1f} dB  last 20 ms {rms(y[:, -int(SR*.02):]):6.1f} dB  {os.path.getsize(path)/1024:4.1f} KB')


def build(name):
    seconds, wet, target, notes = SOUNDS[name]
    rng = np.random.default_rng(7)  # the same room every time
    dry = sum(note(rng, seconds, n, at, amp, pan, **opts) for n, at, amp, pan, opts in notes)
    y = room(rng, dry, wet)
    fade = int(SR * min(0.35, seconds * 0.35))
    y[:, -fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2
    y /= np.max(np.abs(y)) * 2
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, name + '.wav')
        write_wav(wav, y)
        integrated, momentary, peak = loudness(wav)
        gain = target - (momentary if name == 'check' else integrated)
        gain = min(gain, PEAK_MAX_DB - peak)  # never limited or clipped, rather quieter
        write_wav(wav, y * 10 ** (gain / 20))
        out = os.path.join(OUT, name + '.m4a')
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '96000', '-q', '127', wav, out], check=True)


if __name__ == '__main__':
    if '--measure' not in sys.argv:
        for sound in SOUNDS:
            build(sound)
    for file in sorted(os.listdir(OUT)):
        if file.endswith('.m4a'):
            report(file[:-4], os.path.join(OUT, file))
