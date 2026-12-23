# Run with Blender 4.5+ / 5.x:
#   blender --background --python blender/diorama_base.py
#
# Generates models/diorama-base.glb: a layered floating-island understory plus
# a raised promenade ring for the six side islands. The work is authored in
# game coordinates (x right, y up, z toward the home island) and converted to
# Blender's Z-up space on export. Radii are fractions of an island radius;
# heights are metres / 10 so the runtime can scale xz by radius and y by 10.
import bpy
import bmesh
import math
import os
import random
from mathutils import Vector

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(ROOT, '..', 'models', 'diorama-base.glb'))
TAU = math.pi * 2
GAP = 0.34  # half-angle of the bridge opening in the promenade

GROUPS = {}


def geo(name):
    if name not in GROUPS:
        GROUPS[name] = {'verts': [], 'faces': []}
    return GROUPS[name]


def add_geo(name, verts, faces):
    group = geo(name)
    offset = len(group['verts'])
    group['verts'].extend(verts)
    group['faces'].extend(tuple(offset + i for i in face) for face in faces)


def jitter(a, band=0.0):
    return 1 + 0.013 * math.sin(3 * a + 0.4 + band * 0.31) + 0.006 * math.sin(
        7 * a + 1.7 + band * 0.53
    ) + 0.0035 * math.sin(11 * a + band * 0.9)


def truncated_solid(name, r_top, r_bottom, y_top, y_bottom, segments=40, band=0):
    """A faceted closed frustum, in game coordinates."""
    verts = []
    for ring in range(2):
        r = r_top if ring == 0 else r_bottom
        y = y_top if ring == 0 else y_bottom
        for i in range(segments):
            a = TAU * i / segments
            k = jitter(a, band)
            verts.append((math.sin(a) * r * k, y, math.cos(a) * r * k))
    faces = []
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((i, j, segments + j, segments + i))
    # Closed caps with one centre vertex each.
    top_center = len(verts)
    verts.append((0, y_top, 0))
    bottom_center = len(verts)
    verts.append((0, y_bottom, 0))
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((top_center, i, j))
        faces.append((bottom_center, segments + j, segments + i))
    add_geo(name, verts, faces)


def ring_slab(name, r_in, r_out, y_top, y_bottom, segments=40, band=0):
    """A complete flat annulus with top, bottom, inner and outer walls."""
    verts = []
    for i in range(segments):
        a = TAU * i / segments
        k = jitter(a, band)
        verts.extend(
            [
                (math.sin(a) * r_in * k, y_top, math.cos(a) * r_in * k),
                (math.sin(a) * r_out * k, y_top, math.cos(a) * r_out * k),
                (math.sin(a) * r_in * k, y_bottom, math.cos(a) * r_in * k),
                (math.sin(a) * r_out * k, y_bottom, math.cos(a) * r_out * k),
            ]
        )
    faces = []
    for i in range(segments):
        j = (i + 1) % segments
        ti, to, bi, bo = (i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3)
        nti, nto, nbi, nbo = (j * 4, j * 4 + 1, j * 4 + 2, j * 4 + 3)
        faces.extend(
            [
                (ti, nti, nto, to),
                (bi, bo, nbo, nbi),
                (to, nto, nbo, bo),
                (ti, bi, nbi, nti),
            ]
        )
    add_geo(name, verts, faces)


def arc_slab(name, r_in, r_out, y_top, y_bottom, a0, a1, segments=64):
    """A flat annulus sector between a0 and a1, closed at both cut ends."""
    angles = [a0 + (a1 - a0) * i / segments for i in range(segments + 1)]
    verts = []
    for a in angles:
        verts.extend(
            [
                (math.sin(a) * r_in, y_top, math.cos(a) * r_in),
                (math.sin(a) * r_out, y_top, math.cos(a) * r_out),
                (math.sin(a) * r_in, y_bottom, math.cos(a) * r_in),
                (math.sin(a) * r_out, y_bottom, math.cos(a) * r_out),
            ]
        )
    faces = []
    for i in range(segments):
        ti, to, bi, bo = (i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 3)
        nti, nto, nbi, nbo = (
            (i + 1) * 4,
            (i + 1) * 4 + 1,
            (i + 1) * 4 + 2,
            (i + 1) * 4 + 3,
        )
        faces.extend(
            [
                (ti, nti, nto, to),
                (bi, bo, nbo, nbi),
                (to, nto, nbo, bo),
                (ti, bi, nbi, nti),
            ]
        )
    # End caps.
    faces.append((0, 1, 3, 2))
    last = segments * 4
    faces.append((last, last + 2, last + 3, last + 1))
    add_geo(name, verts, faces)


PHI = (1 + 5 ** 0.5) / 2
ICO_VERTS = [
    (-1, PHI, 0), (1, PHI, 0), (-1, -PHI, 0), (1, -PHI, 0),
    (0, -1, PHI), (0, 1, PHI), (0, -1, -PHI), (0, 1, -PHI),
    (PHI, 0, -1), (PHI, 0, 1), (-PHI, 0, -1), (-PHI, 0, 1),
]
LEN = math.sqrt(1 + PHI * PHI)
ICO_VERTS = [(x / LEN, y / LEN, z / LEN) for x, y, z in ICO_VERTS]
ICO_FACES = [
    (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11),
    (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
    (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
    (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1),
]


def ico(name, x, y, z, sx, sy, sz, rotation=0.0):
    c, s = math.cos(rotation), math.sin(rotation)
    verts = []
    for vx, vy, vz in ICO_VERTS:
        px, py, pz = vx * sx, vy * sy, vz * sz
        verts.append((x + px * c - pz * s, y + py, z + px * s + pz * c))
    add_geo(name, verts, ICO_FACES)


def tree(name, x, y, z, height, leaf='BaseLeaf'):
    """A tiny stacked-cone tree using the same faceted jitter language."""
    levels = [(0.0, 0.34, 0.0), (0.44, 0.30, 0.5), (0.78, 0.19, 0.82)]
    for start, radius, shrink in levels:
        h = height * 0.5
        y0 = y + start * height
        y1 = y0 + h
        verts = []
        seg = 7
        for ring_y, rr, ring in ((y0, radius * shrink, 0), (y1, 0.015, 1)):
            for i in range(seg):
                a = TAU * i / seg
                verts.append((x + math.sin(a) * rr, y0 + (y1 - y0) * ring, z + math.cos(a) * rr))
        faces = []
        for i in range(seg):
            j = (i + 1) % seg
            faces.append((i, j, seg + j, seg + i))
        add_geo(name, verts, faces)
    # A warm trunk, short and hidden under the foliage.
    add_geo(
        'BaseTrim',
        [
            (x - 0.02, y, z - 0.02), (x + 0.02, y, z - 0.02),
            (x + 0.02, y, z + 0.02), (x - 0.02, y, z + 0.02),
            (x - 0.02, y + height * 0.25, z - 0.02),
            (x + 0.02, y + height * 0.25, z - 0.02),
            (x + 0.02, y + height * 0.25, z + 0.02),
            (x - 0.02, y + height * 0.25, z + 0.02),
        ],
        [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)],
    )


# --- Understory: bands that cover the old smooth taper with walked-looking
# --- strata and protruding garden ledges.
bands = [
    # name, r_top, r_bottom, y_top, y_bottom
    ('BaseWarm', 0.998, 0.965, -0.008, -0.15),
    ('BaseTint', 0.965, 0.86, -0.15, -0.22),
    ('BaseCool', 0.86, 0.70, -0.22, -0.31),
    ('BaseWarm', 0.70, 0.49, -0.31, -0.42),
    ('BaseTint', 0.49, 0.29, -0.42, -0.54),
    ('BaseCool', 0.29, 0.032, -0.54, -0.68),
]
for idx, (name, r_top, r_bottom, y_top, y_bottom) in enumerate(bands):
    truncated_solid(name, r_top, r_bottom, y_top, y_bottom, band=idx * 0.7)

ledges = [
    # boundary y, band bottom radius, outward extension, material
    (-0.15, 0.965, 0.05, 'BaseTrim'),
    (-0.22, 0.86, 0.055, 'BaseCool'),
    (-0.31, 0.70, 0.055, 'BaseTrim'),
    (-0.42, 0.49, 0.05, 'BaseCool'),
    (-0.54, 0.29, 0.04, 'BaseTrim'),
]
for i, (y, r, extra, name) in enumerate(ledges):
    ring_slab(name, r, r + extra, y + 0.006, y - 0.032, segments=40, band=1.7 + i)
    ring_slab('BaseTrim', r + extra - 0.012, r + extra, y + 0.009, y - 0.036, segments=40, band=3 + i)

random.seed(12)
garden_angles = [
    [-1.0, 0.7, 2.2, 4.2, 5.35],
    [-2.2, -0.4, 1.4, 3.35, 4.85],
    [-1.55, 0.25, 2.4, 4.9],
    [-0.7, 1.15, 3.6, 5.4],
]
for boundary, (y, r, extra, _) in enumerate(ledges[:4]):
    angles = garden_angles[boundary]
    for a in angles:
        rr = r + extra - 0.008
        x, z = math.sin(a) * rr, math.cos(a) * rr
        base = y + 0.005
        # A mossy pot cluster.
        s = 0.018 + random.random() * 0.008
        ico('BaseLeaf', x, base + s * 1.5, z, s * 1.2, s * 1.35, s * 1.1, random.random() * 2)
        ico('BaseLeaf', x + s * 1.4, base + s * 1.15, z - s * 0.8, s, s * 1.1, s, random.random() * 2)
        ico('BaseLeaf', x - s * 1.2, base + s * 1.0, z + s * 0.9, s * 0.9, s, s, random.random() * 2)
        ico('BaseBloom', x + s * 0.45, base + s * 2.35, z - s * 0.5, s * 0.42, s * 0.45, s * 0.42)
        if boundary < 2:
            tree('BaseLeaf', x + s * 2.6, base, z - s * 1.8, 0.11 + random.random() * 0.03)
        if boundary == 1 or boundary == 3:
            ico('BaseCool', x - s * 2.3, base + s * 0.5, z - s * 0.6, s * 1.4, s * 0.8, s * 1.2, random.random())

# A few hanging clusters just under the rim make the silhouette from above less
# circular without interfering with walkable ground.
for a in [-1.2, 0.35, 2.0, 3.5, 4.6, 5.4]:
    rr = 1.005
    x, z = math.sin(a) * rr, math.cos(a) * rr
    s = 0.016 + random.random() * 0.006
    ico('BaseLeaf', x, -0.07 + s, z, s * 1.35, s * 1.2, s * 1.25)
    ico('BaseBloom', x + s * 1.2, -0.035, z - s * 0.4, s * 0.4, s * 0.4, s * 0.4)

# --- Promenade: raised walkway for the six side islands, with an opening at
# --- local +Z where the bridge to the home island arrives.
a0, a1 = GAP, TAU - GAP
arc_slab('PromWarm', 0.90, 0.99, 0.030, 0.0, a0, a1, segments=72)
arc_slab('PromTrim', 0.972, 0.99, 0.034, 0.030, a0, a1, segments=72)
# Two low gateway posts flanking the opening, integrated into the trim group.
for a in (GAP - 0.022, TAU - GAP + 0.022):
    x, z = math.sin(a) * 0.985, math.cos(a) * 0.985
    for name in ('PromTrim',):
        add_geo(
            name,
            [
                (x - 0.013, 0.03, z - 0.013), (x + 0.013, 0.03, z - 0.013),
                (x + 0.013, 0.03, z + 0.013), (x - 0.013, 0.03, z + 0.013),
                (x - 0.013, 0.06, z - 0.013), (x + 0.013, 0.06, z - 0.013),
                (x + 0.013, 0.06, z + 0.013), (x - 0.013, 0.06, z + 0.013),
            ],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)],
        )

# --- Build Blender objects, convert coordinates and export.
COLORS = {
    'BaseWarm': (1.0, 0.91, 0.81),
    'BaseTint': (0.96, 0.76, 0.73),
    'BaseCool': (0.78, 0.74, 0.87),
    'BaseTrim': (0.91, 0.68, 0.40),
    'BaseLeaf': (0.61, 0.81, 0.74),
    'BaseBloom': (0.96, 0.62, 0.60),
    'PromWarm': (1.0, 0.96, 0.88),
    'PromTrim': (0.91, 0.68, 0.40),
}


def material(name):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = COLORS.get(name, (1, 1, 1))
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (*rgb, 1)
        bsdf.inputs['Roughness'].default_value = 0.86
    return mat


# Remove the default scene objects.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

objects = []
for name, group in GROUPS.items():
    if not group['faces']:
        continue
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(group['verts'], [], group['faces'])
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    # Game (x, y, z) -> Blender (x, -z, y) so glTF +Y matches game up and
    # glTF +Z matches the island's local +Z bridge direction.
    for vert in mesh.vertices:
        co = vert.co
        vert.co = Vector((co.x, -co.z, co.y))
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = False
    mesh.materials.append(material(name))
    obj.select_set(True)
    objects.append(obj)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
for obj in objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
    export_materials='EXPORT',
    export_cameras=False,
    export_lights=False,
)
print('WROTE', OUT, os.path.getsize(OUT), 'bytes')
print('OBJECTS', ', '.join(obj.name for obj in objects))
