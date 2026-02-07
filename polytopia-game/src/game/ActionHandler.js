import { UNIT_STATS, TERRAIN, HEAL_PER_TURN, TECHS } from '../core/constants.js';
import { MoveValidator } from './MoveValidator.js';
import { CombatSystem } from './CombatSystem.js';
import { TechTree } from './TechTree.js';

export class ActionHandler {
  constructor(gameState) {
    this.gameState = gameState;
    this.moveValidator = new MoveValidator();
    this.combatSystem = new CombatSystem();
    this.techTree = new TechTree();
    this.nextUnitId = 100;
    this.gameOver = false;
    this.winner = -1;
    this.log = [];
  }

  addLog(msg) {
    this.log.push(msg);
    if (this.log.length > 50) this.log.shift();
    console.log(`[Game] ${msg}`);
  }

  // --- Unit Movement ---

  getValidMoves(unit) {
    return this.moveValidator.getValidMoves(unit, this.gameState);
  }

  moveUnit(unit, targetX, targetZ) {
    if (unit.moved) return false;
    if (!this.moveValidator.isValidMove(unit, targetX, targetZ, this.gameState)) return false;

    unit.x = targetX;
    unit.z = targetZ;
    unit.moved = true;
    unit.wasIdle = false;

    // Auto-capture village
    const tile = this.gameState.getTile(targetX, targetZ);
    if (tile && tile.terrain === TERRAIN.VILLAGE && tile.owner !== unit.owner) {
      this.captureVillage(unit, tile);
    }

    // Auto-capture enemy city
    if (tile && tile.terrain === TERRAIN.CITY && tile.owner !== unit.owner && tile.owner >= 0) {
      this.captureCity(unit, tile);
    }

    return true;
  }

  // --- Combat ---

  getAttackTargets(unit) {
    if (unit.attacked) return [];
    return this.combatSystem.getAttackTargets(unit, this.gameState);
  }

  attackUnit(attacker, targetX, targetZ) {
    if (attacker.attacked) return null;

    const defender = this.gameState.units.find(
      u => u.x === targetX && u.z === targetZ && u.owner !== attacker.owner && u.hp > 0
    );
    if (!defender) return null;

    const result = this.combatSystem.resolveAttack(attacker, defender, this.gameState);

    this.addLog(
      `P${attacker.owner + 1} ${attacker.type} attacks P${defender.owner + 1} ${defender.type}: ${result.damageToDefender} dmg` +
      (result.damageToAttacker > 0 ? `, ${result.damageToAttacker} counter` : '')
    );

    if (result.defenderDied) {
      this.removeUnit(defender);
      this.addLog(`P${defender.owner + 1} ${defender.type} destroyed!`);
    }
    if (result.attackerDied) {
      this.removeUnit(attacker);
      this.addLog(`P${attacker.owner + 1} ${attacker.type} destroyed!`);
    }

    return result;
  }

  removeUnit(unit) {
    const idx = this.gameState.units.indexOf(unit);
    if (idx >= 0) this.gameState.units.splice(idx, 1);
  }

  // --- Training ---

  getTrainableUnits(playerId) {
    const player = this.gameState.players[playerId];
    const trainable = [];
    for (const [type, stats] of Object.entries(UNIT_STATS)) {
      if (type === 'giant') continue;
      if (stats.techRequired && !player.technologies.includes(stats.techRequired)) continue;
      const cost = player.technologies.includes('organization') ? Math.max(1, stats.cost - 1) : stats.cost;
      trainable.push({ type, ...stats, cost, canAfford: player.stars >= cost });
    }
    return trainable;
  }

  trainUnit(city, unitType) {
    const player = this.gameState.players[city.owner];
    const stats = UNIT_STATS[unitType];
    if (!stats) return false;
    if (unitType === 'giant') return false;
    if (stats.techRequired && !player.technologies.includes(stats.techRequired)) return false;

    const cost = player.technologies.includes('organization') ? Math.max(1, stats.cost - 1) : stats.cost;
    if (player.stars < cost) return false;

    // Check no unit already on city tile
    const existing = this.gameState.units.find(u => u.x === city.x && u.z === city.z && u.hp > 0);
    if (existing) return false;

    player.stars -= cost;
    const unit = {
      id: `unit_${city.owner}_${this.nextUnitId++}`,
      type: unitType,
      owner: city.owner,
      x: city.x,
      z: city.z,
      hp: stats.hp,
      maxHp: stats.hp,
      moved: true, // can't move on spawn turn
      attacked: true,
      veteran: false,
      fortified: false,
      wasIdle: false,
    };
    this.gameState.units.push(unit);
    this.addLog(`P${city.owner + 1} trains ${unitType} at (${city.x},${city.z})`);
    return unit;
  }

  // --- Tech Research ---

  getAvailableTechs(playerId) {
    return this.techTree.getAvailableTechs(this.gameState.players[playerId]);
  }

  researchTech(playerId, techKey) {
    const player = this.gameState.players[playerId];
    const result = this.techTree.research(player, techKey);
    if (result) {
      this.addLog(`P${playerId + 1} researches ${TECHS[techKey].name}`);
    }
    return result;
  }

  // --- Resource Harvesting ---

  harvestResource(tileX, tileZ, playerId) {
    const tile = this.gameState.getTile(tileX, tileZ);
    if (!tile || !tile.resource) return false;
    // Allow harvest if tile is owned OR a friendly unit is on it
    const hasUnit = this.gameState.units.some(
      u => u.x === tileX && u.z === tileZ && u.owner === playerId && u.hp > 0
    );
    if (tile.owner !== playerId && !hasUnit) return false;

    const player = this.gameState.players[playerId];

    // Check tech requirements
    if (tile.resource === 'animal' && !player.technologies.includes('hunting')) return false;
    if (tile.resource === 'fish' && !player.technologies.includes('fishing')) return false;
    if (tile.resource === 'mine' && !player.technologies.includes('mining')) return false;
    if (tile.resource === 'crop' && !player.technologies.includes('organization')) return false;

    // Find nearest owned city (any distance — resource benefits closest city)
    let city = null;
    let bestDist = Infinity;
    for (const c of this.gameState.cities) {
      if (c.owner !== playerId) continue;
      const dist = Math.abs(c.x - tileX) + Math.abs(c.z - tileZ);
      if (dist < bestDist) {
        bestDist = dist;
        city = c;
      }
    }

    if (city) {
      city.population++;
      if (city.population >= city.maxPopulation) {
        city.level++;
        city.maxPopulation = city.level + 1;
        city.population = 0;
        this.addLog(`P${playerId + 1}'s city at (${city.x},${city.z}) leveled up to ${city.level}!`);
        // Recalc stars per turn
        this.recalcStarsPerTurn(playerId);
      }
    }

    tile.resource = null;
    this.addLog(`P${playerId + 1} harvests resource at (${tileX},${tileZ})`);
    return true;
  }

  // --- Village & City Capture ---

  captureVillage(unit, tile) {
    tile.terrain = TERRAIN.CITY;
    tile.owner = unit.owner;

    const newCity = {
      x: tile.x,
      z: tile.z,
      owner: unit.owner,
      level: 1,
      population: 0,
      maxPopulation: 2,
      isCapital: false,
      walls: false,
    };
    this.gameState.cities.push(newCity);
    this.gameState.players[unit.owner].cities.push({ x: tile.x, z: tile.z });

    // Claim surrounding tiles
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const neighbor = this.gameState.getTile(tile.x + dx, tile.z + dz);
        if (neighbor && neighbor.terrain !== TERRAIN.WATER && neighbor.owner < 0) {
          neighbor.owner = unit.owner;
        }
      }
    }

    this.recalcStarsPerTurn(unit.owner);
    this.addLog(`P${unit.owner + 1} captures village at (${tile.x},${tile.z})!`);
  }

  captureCity(unit, tile) {
    const oldOwner = tile.owner;
    const city = this.gameState.cities.find(c => c.x === tile.x && c.z === tile.z);
    if (!city) return;

    // Transfer city ownership
    city.owner = unit.owner;
    tile.owner = unit.owner;

    // Remove from old player's cities
    const oldPlayer = this.gameState.players[oldOwner];
    oldPlayer.cities = oldPlayer.cities.filter(c => !(c.x === tile.x && c.z === tile.z));

    // Add to new player's cities
    this.gameState.players[unit.owner].cities.push({ x: tile.x, z: tile.z });

    // Transfer surrounding tiles
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const neighbor = this.gameState.getTile(tile.x + dx, tile.z + dz);
        if (neighbor && neighbor.owner === oldOwner) {
          neighbor.owner = unit.owner;
        }
      }
    }

    this.recalcStarsPerTurn(unit.owner);
    this.recalcStarsPerTurn(oldOwner);

    this.addLog(`P${unit.owner + 1} captures P${oldOwner + 1}'s city at (${tile.x},${tile.z})!`);

    // Check if capital was captured
    if (city.isCapital) {
      this.addLog(`P${oldOwner + 1}'s CAPITAL has been captured!`);
      this.checkVictory();
    }
  }

  // --- Star Production ---

  recalcStarsPerTurn(playerId) {
    const player = this.gameState.players[playerId];
    let total = 0;
    for (const cityRef of player.cities) {
      const city = this.gameState.cities.find(c => c.x === cityRef.x && c.z === cityRef.z && c.owner === playerId);
      if (city) {
        total += city.level;
      }
    }
    player.starsPerTurn = Math.max(1, total);
  }

  // --- End Turn ---

  endTurn() {
    const gs = this.gameState;
    const playerId = gs.currentPlayer;

    // Mark units that didn't act as idle (for healing)
    gs.units
      .filter(u => u.owner === playerId)
      .forEach(u => {
        u.wasIdle = !u.moved && !u.attacked;
      });

    // Switch to next player
    gs.currentPlayer = (gs.currentPlayer + 1) % gs.numPlayers;

    if (gs.currentPlayer === 0) {
      gs.turn++;
    }

    const nextPlayer = gs.currentPlayer;

    // Start of next player's turn: collect stars
    const player = gs.players[nextPlayer];
    this.recalcStarsPerTurn(nextPlayer);
    player.stars += player.starsPerTurn;

    // Heal idle units
    gs.units
      .filter(u => u.owner === nextPlayer && u.wasIdle && u.hp < u.maxHp)
      .forEach(u => {
        u.hp = Math.min(u.maxHp, u.hp + HEAL_PER_TURN);
      });

    // Reset unit actions
    gs.units
      .filter(u => u.owner === nextPlayer)
      .forEach(u => {
        u.moved = false;
        u.attacked = false;
      });

    // Check game over
    if (gs.turn > gs.maxTurns) {
      this.endGameByScore();
      return false;
    }

    this.addLog(`--- Player ${nextPlayer + 1}'s turn (Turn ${gs.turn}) ---`);
    return true;
  }

  // --- Victory ---

  checkVictory() {
    // Domination: check if any player has lost all capitals
    for (const player of this.gameState.players) {
      if (!player.alive) continue;
      const hasCapital = this.gameState.cities.some(
        c => c.isCapital && c.owner === player.id
      );
      if (!hasCapital) {
        player.alive = false;
        this.addLog(`Player ${player.id + 1} has been eliminated!`);
      }
    }

    const alivePlayers = this.gameState.players.filter(p => p.alive);
    if (alivePlayers.length === 1) {
      this.gameOver = true;
      this.winner = alivePlayers[0].id;
      this.addLog(`=== PLAYER ${this.winner + 1} WINS BY DOMINATION! ===`);
    }
  }

  endGameByScore() {
    let bestScore = -1;
    let bestPlayer = -1;
    for (const player of this.gameState.players) {
      const cityCount = this.gameState.cities.filter(c => c.owner === player.id).length;
      const techCount = player.technologies.length;
      const unitCount = this.gameState.units.filter(u => u.owner === player.id).length;
      const score = cityCount * 100 + techCount * 50 + unitCount * 10;
      if (score > bestScore) {
        bestScore = score;
        bestPlayer = player.id;
      }
    }
    this.gameOver = true;
    this.winner = bestPlayer;
    this.addLog(`=== PLAYER ${this.winner + 1} WINS BY SCORE (${bestScore})! ===`);
  }
}
