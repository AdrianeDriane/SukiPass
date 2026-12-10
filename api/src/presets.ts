import type { Program } from "./program";

// The 4 Program presets. GET /presets serves them, onboarding starts from one, and the seed builds
// Gupit Kanto, Tinta Ink Studio and Tsaa Mo from the same objects. The Cafe preset is Kapé Tayo's.
// Item prices start from the phone prototype's placeholders.

const cafe: Program = {
  shopType: "Cafe",
  items: [
    { id: "iced-latte", name: "Iced Latte", price: 140, points: 5 },
    { id: "americano", name: "Americano", price: 110, points: 4 },
    { id: "ensaymada", name: "Ensaymada", price: 65, points: 2 },
    { id: "ube-pandesal", name: "Ube pandesal", price: 25, points: 2 },
  ],
  stampGoals: [
    { id: "balik-balik", name: "Balik-Balik", earnedBy: "visit", itemIds: [], fill: 10, reward: "Free coffee" },
    {
      id: "latte-lover",
      name: "Latte Lover",
      earnedBy: "items",
      itemIds: ["iced-latte"],
      fill: 10,
      reward: "Free snack",
    },
  ],
  pointsOn: true,
  pointsRewards: [
    { id: "free-ensaymada", name: "Free ensaymada", price: 20 },
    { id: "100-off", name: "₱100 off", price: 60 },
  ],
};

const barbershop: Program = {
  shopType: "Barbershop",
  items: [
    { id: "haircut", name: "Haircut", price: 180, points: 15 },
    { id: "shave", name: "Shave", price: 120, points: 10 },
    { id: "hair-wash", name: "Hair wash", price: 60, points: 5 },
  ],
  stampGoals: [
    { id: "suki-cuts", name: "Suki Cuts", earnedBy: "visit", itemIds: [], fill: 10, reward: "Libreng gupit" },
  ],
  pointsOn: true,
  pointsRewards: [
    { id: "50-off", name: "₱50 off", price: 50 },
    { id: "free-hair-wash", name: "Free hair wash", price: 120 },
    { id: "libreng-gupit", name: "Libreng gupit", price: 300 },
  ],
};

const tattooStudio: Program = {
  shopType: "Tattoo studio",
  items: [
    { id: "small-tattoo", name: "Small tattoo", price: 1500, points: 50 },
    { id: "medium-tattoo", name: "Medium tattoo", price: 3500, points: 120 },
    { id: "touch-up", name: "Touch-up", price: 500, points: 20 },
    { id: "piercing", name: "Piercing", price: 800, points: 30 },
  ],
  stampGoals: [],
  pointsOn: true,
  pointsRewards: [
    { id: "free-touch-up", name: "Free touch-up", price: 100 },
    { id: "500-off", name: "₱500 off", price: 250 },
  ],
};

const milkTeaItems = [
  { id: "classic-milk-tea", name: "Classic milk tea", price: 95, points: null },
  { id: "taro-milk-tea", name: "Taro milk tea", price: 110, points: null },
  { id: "wintermelon", name: "Wintermelon", price: 100, points: null },
  { id: "brown-sugar-boba", name: "Brown sugar boba", price: 120, points: null },
];

const milkTea: Program = {
  shopType: "Milk tea",
  items: milkTeaItems,
  stampGoals: [
    {
      id: "sip-suki",
      name: "Sip Suki",
      earnedBy: "items",
      itemIds: milkTeaItems.map((i) => i.id),
      fill: 8,
      reward: "Free large",
    },
  ],
  pointsOn: false,
  pointsRewards: [],
};

export const PRESETS = { cafe, barbershop, tattooStudio, milkTea } as const;

export type PresetId = keyof typeof PRESETS;
