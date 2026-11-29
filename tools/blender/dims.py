"""Print each GLB's bounding box (Blender axes: z is up) to spot models that import lying down.
  blender -b -P tools/blender/dims.py -- a.glb b.glb ...
"""
import sys

import bpy
from mathutils import Vector

for path in sys.argv[sys.argv.index("--") + 1:]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    pts = [o.matrix_world @ Vector(c) for o in bpy.context.scene.objects if o.type == "MESH" for c in o.bound_box]
    size = [max(p[i] for p in pts) - min(p[i] for p in pts) for i in range(3)]
    print("DIMS", path.split("/")[-1], " ".join(f"{v:.2f}" for v in size))
