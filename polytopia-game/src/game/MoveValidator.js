import { TERRAIN, TERRAIN_MOVE_COST, UNIT_STATS } from '../core/constants.js';

export class MoveValidator {
  /**
   * BFS to find all reachable tiles for a unit.
   * Returns array of { x, z, cost } for valid destinations.
   */
  getValidMoves(unit, gameState) {
    if (unit.moved) return [];

    const stats = UNIT_STATS[unit.type];
    const maxMove = stats.movement;
    const player = gameState.players[unit.owner];
    const hasClimbing = player.technologies.includes('climbing');

    const visited = new Map();
    const queue = [{ x: unit.x, z: unit.z, cost: 0 }];
    visited.set(`${unit.x},${unit.z}`, 0);

    const validMoves = [];

    while (queue.length > 0) {
      const current = queue.shift();

      const neighbors = [
        { x: current.x - 1, z: current.z },
        { x: current.x + 1, z: current.z },
        { x: current.x, z: current.z - 1 },
        { x: current.x, z: current.z + 1 },
      ];

      for (const next of neighbors) {
        const tile = gameState.getTile(next.x, next.z);
        if (!tile) continue;

        // Check terrain passability
        let moveCost = TERRAIN_MOVE_COST[tile.terrain];
        if (tile.terrain === TERRAIN.MOUNTAIN && hasClimbing) {
          moveCost = 1;
        }
        if (moveCost === Infinity) continue;

        const totalCost = current.cost + moveCost;
        if (totalCost > maxMove) continue;

        const key = `${next.x},${next.z}`;
        if (visited.has(key) && visited.get(key) <= totalCost) continue;
        visited.set(key, totalCost);

        // Can't move through enemy units
        const enemyOnTile = gameState.units.find(
          u => u.x === next.x && u.z === next.z && u.owner !== unit.owner && u.hp > 0
        );
        if (enemyOnTile) continue;

        // Can't stack with friendly units
        const friendlyOnTile = gameState.units.find(
          u => u.x === next.x && u.z === next.z && u.owner === unit.owner && u.id !== unit.id && u.hp > 0
        );
        if (friendlyOnTile) continue;

        validMoves.push({ x: next.x, z: next.z });
        queue.push({ x: next.x, z: next.z, cost: totalCost });
      }
    }

    return validMoves;
  }

  /**
   * Check if a specific move is valid.
   */
  isValidMove(unit, targetX, targetZ, gameState) {
    const moves = this.getValidMoves(unit, gameState);
    return moves.some(m => m.x === targetX && m.z === targetZ);
  }
}
