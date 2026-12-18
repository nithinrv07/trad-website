/**
 * Collects static architecture as primitives and merges them into one mesh per material,
 * so an entire street or interior costs a handful of draw calls. Boxes get world-scaled
 * UVs so textures keep a constant size on any wall, and can register a collider.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AABB } from '../../systems/CollisionDetection/collision';

export type MatKey =
  | 'plaster' | 'wood' | 'carved' | 'roof' | 'stone' | 'earth' | 'ceiling' | 'dark'
  | 'brass' | 'glow' | 'foliage' | 'frond' | 'tile0' | 'tile1' | 'tile2' | 'tile3' | 'glass'
  | 'metal' | 'food' | 'sauce' | 'leaf' | 'cane' | 'cloth' | 'kolam';

interface BoxOpts {
  color?: THREE.ColorRepresentation;
  rot?: [number, number, number];
  /** Metres covered by one texture repeat. */
  uv?: number;
  collide?: boolean;
}

const tmpColor = new THREE.Color();

export class Batch {
  private parts = new Map<MatKey, THREE.BufferGeometry[]>();
  readonly colliders: AABB[] = [];

  private push(mat: MatKey, g: THREE.BufferGeometry, color: THREE.ColorRepresentation = '#ffffff') {
    if (g.index === null) indexed(g);
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    tmpColor.set(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([tmpColor.r, tmpColor.g, tmpColor.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const list = this.parts.get(mat) ?? [];
    list.push(g);
    this.parts.set(mat, list);
  }

  /** Axis box centred at (x, y, z). */
  box(mat: MatKey, x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}) {
    const g = new THREE.BoxGeometry(w, h, d);
    const s = o.uv ?? 2;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++)
      for (let v = 0; v < 4; v++) {
        const i = f * 4 + v;
        uv.setXY(i, (uv.getX(i) * dims[f][0]) / s, (uv.getY(i) * dims[f][1]) / s);
      }
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))),
      new THREE.Vector3(1, 1, 1),
    );
    g.applyMatrix4(m);
    this.push(mat, g, o.color);
    if (o.collide) {
      g.computeBoundingBox();
      const b = g.boundingBox!;
      this.colliders.push({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z });
    }
  }

  /** Box given by min/max corners — convenient for walls. */
  span(mat: MatKey, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, o: BoxOpts = {}) {
    this.box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o);
  }

  cyl(mat: MatKey, x: number, y: number, z: number, rTop: number, rBot: number, h: number, o: { seg?: number; color?: THREE.ColorRepresentation; uv?: number; collide?: boolean } = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, o.seg ?? 12, 1);
    const s = o.uv ?? 1;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.PI * 2 * Math.max(rTop, rBot)) / s, (uv.getY(i) * h) / s);
    g.translate(x, y, z);
    this.push(mat, g, o.color);
    if (o.collide) {
      const r = Math.max(rTop, rBot);
      this.colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r });
    }
  }

  /** Any pre-built geometry, transformed by the given matrix. */
  geom(mat: MatKey, g: THREE.BufferGeometry, matrix?: THREE.Matrix4, color?: THREE.ColorRepresentation) {
    if (matrix) g.applyMatrix4(matrix);
    this.push(mat, g, color);
  }

  collider(minX: number, minZ: number, maxX: number, maxZ: number) {
    this.colliders.push({ minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ) });
  }

  build(materials: Record<MatKey, THREE.Material>, shadows = true): THREE.Group {
    const group = new THREE.Group();
    for (const [mat, geoms] of this.parts) {
      const merged = mergeGeometries(geoms, false);
      geoms.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, materials[mat]);
      const transparent = mat === 'frond' || mat === 'glass' || mat === 'glow' || mat === 'leaf' || mat === 'kolam';
      mesh.castShadow = shadows && !transparent && mat !== 'earth';
      mesh.receiveShadow = shadows && mat !== 'glow';
      mesh.matrixAutoUpdate = false;
      mesh.name = mat;
      group.add(mesh);
    }
    return group;
  }
}

function indexed(g: THREE.BufferGeometry) {
  const n = g.attributes.position.count;
  const idx = new Array(n).fill(0).map((_, i) => i);
  g.setIndex(idx);
  return g;
}
