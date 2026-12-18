import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { EYE, heightAt, zoneAt } from '../../scenes/shared/layout';
import { useUI } from '../../store/ui';
import { moveWithCollision } from '../CollisionDetection/collision';
import { attachLookControls } from '../CameraController/lookControls';
import { audio } from '../AudioManager/audio';
import { attachKeyboard, input } from '../input';
import { endCinematic, getCinematic, lerpAngle, player } from './player';

const WALK = 2.6;
const RUN = 4.6;
const TURN = 1.9; // rad/s for arrow keys
const LOOK = 0.0032; // rad per pixel dragged
const STRIDE = 0.78;

function catmull(points: [number, number][], t: number): [number, number] {
  const n = points.length - 1;
  const f = Math.min(t, 0.99999) * n;
  const i = Math.floor(f);
  const u = f - i;
  const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[Math.min(n, i + 1)], p3 = points[Math.min(n, i + 2)];
  const c = (a: number, b: number, c2: number, d: number) =>
    0.5 * (2 * b + (-a + c2) * u + (2 * a - 5 * b + 4 * c2 - d) * u * u + (-a + 3 * b - 3 * c2 + d) * u * u * u);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])];
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function PlayerController({ enabled }: { enabled: boolean }) {
  const { camera, gl } = useThree();
  const vel = useRef({ x: 0, z: 0 });
  const stepDist = useRef(0);
  const bobPhase = useRef(0);
  const lastTeleport = useRef<number | null>(null);
  const lastZone = useRef(useUI.getState().zone);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    if (import.meta.env.DEV) {
      // Test hook used by the screenshot script: place the visitor anywhere.
      (window as unknown as { __tp: unknown }).__tp = (x: number, z: number, yaw: number, pitch = 0) => {
        useUI.getState().requestTeleport(x, z, yaw);
        setTimeout(() => (player.pitch = pitch), 50);
      };
    }
    const detachKeys = attachKeyboard();
    const detachLook = attachLookControls(gl.domElement);
    return () => {
      detachKeys();
      detachLook();
    };
  }, [camera, gl]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const ui = useUI.getState();

    if (ui.teleport && ui.teleport.id !== lastTeleport.current) {
      lastTeleport.current = ui.teleport.id;
      player.x = ui.teleport.x;
      player.z = ui.teleport.z;
      player.yaw = ui.teleport.yaw;
      player.pitch = 0;
      player.y = heightAt(player.x, player.z) + EYE;
      vel.current = { x: 0, z: 0 };
    }

    const cine = getCinematic();
    if (cine) {
      cine.t = Math.min(1, cine.t + dt / cine.duration);
      const k = ease(cine.t);
      const [x, z] = catmull(cine.points, k);
      player.x = x;
      player.z = z;
      player.yaw = lerpAngle(cine.yawFrom, cine.yawTo, Math.min(1, k * 1.6));
      player.pitch *= 0.92;
      bobPhase.current += dt * 7;
      stepDist.current += dt * 1.8;
      if (cine.t >= 1) endCinematic();
    } else if (enabled) {
      // Look
      player.yaw -= input.lookDX * LOOK;
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - input.lookDY * LOOK));
      const k = input.keys;
      if (k.has('ArrowLeft') || k.has('q')) player.yaw += TURN * dt;
      if (k.has('ArrowRight')) player.yaw -= TURN * dt;

      // Move
      let mz = 0, mx = 0;
      if (k.has('w') || k.has('ArrowUp')) mz += 1;
      if (k.has('s') || k.has('ArrowDown')) mz -= 1;
      if (k.has('d')) mx += 1;
      if (k.has('a')) mx -= 1;
      mz += -input.joy.y;
      mx += input.joy.x;
      const len = Math.hypot(mx, mz);
      if (len > 1) {
        mx /= len;
        mz /= len;
      }
      const speed = k.has('Shift') ? RUN : WALK;
      const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
      const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
      const tx = (fx * mz + rx * mx) * speed;
      const tz = (fz * mz + rz * mx) * speed;
      const a = 1 - Math.exp(-dt * (len > 0.01 ? 9 : 12));
      vel.current.x += (tx - vel.current.x) * a;
      vel.current.z += (tz - vel.current.z) * a;
      const [nx, nz] = moveWithCollision(player.x, player.z, vel.current.x * dt, vel.current.z * dt);
      const moved = Math.hypot(nx - player.x, nz - player.z);
      player.x = nx;
      player.z = nz;
      player.speed = moved / Math.max(dt, 1e-4);
      stepDist.current += moved;
      bobPhase.current += moved * ((Math.PI * 2) / (STRIDE * 2));
    }
    input.lookDX = 0;
    input.lookDY = 0;

    if (stepDist.current > STRIDE) {
      stepDist.current = 0;
      audio.footstep(heightAt(player.x, player.z) > 0.1 ? 'tile' : 'earth');
    }

    const ground = heightAt(player.x, player.z) + EYE;
    player.y += (ground - player.y) * (1 - Math.exp(-dt * 10));
    const bobAmp = Math.min(1, player.speed / WALK) * 0.03;
    camera.position.set(player.x, player.y + Math.sin(bobPhase.current) * bobAmp, player.z);
    camera.rotation.set(player.pitch, player.yaw, Math.sin(bobPhase.current * 0.5) * bobAmp * 0.15);

    const zone = zoneAt(player.x, player.z);
    if (zone !== lastZone.current) {
      lastZone.current = zone;
      useUI.setState({ zone });
      const outdoor = zone === 'street' || zone === 'entrance' ? 1 : zone === 'verandah' ? 0.8 : zone === 'courtyard' ? 0.65 : zone === 'hall' ? 0.35 : 0.15;
      audio.setOutdoor(outdoor);
    }
  });

  return null;
}
