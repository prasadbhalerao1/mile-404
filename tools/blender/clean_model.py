"""Strip a downloaded building down to the building: delete objects whose names match the given
patterns, and any large, flat ground plane under the model. Then export a GLB.

  blender -b -P tools/blender/clean_model.py -- in.glb out.glb "Tree|Bush|Ground"
"""
import re
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
source, target = argv[0], argv[1]
pattern = re.compile(argv[2], re.I) if len(argv) > 2 and argv[2] else None

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]


def extent(objects):
    xs, ys, zs = [], [], []
    for o in objects:
        for corner in o.bound_box:
            world = o.matrix_world @ __import__("mathutils").Vector(corner)
            xs.append(world.x); ys.append(world.y); zs.append(world.z)
    return (min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))


x0, x1, y0, y1, z0, z1 = extent(meshes)
span = max(x1 - x0, y1 - y0)
doomed = []
for o in meshes:
    if pattern and pattern.search(o.name):
        doomed.append(o)
        continue
    a, b, c, d, e, f = extent([o])
    # A ground plane: nearly as wide as the whole model and almost no height.
    if max(b - a, d - c) > 0.7 * span and (f - e) < 0.02 * span:
        doomed.append(o)
for o in doomed:
    print("removed", o.name)
    bpy.data.objects.remove(o, do_unlink=True)

bpy.ops.export_scene.gltf(filepath=target, export_format="GLB", export_yup=True)
