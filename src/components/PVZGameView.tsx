import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameEngine, Plant, Zombie } from '../game/GameEngine';
import { HeadPose } from '../utils/headPose';
import PVZGameUI from './PVZGameUI';
import ThreeViewPVZ from './ThreeViewPVZ';
import { Keyboard } from 'lucide-react';

interface PVZGameViewProps {
  headPose: HeadPose | null;
  debugMode?: boolean;
}

const PVZGameView: React.FC<PVZGameViewProps> = ({ headPose, debugMode = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [sun, setSun] = useState(50);
  const [selectedPlant, setSelectedPlant] = useState<PlantType | null>(null);
  const [zombiesEaten, setZombiesEaten] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameActive, setGameActive] = useState(false);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [zombies, setZombies] = useState<Zombie[]>([]);
  const [sunDrops, setSunDrops] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [peas, setPeas] = useState<Array<{ id: number; row: number; x: number }>>([]);
  
  // Debug mode state - simulated head pose
  const [simulatedPose, setSimulatedPose] = useState<HeadPose | null>(null);
  const [debugStartTime, setDebugStartTime] = useState<number>(0);
  const [manualControl, setManualControl] = useState(false);
  const [manualPose, setManualPose] = useState<HeadPose>({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 });

  // Initialize game
  useEffect(() => {
    if (!containerRef.current) return;
    gameEngineRef.current = new GameEngine();
    setDebugStartTime(performance.now());
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (gameEngineRef.current) gameEngineRef.current.stop();
    };
  }, []);

  // Debug mode: Generate simulated head pose or handle keyboard control
  useEffect(() => {
    if (!debugMode) {
      setSimulatedPose(null);
      setManualControl(false);
      return;
    }

    // Enable manual control mode
    setManualControl(true);
    setManualPose({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 });

    const handleKeyDown = (e: KeyboardEvent) => {
      const speed = 0.02;
      const rotSpeed = 0.05;
      
      setManualPose(prev => {
        const newPose = { ...prev };
        
        // Arrow keys for position
        if (e.key === 'ArrowLeft') newPose.x -= speed;
        if (e.key === 'ArrowRight') newPose.x += speed;
        if (e.key === 'ArrowUp') newPose.y -= speed;
        if (e.key === 'ArrowDown') newPose.y += speed;
        
        // W/S for Z depth
        if (e.key === 'w' || e.key === 'W') newPose.z -= speed;
        if (e.key === 's' || e.key === 'S') newPose.z += speed;
        
        // Q/E for yaw rotation
        if (e.key === 'q' || e.key === 'Q') newPose.yaw -= rotSpeed;
        if (e.key === 'e' || e.key === 'E') newPose.yaw += rotSpeed;
        
        // R/F for pitch
        if (e.key === 'r' || e.key === 'R') newPose.pitch -= rotSpeed;
        if (e.key === 'f' || e.key === 'F') newPose.pitch += rotSpeed;
        
        // A/D for roll
        if (e.key === 'a' || e.key === 'A') newPose.roll -= rotSpeed;
        if (e.key === 'd' || e.key === 'D') newPose.roll += rotSpeed;
        
        // Space to reset
        if (e.key === ' ') return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
        
        return newPose;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [debugMode]);

  // Game loop
  useEffect(() => {
    if (!gameEngineRef.current) return;

    const gameLoop = (currentTime: number) => {
      gameEngineRef.current!.update(currentTime);

      const gameState = gameEngineRef.current!.getGameState();
      setSun(gameState.sun);
      setZombiesEaten(gameState.zombiesEaten);
      setGameOver(gameState.gameOver);
      setGameActive(gameState.gameActive);

      setPlants(gameEngineRef.current!.getPlants());
      setZombies(gameEngineRef.current!.getZombies());
      setSunDrops(gameEngineRef.current!.getSunDrops().map(s => ({ id: s.id, x: s.x, y: s.y })));
      setPeas(gameEngineRef.current!.getPeas().map(p => ({ id: p.id, row: p.row, x: p.x })));

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);
    return () => { if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current); };
  }, []);

  // Use simulated/manual pose in debug mode, otherwise use real headPose
  const effectiveHeadPose = debugMode ? (manualControl ? manualPose : simulatedPose) : headPose;

  const handleSelectPlant = useCallback((type: PlantType | null) => {
    if (gameEngineRef.current) {
      gameEngineRef.current.selectPlant(type);
      setSelectedPlant(type);
    }
  }, []);

  const handleGridClick = useCallback((row: number, col: number) => {
    if (!gameEngineRef.current || !gameActive) return;
    const success = gameEngineRef.current.tryPlantAt(row, col);
    if (success) handleSelectPlant(null);
  }, [gameActive, handleSelectPlant]);

  const handleSunClick = useCallback((sunId: number) => {
    if (gameEngineRef.current) gameEngineRef.current.collectSun(sunId);
  }, []);

  const handleStartGame = useCallback(() => {
    if (gameEngineRef.current) {
      gameEngineRef.current.start();
      lastTimeRef.current = performance.now();
    }
  }, []);

  const handleRestartGame = useCallback(() => {
    if (gameEngineRef.current) {
      gameEngineRef.current.start();
      lastTimeRef.current = performance.now();
      setGameOver(false);
    }
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full relative bg-green-900 overflow-hidden" style={{ touchAction: 'none' }}>
      {/* Three.js 3D Rendering */}
      <ThreeViewPVZ
        gameEngine={gameEngineRef.current!}
        headPose={effectiveHeadPose}
        plants={plants}
        zombies={zombies}
        peas={peas}
        sunDrops={sunDrops}
        gameActive={gameActive}
        onSunClick={handleSunClick}
        onGridClick={handleGridClick}
      />

      {/* Debug Mode Overlay */}
      {debugMode && (
        <div style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 200,
          background: 'rgba(0, 0, 0, 0.8)',
          color: '#0f0',
          padding: '15px',
          borderRadius: '8px',
          fontFamily: 'monospace',
          fontSize: '12px',
          minWidth: '280px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: '#fff' }}>
            <Keyboard size={16} />
            <strong>调试模式 - 键盘控制视角</strong>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <div>← → ↑ ↓ : 移动位置</div>
              <div>W / S : Z 轴深度</div>
              <div>Q / E : Yaw 旋转</div>
            </div>
            <div>
              <div>R / F : Pitch 俯仰</div>
              <div>A / D : Roll 翻滚</div>
              <div>Space : 重置视角</div>
            </div>
          </div>
          <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #333' }}>
            <div>X: {manualPose.x.toFixed(3)}</div>
            <div>Y: {manualPose.y.toFixed(3)}</div>
            <div>Z: {manualPose.z.toFixed(3)}</div>
            <div>Yaw: {manualPose.yaw.toFixed(3)}</div>
            <div>Pitch: {manualPose.pitch.toFixed(3)}</div>
            <div>Roll: {manualPose.roll.toFixed(3)}</div>
          </div>
        </div>
      )}

      {/* UI Overlay */}
      <PVZGameUI
        sun={sun}
        selectedPlant={selectedPlant}
        zombiesEaten={zombiesEaten}
        gameOver={gameOver}
        gameActive={gameActive}
        onSelectPlant={handleSelectPlant}
        onStartGame={handleStartGame}
        onRestartGame={handleRestartGame}
      />
    </div>
  );
};

export default PVZGameView;
