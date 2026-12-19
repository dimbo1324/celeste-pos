/**
 * The camera of the terminal mode: where the face is, how light it is, how wide it smiles. Loaded
 * only when somebody opens that mode. Google's MediaPipe face landmarker runs in this browser; no
 * frame is kept or sent anywhere, and closing the camera forgets everything.
 */
import { FaceLandmarker } from "@mediapipe/tasks-vision";
import loader from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import binary from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import model from "../assets/models/face_landmarker.task?url";

export interface Seen {
  /** Width of the face against the width of the picture, 0 when there is no face. */
  size: number;
  /** Mean brightness of the picture, 0..1. */
  light: number;
  /** How wide the smile is, 0..1. */
  smile: number;
}

let ready: Promise<FaceLandmarker> | null = null;

/** Starts loading the model; safe to call many times. */
export function prepare(): Promise<FaceLandmarker> {
  const make = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(
      { wasmLoaderPath: loader, wasmBinaryPath: binary },
      {
        baseOptions: { modelAssetPath: model, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
      },
    );
  ready ??= make("GPU").catch(() => make("CPU"));
  ready.catch(() => (ready = null));
  return ready;
}

const sample = document.createElement("canvas");
sample.width = 32;
sample.height = 24;
const pen = sample.getContext("2d", { willReadFrequently: true });

function brightness(video: HTMLVideoElement): number {
  if (!pen) return 0.5;
  pen.drawImage(video, 0, 0, 32, 24);
  const { data } = pen.getImageData(0, 0, 32, 24);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4)
    sum += 0.2126 * (data[i] ?? 0) + 0.7152 * (data[i + 1] ?? 0) + 0.0722 * (data[i + 2] ?? 0);
  return sum / (data.length / 4) / 255;
}

export class Camera {
  private stream: MediaStream | null = null;
  private last = 0;

  private readonly video: HTMLVideoElement;

  constructor(video: HTMLVideoElement) {
    this.video = video;
  }

  /** Asks for the front camera. Throws when the visitor or the device says no. */
  async open(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
    this.video.srcObject = this.stream;
    await this.video.play();
  }

  close(): void {
    for (const track of this.stream?.getTracks() ?? []) track.stop();
    this.stream = null;
    this.video.srcObject = null;
  }

  async look(): Promise<Seen | null> {
    const eye = await prepare();
    const { video } = this;
    if (!this.stream || video.readyState < 2) return null;
    const now = Math.max(performance.now(), this.last + 1);
    this.last = now;
    const result = eye.detectForVideo(video, now);
    const points = result.faceLandmarks[0];
    if (!points) return { size: 0, light: brightness(video), smile: 0 };
    let left = 1;
    let right = 0;
    for (const p of points) {
      left = Math.min(left, p.x);
      right = Math.max(right, p.x);
    }
    const shape = (name: string) =>
      result.faceBlendshapes[0]?.categories.find((c) => c.categoryName === name)?.score ?? 0;
    return {
      size: right - left,
      light: brightness(video),
      smile: (shape("mouthSmileLeft") + shape("mouthSmileRight")) / 2,
    };
  }
}
