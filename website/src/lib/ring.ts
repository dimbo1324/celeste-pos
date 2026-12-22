/**
 * The ring of the languages: one line of coloured parts that bends until its ends meet. At `bend` 0 it
 * is flat, half way it smiles, at 1 it is a closed ring. The finished ring is drawn at build time,
 * the script bends it with the same code.
 */
import { lerp } from "../scripts/motion.ts";

export interface RingShape {
  /** The radius of the closed ring, to the middle of the line. */
  readonly radius: number;
  /** The longest the flat line may be. */
  readonly width: number;
  /** The space between two parts. */
  readonly gap: number;
}

const n = (value: number) => value.toFixed(2);

/**
 * One path for every part, around 0 0, the middle of the closed ring. The line opens upwards, like
 * a smile, and closes at the top.
 */
export function ring(shares: readonly number[], bend: number, shape: RingShape): string[] {
  const round = 2 * Math.PI * shape.radius;
  const length = lerp(Math.min(shape.width, round), round, bend);
  const angle = 2 * Math.PI * Math.max(bend, 0.0005); // how far the whole line turns
  const radius = length / angle;
  // A flat line lies in the middle; as it bends, its lowest point sinks to the foot of the ring.
  const foot = shape.radius * bend;
  const point = (at: number) => {
    const a = (at - 0.5) * angle;
    return `${n(radius * Math.sin(a))} ${n(foot - radius * (1 - Math.cos(a)))}`;
  };
  const whole = shares.reduce((sum, share) => sum + share, 0);
  const half = shape.gap / 2 / length;
  let from = 0;
  return shares.map((share) => {
    const [start, end] = [from + half, from + share / whole - half];
    from += share / whole;
    const large = (end - start) * angle > Math.PI ? 1 : 0;
    return `M${point(start)}A${n(radius)} ${n(radius)} 0 ${large} 0 ${point(end)}`;
  });
}
