"""Per-frame analysis of a face video with MediaPipe: 478 landmarks, the smile score from the face
blendshapes and a soft mask of the person (hair, skin, clothes) against the background. The result
is cached in one .npz, so the rendering can be tuned without analysing again."""
import logging

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision

from . import paths

LOG = logging.getLogger("facefx.track")
PERSON = (1, 2, 3, 4)  # hair, body skin, face skin, clothes of selfie_multiclass


class FaceTrack:
    def __init__(self, video):
        self.video = video

    def run(self, cache):
        cap = cv2.VideoCapture(str(self.video))
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        landmarker = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(paths.MODELS / "face_landmarker.task")),
            running_mode=vision.RunningMode.VIDEO, num_faces=1, output_face_blendshapes=True))
        segmenter = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
            base_options=BaseOptions(model_asset_path=str(paths.MODELS / "selfie_multiclass_256x256.tflite")),
            running_mode=vision.RunningMode.VIDEO, output_confidence_masks=True))
        points, smiles, masks = [], [], []
        index = 0
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
            stamp = int(index * 1000 / fps)
            face = landmarker.detect_for_video(image, stamp)
            if face.face_landmarks:
                lm = face.face_landmarks[0]
                points.append([(p.x, p.y, p.z) for p in lm])
                shapes = {c.category_name: c.score for c in face.face_blendshapes[0]}
                smiles.append((shapes.get("mouthSmileLeft", 0) + shapes.get("mouthSmileRight", 0)) / 2)
            else:
                points.append(points[-1] if points else [(0, 0, 0)] * 478)
                smiles.append(smiles[-1] if smiles else 0.0)
            seg = segmenter.segment_for_video(image, stamp)
            person = sum(seg.confidence_masks[k].numpy_view() for k in PERSON)
            masks.append(np.clip(person, 0, 1).astype(np.float16))
            index += 1
        cap.release()
        cache.parent.mkdir(parents=True, exist_ok=True)
        np.savez_compressed(cache, points=np.array(points, np.float32), smile=np.array(smiles, np.float32),
                            mask=np.array(masks), fps=fps)
        LOG.info("%d frames analysed, smile max %.2f", index, max(smiles) if smiles else 0)
        return cache
