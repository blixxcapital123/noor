"""Cenas originais do NOOR. Uma função por obra; `ep` varia episódios."""
from kit import *
X = 1.7  # centro do grupo de personagens (o lado esquerdo fica livre para o título)
def sky(k='day', s=None):
    p = dict(day=('#3f83ea', '#b9e4ff', '#fff0d2', .95, '#fff0d8', 3.2), gold=('#6f6be0', '#ffb98a', '#ffe2a8', .95, '#ffd09a', 3.4), dusk=('#2a2470', '#b86bc4', '#ffab8a', .85, '#ffc2a0', 2.2),
             night=('#0b0a2e', '#2a2470', '#5d4bb0', .75, '#a9b4ff', 1.3), sea=('#7fe3f0', '#1f8fc4', '#0f4f8f', .9, '#d8fbff', 2.6), space=('#05041c', '#140f45', '#3a1f78', .6, '#fff2dc', 3), pink=('#7f8df0', '#ffc4e4', '#fff0d8', .95, '#fff0dd', 3))[k]
    world(p[0], p[1], p[2], p[3]); sun((.8, .25, .65), p[5], p[4]); area((-3, -6, 4), (X, 0, 1.3), 260, 4, '#fff4e6'); area((X+3, 3.5, 4.5), (X, 0, 1.4), 420, 2, '#ffd9a0' if k in ('day', 'gold', 'dusk') else '#a9c8ff')
def greens(seed=1, cols=('#4fae5b', '#69c063', '#3f9a66'), kinds=('round', 'pine'), n=16, far=(4, 17), flowers=True, h=hz):
    scatter(lambda x, y, z, r: tree((x, y, z-.1), r.uniform(.9, 1.6), r.choice(cols), r.choice(kinds)), n, (-13, 14), far, seed=seed, h=h)
    if flowers: scatter(lambda x, y, z, r: flower((x, y, z), r.uniform(.8, 1.3), r.choice(('#ff819d', '#ffffff', '#A78BFA', '#FFD34E'))), 34, (-6, 7), (-3.5, 3), 1.6, seed+3, h=h)
def clouds(n=5, col='#ffffff', seed=2, e=0):
    r = random.Random(seed)
    for i in range(n): cloud((-14+i*28/max(1, n-1)+r.uniform(-1, 1), 24+r.uniform(-3, 5), r.uniform(6, 11)), r.uniform(1, 1.8), col, e)
def volcano(loc, s=1):
    R = empty(loc, None, s); cone((0, 0, 2.6), 4.6, 5.4, mat('#8c5a6b', .9, bump=.6, scale=1), R, bev=.2); sph((0, 0, 5.0), (.8, .8, .35), mat('#ff7a3c', emit=3), R)
    for i in range(4): c = sph((.25*i, 0, 5.8+i*.75), .5+i*.17, mat('#fff1ec', 1), R); drift(c, (.2, 0, .15), .8, i)

def dinos(ep=0):
    sky(('day', 'gold', 'pink')[ep]); ground('#86c94f', '#5fae48'); clouds(4); volcano((-7, 21, 0)); greens(4, ('#3f9d5d', '#5fbf5a'), ('palm', 'palm', 'round'), 15)
    a = dino((X-.7, 0, 0), 1.05, .2, wave=1); bob(a, .07, 5)
    b = dino((X+.85, .5, 0), .8, -.25, col=('#ff9a5a', '#A78BFA', '#64DCD5')[ep], spk='#7954E8', belly='#fff0d0'); bob(b, .1, 6, 1)
    dino((X+3.6, 6.5, 0), 1.3, -.5, col='#6fa3e8', spk='#ff819d', belly='#e6f1ff', long=True)
    if ep: bird((X-.7, -.05, 2.45), .8, col='#FFD34E')
    for x, y in ((-3.5, 1.5), (4.7, -1)): rock((x, y, .1), .45)
def princesa(ep=0):
    sky('pink'); ground('#8fd46a', '#6bbd62'); clouds(5); castle((-6.2, 24, .2), 1.25); greens(9, ('#ff9fc0', '#ffc0d4', '#69c063'), ('round',), 13)
    dino((X+1.1, 1.3, 0), 1.35, -.3, col='#A78BFA', spk='#FFD34E', belly='#f3e6ff', wings='#7954E8', sleepy=True)
    k = kid((X-.75, -.5, 0), .95, .25, skin='#8a5232', hair='#24140f', style='bun', top='#ffd6e4', dress='#ff819d', iris='#4a2a18', wave=1, boots='#FFD34E'); bob(k, .04, 4)
    for i in range(5): cone((X-.75+math.sin(-.8+i*.4)*.24, -.62-math.cos(-.8+i*.4)*.05, 2.32), .06, .2, mat('#FFD34E', .2, metal=.7), bev=.01)
def mar(ep=0):
    sky('sea'); ground('#f3dca6', '#e6c587', amp=.35); 
    scatter(lambda x, y, z, r: [tube([(x, y, z), (x+r.uniform(-.2, .2), y, z+.7), (x+r.uniform(-.4, .4), y, z+r.uniform(1.2, 2.6))], [.1, .13, .03], r.choice(('#3fae7a', '#58c68a', '#2f9a8a'))) for _ in range(2)], 34, (-9, 10), (1, 11), 2, 3, hz)
    scatter(lambda x, y, z, r: [tube([(x, y, z), (x+math.cos(a)*.35, y+math.sin(a)*.2, z+.5), (x+math.cos(a)*.55, y+math.sin(a)*.3, z+r.uniform(.8, 1.2))], [.13, .11, .08], c) for c in [r.choice(('#ff7f8f', '#ffb35a', '#c07bea'))] for a in (0, 1.3, 2.5, 3.8, 5)], 15, (-8, 9), (.5, 8), 2.3, 8, hz)
    octopus((X, .2, .15), 1.15, -.1); fish((X-1.8, -.8, 2.1), .75); fish((X+1.9, -.3, 2.7), .6, .2, col='#FFD34E', col2='#7954E8'); fish((-4, 5, 3.2), .9, col='#ff819d'); fish((-1.4, 7, 4.3), .8, col='#64DCD5', col2='#ffffff'); turtle((X-1.6, -1.2, 0), .5, .4)
    r = random.Random(4)
    for i in range(38):
        o = sph((r.uniform(-6, 7), r.uniform(-2, 6), r.uniform(.3, 5)), r.uniform(.03, .13), mat('#ffffff', glass=True)); z = o.location.z; ANIM.append(lambda t, o=o, z=z, v=r.uniform(.3, .8): setattr(o.location, 'z', z+t*v))
    star((X+1.7, -1.3, .12), .3, '#ff819d', rot=(.3, 0, .4))
def espaco(ep=0):
    sky('space'); stars(); ground('#b9a8ec', '#9a86dc', amp=.45, f=.2)
    for i in range(12): r = random.Random(i); x, y = r.uniform(-8, 9), r.uniform(1, 12); s_ = r.uniform(.4, 1.1); ring((x, y, hz(x, y)+.02), s_, .13*s_+.04, '#a593e4', sc=(1, 1, .7))
    p = sph((-6.8, 28, 7), 3.6, mat('#ff9f7a', .7, col2='#ffc78a', scale=1.2)); e = ring((-6.8, 28, 7), 5.4, .42, '#FFD34E', rot=(1.25, .3, 0), sc=(1, 1, .3)); sph((9, 32, 14), 2.2, mat('#64DCD5', .6, col2='#4aa9e0', scale=1.5)); sph((1.5, 38, 15), 1.1, '#ff819d')
    a = arthurito((X, 0, 0), 1.1, -.05, suit=True); bob(a, .16, 2.2)
    R = empty((X+3, 4.5, 0), None, 1.25); R.rotation_euler.y = .08; o = sph((0, 0, 2), (.8, .8, 1.7), mat('#f6f4ff', .25, coat=1), R); cone((0, 0, 3.55), .5, .9, '#ff819d', R); sph((0, -.72, 2.4), (.33, .16, .33), mat('#64DCD5', .1, coat=1), R); ring((0, -.77, 2.4), .34, .06, '#FFD34E', R, (math.pi/2, 0, 0))
    for i in range(3): a = i*math.tau/3-.5; tube([(math.cos(a)*.6, math.sin(a)*.6, 1.3), (math.cos(a)*1.2, math.sin(a)*1.2, .8), (math.cos(a)*1.25, math.sin(a)*1.25, .1)], [.12, .2, .12], '#7954E8', R)
def barn(loc, s=1):
    R = empty(loc, None, s); A = mat('#d9483f', .7, bump=.2, scale=4); W = '#fff6ea'; box((0, 0, 1.3), (1.7, 1.6, 1.3), A, R, bev=.05)
    for x in (-1, 1): box((x*.95, 0, 3.1), (1.35, 1.85, .1), '#6b4a5a', R, (0, x*.72, 0)); 
    for i in range(6): box((0, -.0, 2.6+i*.22), (1.5-i*.25, 1.58, .14), A, R, bev=.02)
    box((0, -1.63, .85), (.7, .06, .85), W, R, bev=.03); box((0, -1.68, .85), (.6, .06, .75), '#b8382f', R, bev=.02); box((0, -1.63, 2.6), (.35, .06, .35), W, R, bev=.03)
def fence(x0, x1, y, h=hz):
    for i in range(int((x1-x0)/.55)):
        x = x0+i*.55; box((x, y, h(x, y)+.4), (.1, .035, .42), '#fff6ea', bev=.03)
    for z in (.3, .6): box(((x0+x1)/2, y+.04, z+.03), ((x1-x0)/2, .03, .05), '#fff6ea', bev=.02)
def fazenda(ep=0):
    sky(('day', 'gold', 'pink')[ep]); ground('#8fce55', '#79bd4a'); clouds(5); barn((-4.6, 10, .4), 1.35); fence(-3.5, 6, 3.6); greens(12, n=10, far=(9, 18), kinds=('round',))
    animal('cow', (X+1.1, .8, 0), 1.15, -.35, quad=True); s_ = animal('sheep', (X-1.0, .1, 0), .85, .3, quad=True); bob(s_, .09, 5)
    animal(('pig', 'cat', 'dog')[ep], (X+.15, -.9, 0), .72, 0, wave=1); bird((X+2.3, -.6, 0), .85, col='#FFD34E'); bird((X-1.9, -.9, 0), .6, col='#FFD34E'); bird((X-2.4, -.7, 0), .55, col='#FFD34E')
def cidade(z=0):
    r = random.Random(6); cs = ('#5a55b5', '#7a63d0', '#4a6fc4', '#8f5fb8')
    for i in range(26):
        x, y, h_, w_ = r.uniform(-17, 18), r.uniform(9, 24), r.uniform(4, 12), r.uniform(.9, 1.6); box((x, y, h_/2+z), (w_, w_, h_/2), r.choice(cs), bev=.08)
        for a in range(int(h_/.9)):
            for b in (-.5, 0, .5):
                if r.random() < .6: box((x+b*w_, y-w_-.01, .7+a*.9+z), (.13, .03, .2), mat('#ffdf80', emit=1.8), bev=0)
def heroi(ep=0):
    sky('dusk'); cidade(-3); box((1, 1.5, -.3), (7, 4.2, .3), mat('#6f6aa8', .8, bump=.2)); box((1, 5.5, .2), (7, .15, .35), '#8d88c8')
    k = kid((X, 0, 0), 1.2, .1, skin='#7a4526', hair='#1e1210', style='pony', top='#2f6fe0', pants='#2f6fe0', boots='#FFD34E', cape='#ff4f6d', mask='#ff4f6d', wave=1, look=-.1); bob(k, .06, 3); star((X, -.36, 1.13), .16, mat('#FFD34E', .3, emit=.4)); animal('dog', (X+1.6, .1, 0), .72, -.3, wave=0); animal('cat', (X-1.5, .3, 0), .62, .35, wave=1); clouds(3, '#e08fc0')
def lebre(ep=0):
    sky('day'); ground('#8ed05c', '#6cbb50'); clouds(5, seed=9); greens(21)
    for i in range(22): box((-9+i*.95, 1.9, .015), (.36, .06, .012), '#fff6dc', bev=0)
    box((1, .4, -.0), (13, 1.75, .03), mat('#e3b87c', .95, bump=.3), bev=.02)
    h_ = animal('hare', (X+1.0, .2, .03), 1.0, -.35, wave=1); bob(h_, .28, 6, rot=.05); t_ = turtle((X-1.1, -.4, .03), .95, .35); bob(t_, .03, 4); ring((X-1.1, -.6, 1.33), .28, .05, '#ff4f6d', rot=(.25, 0, 0))
    for x in (-3.9,): 
        for y in (-1.2, 2.2): cyl((x, y, 1.4), .07, 2.8, '#ffffff')
        box((x, .5, 2.6), (.05, 1.75, .3), '#ff4f6d', bev=.02)
def uvas(ep=0):
    sky('gold'); ground('#7fbf55', '#a3bf4f'); greens(31, ('#e88f3c', '#f2b04a', '#d9663c'), ('round',), 16); clouds(3, '#fff0e0')
    f_ = animal('fox', (X-.3, 0, 0), 1.2, .15, wave=1, look=.2); bob(f_, .2, 4)
    for x in (X-2.2, X+2.3): tube([(x, .5, 0), (x+.05, .5, 1.6), (x, .5, 3.4)], [.13, .11, .1], mat('#8a5a3a', .9, bump=.4))
    tube([(X-2.6, .5, 3.4), (X, .45, 3.55), (X+2.7, .5, 3.4)], .09, mat('#8a5a3a', .9, bump=.4)); r = random.Random(2)
    for i in range(30): x = r.uniform(X-2.6, X+2.6); sph((x, r.uniform(.1, .9), 3.5+r.uniform(-.1, .25)), (.3, .22, .08), r.choice(('#5fae48', '#4f9a45', '#7cc653')), rot=(r.uniform(-.7, .7), r.uniform(-.7, .7), r.uniform(0, 6)))
    for cx, s_ in ((X+.75, 1.1), (X-1.3, .8), (X+1.8, .8)):
        for i in range(30):
            k = i/30; q = .27*(1-k)*s_; a = i*2.4; sph((cx+math.cos(a)*q, .25+math.sin(a)*q, 3.25-k*.85*s_), .105*s_, mat('#7a3fc0', .18, coat=1, sss=.1))
def robo(ep=0):
    sky(('dusk', 'day', 'pink')[ep]); cidade(-2); box((1, 2, -.25), (9, 5.5, .25), mat('#c9c4f0', .35, coat=.4)); clouds(4, '#ffd3e8' if ep == 0 else '#ffffff')
    robot((X, 0, 0), 1.15, .05, wave=1); robot((X+1.8, .9, 0), .75, -.3, col='#ff819d', col2='#64DCD5'); robot((X-1.7, .8, 0), .62, .35, col='#A78BFA', wave=ep)
    if ep: animal('cat', (X+1.15, -.9, 0), .5, -.2, col='#ff9a3d')
    r = random.Random(3)
    for i in range(7): x = -5+i*1.9; e = empty((x, 4.6, .55)); n = 9; [box((math.cos(j*math.tau/n)*.55, 0, math.sin(j*math.tau/n)*.55), (.13, .12, .13), mat(('#FFD34E', '#64DCD5', '#ff819d')[i % 3], .3, metal=.3), e, (0, -j*math.tau/n, 0), .03) for j in range(n)]; ring((0, 0, 0), .42, .14, mat(('#FFD34E', '#64DCD5', '#ff819d')[i % 3], .3, metal=.3), e, (math.pi/2, 0, 0)); ANIM.append(lambda t, e=e, i=i: setattr(e.rotation_euler, 'y', t*(1 if i % 2 else -1)))
def arca(ep=0):
    sky('gold'); w_ = ground('#3f9fd8', '#2f86c8', amp=.16, flat=0, f=.5, bump=.4, rough=.12); clouds(5, '#fff0e6', 4)
    for i, c in enumerate(('#ff5d6c', '#ff9a3d', '#FFD34E', '#6cc65f', '#4a9ff0', '#8f63e8')): 
        R_ = 15-i*.62; tube([(math.cos(a)*R_-3, 32, math.sin(a)*R_-1) for a in [k*math.pi/12 for k in range(13)]], .33, mat(c, .6, emit=.5))
    A = empty((X, .8, -.1)); W = mat('#b5733c', .75, bump=.4, scale=3); drift(A, (0, 0, .1), 1.6)
    for i in range(6):
        k = i/5; L_ = 2.25+k*.75; sph((0, .2, .2+i*.2), (L_, 1.0+k*.25, .22), W, A)
    ring((0, .2, 1.32), 1, .1, '#8a5227', A, sc=(3.02, 1.25, 1)); box((.6, .6, 1.95), (1.15, .6, .6), '#e0a868', A, bev=.06); 
    for x in (-1, 1): box((.6+x*.6, .6, 2.85), (.85, .8, .08), '#c0503f', A, (0, x*.6, 0), .04)
    kid((-1.05, -.35, 1.15), .85, .1, A, skin='#d9a072', hair='#f3f0ee', style='short', robe=True, top='#7a5fc0', beard='#f6f3f1', wave=1)
    animal('lion', (.1, -.5, 1.1), .62, 0, A); animal('elephant', (1.3, -.45, 1.05), .78, -.15, A); animal('sheep', (2.3, -.1, 1.15), .5, -.2, A); animal('panda', (-2.0, 0, 1.1), .52, .25, A); bird((-.1, .1, 2.5), .5, 0, A, '#ffffff')
def lab(ep=0):
    world('#8f8ae0', '#c9c4ff', '#ffe9d8', .55); sun((.7, -.3, .4), 1.6); area((-2, -5, 5), (X, 0, 1.4), 420, 3, '#fff2e0'); area((X+3, 2, 4), (X, 0, 1.5), 260, 2, '#8ff5ee')
    box((0, 0, -.1), (14, 9, .1), mat('#e9d3b8', .5, coat=.3)); box((0, 4.6, 4), (14, .1, 4.2), mat('#6f63c9', .8)); 
    for z in (2.1, 3.5):
        box((-1.6, 4.2, z), (4.8, .35, .06), '#e0a868', bev=.03); r = random.Random(int(z*9))
        for i in range(12):
            x = -6+i*.8; c = r.choice(('#64DCD5', '#ff819d', '#FFD34E', '#A78BFA', '#7cc653'))
            if r.random() < .5: sph((x, 4.1, z+.3), .24, mat(c, .1, coat=1, emit=.15)); cyl((x, 4.1, z+.6), .07, .3, mat('#ffffff', .1, coat=1))
            else: [box((x-.15+j*.13, 4.15, z+.35), (.055, .2, .3), r.choice(('#ff819d', '#FFD34E', '#64DCD5', '#f5f0ff')), bev=.015) for j in range(3)]
    kid((X, .5, .0), 1.12, .05, skin='#f0be9a', hair='#c0502a', style='bun', top='#64DCD5', coat_='#ffffff', iris='#2f8a6a', wave=1)
    box((X, -.75, .62), (2.3, .5, .07), mat('#fff6ea', .3, coat=.6), bev=.05); [box((X+x, -.75, .3), (.08, .4, .3), '#A78BFA') for x in (-2, 2)]
    for x, c, s_ in ((-1.5, '#ff819d', 1.15), (1.35, '#7cf06a', 1.3), (1.95, '#FFD34E', .8)):
        sph((X+x, -.8, .69+.26*s_), .27*s_, mat(c, .08, coat=1, emit=.35)); cyl((X+x, -.8, .69+.62*s_), .08*s_, .35*s_, mat('#eafcff', .1, coat=1))
        for i in range(6): o = sph((X+x+math.sin(i*2)*.12, -.8, 1.4+i*.22*s_), .045+.02*(i % 3), mat(c, .1, coat=1, emit=.3)); drift(o, (.05, 0, .12), 2, i)
    R_ = empty((X-2.3, 1.7, 1.2)); robot((X-2.4, 1.2, 0), .7, .4, col='#FFD34E', col2='#ff819d', wave=1)
def corrida(ep=0):
    sky('gold'); ground('#e9b06a', '#d9985a', amp=.8, f=.12); clouds(4, '#fff0e6'); box((1, .1, .0), (30, 2.6, .04), mat('#4a4668', .8, bump=.2, scale=20), bev=0)
    for i in range(24): box((-14+i*1.4, .1, .05), (.4, .06, .01), '#ffffff', bev=0)
    scatter(lambda x, y, z, r: rock((x, y, z+.4), r.uniform(.8, 2.2), r.choice(('#d9764f', '#c9654a', '#e08d5a'))), 16, (-14, 15), (6, 18), 4, 5, hz); scatter(lambda x, y, z, r: [tube([(x, y, z), (x, y, z+1.6)], .2, '#4fa35b'), tube([(x, y, z+.7), (x+.5, y, z+.75), (x+.5, y, z+1.3)], .13, '#4fa35b')], 9, (-9, 10), (3.4, 8), 3, 6, hz)
    car((X-.5, -.6, .04), 1.05, .55); car((X+2.2, 1.0, .04), .95, .5, col='#3f8cf0'); car((X-2.6, 1.7, .04), .85, .55, col='#7ccf5a')
def lua(ep=0):
    sky('night'); stars(200); ground('#4a55a8', '#3b4594'); m = sph((-5.2, 24, 6.6), 2.7, mat('#fff0c2', .8, emit=1.1)); clouds(5, '#8f86d8', 6); greens(14, ('#3f6f9a', '#4a7fae', '#34608f'), ('pine', 'round'), 14, flowers=False)
    animal('bear', (X, .1, 0), 1.15, .05, sleepy=True); animal('hare', (X+1.35, -.1, 0), .7, -.3, sleepy=True); bird((X-1.2, -.3, 0), .8, col='#64DCD5')
    r = random.Random(8)
    for i in range(16): o = sph((r.uniform(-5, 6), r.uniform(-1.5, 4), r.uniform(.6, 3)), .045, mat('#ffe58a', emit=9)); drift(o, (.3, 0, .3), 1, i)
    for x, y in ((X-2, .8), (X+2.4, .9), (-2.6, 1.5)): mushroom((x, y, 0), .8, '#A78BFA', .35)
    area((-4, 5, 6), (X, 0, 1), 260, 3, '#fff0c2')
def davi(ep=0):
    sky('day'); ground('#a6cf62', '#8fbd55', amp=.8); clouds(5, seed=12); greens(41, ('#7fae5a', '#93b866'), ('round',), 10, flowers=True)
    kid((X-.2, 0, 0), 1.15, .1, skin='#b87748', hair='#5a2f18', style='curly', robe=True, top='#f0d9b0', scarf='#4a9ff0', boots='#7a4526', wave=1); tube([(X-.95, -.25, 0), (X-.95, -.2, 1.6), (X-.95, -.2, 2.3), (X-1.2, -.2, 2.55), (X-1.4, -.2, 2.3)], .055, '#8a5227')
    for q in ((X+1.4, .1, .95, -.35), (X-2.1, .9, .8, .4), (X+2.7, 1.7, .85, -.5), (-3.6, 4, .9, .3), (-1.3, 6, .9, .1)): animal('sheep', (q[0], q[1], hz(q[0], q[1])), q[2], q[3], quad=True)
def trem(ep=0):
    sky('pink'); ground('#8fd46a', '#6bbd62', amp=1.0); clouds(5); greens(51, ('#3f9a66', '#58b070'), ('pine',), 18, (4, 15))
    for x, s_ in ((-9, 6), (-3, 8), (6, 7), (12, 9)): cone((x, 27, s_*.7), s_*.85, s_*1.5, mat('#8f8ad0', .9, bump=.5, scale=1)); cone((x, 26.9, s_*1.2), s_*.33, s_*.55, '#ffffff')
    for y in (-.45, .45): box((0, y+.4, .1), (16, .05, .05), mat('#9a9ab8', .3, metal=.8), bev=.02)
    for i in range(40): box((-13+i*.68, .4, .04), (.13, .75, .04), '#8a5a3a', bev=.02)
    T = empty((X-.9, .4, .12), None, 1.1); bob(T, .025, 11); A = mat('#ff5d6c', .25, coat=1); B = mat('#2f6fe0', .25, coat=1); Y = mat('#FFD34E', .3, metal=.3)
    cyl((-.1, 0, .95), .52, 1.5, A, T, (0, math.pi/2, 0), .08); sph((-.88, 0, .95), (.2, .5, .5), A, T); box((1.0, 0, 1.1), (.5, .6, .75), B, T, bev=.1); box((1.0, 0, 1.95), (.62, .72, .07), Y, T, bev=.05); box((1.0, -.6, 1.35), (.28, .04, .28), mat('#fff3c4', emit=.6), T, bev=.04); box((.2, 0, .42), (1.25, .5, .12), '#3a3560', T); cyl((-.5, 0, 1.65), .15, .55, Y, T); cone((-.5, 0, 1.95), .28, -.35, Y, T); sph((.1, 0, 1.5), (.18, .18, .16), Y, T)
    for x in (-.75, -.1, .95): e = empty((x, -.52, .32), T); cyl((0, 0, 0), .32, .12, Y, e, (math.pi/2, 0, 0)); box((0, -.07, 0), (.26, .02, .04), '#ff5d6c', e, bev=.01); ANIM.append(lambda t, e=e: setattr(e.rotation_euler, 'y', -t*5))
    F = empty((-1.0, 0, .95), T); F.rotation_euler.z = -math.pi/2+.55; eye(F, (-.2, -.1, .12), .15); eye(F, (.2, -.1, .12), .15); smile(F, -.14, -.16, .18, False, '#7a1f33', .025)
    for i in range(3):
        W = empty((X+1.6+i*1.9, .4, .12), None, 1.1); bob(W, .025, 11, i); box((0, 0, .65), (.72, .55, .32), ('#64DCD5', '#A78BFA', '#FFD34E')[i], W, bev=.1); [cyl((x, -.5, .28), .24, .1, '#3a3560', W, (math.pi/2, 0, 0)) for x in (-.4, .4)]; animal(('panda', 'lion', 'pig')[i], (0, 0, .5), .62, -.3, W, wave=1)
    for i in range(6): c = sph((X-1.5+i*.45, .4, 2.6+i*.4), .22+i*.09, mat('#ffffff', 1)); drift(c, (.15, 0, .1), 2, i)
def cogumelos(ep=0):
    sky('dusk'); ground('#3f8a6a', '#2f7560'); greens(61, ('#3f8f7a', '#5a6fc0', '#7a5fc0'), ('round', 'pine'), 22, (3.5, 14)); r = random.Random(5)
    for i, (x, y, s_) in enumerate(((X-2.3, 1.4, 2.0), (X+2.5, 1.8, 2.6), (-3.6, 3, 2.4), (X+3.2, -.5, .8), (-1.5, .8, .9), (-3, -.6, .7), (X-1.6, -1.1, .5))): mushroom((x, y, hz(x, y)), s_, ('#ff819d', '#A78BFA', '#64DCD5', '#FFD34E')[i % 4], .25)
    u = animal('unicorn', (X+.75, .1, 0), 1.1, -.2, wave=1); bob(u, .06, 4); arthurito((X-.75, -.1, 0), .95, .2, wave=0)
    for i in range(26): o = sph((r.uniform(-6, 7), r.uniform(-1.5, 5), r.uniform(.4, 4)), .04, mat('#fff0a0', emit=9)); drift(o, (.3, .1, .35), 1, i)

def balao(loc, s=1):
    R = empty(loc, None, s); o = sph((0, 0, 0), (1, 1, 1.12), '#7954E8', R); o.data.materials.append(mat('#fff1dc', .5)); o.data.materials.append(mat('#ff819d', .5))
    for f in o.data.polygons: a = (math.atan2(f.center.y, f.center.x)+math.pi)/math.tau; f.material_index = (int(a*12) % 4 if int(a*12) % 2 == 0 else 1) if int(a*12) % 4 != 0 else 0
    for v in o.data.vertices:
        if v.co.z < 0: k = 1+v.co.z*.45; v.co.x *= k; v.co.y *= k
    for x in (-.25, .25): tube([(x, 0, -1.05), (x*.7, 0, -1.6)], .02, '#fff1dc', R)
    box((0, 0, -1.75), (.25, .25, .18), '#a8683c', R, bev=.05); drift(R, (.1, 0, .25), .7)
def livro(ep=0):
    X = .95
    world('#1c1f6b', '#6f5fc9', '#ffb8a0', .9); sun((.8, .3, .7), 2.3, '#ffd2b0'); area((-3, -6, 4), (X, 0, 1.6), 330, 4, '#fff0dc'); area((X+3, 3, 4), (X, 0, 2), 420, 2, '#ffc890'); stars(120, 60)
    ground('#5fae58', '#8fc452', amp=.12); scatter(lambda x, y, z, r: tree((x, y, 0), r.uniform(.8, 1.25), r.choice(('#3f8a5a', '#4fa35b', '#6f7fd0')), 'round'), 11, (-13, -2.5), (7, 16), seed=71); scatter(lambda x, y, z, r: flower((x, y, 0), 1.1, r.choice(('#ff819d', '#ffffff', '#A78BFA', '#FFD34E'))), 26, (-6, 7), (-2, 5), 1.6, 5); clouds(6, '#d9b8ee', 4)
    for q in ((9.2, 22, 1, 4.4), (6.4, 23, 0, 3.2), (12.4, 22, 0, 3.4)): rock((q[0], q[1], q[2]), q[3], '#7a78ad'); sph((q[0], q[1], q[2]+q[3]*.52), (q[3]*.82, q[3]*.66, q[3]*.22), mat('#6cbb58', .9, bump=.5))
    castle((9.2, 22, 3.6), .8, '#ffe3c4', '#ff6f7d'); w_ = mat('#d8f4ff', .15, emit=.35)
    for x, z in ((6.6, 1.9), (12.2, 1.9)): 
        for i in range(4): tube([(x+i*.22, 19.8, z), (x+i*.22, 19.2, z-.4), (x+i*.23, 19.0, -.6)], [.12, .15, .18], w_)
    sph((9, 17, .1), (6.5, 2.6, .12), mat('#3f8fe0', .06, coat=1)); balao((4.3, 15, 6.9), .95)
    k = nori((X, 0, -.35), 1.36, .05, pose='hold'); livro_aberto(k, (0, -1.12, .92), 1.35, -.62)
    r = random.Random(3)
    for i in range(34):
        a = i/34; dx = math.sin(i*1.9)*(.15+a*1.9)
        if abs(dx) < 1.0 and a > .02: continue
        o = star((X+dx, -1.6+r.uniform(-.2, .4), 1.2+a*2.8), .035+.03*(i % 3), mat('#ffe48a', emit=4)); drift(o, (.08, 0, .15), 1.5, i)
    for i in range(26): sph((r.uniform(-5.2, -1.6), -2.4+r.uniform(-.3, .3), 3.95+r.uniform(-.25, .5)), (.24, .06, .13), r.choice(('#3f9a50', '#5fb84f', '#2f7f48')), rot=(r.uniform(-.6, .6), r.uniform(-.7, .7), r.uniform(-1, 1)))
    tube([(-6, -2.3, 4.7), (-3.6, -2.3, 4.35), (-1.5, -2.3, 4.45)], [.16, .1, .03], '#6b4630')

SCENES = dict(livro=livro, dinos=dinos, princesa=princesa, mar=mar, espaco=espaco, fazenda=fazenda, heroi=heroi, lebre=lebre, uvas=uvas, robo=robo, arca=arca, lab=lab, corrida=corrida, lua=lua, davi=davi, trem=trem, cogumelos=cogumelos)
CAM = dict(land=((.3, -8.8, 1.75), (.1, 0, 1.55), 40), port=((X, -9, 1.9), (X, 0, 1.0), 48), uni=((4.9, -5.6, 2.1), (1.0, 1.4, 1.45), 38))
OVR = {('livro', 'land'): ((.35, -8.2, 2.0), (.35, 0, 1.95), 39), ('livro', 'port'): ((.7, -9.5, 2.3), (.7, 0, 1.55), 48), ('livro', 'uni'): ((-2.6, -6, 2.4), (1.0, .8, 2.3), 38),
       ('arca', 'land'): ((.3, -11, 2.4), (.1, 0, 2.2), 40), ('arca', 'port'): ((X-.2, -12.5, 2.4), (X-.2, 0, 1.1), 48), ('arca', 'uni'): ((6, -8.5, 3), (X, .5, 1.9), 40), ('uvas', 'land'): ((.3, -9.8, 1.9), (.1, 0, 1.95), 40), ('uvas', 'port'): ((X, -10, 1.9), (X, 0, 1.4), 48),
       ('trem', 'land'): ((-.6, -10, 2), (.6, 0, 1.7), 40), ('trem', 'port'): ((-1.6, -9.5, 2), (X-.2, 0, 1.1), 48), ('corrida', 'port'): ((X-.3, -9.5, 2.2), (X-.1, 0, .6), 44), ('dinos', 'uni'): ((-3, -6, 2.0), (2.2, 1.5, 1.6), 38), ('princesa', 'uni'): ((4.2, -6.4, 1.8), (-.2, 3, 2.1), 34), ('lab', 'uni'): ((-1.6, -5.5, 2.2), (1.7, .6, 1.5), 40)}
def cam(name, kind):
    l, t, f = OVR.get((name, kind), CAM[kind]); camera(l, t, f, (X, -.2, 1.3), 2.0 if name != 'corrida' else 4)
