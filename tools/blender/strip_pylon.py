"""Remove a roadside pylon sign baked into a building mesh: split into loose parts and delete the
tall, thin ones and anything floating high above the ground.
  blender -b -P tools/blender/strip_pylon.py -- in.glb out.glb
"""
import sys

import bpy
from mathutils import Vector

source, target = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
for o in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.mesh.separate(type="LOOSE")


def bounds(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return [min(p[i] for p in pts) for i in range(3)], [max(p[i] for p in pts) for i in range(3)]


parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
lo = [min(bounds(o)[0][i] for o in parts) for i in range(3)]
hi = [max(bounds(o)[1][i] for o in parts) for i in range(3)]
height, span = hi[2] - lo[2], max(hi[0] - lo[0], hi[1] - lo[1])
removed = 0
for o in parts:
    a, b = bounds(o)
    tall_thin = (b[2] - a[2]) > 0.55 * height and max(b[0] - a[0], b[1] - a[1]) < 0.12 * span
    floating = a[2] - lo[2] > 0.55 * height
    if tall_thin or floating:
        bpy.data.objects.remove(o, do_unlink=True)
        removed += 1
print("removed parts", removed, "of", len(parts))
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB")
