"""Renders the store's pictures. Needs `pip install bpy`.

python render.py house <out folder> [width] [samples]     the house, painted and in its own colours, plus a map of what is where
python render.py products <out folder> [size] [samples]   every model on its own, transparent background
"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from math import cos, pi, radians, sin
from mathutils import Vector
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
import models
from models import box, build, material, rod, scene

MODE, OUT = sys.argv[1], sys.argv[2]
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else (2560 if MODE == 'house' else 900)
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 128
ONLY = sys.argv[5].split(',') if len(sys.argv) > 5 else None
os.makedirs(OUT, exist_ok=True)

ORANGE = (0.9, 0.105, 0.006)                                                      # linear
OWN = {                                                                           # colour, roughness, metal
    'white': ((0.86, 0.86, 0.84), 0.32, 0), 'dark': ((0.02, 0.022, 0.028), 0.42, 0), 'metal': ((0.6, 0.62, 0.65), 0.28, 0.85),
    'glass': ((0.006, 0.007, 0.01), 0.07, 0), 'screen': ((0.75, 0.88, 1.0), 0.4, 0), 'accent': (ORANGE, 0.4, 0),
    'gold': ((0.83, 0.55, 0.2), 0.3, 1), 'paper': ((0.9, 0.9, 0.9), 0.8, 0), 'clear': ((0.9, 0.95, 1.0), 0.04, 0), 'cell': ((0.012, 0.03, 0.1), 0.15, 0.2),
}
PAINT = {'white': 1, 'dark': 0.8, 'metal': 0.95, 'glass': 0.62, 'screen': 1.1, 'accent': 0.72, 'gold': 0.9, 'paper': 1.05, 'clear': 0.95, 'cell': 0.7}


def shade(painted):
    for name in list(models._mats):
        nodes, links = material(name).node_tree.nodes, material(name).node_tree.links
        nodes.clear()
        out, p = nodes.new('ShaderNodeOutputMaterial'), nodes.new('ShaderNodeBsdfPrincipled')
        links.new(p.outputs['BSDF'], out.inputs['Surface'])
        color, rough, metal = OWN.get(name, (ORANGE, 0.75, 0))
        if painted or name == 'set':
            k = PAINT.get(name, 1)
            color, rough, metal = tuple(c * k for c in ORANGE), 0.5 if name == 'glass' else 0.62, 0
        p.inputs['Base Color'].default_value = (*color, 1)
        p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = rough, metal
        if not painted and name == 'clear':
            p.inputs['Transmission Weight'].default_value, p.inputs['IOR'].default_value = 0.92, 1.2
        if not painted and name == 'screen':
            p.inputs['Emission Color'].default_value, p.inputs['Emission Strength'].default_value = (*color, 1), 0.7


def lamp(at, look, size, watts, color=(1, 1, 1)):
    l = bpy.data.lights.new('lamp', 'AREA')
    l.shape, l.size, l.energy, l.color = 'DISK', size, watts, color
    o = bpy.data.objects.new('lamp', l)
    scene.collection.objects.link(o)
    o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()


def camera(at, look, lens):
    c = bpy.data.cameras.new('camera')
    c.lens = lens
    o = bpy.data.objects.new('camera', c)
    scene.collection.objects.link(o)
    o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = o
    return o


def setup(width, height, transparent, ambient):
    r = scene.render
    r.engine = 'CYCLES'
    r.resolution_x, r.resolution_y, r.film_transparent = width, height, transparent
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA' if transparent else 'RGB'
    c = scene.cycles
    c.samples, c.use_denoising, c.use_adaptive_sampling, c.adaptive_threshold = SAMPLES, True, True, 0.02
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.caustics_reflective, c.caustics_refractive = 6, 4, 3, 6, False, False
    scene.view_settings.view_transform = 'Standard'
    scene.world = bpy.data.worlds.new('world')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (*ambient, 1)


def render(name):
    start = time.time()
    scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print(f'{name} {time.time() - start:.0f}s', flush=True)


# What stands where: model, place, turn, scale. Small things are bigger than life so they can be seen and tapped.
WALL = 1.9
HOUSE = [
    ('fridge', (-4.2, WALL - 0.33, 0), 0, 1), ('dishwasher', (-3.53, WALL - 0.33, 0), 0, 1), ('cooker', (-2.9, WALL - 0.33, 0), 0, 1),
    ('washer', (-2.27, WALL - 0.33, 0), 0, 1), ('hood', (-2.9, WALL - 0.25, 1.62), 0, 1), ('microwave', (-3.55, WALL - 0.2, 1.5), 0, 1.12),
    ('kettle', (-3.7, WALL - 0.36, 0.92), -28, 1.2), ('toaster', (-3.36, WALL - 0.33, 0.92), -8, 1.05),
    ('blender', (-2.46, WALL - 0.33, 0.92), 18, 1.12), ('airfryer', (-2.12, WALL - 0.36, 0.92), 12, 1),
    ('iron', (-2.32, WALL - 0.2, 1.53), -14, 1.25), ('hairdryer', (-2.0, WALL - 0.2, 1.5), 10, 1.1), ('boiler', (-1.45, WALL - 0.24, 1.42), 0, 1),
    ('vacuum', (-1.42, WALL - 0.42, 0), 12, 1.05),
    ('tv', (0.12, WALL - 0.3, 0.42), 0, 1.12), ('speaker', (-0.86, WALL - 0.33, 0.42), 10, 1.15), ('speaker', (1.1, WALL - 0.33, 0.42), -10, 1.15),
    ('ac', (0.12, WALL - 0.12, 2.0), 0, 1.15), ('purifier', (4.32, WALL - 0.42, 0), -12, 1.25), ('drone', (1.42, 0.75, 1.66), -28, 1.2),
    ('phone', (-0.22, 0.1, 0.36), 14, 1.75), ('tablet', (0.12, 0.2, 0.36), 0, 1.35), ('watch', (0.42, 0.06, 0.36), -20, 2.6), ('camera', (0.68, 0.16, 0.36), -16, 2.3),
    ('scooter', (-1.3, 0.05, 0), 64, 1),
    ('laptop', (2.14, WALL - 0.42, 0.76), 14, 1.25), ('monitor', (2.76, WALL - 0.32, 0.76), 0, 1.2), ('keyboard', (2.7, WALL - 0.68, 0.76), 0, 1.15),
    ('headphones', (3.3, WALL - 0.42, 0.76), -8, 1.35), ('printer', (3.68, WALL - 0.38, 0.76), -8, 1.05), ('tower', (3.5, WALL - 0.42, 0), 18, 1.1),
    ('gpu', (2.18, WALL - 0.2, 1.72), 0, 1.5), ('motherboard', (2.62, WALL - 0.17, 1.72), 0, 1.4), ('cooler', (3.0, WALL - 0.2, 1.72), -12, 1.7),
    ('psu', (3.33, WALL - 0.2, 1.72), 14, 1.45), ('router', (3.72, WALL - 0.2, 1.72), 0, 1.3),
    ('bag', (2.62, 0.62, 0), 16, 1.15), ('chair', (1.62, 0.5, 0), 38, 0.96),
]


def furniture():
    wide, deep = 40, 14
    box((wide, deep, 0.1), (0, WALL + 0.05 - deep / 2, -0.05), 'set', 0.0005)
    box((wide, 0.1, 9), (0, WALL + 0.05, 4.4), 'set', 0.0005)
    curve = [(0.45 - 0.45 * sin(a / 24 * pi / 2), 0.45 - 0.45 * cos(a / 24 * pi / 2)) for a in range(25)]     # floor runs into wall
    models.slab([(0, 0)] + curve, wide, (wide / 2, WALL, 0), 'set', 0.0003, (90, 0, -90))
    box((0.64, 0.64, 0.04), (-3.53, WALL - 0.32, 0.895), 'set', 0.006)
    box((0.68, 0.64, 0.04), (-2.25, WALL - 0.32, 0.895), 'set', 0.006)
    box((0.7, 0.34, 0.035), (-3.55, WALL - 0.17, 1.48), 'set', 0.006)
    box((0.78, 0.3, 0.035), (-2.13, WALL - 0.15, 1.48), 'set', 0.006)
    box((2.5, 0.46, 0.34), (0.12, WALL - 0.27, 0.25), 'set', 0.012)
    for x in (-0.95, 1.19):
        box((0.06, 0.34, 0.08), (x, WALL - 0.27, 0.04), 'set', 0.006)
    box((1.3, 0.56, 0.045), (0.2, 0.14, 0.337), 'set', 0.014)
    for x in (-0.36, 0.76):
        for y in (-0.06, 0.34):
            rod(0.02, 0.32, (x, y, 0.16), 'set')
    box((2.2, 0.78, 0.045), (2.88, WALL - 0.42, 0.737), 'set', 0.01)
    for x in (1.86, 3.9):
        box((0.05, 0.66, 0.715), (x, WALL - 0.42, 0.357), 'set', 0.008)
    box((2.1, 0.34, 0.035), (2.95, WALL - 0.17, 1.702), 'set', 0.006)


if MODE == 'house':
    furniture()
    placed = [(name, build(name, at, turn, scale)) for name, at, turn, scale in HOUSE]
    lamp((-5, -6.5, 7.5), (0, 1, 0.8), 4.5, 980, (1, 0.97, 0.93))
    lamp((6, -8, 4), (0.5, 1, 1), 6, 360, (0.93, 0.96, 1))
    camera((0, -15.5, 3.3), (0.03, 0.6, 1.42), 62)
    setup(SIZE, SIZE // 2, False, (0.5, 0.5, 0.5))
    if not ONLY or 'painted' in ONLY:
        shade(True)
        render('painted')
    if not ONLY or 'own' in ONLY:
        shade(False)
        render('own')
    if not ONLY or 'map' in ONLY:                                                 # one flat colour per product: its number in the red channel
        for i, (name, root) in enumerate([(None, None)] + placed):
            m = bpy.data.materials.new(f'id{i}')
            m.use_nodes = True
            m.node_tree.nodes.clear()
            e, out = m.node_tree.nodes.new('ShaderNodeEmission'), m.node_tree.nodes.new('ShaderNodeOutputMaterial')
            m.node_tree.links.new(e.outputs[0], out.inputs['Surface'])
            e.inputs[0].default_value = (i * 5 / 255, 0, 0, 1)
            for o in ([o for o in scene.objects if o.parent is None] if root is None else root.children):
                if o.type in ('MESH', 'CURVE'):
                    o.data.materials.clear()
                    o.data.materials.append(m)
        scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.pixel_filter_type = 1, False, 'BOX'
        scene.cycles.filter_width, scene.view_settings.view_transform = 0.01, 'Raw'
        render('map')
        open(os.path.join(OUT, 'map.txt'), 'w').write('\n'.join(name for name, _ in placed))
else:
    names = ONLY or sorted({n for n in ('fridge washer dishwasher cooker hood microwave boiler ac purifier kettle blender airfryer toaster iron vacuum hairdryer tv speaker headphones monitor tower laptop keyboard printer router gpu motherboard ram drive cooler psu charger bag licence phone tablet watch camera drone scooter chair solar glasses').split()})
    setup(SIZE, SIZE, True, (0.42, 0.42, 0.42))
    lamp((-2.2, -3, 3.4), (0, 0, 0.3), 2.2, 118, (1, 0.98, 0.95))
    lamp((3, -2, 1.4), (0, 0, 0.4), 2, 26, (0.92, 0.96, 1))
    lamp((0.5, 3, 2.5), (0, 0, 0.4), 1.6, 80)
    for name in names:
        root = build(name, turn=-28 if name not in ('laptop', 'tablet', 'phone', 'keyboard', 'tv', 'monitor') else -22)
        bpy.context.view_layer.update()
        points = [o.matrix_world @ Vector(c) for o in root.children for c in o.bound_box]
        low, high = [Vector([f(p[i] for p in points) for i in range(3)]) for f in (min, max)]
        size = max((high - low).x * 1.06, (high - low).z * 1.08 + (high - low).y * 0.3)
        root.scale = (1 / size,) * 3                                              # every product fills the same frame under the same light
        root.location = -(low + high) / 2 / size
        root.location.z += 0.5
        cam = camera((0, -7, 2.35), (0, 0, 0.5), 212)
        shade(False)
        render(name)
        for o in [*root.children, root, cam]:
            bpy.data.objects.remove(o)
