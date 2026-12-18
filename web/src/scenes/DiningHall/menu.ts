/** The dishes laid out in the dining hall, for the menu board and the in-world guide. */
export interface Dish {
  name: string;
  tamil: string;
  note: string;
}

export const FEAST: Dish[] = [
  { name: 'Idli', tamil: 'இட்லி', note: 'Steamed cakes of fermented rice and urad dal' },
  { name: 'Medu vadai', tamil: 'மெது வடை', note: 'Crisp lentil rings, soft inside' },
  { name: 'Dosai', tamil: 'தோசை', note: 'Thin fermented crêpe, rolled or folded' },
  { name: 'Kuzhi paniyaram', tamil: 'குழிப்பணியாரம்', note: 'Chettinad dumplings from a pitted iron pan' },
  { name: 'Sambar', tamil: 'சாம்பார்', note: 'Lentil and vegetable stew with tamarind' },
  { name: 'Rasam', tamil: 'ரசம்', note: 'Peppery broth, served from a tin eeya chombu' },
  { name: 'Chettinad kozhi kuzhambu', tamil: 'செட்டிநாடு கோழி குழம்பு', note: 'Chicken in freshly roasted spices' },
  { name: 'Poriyal · Kootu', tamil: 'பொரியல் · கூட்டு', note: 'Vegetables with coconut; lentils with greens' },
  { name: 'Appalam', tamil: 'அப்பளம்', note: 'Sun-dried lentil wafer, fried crisp' },
  { name: 'Payasam', tamil: 'பாயசம்', note: 'Milk, jaggery and cashew pudding' },
  { name: 'Athirasam', tamil: 'அதிரசம்', note: 'Jaggery and rice-flour festive sweet' },
];

/** Grouped lines for the carved menu board. */
export const MENU_BOARD: [string, string][] = [
  ['Idli · Medu vadai', 'இட்லி · மெது வடை'],
  ['Dosai · Kuzhi paniyaram', 'தோசை · குழிப்பணியாரம்'],
  ['Sadham · Sambar · Rasam', 'சாதம் · சாம்பார் · ரசம்'],
  ['Chettinad kozhi kuzhambu', 'செட்டிநாடு கோழி குழம்பு'],
  ['Poriyal · Kootu · Appalam', 'பொரியல் · கூட்டு · அப்பளம்'],
  ['Payasam · Athirasam', 'பாயசம் · அதிரசம்'],
];

/** Footprint around the table where the guide appears. */
export const nearTable = (x: number, z: number) => x > 41.2 && x < 49.8 && Math.abs(z) < 2.7;
