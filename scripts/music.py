"""Trilhas originais sintetizadas (caixinha de música). Sem amostras de terceiros."""
import sys, numpy as np, wave
SR = 44100; D = 22; F = {n: 440*2**((i-9)/12) for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}
def note(f, dur, a, soft):
    t = np.arange(int(SR*dur))/SR; h = [(1, 1), (2, .35), (3, .12), (5.4, .05 if not soft else 0)]; return a*sum(g*np.sin(2*np.pi*f*k*t)*np.exp(-t*(2.2+k*1.1)) for k, g in h)*np.minimum(1, t*(400 if not soft else 30))
def song(bpm, mel, ch, soft):
    x = np.zeros(SR*(D+4)); b = 60/bpm; t = i = 0
    while t < D:
        n, l = mel[i % len(mel)]; i += 1
        if n: s = note(F[n[:-1]]*2**(int(n[-1])-4), 2.2, .3, soft); p = int(t*SR); x[p:p+len(s)] += s[:len(x)-p]
        t += l*b
    t = j = 0
    while t < D:
        for k, n in enumerate(ch[j % len(ch)]): s = note(F[n]/2, 2.6, .13, True); p = int((t+(k*b*.5 if not soft else k*b*.25))*SR); x[p:p+len(s)] += s[:len(x)-p]
        t += b*4; j += 1
    d = int(.23*SR); y = x.copy(); y[d:] += .28*x[:-d]; y[2*d:] += .14*x[:-2*d]; y = y[:SR*D]; return y/np.abs(y).max()*(.7 if not soft else .5)
A = [('E5', 1), ('G5', 1), ('C6', 1.5), ('B5', .5), ('A5', 1), ('G5', 1), ('E5', 2), ('F5', 1), ('A5', 1), ('D6', 1.5), ('C6', .5), ('B5', 1), ('A5', 1), ('G5', 2)]
B = [('G4', 2), ('E5', 2), ('D5', 1), ('C5', 1), ('A4', 2), ('C5', 2), ('D5', 1), ('E5', 1), ('G4', 4)]; C = [('C', 'E', 'G'), ('A', 'C', 'E'), ('F', 'A', 'C'), ('G', 'B', 'D')]
for nm, y in (('a', song(112, A, C, False)), ('b', song(66, B, C, True))):
    with wave.open(f'{sys.argv[1]}/{nm}.wav', 'wb') as w: w.setparams((1, 2, SR, 0, 'NONE', '')); w.writeframes((y*32767).astype('<i2').tobytes())
