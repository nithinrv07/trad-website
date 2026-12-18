import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { overlayOpen, useUI } from '../../store/ui';
import { input } from '../input';
import { interactives } from './registry';

const MAX_DIST = 3.4;
const MAX_ANGLE = Math.cos(THREE.MathUtils.degToRad(34));

const fwd = new THREE.Vector3();
const toObj = new THREE.Vector3();

/**
 * Each few frames, finds the framed photograph the visitor is standing in front of and
 * looking at. Handles the E / Enter interaction for photographs and the entrance door.
 */
export function InteractionManager() {
  const { camera } = useThree();
  const tick = useRef(0);

  useFrame(() => {
    const ui = useUI.getState();
    if ((tick.current++ & 3) === 0) {
      camera.getWorldDirection(fwd);
      let best: { key: string; photoId: string } | null = null;
      let bestScore = Infinity;
      const indoors = ui.zone !== 'street' && ui.zone !== 'entrance' && ui.zone !== 'verandah';
      if (indoors) {
        for (const it of interactives.values()) {
          toObj.subVectors(it.position, camera.position);
          const dist = toObj.length();
          if (dist > MAX_DIST) continue;
          // Must be in front of the picture, not behind its wall.
          if (-toObj.dot(it.normal) / dist < 0.25) continue;
          const facing = fwd.dot(toObj.normalize());
          if (facing < MAX_ANGLE) continue;
          const score = dist * (2 - facing);
          if (score < bestScore) {
            bestScore = score;
            best = { key: it.key, photoId: it.photoId };
          }
        }
      }
      if ((best?.key ?? null) !== ui.focusedFrameKey) useUI.setState({ focusedFrameKey: best?.key ?? null, focusedPhotoId: best?.photoId ?? null });
    }

    if (input.interact) {
      input.interact = false;
      if (overlayOpen()) return;
      if (ui.focusedPhotoId) ui.openPhoto(ui.focusedPhotoId);
      else if ((ui.zone === 'entrance' || ui.zone === 'verandah') && ui.doorState === 'closed') useUI.setState({ doorState: 'opening' });
    }
  });
  return null;
}
