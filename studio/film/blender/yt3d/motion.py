"""The capybara's motions for the video, keyed by code at 30 frames a second:

- `walk`: a calm walk forward in the capybara's diagonal gait, with the body bobbing;
- `smile`: standing, it turns its head to the camera, looks, then smiles and holds the smile;
- `breathe`: an idle loop, the chest rising and the head settling.

Bone axes: the legs point down, so they swing about their local Z; the spine, neck and head point
forward, so they nod about local X and turn about local Z."""
import math

import bpy

FPS = 30


class CapybaraMotion:
    def __init__(self, rig, capybara):
        self.rig = rig
        self.cap = capybara
        bpy.context.scene.render.fps = FPS

    def walk(self, seconds=4.0, distance=0.9, start=(0.0, 0.0, 0.0)):
        frames = int(seconds * FPS)
        cycle = 1.1
        for f in range(0, frames + 1, 2):
            t = f / FPS
            phase = 2 * math.pi * t / cycle
            x = start[0] + distance * t / seconds
            self.rig.move(f, (x, start[1], start[2] + 0.008 * math.sin(2 * phase)))
            pose = {}
            for tag, offset in (("front_l", 0.0), ("hind_r", 0.25), ("front_r", 0.5), ("hind_l", 0.75)):
                a = math.sin(phase + 2 * math.pi * offset)
                lift = max(0.0, math.sin(phase + 2 * math.pi * offset + math.pi / 2))
                pose[f"upper_{tag}"] = (0, 0, 16 * a)
                pose[f"lower_{tag}"] = (0, 0, -14 * lift)
                pose[f"foot_{tag}"] = (0, 0, 10 * lift)
            pose["spine"] = (1.5 * math.sin(2 * phase), 0, 2 * math.sin(phase))
            pose["neck"] = (2 * math.sin(2 * phase + 0.6), 0, 0)
            pose["head"] = (-1.5 * math.sin(2 * phase + 1.2), 0, 0)
            self.rig.pose(f, **pose)
        self._range(frames)
        return frames

    def smile(self, seconds=5.0, turn=24.0):
        frames = int(seconds * FPS)
        look, smile_at = int(1.2 * FPS), int(2.2 * FPS)
        self.rig.move(0, (0, 0, 0))
        for f, (yaw, nod) in ((0, (0, 0)), (look, (turn, -6)), (frames, (turn + 2, -5))):
            self.rig.pose(f, neck=(nod * 0.4, 0, yaw * 0.45), head=(nod * 0.6, 0, yaw * 0.55))
        self._smile_keys(smile_at, int(0.45 * FPS))
        self._breathe(frames)
        self._range(frames)
        return frames

    def breathe(self, seconds=4.0):
        frames = int(seconds * FPS)
        self.rig.move(0, (0, 0, 0))
        self._breathe(frames)
        self._range(frames)
        return frames

    def _breathe(self, frames):
        for f in range(0, frames + 1, 6):
            u = math.sin(2 * math.pi * f / (FPS * 3.2))
            self.rig.pose(f, spine=(0.8 * u, 0, 0))

    def _smile_keys(self, at, duration):
        for value, frame in ((0.0, at), (1.0, at + duration)):
            for obj in (self.cap.body, bpy.data.objects.get("mouth")):
                if obj and obj.data.shape_keys:
                    key = obj.data.shape_keys.key_blocks["smile"]
                    key.value = value
                    key.keyframe_insert("value", frame=frame)
            for obj in self.cap.face:
                if "smile" in obj:
                    rest, full = obj["rest"], obj["smile"]
                    obj.rotation_euler[0] = math.radians(rest + (full - rest) * value)
                    obj.keyframe_insert("rotation_euler", index=0, frame=frame)

    @staticmethod
    def _range(frames):
        scene = bpy.context.scene
        scene.frame_start, scene.frame_end = 0, frames
