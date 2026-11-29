"""Delete every vertex above a fraction of the model's height (e.g. a pylon sign over the roof).
  blender -b -P tools/blender/cut_above.py -- in.glb out.glb 0.62
"""
import sys

import bmesh
import bpy
from mathutils import Vector

source, target, fraction = sys.argv[sys.argv.index("--") + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
zs = [(o.matrix_world @ Vector(c)).z for o in meshes for c in o.bound_box]
cut = min(zs) + (max(zs) - min(zs)) * float(fraction)
for o in meshes:
    bm = bmesh.new()
    bm.from_mesh(o.data)
    doomed = [v for v in bm.verts if (o.matrix_world @ v.co).z > cut]
    bmesh.ops.delete(bm, geom=doomed, context="VERTS")
    bm.to_mesh(o.data)
    bm.free()
    print("cut", o.name, len(doomed))
bpy.ops.export_scene.gltf(filepath=target, export_format="GLB")
