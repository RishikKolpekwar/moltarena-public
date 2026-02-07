// Map & grid
export const MAP_SIZE = 11;
export const TILE_SIZE = 1;
export const TILE_GAP = 0.05;
export const TILE_SPACING = TILE_SIZE + TILE_GAP;

// Terrain types
export const TERRAIN = {
  FIELD: 'field',
  FOREST: 'forest',
  MOUNTAIN: 'mountain',
  WATER: 'water',
  SHALLOW_WATER: 'shallow_water',
  VILLAGE: 'village',
  CITY: 'city',
};

// Terrain colors
export const TERRAIN_COLORS = {
  [TERRAIN.FIELD]: 0x7ec850,
  [TERRAIN.FOREST]: 0x3a7d32,
  [TERRAIN.MOUNTAIN]: 0x8b8b8b,
  [TERRAIN.WATER]: 0x2e86de,
  [TERRAIN.SHALLOW_WATER]: 0x54a0ff,
  [TERRAIN.VILLAGE]: 0xc8a45c,
  [TERRAIN.CITY]: 0xe8c547,
};

// Terrain heights
export const TERRAIN_HEIGHTS = {
  [TERRAIN.FIELD]: 0.15,
  [TERRAIN.FOREST]: 0.15,
  [TERRAIN.MOUNTAIN]: 0.5,
  [TERRAIN.WATER]: 0.05,
  [TERRAIN.SHALLOW_WATER]: 0.08,
  [TERRAIN.VILLAGE]: 0.15,
  [TERRAIN.CITY]: 0.2,
};

// Terrain movement costs (Infinity = impassable)
export const TERRAIN_MOVE_COST = {
  [TERRAIN.FIELD]: 1,
  [TERRAIN.FOREST]: 2,
  [TERRAIN.MOUNTAIN]: Infinity, // passable with Climbing tech
  [TERRAIN.WATER]: Infinity,
  [TERRAIN.SHALLOW_WATER]: Infinity,
  [TERRAIN.VILLAGE]: 1,
  [TERRAIN.CITY]: 1,
};

// Resources
export const RESOURCE = {
  FRUIT: 'fruit',
  ANIMAL: 'animal',
  FISH: 'fish',
  CROP: 'crop',
  MINE: 'mine',
  FOREST_RESOURCE: 'forest_resource',
};

// Unit types
export const UNIT = {
  WARRIOR: 'warrior',
  RIDER: 'rider',
  ARCHER: 'archer',
  DEFENDER: 'defender',
  SWORDSMAN: 'swordsman',
  CATAPULT: 'catapult',
  KNIGHT: 'knight',
  GIANT: 'giant',
};

// Unit stats: { hp, attack, defence, movement, range, cost, techRequired }
export const UNIT_STATS = {
  [UNIT.WARRIOR]:   { hp: 10, attack: 2, defence: 2, movement: 1, range: 1, cost: 2, techRequired: null },
  [UNIT.RIDER]:     { hp: 10, attack: 2, defence: 1, movement: 2, range: 1, cost: 3, techRequired: 'riding' },
  [UNIT.ARCHER]:    { hp: 10, attack: 2, defence: 1, movement: 1, range: 2, cost: 3, techRequired: 'archery' },
  [UNIT.DEFENDER]:  { hp: 15, attack: 1, defence: 3, movement: 1, range: 1, cost: 3, techRequired: 'shields' },
  [UNIT.SWORDSMAN]: { hp: 15, attack: 3, defence: 3, movement: 1, range: 1, cost: 5, techRequired: 'smithing' },
  [UNIT.CATAPULT]:  { hp: 10, attack: 4, defence: 0, movement: 1, range: 3, cost: 8, techRequired: 'mathematics' },
  [UNIT.KNIGHT]:    { hp: 15, attack: 3.5, defence: 1, movement: 3, range: 1, cost: 8, techRequired: 'chivalry' },
  [UNIT.GIANT]:     { hp: 40, attack: 5, defence: 4, movement: 1, range: 1, cost: 0, techRequired: null },
};

// Tech tree
export const TECHS = {
  // Tier 1 (5 stars)
  climbing:     { name: 'Climbing',     cost: 5, tier: 1, unlocks: [], description: 'Units can cross mountains' },
  fishing:      { name: 'Fishing',      cost: 5, tier: 1, unlocks: [], description: 'Harvest fish from water' },
  hunting:      { name: 'Hunting',      cost: 5, tier: 1, unlocks: [], description: 'Harvest animals from forests' },
  organization: { name: 'Organization', cost: 5, tier: 1, unlocks: [], description: 'Harvest crops, -1 unit cost' },
  riding:       { name: 'Riding',       cost: 5, tier: 1, unlocks: ['rider'], description: 'Train Riders' },
  archery:      { name: 'Archery',      cost: 5, tier: 1, unlocks: ['archer'], description: 'Train Archers' },

  // Tier 2 (7 stars)
  shields:      { name: 'Shields',      cost: 7, tier: 2, unlocks: ['defender'], description: 'Train Defenders' },
  mining:       { name: 'Mining',       cost: 7, tier: 2, unlocks: [], description: 'Harvest ore from mountains' },
  roads:        { name: 'Roads',        cost: 7, tier: 2, unlocks: [], description: 'Build roads, +1 star per connection' },

  // Tier 3 (10 stars)
  smithing:     { name: 'Smithing',     cost: 10, tier: 3, unlocks: ['swordsman'], description: 'Train Swordsmen' },
  mathematics:  { name: 'Mathematics',  cost: 10, tier: 3, unlocks: ['catapult'], description: 'Train Catapults' },

  // Tier 4 (14 stars)
  chivalry:     { name: 'Chivalry',     cost: 14, tier: 4, requires: 'riding', unlocks: ['knight'], description: 'Train Knights (requires Riding)' },
  navigation:   { name: 'Navigation',   cost: 14, tier: 4, requires: 'fishing', unlocks: [], description: 'Build Ships and Battleships' },
  construction: { name: 'Construction', cost: 14, tier: 4, unlocks: [], description: 'Build city walls' },
};

// Buildings
export const BUILDING = {
  SAWMILL: 'sawmill',
  WINDMILL: 'windmill',
  MINE_BUILDING: 'mine_building',
  PORT: 'port',
  WALLS: 'walls',
};

// Player colors
export const PLAYER_COLORS = [
  0xff4444, // red
  0x4488ff, // blue
  0x44cc44, // green
  0xffaa00, // orange
];

// Interaction states
export const INTERACTION = {
  IDLE: 'idle',
  UNIT_SELECTED: 'unit_selected',
  MOVING: 'moving',
  ATTACKING: 'attacking',
};

// Heal amount per idle turn
export const HEAL_PER_TURN = 4;
