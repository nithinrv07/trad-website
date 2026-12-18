import * as THREE from 'three';
import type { MatKey } from './batch';
import { caneTex, carvingTex, clothTex, kolamTex, ceilingTex, earthTex, frondTex, normalFrom, plasterTex, roofTex, servingLeafTex, stoneTex, tileTex, woodTex } from './textures';

let materials: Record<MatKey, THREE.Material> | null = null;

/** Shared PBR materials. Colour maps are tinted per surface through vertex colours. */
export function getMaterials(): Record<MatKey, THREE.Material> {
  if (materials) return materials;
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...p });
  const withRelief = (tex: THREE.CanvasTexture, key: string, strength: number, scale: number, p: THREE.MeshStandardMaterialParameters) =>
    std({ map: tex, normalMap: normalFrom(tex, key, strength), normalScale: new THREE.Vector2(scale, scale), ...p });
  materials = {
    plaster: withRelief(plasterTex(), 'plaster', 1.2, 0.18, { roughness: 0.93 }),
    wood: withRelief(woodTex(), 'wood', 2.5, 0.5, { roughness: 0.6 }),
    carved: withRelief(carvingTex(), 'carved', 4, 1.1, { roughness: 0.58 }),
    roof: withRelief(roofTex(), 'roof', 3, 1.0, { roughness: 0.82 }),
    stone: withRelief(stoneTex(), 'stone', 1, 0.22, { roughness: 0.75 }),
    earth: withRelief(earthTex(), 'earth', 2.5, 0.8, { roughness: 1 }),
    ceiling: withRelief(ceilingTex(), 'ceiling', 3, 0.8, { roughness: 0.68 }),
    dark: std({ color: '#ffffff', roughness: 0.9 }),
    brass: std({ color: '#d1a548', metalness: 0.88, roughness: 0.3 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    foliage: std({ roughness: 0.9, flatShading: true }),
    frond: std({ map: frondTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }),
    tile0: withRelief(tileTex(0), 'tile0', 1.2, 0.35, { roughness: 0.28 }),
    tile1: withRelief(tileTex(1), 'tile1', 1.2, 0.35, { roughness: 0.28 }),
    tile2: withRelief(tileTex(2), 'tile2', 1.2, 0.35, { roughness: 0.28 }),
    tile3: withRelief(tileTex(3), 'tile3', 1.2, 0.35, { roughness: 0.28 }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 }),
    // Tintable metal: brass, copper and tin (eeya chombu) vessels share one draw call.
    metal: std({ metalness: 0.9, roughness: 0.28 }),
    food: std({ roughness: 0.62 }),
    sauce: std({ roughness: 0.12, metalness: 0.02 }),
    leaf: std({ map: servingLeafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.32 }),
    cane: withRelief(caneTex(), 'cane', 3, 0.9, { roughness: 0.7 }),
    // Woven cotton for bedding, rugs, cushions and curtains; tinted per surface.
    cloth: withRelief(clothTex(), 'cloth', 1.5, 0.35, { roughness: 0.96 }),
    // Rice-flour kolam drawn on floors and thresholds.
    kolam: new THREE.MeshStandardMaterial({ map: kolamTex(4), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 1 }),
  };
  return materials;
}
