"""Every appliance in the store, built from a handful of rounded shapes. Metres, front towards -Y, standing on z = 0."""
import bpy, bmesh
from math import cos, pi, radians, sin
from mathutils import Matrix, Vector

scene = bpy.context.scene
_mats, _root, _count = {}, None, 0


def material(name):
    if name not in _mats:
        m = _mats[name] = bpy.data.materials.new(name)
        m.use_nodes = True
    return _mats[name]


def _add(bm, mat, at, rot, bevel, segments=4):
    global _count
    _count += 1
    mesh = bpy.data.meshes.new(f'part{_count}')
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material(mat))
    mesh.shade_smooth()
    o = bpy.data.objects.new(mesh.name, mesh)
    scene.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = at, [radians(a) for a in rot], _root
    b = o.modifiers.new('bevel', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = bevel or 0.0004, segments, 'ANGLE', radians(35), True
    return o


def box(size, at, mat, bevel=0.004, rot=(0, 0, 0), top=1):
    """A rounded box centred on `at`; `top` scales its upper face."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = top if v.co.z > 0 else 1
        v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1] * k, v.co.z * size[2]))
    return _add(bm, mat, at, rot, bevel)


def rod(r, h, at, mat, axis='z', r2=None, bevel=0.002, rot=None, sides=48):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return _add(bm, mat, at, rot or {'z': (0, 0, 0), 'y': (90, 0, 0), 'x': (0, 90, 0)}[axis], bevel)


def ring(R, r, at, mat, axis='y', squash=1):
    bm = bmesh.new()
    a, b = 56, 14
    grid = [[bm.verts.new(((R + r * cos(j / b * 2 * pi)) * cos(i / a * 2 * pi), (R + r * cos(j / b * 2 * pi)) * sin(i / a * 2 * pi), r * squash * sin(j / b * 2 * pi))) for j in range(b)] for i in range(a)]
    for i in range(a):
        for j in range(b):
            bm.faces.new((grid[i][j], grid[(i + 1) % a][j], grid[(i + 1) % a][(j + 1) % b], grid[i][(j + 1) % b]))
    return _add(bm, mat, at, {'y': (90, 0, 0), 'z': (0, 0, 0), 'x': (0, 90, 0)}[axis], 0)


def ball(size, at, mat, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=0.5)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    return _add(bm, mat, at, rot, 0)


def pipe(points, r, mat, smooth=True):
    """A tube through the points."""
    c = bpy.data.curves.new('pipe', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', r, 6, True
    s = c.splines.new('BEZIER' if smooth else 'POLY')
    pts = s.bezier_points if smooth else s.points
    pts.add(len(points) - 1)
    for p, co in zip(pts, points):
        p.co = co if smooth else (*co, 1)
        if smooth:
            p.handle_left_type = p.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('pipe', c)
    scene.collection.objects.link(o)
    c.materials.append(material(mat))
    o.parent = _root
    return o


def slab(outline, h, at, mat, bevel=0.004, rot=(0, 0, 0)):
    """A flat shape cut along `outline` and given a thickness."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
    up = [g for g in bmesh.ops.extrude_face_region(bm, geom=[f])['geom'] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=up)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _add(bm, mat, at, rot, bevel)


def fan(r, at, mat='dark', axis='y'):
    ring(r, r * 0.07, at, mat, axis)
    rod(r * 0.24, r * 0.16, at, mat, axis)
    for k in range(7):
        a = k / 7 * 2 * pi
        off, turn = Vector((cos(a) * r * 0.58, 0, sin(a) * r * 0.58)), (0, -a * 180 / pi, 0)
        if axis == 'z':
            off, turn = Vector((off.x, off.z, 0)), (0, 0, a * 180 / pi)
        blade = box((r * 0.72, r * 0.05, r * 0.3) if axis == 'y' else (r * 0.72, r * 0.3, r * 0.05), Vector(at) + off, mat, r * 0.02)
        blade.rotation_euler = [radians(t) for t in turn]


# --- white goods

def fridge():
    box((0.6, 0.58, 1.86), (0, 0, 0.95), 'white', 0.012)
    box((0.595, 0.05, 1.18), (0, -0.315, 1.285), 'white', 0.014)
    box((0.595, 0.05, 0.62), (0, -0.315, 0.375), 'white', 0.014)
    rod(0.011, 0.42, (-0.245, -0.375, 1.06), 'metal')
    rod(0.011, 0.3, (-0.245, -0.375, 0.5), 'metal')
    box((0.11, 0.008, 0.045), (0.16, -0.341, 1.62), 'glass', 0.003)


def washer():
    box((0.6, 0.55, 0.85), (0, 0, 0.435), 'white', 0.016)
    ring(0.185, 0.026, (0, -0.278, 0.4), 'metal')
    ball((0.33, 0.11, 0.33), (0, -0.268, 0.4), 'glass')
    box((0.17, 0.01, 0.085), (-0.18, -0.276, 0.765), 'white', 0.01)
    box((0.14, 0.01, 0.055), (0.18, -0.276, 0.765), 'glass', 0.006)
    rod(0.036, 0.035, (0.02, -0.29, 0.765), 'metal', 'y')


def dishwasher():
    box((0.6, 0.55, 0.84), (0, 0, 0.43), 'white', 0.012)
    box((0.592, 0.03, 0.6), (0, -0.285, 0.385), 'white', 0.012)
    box((0.592, 0.03, 0.115), (0, -0.285, 0.755), 'dark', 0.01)
    box((0.2, 0.012, 0.03), (0, -0.303, 0.665), 'metal', 0.006)
    for k in range(5):
        rod(0.008, 0.012, (0.1 + k * 0.035, -0.303, 0.755), 'metal', 'y')
    box((0.1, 0.008, 0.035), (-0.2, -0.303, 0.755), 'glass', 0.003)


def cooker():
    box((0.6, 0.58, 0.85), (0, 0, 0.435), 'white', 0.012)
    box((0.53, 0.03, 0.44), (0, -0.3, 0.4), 'dark', 0.014)
    box((0.42, 0.012, 0.27), (0, -0.316, 0.38), 'glass', 0.02)
    rod(0.012, 0.46, (0, -0.35, 0.655), 'metal', 'x')
    for k in range(5):
        rod(0.021, 0.03, (-0.2 + k * 0.1, -0.303, 0.765), 'metal', 'y')
    box((0.58, 0.54, 0.012), (0, 0.005, 0.866), 'glass', 0.005)
    for x, y, r in ((-0.14, -0.12, 0.085), (0.14, -0.12, 0.07), (-0.14, 0.13, 0.07), (0.14, 0.13, 0.085)):
        ring(r, 0.004, (x, y, 0.873), 'metal', 'z', 0.4)


def hood():
    box((0.6, 0.48, 0.045), (0, 0, 0.022), 'metal', 0.006)
    box((0.6, 0.48, 0.2), (0, 0, 0.145), 'metal', 0.006, top=0.42)
    box((0.24, 0.19, 0.5), (0, 0, 0.49), 'metal', 0.005)
    box((0.16, 0.006, 0.018), (0, -0.242, 0.022), 'glass', 0.002)


def microwave():
    box((0.48, 0.34, 0.27), (0, 0, 0.145), 'dark', 0.012)
    box((0.34, 0.012, 0.225), (-0.06, -0.174, 0.147), 'glass', 0.01)
    rod(0.007, 0.19, (0.095, -0.195, 0.147), 'metal')
    box((0.08, 0.008, 0.03), (0.175, -0.173, 0.225), 'screen', 0.003)
    for i in range(3):
        for j in range(4):
            box((0.02, 0.008, 0.016), (0.15 + i * 0.026, -0.172, 0.06 + j * 0.032), 'metal', 0.003)


def boiler():
    rod(0.21, 0.72, (0, 0, 0.42), 'white', bevel=0.07)
    rod(0.075, 0.02, (0, -0.208, 0.27), 'dark', 'y')
    rod(0.03, 0.02, (0, -0.222, 0.27), 'accent', 'y')
    for x in (-0.07, 0.07):
        rod(0.012, 0.12, (x, 0, 0.03), 'metal')


# --- air

def ac():
    box((0.86, 0.19, 0.29), (0, 0, 0.145), 'white', 0.04)
    box((0.76, 0.05, 0.03), (0, -0.075, 0.03), 'dark', 0.008)
    box((0.77, 0.075, 0.01), (0, -0.112, 0.012), 'white', 0.004, (24, 0, 0))
    box((0.07, 0.006, 0.024), (0.31, -0.096, 0.13), 'screen', 0.002)


def purifier():
    box((0.27, 0.27, 0.56), (0, 0, 0.285), 'white', 0.05)
    for k in range(11):
        box((0.205, 0.008, 0.008), (0, -0.136, 0.08 + k * 0.022), 'dark', 0.003)
    ring(0.075, 0.008, (0, 0, 0.566), 'dark', 'z')
    rod(0.03, 0.006, (0, -0.136, 0.42), 'screen', 'y')


# --- small appliances

def kettle():
    rod(0.082, 0.018, (0, 0, 0.012), 'dark', bevel=0.006)
    rod(0.078, 0.19, (0, 0, 0.12), 'metal', r2=0.058, bevel=0.01)
    rod(0.052, 0.018, (0, 0, 0.222), 'dark', bevel=0.007)
    ball((0.024, 0.024, 0.02), (0, 0, 0.238), 'dark')
    slab([(0, -0.024), (0.048, -0.006), (0.048, 0.006), (0, 0.024)], 0.05, (-0.052, 0, 0.165), 'metal', 0.004, (0, 0, 180))
    pipe([(0.055, 0, 0.215), (0.115, 0, 0.2), (0.12, 0, 0.12), (0.082, 0, 0.055)], 0.011, 'dark')


def blender():
    rod(0.075, 0.15, (0, 0, 0.08), 'dark', r2=0.06, bevel=0.012)
    rod(0.02, 0.014, (0, -0.074, 0.075), 'accent', 'y')
    rod(0.05, 0.02, (0, 0, 0.165), 'metal')
    rod(0.053, 0.22, (0, 0, 0.285), 'clear', r2=0.072, bevel=0.006)
    rod(0.074, 0.026, (0, 0, 0.405), 'dark', bevel=0.008)
    pipe([(0.062, 0, 0.365), (0.115, 0, 0.35), (0.108, 0, 0.25), (0.055, 0, 0.225)], 0.009, 'dark')


def airfryer():
    rod(0.15, 0.3, (0, 0, 0.16), 'dark', r2=0.138, bevel=0.06)
    box((0.2, 0.05, 0.15), (0, -0.125, 0.105), 'dark', 0.025)
    box((0.045, 0.11, 0.028), (0, -0.195, 0.115), 'dark', 0.012)
    box((0.012, 0.09, 0.005), (0, -0.2, 0.131), 'accent', 0.002)
    box((0.12, 0.02, 0.05), (0, -0.138, 0.235), 'screen', 0.012, (-6, 0, 0))


def toaster():
    box((0.29, 0.17, 0.18), (0, 0, 0.1), 'metal', 0.045)
    for y in (-0.035, 0.035):
        box((0.19, 0.026, 0.008), (0, y, 0.189), 'glass', 0.003)
        box((0.12, 0.016, 0.06), (0, y, 0.205), 'gold', 0.008)
    box((0.018, 0.04, 0.014), (0.153, 0, 0.13), 'dark', 0.005)
    rod(0.016, 0.014, (0.148, 0.045, 0.07), 'dark', 'x')


def iron():
    sole = [(-0.135, -0.055), (-0.13, 0.055), (0.02, 0.052), (0.09, 0.03), (0.14, 0), (0.09, -0.03), (0.02, -0.052)]
    slab(sole, 0.012, (0, 0, 0.004), 'metal', 0.003)
    slab([(x * 0.94, y * 0.92) for x, y in sole], 0.05, (0, 0, 0.018), 'white', 0.02)
    pipe([(0.07, 0, 0.062), (0.045, 0, 0.118), (-0.04, 0, 0.128), (-0.105, 0, 0.112), (-0.115, 0, 0.06)], 0.015, 'dark')
    rod(0.018, 0.02, (0.015, 0, 0.07), 'accent')


def vacuum():
    box((0.25, 0.1, 0.055), (0, -0.05, 0.03), 'dark', 0.018)
    pipe([(0, -0.03, 0.05), (0, 0.045, 0.75)], 0.016, 'metal', False)
    rod(0.05, 0.22, (0, 0.058, 0.86), 'clear', rot=(-6, 0, 0), bevel=0.012)
    rod(0.055, 0.1, (0, 0.074, 1.01), 'dark', rot=(-6, 0, 0), bevel=0.016)
    pipe([(0, 0.08, 1.06), (0, 0.16, 1.09), (0, 0.19, 1.0), (0, 0.12, 0.88)], 0.015, 'dark')


def hairdryer():
    rod(0.043, 0.17, (0, 0, 0.21), 'dark', 'x', bevel=0.014)
    rod(0.03, 0.06, (-0.105, 0, 0.21), 'metal', 'x', bevel=0.004)
    ring(0.034, 0.006, (0.086, 0, 0.21), 'accent', 'x')
    rod(0.021, 0.16, (0.035, 0, 0.1), 'dark', rot=(0, -8, 0), bevel=0.01)
    box((0.014, 0.008, 0.04), (0.02, -0.02, 0.14), 'accent', 0.003, (0, -8, 0))


# --- screens and sound

def tv():
    box((1.24, 0.035, 0.71), (0, 0, 0.435), 'dark', 0.006)
    box((1.224, 0.008, 0.694), (0, -0.017, 0.436), 'glass', 0.003)
    for x in (-0.42, 0.42):
        box((0.02, 0.24, 0.016), (x, 0, 0.012), 'dark', 0.004)
        box((0.018, 0.02, 0.08), (x, 0, 0.055), 'dark', 0.003)


def speaker():
    box((0.19, 0.2, 0.34), (0, 0, 0.175), 'dark', 0.014)
    for z, r in ((0.115, 0.07), (0.26, 0.034)):
        ring(r, r * 0.13, (0, -0.1, z), 'metal')
        rod(r * 0.92, 0.006, (0, -0.099, z), 'glass', 'y')
        ball((r * 0.7, 0.022, r * 0.7), (0, -0.103, z), 'accent' if r > 0.05 else 'dark')


def headphones():
    rod(0.055, 0.01, (0, 0, 0.007), 'metal')
    rod(0.007, 0.24, (0, 0, 0.125), 'metal')
    box((0.06, 0.035, 0.018), (0, 0, 0.246), 'metal', 0.008)
    pipe([(-0.086, 0, 0.125), (-0.083, 0, 0.2), (0, 0, 0.27), (0.083, 0, 0.2), (0.086, 0, 0.125)], 0.011, 'dark')
    for s in (-1, 1):
        rod(0.041, 0.028, (s * 0.09, 0, 0.12), 'dark', 'x', bevel=0.01)
        ring(0.029, 0.013, (s * 0.072, 0, 0.12), 'dark', 'x')
        rod(0.022, 0.004, (s * 0.106, 0, 0.12), 'accent', 'x')


# --- computers

def monitor():
    box((0.61, 0.024, 0.36), (0, 0, 0.35), 'dark', 0.005)
    box((0.598, 0.006, 0.343), (0, -0.012, 0.353), 'glass', 0.002)
    box((0.055, 0.02, 0.25), (0, 0.035, 0.18), 'metal', 0.005)
    box((0.24, 0.18, 0.012), (0, 0.02, 0.008), 'metal', 0.005)


def tower():
    box((0.21, 0.44, 0.45), (0, 0, 0.24), 'dark', 0.008)
    box((0.19, 0.012, 0.42), (0, -0.224, 0.242), 'glass', 0.005)
    for z in (0.11, 0.24, 0.37):
        ring(0.056, 0.005, (0, -0.232, z), 'accent')
        fan(0.05, (0, -0.231, z), 'dark')
    box((0.006, 0.38, 0.37), (-0.107, 0, 0.245), 'glass', 0.003)
    for x in (-0.08, 0.08):
        for y in (-0.17, 0.17):
            rod(0.014, 0.016, (x, y, 0.008), 'metal')


def laptop():
    box((0.34, 0.235, 0.014), (0, 0, 0.009), 'metal', 0.005)
    for i in range(14):
        for j in range(5):
            box((0.0185, 0.0165, 0.002), (-0.1365 + i * 0.021, 0.072 - j * 0.0195, 0.0168), 'dark', 0.0012)
    box((0.11, 0.062, 0.001), (0, -0.072, 0.0164), 'dark', 0.003)
    lid = Matrix.Rotation(radians(-16), 4, 'X')
    for size, y, m in (((0.34, 0.007, 0.226), 0, 'metal'), ((0.328, 0.002, 0.212), -0.004, 'glass')):
        o = box(size, (0, 0, 0), m, 0.003)
        o.matrix_local = Matrix.Translation((0, 0.117, 0.016)) @ lid @ Matrix.Translation((0, y, 0.114))


def keyboard():
    box((0.44, 0.135, 0.018), (0, 0, 0.012), 'dark', 0.005)
    for j in range(5):
        for i in range(19):
            if j == 4 and 3 < i < 10:
                continue
            box((0.0185, 0.0185, 0.009), (-0.2025 + i * 0.0225, 0.045 - j * 0.0225, 0.025), 'accent' if (i, j) == (0, 0) else 'metal', 0.003, top=0.86)
    box((0.132, 0.0185, 0.009), (-0.056, -0.045, 0.025), 'metal', 0.003, top=0.97)
    mouse((0.3, 0, 0))


def mouse(at=(0, 0, 0)):
    x, y, z = at
    ball((0.066, 0.118, 0.062), (x, y, z + 0.008), 'dark')
    rod(0.0085, 0.007, (x, y - 0.03, z + 0.034), 'accent', 'x')


def printer():
    box((0.42, 0.34, 0.16), (0, 0, 0.1), 'white', 0.016)
    box((0.42, 0.34, 0.055), (0, 0, 0.21), 'dark', 0.014)
    box((0.31, 0.02, 0.055), (0, -0.165, 0.085), 'glass', 0.005)
    box((0.27, 0.17, 0.006), (0, -0.23, 0.06), 'dark', 0.003, (6, 0, 0))
    box((0.21, 0.19, 0.003), (0, -0.2, 0.073), 'paper', 0.001, (6, 0, 0))
    box((0.09, 0.03, 0.04), (0.14, -0.172, 0.205), 'screen', 0.004, (-30, 0, 0))


def router():
    box((0.25, 0.16, 0.03), (0, 0, 0.02), 'dark', 0.01)
    for x in (-0.1, -0.034, 0.034, 0.1):
        rod(0.0075, 0.17, (x, 0.082, 0.115), 'dark', rot=(-4, x * 70, 0), bevel=0.003)
    for k in range(5):
        box((0.008, 0.003, 0.004), (-0.05 + k * 0.025, -0.081, 0.021), 'accent', 0.001)


def gpu():
    box((0.29, 0.048, 0.118), (0, 0, 0.075), 'dark', 0.01)
    for x in (-0.095, 0, 0.095):
        fan(0.043, (x, -0.028, 0.075), 'metal')
    box((0.004, 0.056, 0.13), (-0.15, 0, 0.072), 'metal', 0.001)
    box((0.09, 0.004, 0.012), (-0.06, 0.012, 0.012), 'gold', 0.001)
    box((0.27, 0.05, 0.006), (0, 0, 0.137), 'accent', 0.002)


def motherboard():
    tilt = Matrix.Rotation(radians(-14), 4, 'X')
    before = set(scene.collection.objects)
    box((0.244, 0.004, 0.244), (0, 0, 0.122), 'dark', 0.001)
    box((0.052, 0.008, 0.052), (-0.01, -0.005, 0.175), 'metal', 0.002)
    box((0.036, 0.004, 0.036), (-0.01, -0.01, 0.175), 'gold', 0.002)
    for k in range(4):
        box((0.006, 0.012, 0.128), (0.058 + k * 0.011, -0.007, 0.166), 'accent' if k % 2 else 'metal', 0.001)
    for z, w in ((0.09, 0.15), (0.062, 0.05), (0.034, 0.15)):
        box((w, 0.01, 0.008), (-0.1 + w / 2, -0.006, z), 'metal', 0.001)
    box((0.03, 0.028, 0.1), (-0.075, -0.015, 0.178), 'dark', 0.005)
    box((0.085, 0.024, 0.026), (-0.012, -0.013, 0.225), 'dark', 0.005)
    box((0.05, 0.012, 0.05), (0.075, -0.007, 0.062), 'metal', 0.004)
    for o in set(scene.collection.objects) - before:
        o.matrix_local = tilt @ o.matrix_basis


def ram():
    for k, y in enumerate((0, 0.03)):
        box((0.133, 0.0015, 0.032), (0, y, 0.02), 'dark', 0.0004)
        box((0.133, 0.007, 0.03), (0, y, 0.025), 'metal' if k else 'dark', 0.002)
        box((0.133, 0.0072, 0.005), (0, y, 0.0415), 'accent', 0.001)
        for i in range(26):
            box((0.0034, 0.002, 0.005), (-0.0625 + i * 0.005, y, 0.0045), 'gold', 0.0003)


def drive():
    box((0.1, 0.07, 0.0075), (0, 0, 0.0045), 'dark', 0.0016)
    box((0.07, 0.04, 0.0006), (0, 0, 0.0085), 'accent', 0.0002)
    box((0.08, 0.022, 0.0016), (0.018, -0.058, 0.002), 'dark', 0.0002, (0, 0, 12))
    for k in range(3):
        box((0.013, 0.013, 0.0014), (-0.004 + k * 0.02, -0.0626 + k * 0.0043, 0.0035), 'metal', 0.0002, (0, 0, 12))
    box((0.036, 0.017, 0.009), (-0.07, -0.05, 0.0055), 'metal', 0.002, (0, 0, -24))
    box((0.013, 0.012, 0.0045), (-0.0925, -0.04, 0.0055), 'gold', 0.0006, (0, 0, -24))


def cooler():
    for k in range(16):
        box((0.12, 0.05, 0.0014), (0, 0.022, 0.035 + k * 0.0075), 'metal', 0.0003)
    for x in (-0.03, -0.01, 0.01, 0.03):
        rod(0.0033, 0.14, (x, 0.022, 0.08), 'gold')
    box((0.05, 0.05, 0.014), (0, 0.022, 0.008), 'metal', 0.002)
    box((0.122, 0.025, 0.122), (0, -0.018, 0.092), 'dark', 0.006)
    ring(0.056, 0.0045, (0, -0.031, 0.092), 'accent')
    fan(0.05, (0, -0.032, 0.092), 'metal')


def psu():
    box((0.16, 0.15, 0.086), (0, 0, 0.045), 'dark', 0.004)
    fan(0.055, (0, 0, 0.09), 'metal', 'z')
    ring(0.062, 0.002, (0, 0, 0.089), 'accent', 'z')
    for k in range(5):
        box((0.02, 0.006, 0.022), (-0.056 + k * 0.028, -0.077, 0.045), 'metal', 0.002)


def charger():
    box((0.05, 0.05, 0.03), (-0.045, 0.02, 0.016), 'white', 0.007)
    for x in (-0.054, -0.036):
        rod(0.0024, 0.02, (x, 0.054, 0.016), 'metal', 'y')
    turns = [(0.045 + cos(a / 8 * 2 * pi) * (0.034 + a * 0.0004), sin(a / 8 * 2 * pi) * (0.034 + a * 0.0004), 0.004 + a * 0.0006) for a in range(26)]
    pipe([(-0.045, -0.005, 0.014), (-0.03, -0.045, 0.004)] + [(x, y, z) for x, y, z in turns[4:]] + [(0.09, -0.06, 0.005)], 0.0024, 'dark')
    box((0.012, 0.024, 0.007), (0.093, -0.074, 0.005), 'metal', 0.002, (0, 0, 12))


def bag():
    box((0.4, 0.12, 0.3), (0, 0, 0.155), 'dark', 0.045)
    box((0.31, 0.05, 0.17), (0, -0.06, 0.11), 'dark', 0.022)
    box((0.26, 0.004, 0.006), (0, -0.086, 0.178), 'accent', 0.002)
    pipe([(-0.075, 0, 0.3), (-0.06, 0, 0.35), (0.06, 0, 0.35), (0.075, 0, 0.3)], 0.009, 'metal')


def licence():
    box((0.14, 0.03, 0.19), (0, 0, 0.097), 'white', 0.003)
    box((0.14, 0.031, 0.06), (0, 0, 0.032), 'accent', 0.003)
    rod(0.06, 0.0014, (0.085, -0.045, 0.062), 'metal', rot=(78, 0, 0), bevel=0.0003)
    rod(0.011, 0.002, (0.085, -0.0455, 0.062), 'dark', rot=(78, 0, 0), bevel=0.0003)


# --- pocket and outdoor

def phone():
    lean = Matrix.Rotation(radians(-12), 4, 'X')
    for size, y, m, b in (((0.077, 0.008, 0.162), 0, 'metal', 0.0036), ((0.0735, 0.0012, 0.1585), -0.004, 'glass', 0.0005)):
        o = box(size, (0, 0, 0), m, b)
        o.matrix_local = Matrix.Translation((0, 0, 0.004)) @ lean @ Matrix.Translation((0, y, 0.081))
    o = rod(0.0026, 0.001, (0, 0, 0), 'dark', 'y')
    o.matrix_local = Matrix.Translation((0, 0, 0.004)) @ lean @ Matrix.Translation((0, -0.0048, 0.152)) @ Matrix.Rotation(radians(90), 4, 'X')
    box((0.05, 0.045, 0.012), (0, 0.022, 0.006), 'accent', 0.004)


def tablet():
    lean = Matrix.Rotation(radians(-20), 4, 'X')
    for size, y, m, b in (((0.255, 0.0075, 0.175), 0, 'metal', 0.0034), ((0.247, 0.0012, 0.167), -0.0038, 'glass', 0.0005)):
        o = box(size, (0, 0, 0), m, b)
        o.matrix_local = Matrix.Translation((0, 0, 0.004)) @ lean @ Matrix.Translation((0, y, 0.0875))
    box((0.13, 0.075, 0.008), (0, 0.045, 0.005), 'accent', 0.003)


def watch():
    box((0.038, 0.011, 0.045), (0, 0, 0.055), 'metal', 0.005)
    box((0.033, 0.002, 0.04), (0, -0.0058, 0.055), 'glass', 0.0009)
    rod(0.0028, 0.005, (0.0205, 0, 0.06), 'accent', 'x')
    loop = lambda a, b: [(0.028 - a * cos(radians(t)), 0.055 + b * sin(radians(t))) for t in range(35, 330, 10)]
    slab(loop(0.031, 0.041) + loop(0.0284, 0.0384)[::-1], 0.025, (-0.0125, 0, 0), 'dark', 0.0008, (90, 0, 90))

def camera():
    box((0.072, 0.034, 0.052), (0, 0, 0.044), 'dark', 0.006)
    box((0.028, 0.012, 0.028), (0.017, -0.02, 0.051), 'dark', 0.005)
    rod(0.0095, 0.004, (0.017, -0.027, 0.051), 'glass', 'y')
    box((0.027, 0.002, 0.026), (-0.017, -0.0175, 0.049), 'screen', 0.002)
    rod(0.0045, 0.003, (-0.018, 0, 0.0712), 'accent')
    box((0.022, 0.018, 0.016), (0, 0, 0.011), 'metal', 0.004)


def drone():
    box((0.16, 0.24, 0.06), (0, 0, 0.09), 'white', 0.025)
    ball((0.05, 0.05, 0.05), (0, -0.115, 0.066), 'dark')
    rod(0.014, 0.01, (0, -0.139, 0.066), 'glass', 'y')
    box((0.06, 0.004, 0.008), (0, -0.121, 0.106), 'accent', 0.002)
    for sx in (-1, 1):
        for sy in (-1, 1):
            pipe([(sx * 0.06, sy * 0.07, 0.095), (sx * 0.19, sy * 0.15, 0.115)], 0.011, 'white', False)
            rod(0.018, 0.045, (sx * 0.19, sy * 0.15, 0.12), 'dark', bevel=0.004)
            box((0.235, 0.018, 0.0025), (sx * 0.19, sy * 0.15, 0.146), 'dark', 0.001, (0, 0, 30 * sx * sy + 12))
            rod(0.006, 0.07, (sx * 0.19, sy * 0.15, 0.065), 'dark')


def scooter():
    box((0.15, 0.52, 0.045), (0, 0.02, 0.115), 'dark', 0.016)
    box((0.125, 0.42, 0.005), (0, 0.02, 0.139), 'metal', 0.002)
    for y in (-0.42, 0.4):
        ring(0.088, 0.024, (0, y, 0.112), 'dark', 'x')
        rod(0.045, 0.034, (0, y, 0.112), 'accent' if y < 0 else 'metal', 'x')
    pipe([(0, -0.24, 0.12), (0, -0.33, 0.2), (0, -0.38, 0.32)], 0.024, 'dark')
    pipe([(0, -0.415, 0.16), (0, -0.33, 1.08)], 0.021, 'dark', False)
    pipe([(-0.23, -0.325, 1.07), (0.23, -0.325, 1.07)], 0.013, 'dark', False)
    for x in (-0.18, 0.18):
        rod(0.018, 0.11, (x, -0.325, 1.07), 'accent', 'x')
    box((0.05, 0.05, 0.03), (0, -0.335, 1.09), 'screen', 0.01)
    box((0.09, 0.16, 0.01), (0, 0.4, 0.222), 'dark', 0.004)


def chair():
    for k in range(5):
        a = k / 5 * 2 * pi + 0.3
        pipe([(0, 0, 0.1), (cos(a) * 0.3, sin(a) * 0.3, 0.075)], 0.018, 'dark', False)
        ball((0.055, 0.055, 0.055), (cos(a) * 0.3, sin(a) * 0.3, 0.03), 'dark')
    rod(0.026, 0.32, (0, 0, 0.26), 'metal')
    box((0.52, 0.5, 0.1), (0, -0.02, 0.47), 'dark', 0.04)
    box((0.3, 0.44, 0.03), (0, -0.03, 0.515), 'white', 0.014)
    box((0.5, 0.1, 0.78), (0, 0.27, 0.9), 'dark', 0.04, (-9, 0, 0))
    box((0.26, 0.05, 0.6), (0, 0.205, 0.88), 'white', 0.02, (-9, 0, 0))
    box((0.27, 0.07, 0.12), (0, 0.262, 1.18), 'dark', 0.03, (-9, 0, 0))
    for s in (-1, 1):
        box((0.035, 0.06, 0.2), (s * 0.285, 0.03, 0.6), 'metal', 0.01)
        box((0.075, 0.27, 0.03), (s * 0.285, 0, 0.705), 'dark', 0.012)


def solar():
    lean = Matrix.Rotation(radians(-32), 4, 'X')
    put = lambda o, x, y, z: setattr(o, 'matrix_local', Matrix.Translation((0, 0, 0.05)) @ lean @ Matrix.Translation((x, y, z)))
    put(box((1.0, 0.035, 0.68), (0, 0, 0), 'metal', 0.006), 0, 0, 0.34)
    for i in range(6):
        for j in range(4):
            put(box((0.156, 0.006, 0.156), (0, 0, 0), 'cell', 0.004), -0.4 + i * 0.16, -0.018, 0.1 + j * 0.16)
    for x in (-0.36, 0.36):
        pipe([(x, 0.34, 0.53), (x, 0.44, 0.01)], 0.014, 'metal', False)


def glasses():
    for s in (-1, 1):
        ring(0.024, 0.0026, (s * 0.032, 0, 0.032), 'dark')
        rod(0.0235, 0.0012, (s * 0.032, 0, 0.032), 'clear', 'y', bevel=0.0002)
        pipe([(s * 0.057, 0, 0.038), (s * 0.066, 0.012, 0.038), (s * 0.066, 0.1, 0.036), (s * 0.063, 0.135, 0.016)], 0.0022, 'accent')
    pipe([(-0.009, 0, 0.037), (0, -0.001, 0.0405), (0.009, 0, 0.037)], 0.0022, 'dark')


def build(name, at=(0, 0, 0), turn=0, scale=1):
    """Adds one model to the scene and returns the empty that moves it."""
    global _root
    _root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(_root)
    globals()[name]()
    root, _root = _root, None
    root.location, root.rotation_euler, root.scale = at, (0, 0, radians(turn)), (scale,) * 3
    return root
