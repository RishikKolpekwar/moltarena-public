import { useEffect, Suspense } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import GameScene from './components/GameScene.jsx';
import HUD from './components/HUD.jsx';
import { useGameStore } from './store/gameStore.js';

export default function App() {
  const endTurn = useGameStore(s => s.endTurn);
  const deselect = useGameStore(s => s.deselect);
  const gameOver = useGameStore(s => s.gameOver);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameOver) return;
      if (e.code === 'Space') {
        e.preventDefault();
        endTurn();
      }
      if (e.code === 'Escape') {
        deselect();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [endTurn, deselect, gameOver]);

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#050510' }}>
      <Canvas
        shadows
        camera={{ position: [8, 12, 14], fov: 50, near: 0.1, far: 100 }}
        gl={{
          antialias: true,
          toneMapping: 4, // ACESFilmicToneMapping
          toneMappingExposure: 1.2,
        }}
        onPointerMissed={() => deselect()}
      >
        <color attach="background" args={['#050510']} />
        <Suspense fallback={null}>
          <GameScene />
        </Suspense>
        <OrbitControls
          target={[0, 0, 0]}
          enablePan
          enableZoom
          enableRotate
          minDistance={6}
          maxDistance={30}
          maxPolarAngle={Math.PI / 2.2}
          minPolarAngle={0.3}
          mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }}
          panSpeed={1.5}
          zoomSpeed={0.8}
        />
      </Canvas>
      <HUD />
    </div>
  );
}
