"""Kit de modelagem procedural do NOOR. Tudo aqui é geometria original (sem assets de terceiros)."""
import bpy, math, random
from mathutils import Vector, noise
V = Vector
ANIM = []          # funções t(segundos) -> None, avaliadas a cada quadro
_m = {}

def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c) + (1,)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); ANIM.clear(); random.seed(7)

def mat(col, rough=.45, sss=0, emit=0, metal=0, coat=0, glass=False, bump=0, col2=None, scale=3):
    k = (col, rough, sss, emit, metal, coat, glass, bump, col2, scale)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True
    nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); i = b.inputs
    i['Base Color'].default_value = hexc(col); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.25, .1, .06); i['Subsurface Scale'].default_value = .3
    if coat: i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .08
    if emit: i['Emission Color'].default_value = hexc(col); i['Emission Strength'].default_value = emit
    if glass: i['Alpha'].default_value = .12; i['Roughness'].default_value = .03; i['Coat Weight'].default_value = 1
    if bump or col2:
        tc = nt.nodes.new('ShaderNodeTexCoord'); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 4
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        if bump:
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; nt.links.new(n.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], i['Normal'])
        if col2:
            r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .62
            r.color_ramp.elements[0].color = hexc(col); r.color_ramp.elements[1].color = hexc(col2)
            nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], i['Base Color'])
    _m[k] = m; return m

def M(m): return mat(m) if isinstance(m, str) else m
def link(o, m=None, p=None):
    bpy.context.scene.collection.objects.link(o)
    if m is not None: o.data.materials.append(M(m))
    if p: o.parent = p
    return o
def empty(loc=(0, 0, 0), p=None, s=1, rz=0):
    o = bpy.data.objects.new('e', None); o.location = loc; o.scale = (s,)*3; o.rotation_euler.z = rz; return link(o, None, p)

_cache = {}
def _prim(kind):
    me = bpy.data.meshes.get('p_'+kind)
    if me: return me.copy()
    import bmesh
    b = bmesh.new()
    if kind == 'sph': bmesh.ops.create_uvsphere(b, u_segments=40, v_segments=24, radius=1)
    if kind == 'cube':
        bmesh.ops.create_cube(b, size=2)
    if kind == 'cyl': bmesh.ops.create_cone(b, cap_ends=True, segments=48, radius1=1, radius2=1, depth=2)
    if kind == 'cone': bmesh.ops.create_cone(b, cap_ends=True, segments=48, radius1=1, radius2=.04, depth=2)
    me = bpy.data.meshes.new('p_'+kind); b.to_mesh(me); b.free()
    for f in me.polygons: f.use_smooth = (kind == 'sph')
    me.use_fake_user = True; return me.copy()
def obj(kind, loc, sc, m, p=None, rot=(0, 0, 0), bev=0):
    o = bpy.data.objects.new(kind, _prim(kind)); o.location = loc; o.scale = sc if hasattr(sc, '__len__') else (sc,)*3; o.rotation_euler = rot
    link(o, m, p)
    if bev:
        # aplica escala na malha para o bevel ficar uniforme
        for v in o.data.vertices: v.co = V((v.co.x*o.scale.x, v.co.y*o.scale.y, v.co.z*o.scale.z))
        o.scale = (1, 1, 1); b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 5; b.limit_method = 'ANGLE'
        for f in o.data.polygons: f.use_smooth = True
        w = o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o
def sph(loc, sc, m, p=None, rot=(0, 0, 0)): return obj('sph', loc, sc, m, p, rot)
def box(loc, sc, m, p=None, rot=(0, 0, 0), bev=.08): return obj('cube', loc, sc, m, p, rot, bev)
def cyl(loc, r, h, m, p=None, rot=(0, 0, 0), bev=.04): return obj('cyl', loc, (r, r, h/2), m, p, rot, bev)
def cone(loc, r, h, m, p=None, rot=(0, 0, 0), bev=.03): return obj('cone', loc, (r, r, h/2), m, p, rot, bev)
def tube(pts, rad, m, p=None, cyc=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 8; c.use_fill_caps = True; c.resolution_u = 10
    s = c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u = True; s.order_u = 3; s.use_cyclic_u = cyc
    for i, q in enumerate(pts):
        s.points[i].co = (*q, 1); s.points[i].radius = rad[i] if hasattr(rad, '__len__') else rad
    o = link(bpy.data.objects.new('t', c), m, p)
    if not cyc:
        for i in (0, -1): sph(pts[i], rad[i] if hasattr(rad, '__len__') else rad, m, p)
    return o
def ring(loc, R, r, m, p=None, rot=(0, 0, 0), sc=(1, 1, 1)):
    e = empty(loc, p); e.rotation_euler = rot; e.scale = sc
    n = 24; tube([(R*math.cos(a*math.tau/n), R*math.sin(a*math.tau/n), 0) for a in range(n)], r, m, e, True); return e
def star(loc, r, m, p=None, rot=(math.pi/2, 0, 0), th=.28, face=False):
    """estrela fofinha de cinco pontas arredondadas"""
    import bmesh
    b = bmesh.new(); n = 5; vs = []
    for i in range(n*2):
        a = math.pi/2+i*math.pi/n; R = 1 if i % 2 == 0 else .56; vs.append(b.verts.new((R*math.cos(a), R*math.sin(a), 0)))
    f = b.faces.new(vs); r2 = bmesh.ops.extrude_face_region(b, geom=[f]); bmesh.ops.translate(b, vec=(0, 0, th*2), verts=[v for v in r2['geom'] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.translate(b, vec=(0, 0, -th), verts=b.verts); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    me = bpy.data.meshes.new('s'); b.to_mesh(me); b.free()
    for f in me.polygons: f.use_smooth = True
    o = bpy.data.objects.new('star', me); o.location = loc; o.scale = (r,)*3; o.rotation_euler = rot; link(o, m, p)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = .22; bv.segments = 3
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 2
    if face:
        for x in (-.24, .24):
            sph((x, .06, th+.06), (.09, .13, .06), mat('#2a1a4a', .15), o); sph((x+.03, .11, th+.11), .03, mat('#ffffff', emit=1), o)
        tube([(-.12, -.14, th+.07), (0, -.21, th+.08), (.12, -.14, th+.07)], .025, '#2a1a4a', o)
        for x in (-.4, .4): sph((x, -.1, th+.02), (.09, .06, .03), '#ff819d', o)
    return o

# ------------------------------------------------------------------ rostos
def eye(p, loc, r, iris='#5a3418', tilt=0, white=True, sleepy=False, lid=None):
    e = empty(loc, p); e.rotation_euler.z = tilt
    if sleepy: tube([(-r*.8, -r*.35, 0), (0, -r*.5, -r*.4), (r*.8, -r*.35, 0)], r*.13, '#2a1a3a', e); return e
    if white: sph((0, 0, 0), (r*.82, r*.45, r), mat('#ffffff', .12, coat=1), e)
    k = .62 if white else .95; y = -r*.3 if white else 0
    sph((0, y, -r*.02), (r*k, r*.28, r*k*1.18), mat(iris, .08, coat=1), e)
    sph((0, y-r*.12, -r*.02), (r*k*.62, r*.2, r*k*.78), mat('#120a1c', .05, coat=1), e)
    sph((r*.2, y-r*.27, r*.3), r*.17, mat('#ffffff', emit=1.6), e); sph((-r*.18, y-r*.29, -r*.28), r*.08, mat('#ffffff', emit=1), e)
    def blink(t, e=e, ph=random.random()*3): e.scale.z = .08 if (t+ph) % 3.1 < .12 else 1
    ANIM.append(blink); return e
def smile(p, y, z, w, open_=False, col='#5b2330', r=.02):
    if open_:
        o = sph((0, y+.015, z+w*.15), (w*.95, .07, w*.85), mat('#7a2238', .4), p)
        for v in o.data.vertices:
            if v.co.z > 0: v.co.z *= .12
        o = sph((0, y-.012, z+w*.15), (w*.8, .058, w*.3), mat('#ffffff', .2), p)
        for v in o.data.vertices:
            if v.co.z > 0: v.co.z *= .1
        sph((0, y-.008, z-w*.42), (w*.45, .05, w*.2), mat('#ff8ba0', .3), p)
    else: tube([(-w, y+.05, z+w*.35), (-w*.5, y, z-w*.12), (w*.5, y, z-w*.12), (w, y+.05, z+w*.35)], r, col, p)
def arm(root, side, sh, hand, r, m, hm, wave=False, bend=.12, hr=None):
    e = empty(sh, root); d = V(hand)-V(sh)
    tube([(0, 0, 0), tuple(d*.5+V((side*bend, 0, -bend*.5))), tuple(d)], [r*1.1, r, r*.9], m, e); sph(tuple(d*1.08), hr or r*1.25, hm, e)
    if wave: ANIM.append(lambda t, e=e: setattr(e.rotation_euler, 'y', math.sin(t*7)*.22))
    else: ANIM.append(lambda t, e=e, s=side: setattr(e.rotation_euler, 'x', math.sin(t*3+s)*.12))
    return e
def bob(o, amp=.05, sp=3, ph=0, rot=0):
    z = o.location.z; ry = o.rotation_euler.y
    def f(t):
        o.location.z = z+abs(math.sin(t*sp+ph))*amp
        if rot: o.rotation_euler.y = ry+math.sin(t*sp+ph)*rot
    ANIM.append(f)
def drift(o, d, sp=.6, ph=0):
    b = o.location.copy(); ANIM.append(lambda t: setattr(o, 'location', b+V(d)*math.sin(t*sp+ph)))
def travel(o, a, b, dur, hop=0, hs=6):
    a, b = V(a), V(b)
    def f(t):
        k = min(1, t/dur); o.location = a.lerp(b, k); o.location.z += abs(math.sin(t*hs))*hop
    ANIM.append(f)

# ------------------------------------------------------------------ personagens
def kid(loc=(0, 0, 0), s=1, rz=0, p=None, skin='#c98458', hair='#3a2015', style='curly', top='#7954E8', vest=None, pants='#2b2f6b', boots='#7a4526', iris='#5a3418',
        scarf=None, pack=None, robe=False, dress=None, cape=None, wave=0, happy=True, beard=None, mask=None, coat_=None, sleepy=False, look=0, hold=False):
    R = empty(loc, p, s, rz); sk = mat(skin, .42, sss=.18); T = mat(top, .75, bump=.12, scale=30)
    if robe:
        o = cone((0, 0, .62), .48, 1.3, T, R, bev=.1); o.data.vertices[0].co
        sph((0, 0, 1.0), (.34, .28, .3), T, R)
        for x in (-.16, .16): sph((x, -.16, .05), (.12, .2, .08), boots, R)
    else:
        for x in (-.15, .15):
            tube([(x, 0, .62), (x, 0, .28)], [.15, .12], dress and sk or mat(pants, .8), R); tube([(x, 0, .3), (x, 0, .12)], .115, mat(boots, .5), R); sph((x, -.08, .09), (.14, .22, .1), mat(boots, .5), R)
        sph((0, 0, .88), (.33, .27, .4), T, R)
        if dress:
            D = mat(dress, .6); cone((0, 0, .66), .56, .85, D, R, bev=.1); sph((0, 0, 1.0), (.3, .25, .26), D, R)
            ring((0, 0, .3), .5, .05, mat('#ffffff', .6), R)
        if coat_:
            C = mat(coat_, .7); cone((0, 0, .75), .47, .95, C, R, bev=.1); sph((0, .02, 1.0), (.36, .3, .3), C, R); box((0, -.3, .85), (.07, .1, .3), T, R, (.35, 0, 0), .03)
            for z in (.62, .8): sph((.14, -.4+(z-.5)*.3, z), .035, '#7954E8', R)
    if vest:
        W = mat(vest, .7, bump=.15, scale=25); 
        for x in (-1, 1):
            sph((x*.155, -.02, .9), (.2, .285, .4), W, R); box((x*.19, -.285, .82), (.075, .03, .065), mat(vest, .6), R, (.1, 0, x*.3), .02); sph((x*.19, -.325, .845), .018, '#7a4526', R)
        ring((0, 0, .6), .3, .045, '#7a4526', R, sc=(1, .85, 1)); box((0, -.29, .6), (.06, .02, .05), mat('#FFD34E', .25, metal=.6), R, bev=.015)
    sl = T if not coat_ else mat(coat_, .7)
    if hold:
        for q in (-1, 1): arm(R, q, (q*.3, 0, 1.05), (q*.5, -.62, .84), .085, sl, sk)
    elif wave: arm(R, 1, (.3, 0, 1.08), (.68, -.12, 1.5), .085, sl, sk, True)
    else: arm(R, 1, (.3, 0, 1.08), (.5, -.12, .72), .085, sl, sk)
    if not hold: arm(R, -1, (-.3, 0, 1.08), (-.5, -.12, .72), .085, sl, sk)
    if pack:
        P = mat(pack, .65, bump=.1, scale=20); box((0, .36, .95), (.3, .17, .34), P, R, bev=.11); box((0, .53, .82), (.2, .06, .15), P, R, bev=.05); tube([(-.3, .34, 1.36), (.3, .34, 1.36)], .1, '#64DCD5', R)
        for x in (-.2, .2): tube([(x, .22, 1.2), (x*1.05, -.12, 1.22), (x*1.1, -.3, .98), (x*1.1, -.22, .7)], .034, mat('#5b3bc4', .6), R)
    if cape:
        for i in range(7):
            x = (i-3)*.12; tube([(x*.5, .2, 1.2), (x*1.1, .42, .8), (x*1.7, .62, .25)], [.05, .1, .12], mat(cape, .55), R)
    if scarf:
        ring((0, 0, 1.2), .2, .085, mat(scarf, .85, bump=.3, scale=30), R); tube([(.12, -.22, 1.18), (.2, -.36, 1.05), (.17, -.36, .88)], [.06, .07, .08], mat(scarf, .85, bump=.3, scale=30), R)
    H = empty((0, 0, 1.28), R); H.rotation_euler.z = look; bpy_head(H, sk, hair, style, iris, happy, beard, mask, sleepy)
    ANIM.append(lambda t, H=H: setattr(H.rotation_euler, 'y', math.sin(t*2.1)*.06))
    return R
def bpy_head(H, sk, hair, style, iris, happy, beard, mask, sleepy):
    c = .5; sph((0, 0, c), (.56, .5, .53), sk, H); sph((0, -.03, c-.12), (.5, .455, .38), sk, H)
    for x in (-1, 1):
        sph((x*.56, .02, c-.04), (.08, .1, .13), sk, H)
        if mask: sph((x*.2, -.415, c+.03), (.2, .1, .17), mat(mask, .4), H)
        eye(H, (x*.2, -.455, c+.03), .135, iris, x*.28, sleepy=sleepy)
        sph((x*.34, -.4, c-.17), (.095, .03, .065), mat('#ff8a80', .6), H, (0, 0, x*.6))
        tube([(x*.11, -.475, c+.245), (x*.21, -.455, c+.285), (x*.32, -.39, c+.235)], [.016, .028, .014], hair, H)
    sph((0, -.52, c-.09), (.058, .055, .05), sk, H)
    smile(H, -.45, c-.2, .16, happy)
    h = mat(hair, .5, bump=.25, scale=9); rnd = random.Random(3)
    if style == 'curly':
        for i in range(110):
            a = rnd.uniform(0, math.tau); z = rnd.uniform(-.25, 1); q = math.sqrt(max(0, 1-z*z)); x, y = q*math.cos(a), q*math.sin(a)
            if y < -.1 and z < .62: continue
            if y < .25 and z < .25: continue
            r = rnd.uniform(.1, .15); sph((x*.52, y*.47+.02, c+.03+z*.5), r, h, H)
        for x, z, r in ((-.2, .47, .12), (-.02, .5, .13), (.17, .48, .11), (.06, .62, .12)): sph((x, -.36, c+z-.06), r, h, H)
    else:
        sph((0, .07, c+.08), (.6, .53, .54), h, H)
        for i in range(9):
            a = -1.15+i*.2875; sph((math.sin(a)*.42, -math.cos(a)*.33, c+.42-abs(a)*.1), (.17, .16, .13), h, H, (0, a*.5, 0))
        if style in ('long', 'bun', 'pony'):
            for x in (-1, 1): tube([(x*.5, -.08, c+.3), (x*.62, .02, c), (x*.55, .03, c-.35 if style == 'long' else c-.05)], [.13, .14, .1], h, H)
        if style == 'long': sph((0, .32, c-.15), (.48, .22, .5), h, H)
        if style == 'bun': 
            for x in (-1, 1): sph((x*.42, .08, c+.56), .22, h, H); ring((x*.36, .08, c+.44), .12, .035, '#FFD34E', H)
        if style == 'pony': sph((0, .55, c+.35), (.2, .24, .2), h, H); tube([(0, .6, c+.35), (0, .85, c+.1), (0, .8, c-.3)], [.14, .19, .05], h, H)
    if beard:
        b = mat(beard, .7, bump=.3, scale=8)
        for i in range(9):
            a = -1.25+i*.3125; tube([(math.sin(a)*.47, -math.cos(a)*.42, c-.16-math.cos(a)*.1), (math.sin(a)*.36, -math.cos(a)*.45, c-.62-.12*math.cos(a))], [.12, .07], b, H)
        for x in (-1, 1): tube([(0, -.53, c-.15), (x*.14, -.51, c-.16), (x*.26, -.44, c-.24)], [.05, .055, .02], b, H)
def arthurito(loc=(0, 0, 0), s=1, rz=0, p=None, wave=1, companion=True, look=0, suit=False):
    R = kid(loc, s, rz, p, vest='#FFC83A', top='#7954E8', scarf='#64DCD5', pack='#ff819d', pants='#3a3f8f', wave=wave, look=look) if not suit else astronaut_kid(loc, s, rz, p, wave)
    if companion:
        st = star((-.95, -.25, 1.95), .27, mat('#ffcf3a', .3, emit=.55, coat=.6), R, face=True); drift(st, (.05, 0, .13), 2.2)
        ANIM.append(lambda t: setattr(st.rotation_euler, 'y', math.sin(t*1.7)*.25))
    return R
def astronaut_kid(loc, s, rz, p=None, wave=1, col='#7954E8', **k):
    R = kid(loc, s, rz, p, top='#f4f4fb', pants='#f4f4fb', boots=col, wave=wave, **k)
    box((0, -.27, .9), (.15, .05, .1), mat(col, .3), R, bev=.03)
    for i, c in enumerate(('#FFD34E', '#64DCD5', '#FF819D')): sph((-.08+i*.08, -.325, .9), .025, mat(c, .2, emit=.6), R)
    box((0, .32, .95), (.27, .15, .33), mat('#dfe0f2', .4), R, bev=.08); ring((0, 0, 1.24), .3, .07, mat(col, .3), R)
    sph((0, 0, 1.8), (.76, .74, .74), mat('#ffffff', glass=True), R); return R

def nori(loc=(0, 0, 0), s=1, rz=0, p=None, pose='wave', happy=True, legs=True):
    """Nori, a estrela curiosa: mascote oficial da NOOR."""
    R = empty(loc, p, s, rz); Y = mat('#ffc52e', .38, sss=.12, emit=.16, coat=.35, bump=.05, scale=20); B = empty((0, 0, 1.45), R)
    st = star((0, 0, 0), 1.5, Y, B, th=.2)
    yf = -.44
    sph((0, -.02, -.02), (.7, .44, .66), Y, B)
    for x in (-1, 1):
        e = empty((x*.27, yf, .13), B); e.rotation_euler.z = x*.2
        sph((0, 0, 0), (.115, .055, .16), mat('#4a230f', .08, coat=1), e); sph((0, -.02, -.05), (.085, .045, .085), mat('#8a4a1c', .1, coat=1), e)
        sph((x*.0+.035, -.058, .065), .04, mat('#ffffff', emit=2), e); sph((-.035, -.058, -.06), .018, mat('#ffffff', emit=1.5), e)
        ANIM.append(lambda t, e=e: setattr(e.scale, 'z', .08 if t % 3.3 < .12 else 1))
        sph((x*.47, yf+.1, -.12), (.13, .05, .09), mat('#ff8a5c', .6), B, (0, 0, x*.5)); tube([(x*.18, yf+.02, .37), (x*.27, yf+.02, .41), (x*.36, yf+.06, .37)], [.014, .024, .014], '#b5651d', B)
    if happy: smile(B, yf-.02, -.13, .17, True)
    else: sph((0, yf-.01, -.17), (.045, .03, .055), '#7a2a18', B)
    if legs:
        for x in (-.3, .3): tube([(x, 0, .75), (x*1.05, -.02, .2)], [.2, .15], Y, R); sph((x*1.05, -.1, .12), (.19, .26, .13), mat('#7954E8', .5), R); ring((x*1.05, -.02, .27), .15, .045, '#64DCD5', R)
    if pose == 'hold':
        for x in (-1, 1): tube([(x*.75, -.2, -.28), (x*.9, -.62, -.62), (x*.66, -.98, -.62)], [.2, .17, .15], Y, B); sph((x*.6, -1.08, -.6), (.2, .16, .17), Y, B)
    else:
        e = arm(R, 1, (.95, -.12, 1.6), (1.35, -.3, 2.05), .13, Y, Y, True, .08, .17); arm(R, -1, (-.8, -.2, 1.15), (-1.05, -.42, .8), .13, Y, Y, False, .08, .17)
    ANIM.append(lambda t: setattr(B.rotation_euler, 'y', math.sin(t*2)*.05)); return R
def livro_aberto(p, loc, s=1, tilt=-.5):
    B = empty(loc, p, s); B.rotation_euler.x = tilt
    for q in (-1, 1):
        P = empty((0, 0, 0), B); P.rotation_euler.y = -q*.3; box((q*.36, 0, -.05), (.37, .3, .022), mat('#1f6b4f', .5, bump=.1, scale=20), P, bev=.02); box((q*.34, 0, .0), (.33, .27, .035), mat('#fff3d6', .6, emit=.35), P, bev=.02)
        for j in range(4): box((q*.34, -.16+j*.1, .038), (.22, .012, .003), '#d9b98a', P, bev=0)
        if q > 0: star((q*.36, 0, -.085), .12, mat('#FFD34E', .3, emit=.4), P, rot=(math.pi, 0, 0))
    l = bpy.data.lights.new('g', 'POINT'); l.energy = 26*s*s; l.color = (1, .75, .3); l.shadow_soft_size = .3; link(bpy.data.objects.new('g', l), None, B).location = (0, -.05, .4); return B

def animal(kind, loc=(0, 0, 0), s=1, rz=0, p=None, wave=0, col=None, look=0, sleepy=False, quad=False):
    """bípede fofo (ou quadrúpede) parametrizado por espécie"""
    C = dict(lion='#f2a83b', fox='#f0702c', panda='#fbf8f2', unicorn='#fdf3ff', hare='#c9a07c', sheep='#fff8ec', cow='#fffaf2', pig='#ffa9b8', bear='#a8683c', cat='#8d86b8', dog='#d99a5b', elephant='#93a7cf', monkey='#8a5433')
    col = col or C[kind]; F = mat(col, .7, sss=.05, bump=.1, scale=14); L = mat({'fox': '#fff2e2', 'panda': '#fbf8f2', 'pig': '#ffc4cd', 'sheep': '#f3c9a8', 'cow': '#ffc9c4', 'unicorn': '#ffe0ee', 'elephant': '#b5c4e2', 'monkey': '#f0c79a'}.get(kind, '#ffe6bd'), .65)
    D = mat({'panda': '#2a2735', 'fox': '#4a2418'}.get(kind, col), .7); R = empty(loc, p, s, rz)
    if quad:
        W = mat(col, .85, bump=.2, scale=6); sph((0, .3, .72), (.42, .62, .42), W, R)
        if kind == 'sheep':
            for i in range(70):
                a = i*2.4; z = 1-2*(i+.5)/70; q = math.sqrt(1-z*z); sph((q*math.cos(a)*.42, .3+q*math.sin(a)*.6, .76+z*.4), .16, W, R)
        if kind == 'cow':
            for q in ((.38, .1, .85, .2), (-.36, .5, .8, .24), (.3, .7, .95, .18)): sph(q[:3], (q[3]*.55, q[3], q[3]), '#4a3230', R)
        for x in (-.22, .22):
            for y in (-.08, .68): tube([(x, y, .5), (x, y, .1)], [.12, .1], {'sheep': '#5b4640'}.get(kind, F), R); sph((x, y-.02, .06), (.12, .13, .08), '#5b4038', R)
        hz, hy = .82, -.35
    else:
        for x in (-.18, .18): sph((x, -.08, .1), (.17, .25, .13), D, R); tube([(x, 0, .4), (x, 0, .15)], .15, D, R)
        sph((0, 0, .62), (.4, .34, .46), F, R); sph((0, -.1, .6), (.29, .27, .35), L, R)
        arm(R, 1, (.33, 0, .88), (.68, -.12, 1.25) if wave else (.52, -.18, .55), .095, D, D, wave); arm(R, -1, (-.33, 0, .88), (-.52, -.18, .55), .095, D, D)
        hz, hy = 1.0, 0
    H = empty((0, hy, hz), R); H.rotation_euler.z = look; c = .42
    if kind == 'lion':
        mm = mat('#b5541c', .8, bump=.2, scale=9)
        for i in range(18):
            a = i*math.tau/18; sph((math.cos(a)*.58, .1, c+math.sin(a)*.56), (.2, .2, .2), mm, H)
        sph((0, .2, c), (.62, .35, .6), mm, H)
    hs = mat({'sheep': '#f3c9a8'}.get(kind, col), .7, sss=.05); sph((0, 0, c), (.56, .48, .5), hs, H)
    if kind == 'sheep':
        for i in range(16):
            a = i*.42-.1; sph((math.cos(a)*.42, .02, c+.18+math.sin(a)*.32), .18, F, H)
    if kind == 'cow': sph((.3, -.22, c+.22), (.24, .24, .26), '#4a3230', H)
    if kind == 'fox':
        for x in (-1, 1): sph((x*.27, -.17, c-.16), (.29, .3, .25), L, H)
    big = kind in ('cow', 'pig'); sph((0, -.43, c-.17), (.26, .16, .17) if big else (.2, .16, .14), L, H)
    if kind == 'fox': tube([(0, -.4, c-.13), (0, -.7, c-.14)], [.17, .06], L, H)
    ny = {'fox': -.76, 'cow': -.57, 'pig': -.58}.get(kind, -.585)
    if big:
        for x in (-.09, .09): sph((x, ny, c-.13), (.032, .02, .045), '#8a4a55', H)
    elif kind != 'elephant': sph((0, ny, c-.09), (.075, .05, .055), mat({'unicorn': '#ff9ac0', 'cat': '#ff9ac0'}.get(kind, '#2a1a1f'), .15, coat=1), H)
    smile(H, ny+.02 if kind != 'fox' else -.56, c-.26, .1, False, '#4a2028', .016)
    for x in (-1, 1):
        if kind == 'panda': sph((x*.22, -.38, c+.05), (.17, .12, .2), D, H, (0, -x*.5, 0))
        eye(H, (x*.21, -.445, c+.08), .115, {'unicorn': '#7954E8', 'cat': '#2f9d8f'}.get(kind, '#4a2a18'), x*.3, sleepy=sleepy); sph((x*.37, -.37, c-.1), (.075, .03, .05), '#ff9aa8', H, (0, 0, x*.6))
        if kind in ('lion', 'panda', 'bear', 'dog', 'monkey'): 
            k = (x*.42, .02, c+.42) if kind != 'monkey' else (x*.58, .02, c+.05); sph(k, (.17, .1, .17), D if kind != 'lion' else F, H); sph((k[0], k[1]-.07, k[2]), (.1, .05, .1), L, H)
        if kind in ('fox', 'cat'): cone((x*.34, .02, c+.55), .2, .46, F, H, (0, x*.3, 0), bev=.06); cone((x*.34, -.1, c+.52), .12, .3, L, H, (0, x*.3, 0), bev=.04)
        if kind == 'hare': 
            tube([(x*.18, .04, c+.4), (x*.24, .06, c+.8), (x*.34, .02, c+1.12)], [.09, .13, .07], F, H); tube([(x*.18, -.05, c+.5), (x*.24, -.05, c+.8), (x*.33, -.05, c+1.05)], [.04, .07, .03], '#ffb3b8', H)
        if kind in ('sheep', 'cow', 'pig'): tube([(x*.42, .02, c+.2), (x*.68, -.02, c+.16)], [.13, .07], hs, H)
        if kind == 'cow': tube([(x*.26, 0, c+.42), (x*.36, 0, c+.62)], [.07, .04], '#ead6b0', H)
        if kind == 'unicorn': cone((x*.3, .02, c+.52), .12, .32, F, H, (0, x*.25, 0), bev=.04)
        if kind == 'elephant': sph((x*.68, .12, c+.05), (.36, .08, .4), F, H, (0, 0, -x*.3)); sph((x*.68, .06, c+.05), (.26, .07, .3), '#ffb9c6', H, (0, 0, -x*.3))
    if kind == 'elephant': tube([(0, -.42, c-.05), (0, -.72, c-.25), (0, -.8, c-.5), (.05, -.95, c-.6)], [.15, .12, .1, .08], F, H)
    if kind == 'unicorn':
        g = mat('#FFD34E', .25, metal=.3); cone((0, -.3, c+.66), .09, .5, g, H, (.35, 0, 0), bev=.02)
        for i, k in enumerate(('#FF819D', '#A78BFA', '#64DCD5', '#FF819D', '#A78BFA')): a = i*.42; tube([(0, .1+i*.08, c+.5-i*.06), (.2, .3+i*.06, c+.4-i*.18), (.12, .5, c+.1-i*.2)], [.12, .15, .05], k, H)
        sph((.08, -.3, c+.42), (.18, .14, .12), '#FF819D', H)
    if kind == 'fox' and not quad: tube([(0, .3, .35), (.45, .6, .45), (.75, .55, .95)], [.1, .2, .18], F, R); sph((.78, .54, 1.05), (.16, .16, .2), L, R)
    ANIM.append(lambda t, H=H, q=random.random()*3: setattr(H.rotation_euler, 'y', math.sin(t*2+q)*.07)); return R

def dino(loc=(0, 0, 0), s=1, rz=0, p=None, col='#54c08a', spk='#FFD34E', belly='#dff5c8', wave=0, long=False, wings=None, sleepy=False):
    R = empty(loc, p, s, rz); F = mat(col, .5, sss=.08, col2=None, bump=.12, scale=10); B = mat(belly, .6)
    if long:
        sph((0, .4, .95), (.62, .95, .6), F, R); sph((0, .25, .8), (.5, .8, .5), B, R)
        for x in (-.36, .36):
            for y in (-.15, .95): tube([(x, y, .7), (x, y, .12)], [.22, .19], F, R); sph((x, y-.08, .08), (.21, .24, .1), F, R)
        tube([(0, 1.1, .95), (0, 1.8, .7), (.3, 2.5, .8)], [.45, .22, .05], F, R); tube([(0, -.3, 1.2), (0, -.62, 1.9), (0, -.6, 2.7)], [.42, .27, .24], F, R); H = empty((0, -.68, 2.75), R, .85); sp = []
    else:
        for x in (-.24, .24): tube([(x, .02, .5), (x, -.02, .15)], [.24, .17], F, R); sph((x, -.12, .1), (.19, .28, .12), F, R)
        sph((0, .02, .82), (.46, .42, .55), F, R); sph((0, -.13, .76), (.33, .33, .43), B, R); tube([(0, .3, .5), (.1, .85, .28), (.4, 1.25, .35)], [.34, .2, .05], F, R)
        arm(R, 1, (.36, -.1, 1.02), (.66, -.25, 1.35) if wave else (.5, -.4, .85), .085, F, F, wave); arm(R, -1, (-.36, -.1, 1.02), (-.5, -.4, .85), .085, F, F); H = empty((0, -.06, 1.25), R)
        sp = [(0, .42, 1.1), (0, .46, .85), (0, .55, .62)]
    c = .4; sph((0, .02, c+.05), (.5, .47, .46), F, H); sph((0, -.3, c-.12), (.42, .36, .28), F, H); sph((0, -.3, c-.24), (.37, .33, .2), B, H)
    for x in (-1, 1): eye(H, (x*.23, -.37, c+.2), .14, '#3a2a14', x*.3, sleepy=sleepy); sph((x*.1, -.645, c-.02), (.025, .02, .03), '#234a38', H); sph((x*.34, -.47, c-.08), (.07, .04, .05), '#ff9f8f', H)
    smile(H, -.65, c-.2, .16, False, '#234a38', .017)
    for q in [(0, .1, c+.5), (0, .35, c+.38), (0, .5, c+.15)]: sph(q, (.06, .15, .17), mat(spk, .45), H)
    for q in sp: sph(q, (.06, .15, .16), mat(spk, .45), R)
    if wings:
        for x in (-1, 1):
            e = empty((x*.3, .35, 1.0), R)
            for i in range(4): tube([(0, 0, 0), (x*(.5-i*.05), .1, .55-i*.25), (x*(.95-i*.12), .15, .5-i*.32)], [.08, .13, .04], wings, e)
            ANIM.append(lambda t, e=e, x=x: setattr(e.rotation_euler, 'y', math.sin(t*5)*.25*x))
            cone((x*.22, .12, c+.55), .08, .32, '#fff0c8', H, (-.3, x*.25, 0))
    ANIM.append(lambda t, H=H: setattr(H.rotation_euler, 'y', math.sin(t*2)*.06)); return R

def robot(loc=(0, 0, 0), s=1, rz=0, p=None, col='#64DCD5', col2='#FFD34E', wave=0):
    R = empty(loc, p, s, rz); A = mat(col, .28, metal=.25, coat=.7); W = mat('#f3f3fb', .3, coat=.6); G = mat('#5a5f86', .35, metal=.7)
    for x in (-.2, .2): cyl((x, 0, .3), .08, .4, G, R); box((x, -.05, .1), (.15, .22, .1), A, R, bev=.07)
    box((0, 0, .78), (.38, .28, .32), A, R, bev=.15); box((0, -.27, .8), (.22, .04, .17), W, R, bev=.04); star((0, -.34, .8), .1, mat(col2, .3, emit=.8), R)
    arm(R, 1, (.42, 0, .95), (.78, -.1, 1.35) if wave else (.62, -.12, .6), .06, G, A, wave, hr=.13); arm(R, -1, (-.42, 0, .95), (-.62, -.12, .6), .06, G, A, hr=.13)
    cyl((0, 0, 1.14), .1, .12, G, R); H = empty((0, 0, 1.2), R); box((0, 0, .4), (.56, .42, .4), W, H, bev=.2); box((0, -.36, .4), (.44, .1, .28), mat('#1d1a4a', .1, coat=1), H, bev=.12)
    for x in (-1, 1):
        g = mat('#7ff5ee', .3, emit=2.2); e = sph((x*.19, -.455, .44), (.075, .03, .11), g, H); ANIM.append(lambda t, e=e: setattr(e.scale, 'z', .012 if t % 2.7 < .12 else .11)); cyl((x*.6, 0, .4), .15, .12, A, H, (0, math.pi/2, 0))
    tube([(-.09, -.465, .28), (0, -.47, .24), (.09, -.465, .28)], .018, mat('#7ff5ee', emit=2.2), H); tube([(0, 0, .78), (0, 0, 1.02)], .025, G, H); sph((0, 0, 1.08), .09, mat(col2, .3, emit=1.4), H)
    ANIM.append(lambda t: setattr(H.rotation_euler, 'z', math.sin(t*1.4)*.2)); return R

def car(loc=(0, 0, 0), s=1, rz=0, p=None, col='#ff5a5f', num=False, body='car'):
    R = empty(loc, p, s, rz); A = mat(col, .2, coat=1); K = mat('#24222f', .7); W = mat('#f5f5fa', .25, coat=.5); G = mat('#bfe9ff', .06, coat=1)
    box((0, 0, .48), (.62, 1.0, .28), A, R, bev=.22); box((0, .18, .92), (.5, .58, .32), A, R, bev=.24); box((0, -.36, .93), (.43, .1, .23), W, R, (-.25, 0, 0), .1)
    for x in (-1, 1):
        eye(R, (x*.2, -.47, .95), .19, '#3b6fd6'); sph((x*.42, -.95, .55), (.13, .08, .13), mat('#fff4c4', .2, emit=1), R)
        box((x*.5, .2, .96), (.03, .36, .17), G, R, bev=.03)
        for y in (-.6, .62):
            e = empty((x*.62, y, .26), R); cyl((0, 0, 0), .27, .22, K, e, (0, math.pi/2, 0), .07); cyl((x*.09, 0, 0), .14, .1, mat('#FFD34E', .3), e, (0, math.pi/2, 0), .03); ANIM.append(lambda t, e=e: setattr(e.rotation_euler, 'x', t*9))
    smile(R, -1.0, .42, .26, False, '#4a1020', .035); box((0, .95, .95), (.55, .12, .04), W, R, bev=.03)
    for x in (-.35, .35): box((x, .95, .82), (.04, .06, .12), W, R, bev=.02)
    box((0, -.62, .755), (.13, .3, .015), W, R, bev=.01); bob(R, .025, 13); return R

def fish(loc, s=1, rz=0, p=None, col='#ff9a3d', col2='#ffffff'):
    R = empty(loc, p, s, rz); F = mat(col, .35, coat=.5, sss=.05); f2 = mat('#ff6f61' if col == '#ff9a3d' else col2, .4)
    sph((0, 0, 0), (.62, .3, .44), F, R); sph((.12, 0, 0), (.13, .312, .42), col2, R); sph((-.75, 0, .17), (.26, .05, .16), f2, R, (0, .6, 0)); sph((-.75, 0, -.17), (.26, .05, .16), f2, R, (0, -.6, 0)); sph((-.05, 0, .45), (.28, .05, .17), f2, R); sph((.05, -.3, -.12), (.17, .04, .1), f2, R, (0, .5, 0))
    eye(R, (.36, -.215, .1), .12, '#22306b', .35); tube([(.44, -.21, -.13), (.5, -.16, -.15), (.56, -.1, -.1)], .015, '#7a2a18', R); drift(R, (.15, 0, .1), 1.3, loc[0]); return R
def octopus(loc, s=1, rz=0, p=None, col='#A78BFA', wave=1):
    R = empty(loc, p, s, rz); F = mat(col, .4, sss=.12, coat=.3); sph((0, 0, 1.0), (.6, .55, .62), F, R); sph((0, 0, .65), (.45, .42, .3), F, R)
    for i in range(8):
        a = i*math.tau/8+.2; x, y = math.cos(a), math.sin(a); e = empty((0, 0, .55), R); tube([(x*.25, y*.25, 0), (x*.6, y*.6, -.32), (x*.9, y*.9, -.42), (x*1.1, y*1.1, -.2)], [.17, .14, .1, .05], F, e); ANIM.append(lambda t, e=e, i=i: setattr(e.rotation_euler, 'z', math.sin(t*1.6+i)*.12))
    for x in (-1, 1): eye(R, (x*.22, -.5, 1.0), .16, '#3a1f7a', x*.25); sph((x*.4, -.42, .8), (.09, .04, .06), '#ff819d', R)
    smile(R, -.52, .77, .12, True); bob(R, .1, 1.4); return R
def turtle(loc, s=1, rz=0, p=None):
    R = empty(loc, p, s, rz); F = mat('#8fce6a', .5, sss=.06); S = mat('#b0713a', .4, coat=.4); sph((0, .25, .6), (.55, .62, .46), S, R); ring((0, .25, .5), .56, .09, '#e8b566', R, sc=(1, 1.12, 1))
    for i in range(7):
        a = i*math.tau/6; q = (0, .25, 1.03) if i == 6 else (math.cos(a)*.34, .25+math.sin(a)*.38, .9); sph(q, (.15, .15, .06), '#8a4f24', R, (-math.sin(a)*.6 if i < 6 else 0, math.cos(a)*.6 if i < 6 else 0, 0))
    for x in (-.38, .38):
        for y in (-.12, .65): tube([(x, y, .42), (x*1.1, y, .1)], [.14, .13], F, R)
    tube([(0, -.25, .6), (0, -.5, .85)], [.18, .18], F, R); H = empty((0, -.55, .95), R); sph((0, 0, .15), (.36, .33, .33), F, H)
    for x in (-1, 1): eye(H, (x*.15, -.27, .22), .11, '#3a2a14', x*.3); sph((x*.26, -.24, .06), (.06, .03, .04), '#ff9f8f', H)
    smile(H, -.325, .05, .1, False, '#2f5a2a', .015); return R
def bird(loc, s=1, rz=0, p=None, col='#ff819d'):
    R = empty(loc, p, s, rz); F = mat(col, .6); sph((0, 0, .3), (.27, .28, .3), F, R); sph((0, -.1, .25), (.19, .2, .2), '#fff2e2', R); cone((0, -.32, .34), .07, .16, '#FFB52E', R, (math.pi/2, 0, 0))
    for x in (-1, 1): eye(R, (x*.11, -.23, .42), .065, '#2a1a1f', x*.3); sph((x*.27, .03, .28), (.07, .17, .14), F, R, (0, x*.3, 0)); tube([(x*.08, 0, .06), (x*.08, -.05, 0)], .02, '#FFB52E', R)
    bob(R, .08, 5, loc[0]); return R

# ------------------------------------------------------------------ cenário
def ground(col='#7cc653', col2='#5aa845', size=60, amp=.5, flat=4, z=0, bump=.3, f=.14, pos=(0, 0), seed=0, rough=.9):
    n = 140; me = bpy.data.meshes.new('g'); vs = []; fs = []
    for j in range(n+1):
        for i in range(n+1):
            x = (i/n-.5)*size+pos[0]; y = (j/n-.5)*size+pos[1]; d = math.hypot(x, y+1); k = min(1, max(0, (d-flat)/6)); vs.append((x, y, z+k*amp*(noise.noise(V((x*f+seed, y*f, seed)))*2+.6+max(0, d-14)*.05)))
    for j in range(n):
        for i in range(n): a = j*(n+1)+i; fs.append((a, a+1, a+n+2, a+n+1))
    me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [True]*len(fs)); return link(bpy.data.objects.new('g', me), mat(col, rough, bump=bump, col2=col2, scale=1.3))
def hz(x, y, amp=.5, flat=4, z=0, f=.14, seed=0):
    d = math.hypot(x, y+1); k = min(1, max(0, (d-flat)/6)); return z+k*amp*(noise.noise(V((x*f+seed, y*f, seed)))*2+.6+max(0, d-14)*.05)
def tree(loc, s=1, col='#4fae5b', kind='round', trunk='#8a5a3a'):
    R = empty(loc, None, s, random.uniform(0, 6)); L = mat(col, .85, sss=.05, bump=.5, scale=5)
    if kind == 'round':
        tube([(0, 0, 0), (.05, 0, .8), (0, 0, 1.6)], [.24, .16, .13], mat(trunk, .9, bump=.4, scale=8), R)
        for q in ((0, 0, 2.2, .85), (.6, .1, 1.9, .6), (-.55, .2, 1.95, .62), (.1, -.5, 1.9, .55), (0, .1, 2.8, .55)): sph(q[:3], q[3], L, R)
    if kind == 'pine':
        cyl((0, 0, .3), .15, .7, trunk, R)
        for i in range(4): cone((0, 0, .9+i*.55), .95-i*.2, 1.0, L, R, bev=.1)
    if kind == 'palm':
        tube([(0, 0, 0), (.25, 0, 1.4), (.1, 0, 2.8)], [.2, .14, .1], mat(trunk, .9, bump=.5, scale=6), R)
        for i in range(9): a = i*.7; tube([(.1, 0, 2.8), (.1+math.cos(a)*.7, math.sin(a)*.7, 3.15), (.1+math.cos(a)*1.45, math.sin(a)*1.45, 2.55)], [.07, .2, .03], L, R)
        for i in range(3): sph((.1+math.cos(i*2)*.16, math.sin(i*2)*.16, 2.7), .13, '#7a4526', R)
    return R
def cloud(loc, s=1, col='#ffffff', emit=0):
    R = empty(loc, None, s); m = mat(col, 1, sss=0, emit=emit); r = random.Random(int(loc[0]*10))
    for i in range(9): x = (i-4)*.42; sph((x, r.uniform(-.2, .2), r.uniform(0, .25)+(1-abs(x)/2)*.35), r.uniform(.38, .55)+(1-abs(x)/2)*.25, m, R)
    drift(R, (.4*s, 0, 0), .25, loc[0]); return R
def flower(loc, s=1, col='#ff819d'):
    R = empty(loc, None, s); tube([(0, 0, 0), (.02, 0, .3)], .02, '#4f9a45', R); sph((0, -.02, .32), .06, '#FFD34E', R)
    for i in range(6): a = i*math.tau/6; sph((math.cos(a)*.1, 0, .32+math.sin(a)*.1), (.065, .03, .065), col, R)
def mushroom(loc, s=1, col='#ff5d6c', glow=0):
    R = empty(loc, None, s); tube([(0, 0, 0), (0, 0, .5)], [.17, .12], '#fff3dc', R); sph((0, 0, .55), (.42, .42, .3), mat(col, .35, emit=glow, coat=.5), R)
    for i in range(7): a = i*.9; sph((math.cos(a)*.27, math.sin(a)*.27, .72), .055, mat('#fff8e8', .5, emit=glow), R)
def rock(loc, s=1, col='#8d8aa6'):
    o = sph(loc, (s, s*.8, s*.7), mat(col, .9, bump=.6, scale=3)); 
    for v in o.data.vertices: v.co *= 1+.28*noise.noise(v.co*1.6+V(loc))
    return o
def bush(loc, s=1, col='#4fae5b'):
    for q in ((0, 0, .25, .4), (.35, .05, .2, .32), (-.35, 0, .2, .33), (0, -.2, .15, .3)): sph((loc[0]+q[0]*s, loc[1]+q[1]*s, loc[2]+q[2]*s), q[3]*s, mat(col, .9, bump=.5, scale=6))
def castle(loc, s=1, col='#f5dcea', roof='#7954E8'):
    R = empty(loc, None, s); W = mat(col, .7, bump=.15, scale=4); T = mat(roof, .45)
    box((0, 0, 1.4), (1.9, .9, 1.4), W, R)
    for x, y, r, h in ((-2, -.4, .6, 4), (2, -.4, .6, 4), (-.9, .3, .55, 5.6), (.9, .3, .55, 5.2), (0, .5, .75, 7.2)):
        cyl((x, y, h/2), r, h, W, R); cone((x, y, h+.85), r*1.35, 1.8, T, R); tube([(x, y, h+1.7), (x, y, h+2.3)], .03, '#ffffff', R) if False else None; box((x+.22, y, h+2.0), (.22, .015, .13), '#FFD34E', R, bev=.01); cyl((x, y, h+1.95), .02, .5, '#ffffff', R, bev=0)
        for zz in (h*.55, h*.8): sph((x, y-r*.93, zz), (.13, .08, .22), mat('#ffdf80', emit=1.6), R)
    sph((0, -.88, .5), (.5, .12, .95), '#6b4630', R)
def scatter(fn, n, xr, yr, avoid=2.2, seed=1, h=None):
    r = random.Random(seed)
    for _ in range(n):
        x, y = r.uniform(*xr), r.uniform(*yr)
        if math.hypot(x, y) < avoid: continue
        fn(x, y, h(x, y) if h else 0, r)
def stars(n=260, dist=55, seed=5):
    r = random.Random(seed); ms = [mat(c, emit=e) for c, e in (('#ffffff', 5), ('#ffe9a8', 5), ('#c9c0ff', 4))]
    for _ in range(n):
        a = r.uniform(-1.3, 1.3); e = r.uniform(-.25, .85); sph((math.sin(a)*dist, math.cos(a)*math.cos(e)*dist, math.sin(e)*dist+3), r.choice((.05, .07, .1, .16)), r.choice(ms))

# ------------------------------------------------------------------ luz, câmera, render
def world(top, mid, bot, strength=1):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); N = nt.nodes.new
    out, bg, tc, sep, mp, r = N('ShaderNodeOutputWorld'), N('ShaderNodeBackground'), N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMapRange'), N('ShaderNodeValToRGB')
    mp.inputs[1].default_value = -.15; mp.inputs[2].default_value = .7; e = r.color_ramp.elements; e[0].color = hexc(bot); e[1].color = hexc(top); m = e.new(.32); m.color = hexc(mid)
    for a, b in ((tc.outputs['Generated'], sep.inputs[0]), (sep.outputs[2], mp.inputs[0]), (mp.outputs[0], r.inputs[0]), (r.outputs[0], bg.inputs[0]), (bg.outputs[0], out.inputs[0])): nt.links.new(a, b)
    bg.inputs[1].default_value = strength
def sun(rot=(.85, .15, .6), e=3.2, col='#fff0d8', ang=.08):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = hexc(col)[:3]; l.angle = ang; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; link(o)
def area(loc, tgt, e=300, size=3, col='#ffffff'):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.color = hexc(col)[:3]; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (V(tgt)-V(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; link(o)
def camera(loc, tgt, lens=45, focus=None, f=2.8, shift=(0, 0)):
    sc = bpy.context.scene
    if not sc.camera: c = bpy.data.cameras.new('c'); sc.camera = link(bpy.data.objects.new('c', c))
    o = sc.camera; o.location = loc; o.rotation_euler = (V(tgt)-V(loc)).to_track_quat('-Z', 'Y').to_euler(); c = o.data; c.lens = lens; c.shift_x, c.shift_y = shift; c.dof.use_dof = bool(focus); c.sensor_fit = 'AUTO'
    if focus: c.dof.focus_distance = (V(focus)-V(loc)).length; c.dof.aperture_fstop = f
def render(path, w, h, spp=64, transparent=False, quality=92, fast=False):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = spp; c.use_adaptive_sampling = not fast; c.adaptive_threshold = .1 if fast else .07; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    if fast: c.denoising_quality = 'FAST'; c.denoising_prefilter = 'NONE'
    c.max_bounces = 2 if fast else 5; c.diffuse_bounces = 1 if fast else 2; c.glossy_bounces = 2; c.transmission_bounces = 5; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    s.render.use_persistent_data = True; s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.film_transparent = transparent; s.render.resolution_x, s.render.resolution_y = w, h; s.render.resolution_percentage = 100
    i = s.render.image_settings; i.file_format = 'PNG' if transparent else 'JPEG'; i.color_mode = 'RGBA' if transparent else 'RGB'; i.quality = quality; s.render.filepath = path; bpy.ops.render.render(write_still=True)
def at(t):
    for f in ANIM: f(t)
