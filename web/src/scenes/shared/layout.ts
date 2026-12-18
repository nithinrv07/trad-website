/**
 * The world plan, in metres. The street runs north–south along z; the hero mansion sits
 * on the right-hand (+x) side when walking north (−z) from the spawn point.
 *
 *   z −16 ┌──────────── north rooms (4) ────────────┐
 *         │ hall │ corridor  ┌ courtyard ┐  corridor │ featured wall (x = 40)
 *   z +16 └──────────── south rooms (4) ────────────┘
 *        x=8    14          19          35          40
 */
import { CATEGORIES, type Category } from '@shared/categories';
import type { Zone } from '../../store/ui';

export const EYE = 1.62;
export const FLOOR = 0.45; // mansion floor height (raised thinnai)
export const COURT_FLOOR = 0.25;
export const STREET_HALF = 4;
export const SPAWN = { x: 0, z: 34, yaw: 0 };

export const MANSION = { x0: 8, x1: 40, z0: -16, z1: 16, verandahX: 4.6, stepX: 4.0 };
export const DOOR = { x: 8, halfWidth: 1.0, height: 3.1 };
export const HALL = { x0: 8, x1: 14, halfZ: 4, ceiling: FLOOR + 4.4 };
export const CORRIDOR = { x0: 14, x1: 40, halfZ: 9, ceiling: FLOOR + 4.6 };
export const COURTYARD = { x0: 19, x1: 35, halfZ: 4.5 };
export const ROOM_X = [14, 20.5, 27, 33.5, 40];
export const ROOM_NEAR = 9;
export const ROOM_FAR = 16;
export const ROOM_CEILING = FLOOR + 4.2;
export const WALL_T = 0.3;
export const ROOM_DOOR_HALF = 0.9;
export const ROOM_DOOR_H = 2.9;
/** Virundhu koodam: the dining hall behind the featured wall, through a central doorway. */
export const DINING = { x0: 40.5, x1: 51, halfZ: 6.5, ceiling: FLOOR + 4.4, doorHalf: 1.1 };

/** What each exhibition room is in the house; the photographs hang on its walls. */
export const ROOM_KIND: Record<Category['slug'], { name: string; tamil: string }> = {
  heritage: { name: 'Pooja Room', tamil: 'பூஜை அறை' },
  nature: { name: 'Bedroom', tamil: 'படுக்கை அறை' },
  architecture: { name: 'Accounts Room', tamil: 'கணக்கு அறை' },
  people: { name: 'Reception Room', tamil: 'வரவேற்பு அறை' },
  'black-white': { name: 'Music Room', tamil: 'இசை அறை' },
  wildlife: { name: "Children's Room", tamil: 'குழந்தைகள் அறை' },
  travel: { name: 'Guest Room', tamil: 'விருந்தினர் அறை' },
  festivals: { name: 'Kitchen', tamil: 'சமையல் அறை' },
};

export interface Room {
  category: Category;
  side: -1 | 1; // −1 north (left when walking in), +1 south
  x0: number;
  x1: number;
  cx: number;
  cz: number;
  tile: 0 | 1 | 2 | 3;
}

export const ROOMS: Room[] = CATEGORIES.map((category, i) => {
  const side = i < 4 ? -1 : 1;
  const k = i % 4;
  return {
    category,
    side,
    x0: ROOM_X[k],
    x1: ROOM_X[k + 1],
    cx: (ROOM_X[k] + ROOM_X[k + 1]) / 2,
    cz: side * (ROOM_NEAR + ROOM_FAR) / 2,
    tile: (i % 4) as Room['tile'],
  };
});

export interface Slot {
  pos: [number, number, number];
  normal: [number, number];
  maxW: number;
  maxH: number;
}

const PIC_Y = FLOOR + 1.62;

/** Hanging positions in a room, best wall first. */
export function roomSlots(r: Room): Slot[] {
  const s = r.side;
  const far = s * (ROOM_FAR - WALL_T / 2 - 0.03);
  const near = s * (ROOM_NEAR + WALL_T / 2 + 0.03);
  return [
    { pos: [r.cx - 1.55, PIC_Y, far], normal: [0, -s], maxW: 1.35, maxH: 1.35 },
    { pos: [r.cx + 1.55, PIC_Y, far], normal: [0, -s], maxW: 1.35, maxH: 1.35 },
    { pos: [r.x0 + WALL_T / 2 + 0.03, PIC_Y, s * 14.0], normal: [1, 0], maxW: 1.2, maxH: 1.3 },
    { pos: [r.x1 - WALL_T / 2 - 0.03, PIC_Y, s * 14.0], normal: [-1, 0], maxW: 1.2, maxH: 1.3 },
    { pos: [r.x0 + WALL_T / 2 + 0.03, PIC_Y, s * 11.2], normal: [1, 0], maxW: 1.2, maxH: 1.3 },
    { pos: [r.x1 - WALL_T / 2 - 0.03, PIC_Y, s * 11.2], normal: [-1, 0], maxW: 1.2, maxH: 1.3 },
    { pos: [r.cx - 2.1, PIC_Y, near], normal: [0, s], maxW: 0.85, maxH: 1.1 },
    { pos: [r.cx + 2.1, PIC_Y, near], normal: [0, s], maxW: 0.85, maxH: 1.1 },
  ];
}

export const FEATURED_SLOTS: Slot[] = [-6.4, -3.2, 3.2, 6.4].map((z) => ({
  pos: [CORRIDOR.x1 - WALL_T / 2 - 0.03, PIC_Y + 0.1, z],
  normal: [-1, 0],
  maxW: 1.4,
  maxH: 1.4,
}));

/** Ground height under the player. */
export function heightAt(x: number, z: number): number {
  if (Math.abs(z) > MANSION.z1 + 0.2) return 0;
  if (x < MANSION.stepX) return 0;
  if (x < MANSION.verandahX) return FLOOR / 2;
  if (x > COURTYARD.x0 && x < COURTYARD.x1 && Math.abs(z) < COURTYARD.halfZ) return COURT_FLOOR;
  return FLOOR;
}

export function zoneAt(x: number, z: number): Zone {
  if (x < MANSION.verandahX) return x > 1.2 && Math.abs(z) < 4.5 ? 'entrance' : 'street';
  if (Math.abs(z) > MANSION.z1) return 'street';
  if (x < MANSION.x0) return 'verandah';
  if (x < HALL.x1) return 'hall';
  if (x > CORRIDOR.x1 && Math.abs(z) < DINING.halfZ) return 'dining';
  if (Math.abs(z) > ROOM_NEAR) {
    const room = ROOMS.find((r) => x >= r.x0 && x < r.x1 && Math.sign(z) === r.side);
    if (room) return `room:${room.category.slug}`;
  }
  if (x > COURTYARD.x0 && x < COURTYARD.x1 && Math.abs(z) < COURTYARD.halfZ) return 'courtyard';
  return 'corridor';
}

export function zoneLabel(zone: Zone): { title: string; tamil?: string; room?: string } {
  if (zone.startsWith('room:')) {
    const c = CATEGORIES.find((k) => `room:${k.slug}` === zone);
    return { title: c?.name ?? 'Gallery', tamil: c?.tamil, room: c ? ROOM_KIND[c.slug].name : undefined };
  }
  const map: Record<string, { title: string; tamil?: string }> = {
    street: { title: 'Karaikudi Street', tamil: 'காரைக்குடி வீதி' },
    entrance: { title: 'Heritage Gallery Entrance', tamil: 'நுழைவாயில்' },
    verandah: { title: 'The Thinnai', tamil: 'திண்ணை' },
    hall: { title: 'Entrance Hall', tamil: 'முகப்பு' },
    courtyard: { title: 'Central Courtyard', tamil: 'முற்றம்' },
    corridor: { title: 'Pillared Corridor', tamil: 'தாழ்வாரம்' },
    dining: { title: 'The Dining Hall', tamil: 'விருந்து கூடம்' },
  };
  return map[zone] ?? { title: 'Gallery' };
}

/** Where "Explore" sends the visitor for each destination. */
export function roomTeleport(r: Room) {
  // Stand in the corridor just outside the room door, facing in.
  return { x: r.cx, z: r.side * (ROOM_NEAR - 1.6), yaw: r.side < 0 ? 0 : Math.PI };
}
export const HALL_TELEPORT = { x: 10.5, z: 0, yaw: -Math.PI / 2 };
export const COURTYARD_TELEPORT = { x: 17, z: 0, yaw: -Math.PI / 2 };
export const FEATURED_TELEPORT = { x: 37.5, z: 0, yaw: -Math.PI / 2 };
export const DINING_TELEPORT = { x: 41.4, z: 2.6, yaw: -2.1 };
