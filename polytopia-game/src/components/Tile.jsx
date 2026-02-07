import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import {
  TILE_SPACING,
  TERRAIN,
  TERRAIN_COLORS,
  TERRAIN_HEIGHTS,
  PLAYER_COLORS,
} from '../core/constants.js';

// Offset decorations to back-left corner so units in center stay visible
const DECOR_DX = -0.25;
const DECOR_DZ = -0.25;

/* ─── Field grass tufts ─── */
function FieldDecor({ x, h, z }) {
  const tufts = useMemo(() => {
    const seed = Math.abs(Math.sin(x * 127.1 + z * 311.7)) * 10000;
    const count = 5 + Math.floor(seed % 4);
    return Array.from({ length: count }, (_, i) => {
      const s = Math.abs(Math.sin(seed + i * 73.3)) * 10000;
      return {
        dx: ((s % 100) / 100 - 0.5) * 0.7,
        dz: (((s * 7) % 100) / 100 - 0.5) * 0.7,
        scale: 0.6 + ((s * 3) % 100) / 200,
      };
    });
  }, [x, z]);

  return (
    <group>
      {tufts.map((t, i) => (
        <mesh key={i} position={[x + t.dx, h + 0.04 * t.scale, z + t.dz]} castShadow>
          <coneGeometry args={[0.02 * t.scale, 0.08 * t.scale, 4]} />
          <meshStandardMaterial color={0x90e040} />
        </mesh>
      ))}
    </group>
  );
}

function TreeDecor({ x, h, z }) {
  return (
    <group>
      <mesh position={[x + DECOR_DX, h + 0.15, z + DECOR_DZ]} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 0.25, 6]} />
        <meshStandardMaterial color={0x5c3d1e} />
      </mesh>
      <mesh position={[x + DECOR_DX, h + 0.4, z + DECOR_DZ]} castShadow>
        <coneGeometry args={[0.16, 0.35, 5]} />
        <meshStandardMaterial color={0x2d6a1e} />
      </mesh>
    </group>
  );
}

/* ─── Mountain — dramatic with dark base, white body, ice peak ─── */
function MountainDecor({ x, h, z }) {
  return (
    <group>
      {/* Dark rock base */}
      <mesh position={[x, h + 0.12, z]} castShadow>
        <coneGeometry args={[0.4, 0.24, 6]} />
        <meshStandardMaterial color={0x4a4a4a} roughness={0.95} />
      </mesh>
      {/* Gray-white main body */}
      <mesh position={[x, h + 0.32, z]} castShadow>
        <coneGeometry args={[0.3, 0.4, 6]} />
        <meshStandardMaterial color={0xc0c0c0} roughness={0.8} />
      </mesh>
      {/* Snow layer */}
      <mesh position={[x, h + 0.5, z]} castShadow>
        <coneGeometry args={[0.18, 0.28, 6]} />
        <meshStandardMaterial color={0xf0f0f0} roughness={0.6} />
      </mesh>
      {/* Ice/crystal peak */}
      <mesh position={[x, h + 0.7, z]}>
        <coneGeometry args={[0.07, 0.2, 5]} />
        <meshStandardMaterial color={0x88ddff} roughness={0.2} metalness={0.3} />
      </mesh>
      {/* Small ice shard left */}
      <mesh position={[x - 0.12, h + 0.52, z + 0.05]} rotation={[0.15, 0, 0.3]}>
        <coneGeometry args={[0.03, 0.12, 4]} />
        <meshStandardMaterial color={0xaaeeff} roughness={0.2} metalness={0.2} transparent opacity={0.85} />
      </mesh>
      {/* Small ice shard right */}
      <mesh position={[x + 0.1, h + 0.48, z - 0.08]} rotation={[-0.1, 0, -0.25]}>
        <coneGeometry args={[0.025, 0.1, 4]} />
        <meshStandardMaterial color={0xaaeeff} roughness={0.2} metalness={0.2} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/* ─── Water surface decorations ─── */
function WaterDecor({ x, h, z, isShallow }) {
  const waves = useMemo(() => {
    const seed = Math.abs(Math.sin(x * 91.3 + z * 187.1)) * 10000;
    return Array.from({ length: isShallow ? 2 : 3 }, (_, i) => {
      const s = Math.abs(Math.sin(seed + i * 47.7)) * 10000;
      return {
        dx: ((s % 100) / 100 - 0.5) * 0.5,
        dz: (((s * 11) % 100) / 100 - 0.5) * 0.5,
      };
    });
  }, [x, z, isShallow]);

  return (
    <group>
      {waves.map((w, i) => (
        <mesh key={i} position={[x + w.dx, h + 0.01, z + w.dz]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.04, 0.06, 8]} />
          <meshStandardMaterial color={isShallow ? 0x7ec8ff : 0x4aa0e8} transparent opacity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function CityDecor({ x, h, z, owner }) {
  const color = owner >= 0 ? PLAYER_COLORS[owner] : 0xcccccc;

  // House positions (4 corners around center tower)
  const houses = [
    { dx: -0.22, dz: -0.22 },
    { dx: 0.22, dz: -0.22 },
    { dx: -0.22, dz: 0.22 },
    { dx: 0.22, dz: 0.22 },
  ];

  // Torch positions (4 cardinal directions)
  const torches = [
    { dx: 0, dz: -0.32 },
    { dx: 0, dz: 0.32 },
    { dx: -0.32, dz: 0 },
    { dx: 0.32, dz: 0 },
  ];

  return (
    <group>
      {/* Central tower — tapered stone body */}
      <mesh position={[x, h + 0.22, z]} castShadow>
        <cylinderGeometry args={[0.06, 0.12, 0.44, 6]} />
        <meshStandardMaterial color={0x888888} roughness={0.85} />
      </mesh>
      {/* Tower top cap */}
      <mesh position={[x, h + 0.46, z]} castShadow>
        <coneGeometry args={[0.09, 0.08, 6]} />
        <meshStandardMaterial color={0x666666} roughness={0.8} />
      </mesh>
      {/* Golden crown / flame */}
      <mesh position={[x, h + 0.54, z]}>
        <coneGeometry args={[0.05, 0.1, 5]} />
        <meshStandardMaterial color={0xffd700} emissive={0xffa500} emissiveIntensity={0.6} />
      </mesh>

      {/* Surrounding houses */}
      {houses.map(({ dx, dz }, i) => (
        <group key={i}>
          {/* Walls */}
          <mesh position={[x + dx, h + 0.07, z + dz]} castShadow>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
            <meshStandardMaterial color={0xf5f0e0} roughness={0.9} />
          </mesh>
          {/* Red roof */}
          <mesh position={[x + dx, h + 0.18, z + dz]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.12, 0.1, 4]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Torches */}
      {torches.map(({ dx, dz }, i) => (
        <group key={i}>
          {/* Post */}
          <mesh position={[x + dx, h + 0.08, z + dz]} castShadow>
            <cylinderGeometry args={[0.012, 0.015, 0.16, 4]} />
            <meshStandardMaterial color={0x5c3d1e} />
          </mesh>
          {/* Flame */}
          <mesh position={[x + dx, h + 0.19, z + dz]}>
            <sphereGeometry args={[0.03, 5, 5]} />
            <meshStandardMaterial color={0xffa500} emissive={0xff6600} emissiveIntensity={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function VillageDecor({ x, h, z }) {
  return (
    <mesh position={[x + DECOR_DX, h + 0.065, z + DECOR_DZ]} castShadow>
      <boxGeometry args={[0.15, 0.13, 0.15]} />
      <meshStandardMaterial color={0xb8860b} />
    </mesh>
  );
}

function ResourceMarker({ x, h, z, resource }) {
  if (resource === 'fruit') {
    const fruits = [
      { dx: 0.22, dz: 0.23, s: 1.0 },
      { dx: 0.33, dz: 0.12, s: 0.92 },
      { dx: 0.12, dz: 0.34, s: 0.85 },
    ];
    return (
      <group>
        {fruits.map((f, i) => (
          <group key={i}>
            <mesh position={[x + f.dx, h + 0.08 * f.s, z + f.dz]} castShadow>
              <boxGeometry args={[0.12 * f.s, 0.12 * f.s, 0.12 * f.s]} />
              <meshStandardMaterial color={0xff8f1f} roughness={0.45} metalness={0.02} />
            </mesh>
            <mesh position={[x + f.dx, h + 0.145 * f.s, z + f.dz]}>
              <coneGeometry args={[0.018 * f.s, 0.03 * f.s, 4]} />
              <meshStandardMaterial color={0x2d8d2d} roughness={0.7} />
            </mesh>
            <mesh position={[x + f.dx - 0.018 * f.s, h + 0.09 * f.s, z + f.dz - 0.02 * f.s]}>
              <sphereGeometry args={[0.008 * f.s, 4, 4]} />
              <meshStandardMaterial color={0xff4a1f} />
            </mesh>
            <mesh position={[x + f.dx + 0.02 * f.s, h + 0.072 * f.s, z + f.dz + 0.018 * f.s]}>
              <sphereGeometry args={[0.008 * f.s, 4, 4]} />
              <meshStandardMaterial color={0xff4a1f} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (resource === 'crop') {
    return (
      <group>
        <mesh position={[x + 0.24, h + 0.065, z + 0.24]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
          <meshStandardMaterial color={0x9fe63f} roughness={0.45} />
        </mesh>
        <mesh position={[x + 0.35, h + 0.065, z + 0.14]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
          <meshStandardMaterial color={0x79d92e} roughness={0.45} />
        </mesh>
      </group>
    );
  }

  const colors = {
    animal: 0xd4a373,
    fish: 0x48cae4,
    mine: 0xadb5bd,
    forest_resource: 0x606c38,
  };
  const c = colors[resource] || 0xffffff;
  return (
    <mesh position={[x + 0.28, h + 0.11, z + 0.28]}>
      <sphereGeometry args={[0.06, 6, 6]} />
      <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.2} />
    </mesh>
  );
}

function ResourceGroundTint({ x, h, z, resource }) {
  let tint = null;
  if (resource === 'fruit') tint = 0xf6ca3f;
  if (resource === 'crop') tint = 0xe0c15e;
  if (!tint) return null;

  return (
    <group>
      <mesh position={[x + 0.22, h + 0.006, z + 0.22]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
        <circleGeometry args={[0.37, 20]} />
        <meshStandardMaterial color={tint} transparent opacity={0.5} roughness={0.85} />
      </mesh>
      <mesh position={[x + 0.22, h + 0.007, z + 0.22]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
        <circleGeometry args={[0.24, 16]} />
        <meshStandardMaterial color={tint} transparent opacity={0.35} roughness={0.9} />
      </mesh>
    </group>
  );
}

export default function Tile({ tile, mapOffset, onClick, fogged }) {
  const ref = useRef();
  const height = TERRAIN_HEIGHTS[tile.terrain];
  const color = fogged ? 0x1a1a2e : TERRAIN_COLORS[tile.terrain];
  const tilePad = fogged ? 0.05 : 0.02;
  const px = tile.x * TILE_SPACING - mapOffset + TILE_SPACING / 2;
  const pz = tile.z * TILE_SPACING - mapOffset + TILE_SPACING / 2;

  return (
    <group>
      {/* Base tile */}
      <mesh
        ref={ref}
        position={[px, (fogged ? 0.05 : height) / 2, pz]}
        castShadow={!fogged}
        receiveShadow
        onClick={(e) => { e.stopPropagation(); if (!fogged) onClick(tile.x, tile.z); }}
        onPointerOver={() => { if (!fogged) document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'default'; }}
      >
        <boxGeometry args={[TILE_SPACING - tilePad, fogged ? 0.05 : height, TILE_SPACING - tilePad]} />
        <meshStandardMaterial color={color} roughness={fogged ? 1 : 0.82} metalness={0.06} flatShading={!fogged} />
      </mesh>

      {!fogged && (
        <>
          {tile.resource && <ResourceGroundTint x={px} h={height} z={pz} resource={tile.resource} />}
          {/* Decorations */}
          {tile.terrain === TERRAIN.FIELD && <FieldDecor x={px} h={height} z={pz} />}
          {tile.terrain === TERRAIN.FOREST && <TreeDecor x={px} h={height} z={pz} />}
          {tile.terrain === TERRAIN.MOUNTAIN && <MountainDecor x={px} h={height} z={pz} />}
          {tile.terrain === TERRAIN.CITY && <CityDecor x={px} h={height} z={pz} owner={tile.owner} />}
          {tile.terrain === TERRAIN.VILLAGE && <VillageDecor x={px} h={height} z={pz} />}
          {(tile.terrain === TERRAIN.WATER || tile.terrain === TERRAIN.SHALLOW_WATER) && <WaterDecor x={px} h={height} z={pz} isShallow={tile.terrain === TERRAIN.SHALLOW_WATER} />}
          {tile.resource && <ResourceMarker x={px} h={height} z={pz} resource={tile.resource} />}
        </>
      )}
    </group>
  );
}
