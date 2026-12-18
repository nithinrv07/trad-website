import * as THREE from 'three';

export interface Interactive {
  /** Unique per hung frame. */
  key: string;
  photoId: string;
  position: THREE.Vector3;
  normal: THREE.Vector3;
}

/** Framed photographs register here so the visitor's gaze can find them. */
export const interactives = new Map<string, Interactive>();
