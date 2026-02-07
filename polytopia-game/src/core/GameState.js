import { MAP_SIZE, TERRAIN, RESOURCE, UNIT_STATS } from './constants.js';

export class GameState {
  constructor(numPlayers = 2, maxTurns = 30) {
    this.mapSize = MAP_SIZE;
    this.turn = 1;
    this.maxTurns = maxTurns;
    this.currentPlayer = 0;
    this.numPlayers = numPlayers;

    // Starting techs per player so they can train more than just warriors
    const startingTechs = [
      ['archery'],   // P1 starts with archery (can train archers)
      ['riding'],    // P2 starts with riding (can train riders)
    ];

    this.players = Array.from({ length: numPlayers }, (_, i) => ({
      id: i,
      stars: 10,
      starsPerTurn: 1,
      cities: [],
      units: [],
      technologies: [...(startingTechs[i] || [])],
      alive: true,
    }));

    // 2D grid for O(1) tile lookups
    this.grid = [];
    this.tiles = [];
    this.units = [];
    this.cities = [];

    this.generateMap();
    this.placeStartingPositions();
  }

  generateMap() {
    this.grid = Array.from({ length: this.mapSize }, () =>
      Array.from({ length: this.mapSize }, () => null)
    );
    this.tiles = [];

    for (let x = 0; x < this.mapSize; x++) {
      for (let z = 0; z < this.mapSize; z++) {
        const tile = this.generateTile(x, z);
        this.grid[x][z] = tile;
        this.tiles.push(tile);
      }
    }
  }

  generateTile(x, z) {
    const distFromCenter = Math.sqrt(
      Math.pow(x - this.mapSize / 2, 2) + Math.pow(z - this.mapSize / 2, 2)
    );

    if (distFromCenter > this.mapSize * 0.45) {
      return { x, z, terrain: TERRAIN.WATER, resource: null, building: null, owner: -1 };
    }

    if (distFromCenter > this.mapSize * 0.4) {
      if (Math.random() < 0.5) {
        return { x, z, terrain: TERRAIN.SHALLOW_WATER, resource: null, building: null, owner: -1 };
      }
      return { x, z, terrain: TERRAIN.WATER, resource: null, building: null, owner: -1 };
    }

    const r = Math.random();
    let terrain;
    if (r < 0.4) terrain = TERRAIN.FIELD;
    else if (r < 0.65) terrain = TERRAIN.FOREST;
    else if (r < 0.8) terrain = TERRAIN.MOUNTAIN;
    else if (r < 0.88) terrain = TERRAIN.VILLAGE;
    else terrain = TERRAIN.FIELD;

    let resource = null;
    if (terrain === TERRAIN.FIELD && Math.random() < 0.3) {
      resource = Math.random() < 0.5 ? RESOURCE.FRUIT : RESOURCE.CROP;
    } else if (terrain === TERRAIN.FOREST && Math.random() < 0.25) {
      resource = RESOURCE.ANIMAL;
    } else if (terrain === TERRAIN.MOUNTAIN && Math.random() < 0.3) {
      resource = RESOURCE.MINE;
    }

    return { x, z, terrain, resource, building: null, owner: -1 };
  }

  getTile(x, z) {
    if (x < 0 || x >= this.mapSize || z < 0 || z >= this.mapSize) return null;
    return this.grid[x][z];
  }

  placeStartingPositions() {
    const positions = [
      { x: 2, z: 2 },
      { x: this.mapSize - 3, z: this.mapSize - 3 },
      { x: 2, z: this.mapSize - 3 },
      { x: this.mapSize - 3, z: 2 },
    ];

    for (let i = 0; i < this.numPlayers; i++) {
      const pos = positions[i];

      // Clear area around start for fair play
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const tile = this.getTile(pos.x + dx, pos.z + dz);
          if (tile) {
            if (tile.terrain === TERRAIN.WATER || tile.terrain === TERRAIN.SHALLOW_WATER) {
              tile.terrain = TERRAIN.FIELD;
            }
            if (tile.terrain === TERRAIN.MOUNTAIN) {
              tile.terrain = TERRAIN.FIELD;
            }
            tile.owner = i;
          }
        }
      }

      const tile = this.getTile(pos.x, pos.z);
      tile.terrain = TERRAIN.CITY;
      tile.owner = i;
      tile.resource = null;

      this.cities.push({
        x: pos.x,
        z: pos.z,
        owner: i,
        level: 1,
        population: 0,
        maxPopulation: 2,
        isCapital: true,
        walls: false,
      });

      // Place warrior adjacent (z+1)
      let wx = pos.x, wz = pos.z + 1;
      const wTile = this.getTile(wx, wz);
      if (!wTile || wTile.terrain === TERRAIN.WATER) {
        wz = pos.z - 1;
      }

      this.units.push({
        id: `unit_${i}_0`,
        type: 'warrior',
        owner: i,
        x: wx,
        z: wz,
        hp: UNIT_STATS.warrior.hp,
        maxHp: UNIT_STATS.warrior.hp,
        moved: false,
        attacked: false,
        veteran: false,
        fortified: false,
        wasIdle: false,
      });

      // Place second warrior adjacent (x+1)
      let w2x = pos.x + 1, w2z = pos.z;
      const w2Tile = this.getTile(w2x, w2z);
      if (!w2Tile || w2Tile.terrain === TERRAIN.WATER) {
        w2x = pos.x - 1;
      }

      this.units.push({
        id: `unit_${i}_1`,
        type: 'warrior',
        owner: i,
        x: w2x,
        z: w2z,
        hp: UNIT_STATS.warrior.hp,
        maxHp: UNIT_STATS.warrior.hp,
        moved: false,
        attacked: false,
        veteran: false,
        fortified: false,
        wasIdle: false,
      });

      this.players[i].cities.push({ x: pos.x, z: pos.z });
    }
  }

  getUnitsAt(x, z) {
    return this.units.filter(u => u.x === x && u.z === z && u.hp > 0);
  }

  computeVisibility(playerId) {
    const visible = new Set();
    const radius = 1;

    const reveal = (cx, cz) => {
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dz = -radius; dz <= radius; dz++) {
          const nx = cx + dx;
          const nz = cz + dz;
          if (nx >= 0 && nx < this.mapSize && nz >= 0 && nz < this.mapSize) {
            visible.add(`${nx},${nz}`);
          }
        }
      }
    };

    // Reveal around owned tiles
    for (const tile of this.tiles) {
      if (tile.owner === playerId) {
        reveal(tile.x, tile.z);
      }
    }

    // Reveal around units
    for (const unit of this.units) {
      if (unit.owner === playerId && unit.hp > 0) {
        reveal(unit.x, unit.z);
      }
    }

    return visible;
  }

  computeScore(playerId) {
    let score = 0;
    const p = this.players[playerId];
    score += this.cities.filter(c => c.owner === playerId).length * 100;
    score += this.units.filter(u => u.owner === playerId && u.hp > 0).length * 10;
    score += p.technologies.length * 20;
    score += p.stars;
    return score;
  }

  // ─── Persistence ───

  serialize() {
    return {
      mapSize: this.mapSize,
      turn: this.turn,
      maxTurns: this.maxTurns,
      currentPlayer: this.currentPlayer,
      numPlayers: this.numPlayers,
      players: this.players.map(p => ({
        id: p.id,
        stars: p.stars,
        starsPerTurn: p.starsPerTurn,
        cities: [...p.cities],
        units: [...p.units],
        technologies: [...p.technologies],
        alive: p.alive,
      })),
      tiles: this.tiles.map(t => ({
        x: t.x,
        z: t.z,
        terrain: t.terrain,
        resource: t.resource,
        building: t.building,
        owner: t.owner,
      })),
      units: this.units.map(u => ({
        id: u.id,
        type: u.type,
        owner: u.owner,
        x: u.x,
        z: u.z,
        hp: u.hp,
        maxHp: u.maxHp,
        moved: u.moved,
        attacked: u.attacked,
        veteran: u.veteran,
        fortified: u.fortified,
        wasIdle: u.wasIdle,
      })),
      cities: this.cities.map(c => ({
        x: c.x,
        z: c.z,
        owner: c.owner,
        level: c.level,
        population: c.population,
        maxPopulation: c.maxPopulation,
        isCapital: c.isCapital,
        walls: c.walls,
      })),
    };
  }

  static deserialize(data) {
    const gs = Object.create(GameState.prototype);

    gs.mapSize = data.mapSize;
    gs.turn = data.turn;
    gs.maxTurns = data.maxTurns;
    gs.currentPlayer = data.currentPlayer;
    gs.numPlayers = data.numPlayers;
    gs.players = data.players;
    gs.tiles = data.tiles;
    gs.units = data.units;
    gs.cities = data.cities;

    // Rebuild grid[][] from tiles for O(1) lookups
    gs.grid = Array.from({ length: gs.mapSize }, () =>
      Array.from({ length: gs.mapSize }, () => null)
    );
    for (const tile of gs.tiles) {
      gs.grid[tile.x][tile.z] = tile;
    }

    return gs;
  }
}
