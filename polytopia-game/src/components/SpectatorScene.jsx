import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { TILE_SPACING, MAP_SIZE } from '../core/constants.js';
import { useSpectatorStore } from '../store/spectatorStore.js';
import Tile from './Tile.jsx';
import UnitModel from './UnitModel.jsx';

function Starfield({ count = 2000 }) {
  const points = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 150;
      positions[i * 3 + 1] = (Math.random() - 0.3) * 80 - 5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 150;
    }
    return positions;
  }, [count]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" array={points} count={count} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color={0xffffff} size={0.15} sizeAttenuation transparent opacity={0.8} />
    </points>
  );
}

function FogCloud({ x, z, mapOffset }) {
  const ref = useRef();
  const px = x * TILE_SPACING - mapOffset + TILE_SPACING / 2;
  const pz = z * TILE_SPACING - mapOffset + TILE_SPACING / 2;
  const seed = x * 31 + z * 17;
  const yOff = 0.3 + (seed % 5) * 0.05;
  const rot = (seed % 6) * (Math.PI / 3);

  useFrame(() => {
    if (ref.current) {
      ref.current.position.y = yOff + Math.sin(Date.now() * 0.001 + seed) * 0.05;
    }
  });

  return (
    <group ref={ref} position={[px, yOff, pz]} rotation={[0, rot, 0]}>
      <mesh>
        <octahedronGeometry args={[0.35, 0]} />
        <meshStandardMaterial color={0xc8d8e8} transparent opacity={0.75} roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh position={[0.15, 0.1, 0.1]} rotation={[0.3, 0.5, 0]}>
        <tetrahedronGeometry args={[0.25, 0]} />
        <meshStandardMaterial color={0xdbe8f0} transparent opacity={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[-0.12, -0.05, -0.1]} rotation={[0.2, -0.3, 0.1]}>
        <tetrahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color={0xe0eaf2} transparent opacity={0.55} roughness={0.3} />
      </mesh>
    </group>
  );
}

const noop = () => {};

export default function SpectatorScene() {
  const tiles = useSpectatorStore(s => s.tiles);
  const units = useSpectatorStore(s => s.units);
  const visibility = useSpectatorStore(s => s.visibility);
  const gameState = useSpectatorStore(s => s.gameState);

  const mapOffset = (MAP_SIZE * TILE_SPACING) / 2;

  // Fogged tiles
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

  // All living visible units
  const visibleUnits = useMemo(() => {
    return units.filter(u => u.hp > 0 && visibility.has(`${u.x},${u.z}`));
  }, [units, visibility]);

  return (
    <group>
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 15, 10]} intensity={1.2} color={0xfff4e0} castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-15} shadow-camera-right={15}
        shadow-camera-top={15} shadow-camera-bottom={-15}
      />
      <directionalLight position={[-5, 5, -5]} intensity={0.3} color={0x8ecae6} />

      <Starfield />

      {tiles.map((tile) => (
        <Tile
          key={`${tile.x}-${tile.z}`}
          tile={tile}
          mapOffset={mapOffset}
          onClick={noop}
          fogged={!visibility.has(`${tile.x},${tile.z}`)}
        />
      ))}

      {fogTiles.map(({ x, z }) => (
        <FogCloud key={`fog-${x}-${z}`} x={x} z={z} mapOffset={mapOffset} />
      ))}

      {visibleUnits.map((unit) => (
        <UnitModel
          key={unit.id}
          unit={unit}
          mapOffset={mapOffset}
          isSelected={false}
          onClick={noop}
          gameState={gameState}
        />
      ))}
    </group>
  );
}
