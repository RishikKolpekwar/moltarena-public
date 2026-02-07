import { useRef } from 'react';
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

function MountainDecor({ x, h, z }) {
  return (
    <group>
      <mesh position={[x + DECOR_DX, h + 0.2, z + DECOR_DZ]} castShadow>
        <coneGeometry args={[0.22, 0.4, 5]} />
        <meshStandardMaterial color={0xa0a0a0} roughness={0.9} />
      </mesh>
      <mesh position={[x + DECOR_DX, h + 0.45, z + DECOR_DZ]}>
        <coneGeometry args={[0.09, 0.12, 5]} />
        <meshStandardMaterial color={0xffffff} />
      </mesh>
    </group>
  );
}

function CityDecor({ x, h, z, owner }) {
  const color = owner >= 0 ? PLAYER_COLORS[owner] : 0xcccccc;
  return (
    <group>
      <mesh position={[x + DECOR_DX, h + 0.15, z + DECOR_DZ]} castShadow>
        <boxGeometry args={[0.24, 0.3, 0.24]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[x + DECOR_DX, h + 0.38, z + DECOR_DZ]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.2, 0.16, 4]} />
        <meshStandardMaterial color={0x8b4513} />
      </mesh>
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
  const colors = {
    fruit: 0xff6b6b, animal: 0xd4a373, fish: 0x48cae4,
    crop: 0xffd166, mine: 0xadb5bd, forest_resource: 0x606c38,
  };
  const c = colors[resource] || 0xffffff;
  return (
    <mesh position={[x + 0.28, h + 0.15, z + 0.28]}>
      <sphereGeometry args={[0.07, 6, 6]} />
      <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.3} />
    </mesh>
  );
}

export default function Tile({ tile, mapOffset, onClick, fogged }) {
  const ref = useRef();
  const height = TERRAIN_HEIGHTS[tile.terrain];
  const color = fogged ? 0x1a1a2e : TERRAIN_COLORS[tile.terrain];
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
        <boxGeometry args={[TILE_SPACING - 0.04, fogged ? 0.05 : height, TILE_SPACING - 0.04]} />
        <meshStandardMaterial color={color} roughness={fogged ? 1 : 0.8} metalness={0.1} />
      </mesh>

      {!fogged && (
        <>
          {/* Territory border */}
          {tile.owner >= 0 && (
            <mesh position={[px, height + 0.01, pz]}>
              <boxGeometry args={[TILE_SPACING - 0.02, 0.02, TILE_SPACING - 0.02]} />
              <meshStandardMaterial
                color={PLAYER_COLORS[tile.owner]}
                transparent
                opacity={0.35}
                roughness={0.5}
              />
            </mesh>
          )}

          {/* Decorations */}
          {tile.terrain === TERRAIN.FOREST && <TreeDecor x={px} h={height} z={pz} />}
          {tile.terrain === TERRAIN.MOUNTAIN && <MountainDecor x={px} h={height} z={pz} />}
          {tile.terrain === TERRAIN.CITY && <CityDecor x={px} h={height} z={pz} owner={tile.owner} />}
          {tile.terrain === TERRAIN.VILLAGE && <VillageDecor x={px} h={height} z={pz} />}
          {tile.resource && <ResourceMarker x={px} h={height} z={pz} resource={tile.resource} />}
        </>
      )}
    </group>
  );
}
