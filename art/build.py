"""Uso: build.py sheet|still|video|avatars [nomes...]   (OUT=dir de saída)"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenes import *
OUT = os.environ.get('OUT', '/tmp/art'); os.makedirs(OUT, exist_ok=True); mode, names = sys.argv[1], sys.argv[2:]
def go(p, *a, **k):
    if os.path.exists(p) and not os.environ.get('FORCE'): return
    t = time.time(); render(p, *a, **k); print('OK', p, round(time.time()-t, 1), flush=True)
if mode == 'sheet':
    for n in names or SCENES: reset(); SCENES[n](0); at(.5); cam(n, 'land'); go(f'{OUT}/s_{n}.jpg', 560, 315, 8, fast=True)
if mode == 'still':
    for n in names or SCENES:
        reset(); SCENES[n](0); at(.5)
        cam(n, 'land'); go(f'{OUT}/{n}_land.jpg', 1600, 900, 20); cam(n, 'port'); go(f'{OUT}/{n}_port.jpg', 640, 960, 20)
        if n not in ('lua', 'davi', 'trem', 'lebre') : cam(n, 'uni'); go(f'{OUT}/{n}_uni.jpg', 800, 600, 18)
if mode == 'video':
    FPS, D = 6, 8   # o empacotador interpola para 24 fps
    for spec in names:
        n, ep = spec.split(':'); ep = int(ep); d = f'{OUT}/v_{n}_{ep}'; os.makedirs(d, exist_ok=True)
        if os.path.exists(d+'/done'): continue
        reset(); SCENES[n](ep); t0 = time.time()
        shots = [('land', V((-1.1, 1.0, .25)), V((.5, -.2, 0))), ('port' if ep == 0 else 'uni', V((.5, 1.6, .1)), V((-.4, 2.6, .05)))]
        if ep: shots.reverse()
        for f in range(FPS*D):
            if os.path.exists(f'{d}/{f:04d}.jpg') and os.path.getsize(f'{d}/{f:04d}.jpg') > 9000: continue
            t = f/FPS; at(t); k = 0 if t < D/2 else 1; u = (t-k*D/2)/(D/2); u = u*u*(3-2*u); kind, a, b = shots[k]
            l, tg, ln = OVR.get((n, kind), CAM[kind]); camera(V(l)+a.lerp(b, u), V(tg)+(V((0, 0, .35)) if kind == 'port' else V((0, 0, 0))), ln, (X, -.2, 1.3), 3.5)
            render(f'{d}/{f:04d}.jpg', 854, 480, 3, fast=True)
        open(d+'/done', 'w').close(); print('OK', d, round(time.time()-t0), flush=True)
if mode == 'avatars':
    def setup(bg): reset(); world(bg, bg, bg, .95); sun((.8, .3, .6), 2.6); area((-2, -4, 3), (0, 0, 1.6), 130, 2); area((2, 2.5, 3), (0, 0, 1.6), 260, 1.5, '#fff0d0')
    A = dict(leao=('#ff9f6b', lambda: animal('lion')), astronauta=('#4a55c8', lambda: astronaut_kid((0, 0, 0), 1, 0, skin='#8a5232', hair='#24140f', style='short')), raposa=('#64c8c0', lambda: animal('fox')), dino=('#ffcf5a', lambda: dino()),
             princesa=('#a78bfa', lambda: kid(style='bun', skin='#8a5232', hair='#24140f', top='#ffd6e4', dress='#ff819d')), robo=('#ff819d', lambda: robot()), panda=('#6fc47a', lambda: animal('panda')), unicornio=('#7fc4f5', lambda: animal('unicorn')),
             explorador=('#64b5e8', lambda: arthurito(companion=False)), nori=('#5b3fd0', lambda: nori()))
    for n in names or A:
        bg, f = A[n]; setup(bg); f(); at(1.6)
        z = 1.3 if n in ('leao', 'raposa', 'panda', 'unicornio') else 1.62; camera((.7, -4.4, z+.15), (0, 0, z), 52 if n == 'nori' else 74 if z < 1.5 else 70); go(f'{OUT}/av_{n}.jpg', 480, 480, 32)
if mode == 'mascote':
    def light(): sun((.8, .3, .6), 2.8); area((-3, -4, 4), (0, 0, 1.2), 220); area((2.5, 3, 4), (0, 0, 1.5), 420, 2, '#ffd9a0')
    for nome, h in (('mascote', True), ('mascote-duvida', False)):
        reset(); world('#8f8ae0', '#c9c4ff', '#ffe9cf', .75); light(); nori(rz=.1, pose='wave', happy=h); at(.5); camera((.4, -9, 1.7), (.05, 0, 1.35), 88); go(f'{OUT}/{nome}.png', 1000, 1000, 48, transparent=True)
