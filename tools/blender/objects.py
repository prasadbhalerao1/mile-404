"""List a GLB's mesh objects with their world-space size and centre, largest first.
  blender -b -P tools/blender/objects.py -- a.glb
"""
import sys

import bpy
from mathutils import Vector

for path in sys.argv[sys.argv.index("--") + 1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    rows = []
    for o in bpy.context.scene.objects:
        if o.type != "MESH":
            continue
        pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
        lo = [min(p[i] for p in pts) for i in range(3)]
        hi = [max(p[i] for p in pts) for i in range(3)]
        rows.append((max(h - l for h, l in zip(hi, lo)), o.name, [round(h - l, 1) for h, l in zip(hi, lo)], [round((h + l) / 2, 1) for h, l in zip(hi, lo)]))
    print("FILE", path)
    for r in sorted(rows, reverse=True)[:12]:
        print("OBJ", r[1][:40], r[2], r[3])
