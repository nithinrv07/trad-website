/** The visitor's state, shared by movement, interaction and the HUD. */
import { SPAWN } from '../../scenes/shared/layout';

export const player = {
  x: SPAWN.x,
  z: SPAWN.z,
  y: 1.62,
  yaw: SPAWN.yaw,
  pitch: 0,
  speed: 0,
};

export interface Cinematic {
  points: [number, number][];
  yawFrom: number;
  yawTo: number;
  duration: number;
  t: number;
  onDone?: () => void;
}

let cinematic: Cinematic | null = null;

/** Glide the camera along a path (used for walking through the opened door). */
export function startCinematic(points: [number, number][], yawTo: number, duration: number, onDone?: () => void) {
  cinematic = { points: [[player.x, player.z], ...points], yawFrom: player.yaw, yawTo, duration, t: 0, onDone };
}
export const getCinematic = () => cinematic;
export const endCinematic = () => {
  const done = cinematic?.onDone;
  cinematic = null;
  done?.();
};

/** Shortest-path angle interpolation. */
export function lerpAngle(a: number, b: number, t: number) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
