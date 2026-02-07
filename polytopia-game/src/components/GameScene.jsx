import { useCallback, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { TILE_SPACING, MAP_SIZE, TERRAIN_HEIGHTS, PLAYER_COLORS } from '../core/constants.js';
import { useGameStore } from '../store/gameStore.js';
import Tile from './Tile.jsx';
import UnitModel from './UnitModel.jsx';
import Overlays from './Overlays.jsx';

function Starfield({ count = 2000 }) {
  const points = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 150;
      positions[i * 3 + 1] = (Math.random() - 0.3) * 80 - 5; // spread from -29 to +51, covering below map
      positions[i * 3 + 2] = (Math.random() - 0.5) * 150;
    }
    return positions;
  }, [count]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={points}
          count={count}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial color={0xffffff} size={0.15} sizeAttenuation transparent opacity={0.8} />
    </points>
  );
}

function FogCloud({ x, z, mapOffset }) {
  const ref = useRef();
  const px = x * TILE_SPACING - mapOffset + TILE_SPACING / 2;
  const pz = z * TILE_SPACING - mapOffset + TILE_SPACING / 2;

  // Deterministic seed for variation
  const seed = x * 31 + z * 17;
  const yOff = 0.3 + (seed % 5) * 0.05;
  const rot = (seed % 6) * (Math.PI / 3);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.position.y = yOff + Math.sin(Date.now() * 0.001 + seed) * 0.05;
    }
  });

  return (
    <group ref={ref} position={[px, yOff, pz]} rotation={[0, rot, 0]}>
      {/* Crystalline cloud - overlapping translucent geometric shapes */}
      <mesh>
        <octahedronGeometry args={[0.35, 0]} />
        <meshStandardMaterial
          color={0xc8d8e8}
          transparent
          opacity={0.75}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0.15, 0.1, 0.1]} rotation={[0.3, 0.5, 0]}>
        <tetrahedronGeometry args={[0.25, 0]} />
        <meshStandardMaterial
          color={0xdbe8f0}
          transparent
          opacity={0.6}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[-0.12, -0.05, -0.1]} rotation={[0.2, -0.3, 0.1]}>
        <tetrahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial
          color={0xe0eaf2}
          transparent
          opacity={0.55}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

/* ─── Territory Fences ─── */
const FENCE_COLOR = 0x8b4513;
const POST_COLOR = 0x6b3a1f;

function FenceSegment({ px, pz, tileHeight, axis }) {
  const half = TILE_SPACING / 2;
  const fenceH = 0.18;
  const baseY = tileHeight;
  const isX = axis === 'x'; // rail runs along X

  const railLen = TILE_SPACING - 0.02;
  const railArgs = isX ? [railLen, 0.03, 0.025] : [0.025, 0.03, railLen];

  const posts = isX
    ? [[-half + 0.03, 0], [0, 0], [half - 0.03, 0]]
    : [[0, -half + 0.03], [0, 0], [0, half - 0.03]];

  return (
    <group>
      {/* Upper rail */}
      <mesh position={[px, baseY + fenceH * 0.8, pz]} castShadow>
        <boxGeometry args={railArgs} />
        <meshStandardMaterial color={FENCE_COLOR} roughness={0.7} />
      </mesh>
      {/* Lower rail */}
      <mesh position={[px, baseY + fenceH * 0.35, pz]} castShadow>
        <boxGeometry args={railArgs} />
        <meshStandardMaterial color={FENCE_COLOR} roughness={0.7} />
      </mesh>
      {/* Posts */}
      {posts.map(([dx, dz], i) => (
        <mesh key={i} position={[px + dx, baseY + fenceH / 2, pz + dz]} castShadow>
          <boxGeometry args={[0.04, fenceH, 0.04]} />
          <meshStandardMaterial color={POST_COLOR} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function TerritoryFences({ tiles, gameState, visibility, mapOffset }) {
  const edges = useMemo(() => {
    const result = [];
    for (const tile of tiles) {
      if (tile.owner < 0) continue;
      if (!visibility.has(`${tile.x},${tile.z}`)) continue;

      const h = TERRAIN_HEIGHTS[tile.terrain] || 0.15;
      const px = tile.x * TILE_SPACING - mapOffset + TILE_SPACING / 2;
      const pz = tile.z * TILE_SPACING - mapOffset + TILE_SPACING / 2;
      const half = TILE_SPACING / 2;

      const dirs = [
        { dx: 0, dz: -1, edgePx: px, edgePz: pz - half, axis: 'x' },
        { dx: 0, dz: 1, edgePx: px, edgePz: pz + half, axis: 'x' },
        { dx: 1, dz: 0, edgePx: px + half, edgePz: pz, axis: 'z' },
        { dx: -1, dz: 0, edgePx: px - half, edgePz: pz, axis: 'z' },
      ];

      for (const { dx, dz, edgePx, edgePz, axis } of dirs) {
        const neighbor = gameState.getTile(tile.x + dx, tile.z + dz);
        if (!neighbor || neighbor.owner !== tile.owner) {
          result.push({ key: `${tile.x},${tile.z},${dx},${dz}`, px: edgePx, pz: edgePz, h, axis });
        }
      }
    }
    return result;
  }, [tiles, gameState, visibility, mapOffset]);

  return (
    <group>
      {edges.map(({ key, px, pz, h, axis }) => (
        <FenceSegment key={key} px={px} pz={pz} tileHeight={h} axis={axis} />
      ))}
    </group>
  );
}

export default function GameScene() {
  const tiles = useGameStore(s => s.tiles);
  const units = useGameStore(s => s.units);
  const selectedUnit = useGameStore(s => s.selectedUnit);
  const validMoves = useGameStore(s => s.validMoves);
  const attackTargets = useGameStore(s => s.attackTargets);
  const gameState = useGameStore(s => s.gameState);
  const visibility = useGameStore(s => s.visibility);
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

  // Compute which tiles are fogged
  const fogTiles = useMemo(() => {
    const fogged = [];
    for (let x = 0; x < MAP_SIZE; x++) {
      for (let z = 0; z < MAP_SIZE; z++) {
        if (!visibility.has(`${x},${z}`)) {
          fogged.push({ x, z });
        }
      }
    }
    return fogged;
  }, [visibility]);

  // Filter visible units
  const visibleUnits = useMemo(() => {
    return units.filter(u => u.hp > 0 && visibility.has(`${u.x},${u.z}`));
  }, [units, visibility]);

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

      {/* Starfield background */}
      <Starfield />

      {/* Tiles */}
      {tiles.map((tile) => (
        <Tile
          key={`${tile.x}-${tile.z}`}
          tile={tile}
          mapOffset={mapOffset}
          onClick={handleTileClick}
          fogged={!visibility.has(`${tile.x},${tile.z}`)}
        />
      ))}

      {/* Territory fences */}
      <TerritoryFences tiles={tiles} gameState={gameState} visibility={visibility} mapOffset={mapOffset} />

      {/* Fog clouds on hidden tiles */}
      {fogTiles.map(({ x, z }) => (
        <FogCloud key={`fog-${x}-${z}`} x={x} z={z} mapOffset={mapOffset} />
      ))}

      {/* Units (only visible ones) */}
      {visibleUnits.map((unit) => (
        <UnitModel
          key={unit.id}
          unit={unit}
          mapOffset={mapOffset}
          isSelected={selectedUnit?.id === unit.id}
          onClick={handleUnitClick}
          gameState={gameState}
        />
      ))}

      {/* Move/Attack overlays */}
      <Overlays
        validMoves={validMoves}
        attackTargets={attackTargets}
        mapOffset={mapOffset}
        onMoveClick={handleMoveClick}
        onAttackClick={handleAttackClick}
        gameState={gameState}
      />
    </group>
  );
}
