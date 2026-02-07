import { useCallback } from 'react';
import { TILE_SPACING } from '../core/constants.js';
import { useGameStore } from '../store/gameStore.js';
import Tile from './Tile.jsx';
import UnitModel from './UnitModel.jsx';
import Overlays from './Overlays.jsx';

export default function GameScene() {
  const tiles = useGameStore(s => s.tiles);
  const units = useGameStore(s => s.units);
  const selectedUnit = useGameStore(s => s.selectedUnit);
  const validMoves = useGameStore(s => s.validMoves);
  const attackTargets = useGameStore(s => s.attackTargets);
  const gameState = useGameStore(s => s.gameState);
  const selectTile = useGameStore(s => s.selectTile);
  const moveUnit = useGameStore(s => s.moveUnit);
  const attackTarget = useGameStore(s => s.attackTarget);

  const mapOffset = (gameState.mapSize * TILE_SPACING) / 2;

  const handleTileClick = useCallback((x, z) => {
    selectTile(x, z);
  }, [selectTile]);

  const handleUnitClick = useCallback((unit) => {
    selectTile(unit.x, unit.z);
  }, [selectTile]);

  const handleMoveClick = useCallback((x, z) => {
    moveUnit(x, z);
  }, [moveUnit]);

  const handleAttackClick = useCallback((x, z) => {
    attackTarget(x, z);
  }, [attackTarget]);

  return (
    <group>
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 15, 10]}
        intensity={1.2}
        color={0xfff4e0}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} color={0x8ecae6} />

      {/* Tiles */}
      {tiles.map((tile) => (
        <Tile
          key={`${tile.x}-${tile.z}`}
          tile={tile}
          mapOffset={mapOffset}
          onClick={handleTileClick}
        />
      ))}

      {/* Units */}
      {units.filter(u => u.hp > 0).map((unit) => (
        <UnitModel
          key={unit.id}
          unit={unit}
          mapOffset={mapOffset}
          isSelected={selectedUnit?.id === unit.id}
          onClick={handleUnitClick}
        />
      ))}

      {/* Move/Attack overlays */}
      <Overlays
        validMoves={validMoves}
        attackTargets={attackTargets}
        mapOffset={mapOffset}
        onMoveClick={handleMoveClick}
        onAttackClick={handleAttackClick}
      />
    </group>
  );
}
