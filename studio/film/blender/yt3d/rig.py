"""A light skeleton for the capybara and the motions the video needs. The body is skinned with
automatic weights; the face parts, ears, ring and nails follow their bones; the fur grows on the
deformed body every frame, so it moves with it. Motions are keyed by code: a slow walk, breathing,
a look into the camera, the smile with a blink, and settling down."""
import math

import bpy
from mathutils import Vector

from .anatomy import FRONT_Y, HIND_Y

BONES = (
    # name, head, tail, parent
    ("root", (0.0, 0, 0.0), (0.0, 0, 0.25), None),
    ("hips", (-0.38, 0, 0.50), (-0.05, 0, 0.52), "root"),
    ("spine", (-0.05, 0, 0.52), (0.30, 0, 0.53), "hips"),
    ("neck", (0.30, 0, 0.53), (0.58, 0, 0.66), "spine"),
    ("head", (0.58, 0, 0.66), (1.02, 0, 0.64), "neck"),
)


def _leg(side, front):
    tag = ("front" if front else "hind") + ("_l" if side > 0 else "_r")
    if front:
        y = side * FRONT_Y
        return ((f"upper_{tag}", (0.36, y, 0.40), (0.38, y, 0.20), "spine"),
                (f"lower_{tag}", (0.38, y, 0.20), (0.405, y, 0.06), f"upper_{tag}"),
                (f"foot_{tag}", (0.405, y, 0.06), (0.52, y, 0.03), f"lower_{tag}"))
    y = side * HIND_Y
    return ((f"upper_{tag}", (-0.42, y, 0.42), (-0.37, y, 0.22), "hips"),
            (f"lower_{tag}", (-0.37, y, 0.22), (-0.30, y, 0.06), f"upper_{tag}"),
            (f"foot_{tag}", (-0.30, y, 0.06), (-0.08, y, 0.03), f"lower_{tag}"))


class CapybaraRig:
    def __init__(self, body, parts):
        self.body = body
        self.parts = parts
        self.arm = None

    def build(self):
        data = bpy.data.armatures.new("capybara_rig")
        arm = bpy.data.objects.new("capybara_rig", data)
        bpy.context.scene.collection.objects.link(arm)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="EDIT")
        bones = list(BONES)
        for side in (-1, 1):
            for front in (True, False):
                bones += _leg(side, front)
        for name, head, tail, parent in bones:
            b = data.edit_bones.new(name)
            b.head, b.tail = head, tail
            if parent:
                b.parent = data.edit_bones[parent]
                b.use_connect = (Vector(data.edit_bones[parent].tail) - Vector(head)).length < 1e-4
        bpy.ops.object.mode_set(mode="OBJECT")
        self.arm = arm
        self._skin()
        self._attach()
        return arm

    def _skin(self):
        for o in bpy.context.selected_objects:
            o.select_set(False)
        self.body.select_set(True)
        self.arm.select_set(True)
        bpy.context.view_layer.objects.active = self.arm
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    def _attach(self):
        """Every part follows the nearest suitable bone, keeping its place."""
        for obj in self.parts:
            p = obj.matrix_world.translation if obj.type != "CURVE" else self._curve_centre(obj)
            bone = self._bone_for(p)
            matrix = obj.matrix_world.copy()
            obj.parent = self.arm
            obj.parent_type = "BONE"
            obj.parent_bone = bone
            obj.matrix_world = matrix

    @staticmethod
    def _curve_centre(obj):
        pts = [Vector(p.co[:3]) for s in obj.data.splines for p in s.points]
        return obj.matrix_world @ (sum(pts, Vector()) / max(1, len(pts)))

    @staticmethod
    def _bone_for(p):
        if p.x > 0.56:
            return "head"
        if p.z < 0.08:
            front = p.x > 0.0
            side = "_l" if p.y > 0 else "_r"
            return ("foot_front" if front else "foot_hind") + side
        if p.x > 0.30:
            return "neck"
        return "spine"

    def pose(self, frame, **angles):
        """Key bone rotations (degrees, Euler XYZ) at `frame`."""
        for name, (x, y, z) in angles.items():
            pb = self.arm.pose.bones[name]
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
            pb.keyframe_insert("rotation_euler", frame=frame)

    def move(self, frame, location, yaw=0.0):
        """Place the whole animal: the armature object carries the body and every attached part."""
        self.arm.location = location
        self.arm.rotation_euler = (0, 0, math.radians(yaw))
        self.arm.keyframe_insert("location", frame=frame)
        self.arm.keyframe_insert("rotation_euler", frame=frame)
