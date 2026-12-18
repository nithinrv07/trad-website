/**
 * 2D collision on the ground plane: the visitor is a circle, the architecture is a set of
 * axis-aligned boxes. Movement is resolved one axis at a time so the visitor slides along
 * walls instead of sticking to them.
 */
export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const groups = new Map<string, { boxes: AABB[]; enabled: boolean }>();

export function setColliders(id: string, boxes: AABB[]) {
  groups.set(id, { boxes, enabled: groups.get(id)?.enabled ?? true });
}
export function removeColliders(id: string) {
  groups.delete(id);
}
export function setCollidersEnabled(id: string, enabled: boolean) {
  const g = groups.get(id);
  if (g) g.enabled = enabled;
}

function hits(x: number, z: number, r: number) {
  for (const g of groups.values()) {
    if (!g.enabled) continue;
    for (const b of g.boxes) {
      const cx = Math.max(b.minX, Math.min(x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < r * r) return true;
    }
  }
  return false;
}

/** Returns the furthest allowed position when moving from (x, z) by (dx, dz). */
export function moveWithCollision(x: number, z: number, dx: number, dz: number, radius = 0.32): [number, number] {
  // Sub-step so fast movement can't tunnel through thin walls.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (radius * 0.5)));
  let px = x, pz = z;
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sz = dz / steps;
    if (!hits(px + sx, pz, radius)) px += sx;
    if (!hits(px, pz + sz, radius)) pz += sz;
  }
  return [px, pz];
}

export const isBlocked = (x: number, z: number, radius = 0.32) => hits(x, z, radius);
