/**
 * The eight exhibition rooms. Each category maps to exactly one room in the
 * Chettinad mansion, so the list is fixed in code; photographs reference a
 * category by `slug`.
 */
export interface Category {
  slug: CategorySlug;
  name: string;
  tamil: string;
  blurb: string;
  /** Room ambience: lime-plaster wall tint, accent and lamp colour. */
  wall: string;
  accent: string;
  light: string;
}

export const CATEGORY_SLUGS = [
  'heritage',
  'nature',
  'architecture',
  'people',
  'black-white',
  'wildlife',
  'travel',
  'festivals',
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const CATEGORIES: Category[] = [
  { slug: 'heritage', name: 'Tamil Heritage & Culture', tamil: 'பாரம்பரியம்', blurb: 'Rituals, crafts and the quiet grace of everyday Tamil life.', wall: '#c9774a', accent: '#7a1f1f', light: '#ffc98a' },
  { slug: 'nature', name: 'Nature & Landscapes', tamil: 'இயற்கை', blurb: 'Paddy fields, monsoon skies and the blue hills of the Ghats.', wall: '#9caf88', accent: '#3f5a36', light: '#fff0c8' },
  { slug: 'architecture', name: 'Architecture & Heritage Buildings', tamil: 'கட்டிடக்கலை', blurb: 'Pillared halls, carved doors and Athangudi floors.', wall: '#d9c3a0', accent: '#6b4a2b', light: '#ffe2b0' },
  { slug: 'people', name: 'People & Portraits', tamil: 'மனிதர்கள்', blurb: 'Faces and stories from markets, temples and village streets.', wall: '#8e3b3b', accent: '#e0b25a', light: '#ffd29a' },
  { slug: 'black-white', name: 'Black & White', tamil: 'கருப்பு வெள்ளை', blurb: 'Light, shadow and texture, stripped to their essence.', wall: '#d8d4cc', accent: '#2b2b2b', light: '#f4f1ea' },
  { slug: 'wildlife', name: 'Wildlife', tamil: 'வனவிலங்கு', blurb: 'Peacocks, elephants and kingfishers of the southern forests.', wall: '#56704f', accent: '#c9a24a', light: '#ffe8b8' },
  { slug: 'travel', name: 'Travel', tamil: 'பயணம்', blurb: 'Bridges, coasts and hill roads across Tamil Nadu.', wall: '#4f79a8', accent: '#f0d9a6', light: '#fff2d6' },
  { slug: 'festivals', name: 'Traditional Festivals', tamil: 'திருவிழாக்கள்', blurb: 'Pongal, Karthigai Deepam and temple chariots in full colour.', wall: '#e0a030', accent: '#8a1c1c', light: '#ffcf7a' },
];

export const categoryBySlug = (slug: string): Category | undefined =>
  CATEGORIES.find((c) => c.slug === slug);
