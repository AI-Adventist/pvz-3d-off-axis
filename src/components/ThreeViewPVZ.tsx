// ThreeViewPVZ.tsx - PVZ 3D Game View with Three.js
// Fixed: Now receives game state as props from parent component

import React, { useRef, useEffect, useCallback, useState } from 'react';
import * as THREE from 'three';
import { OffAxisCamera } from '../utils/offAxisCamera';
import { HeadPose } from '../utils/headPose';
import { CalibrationData, calibrationManager } from '../utils/calibration';
import FPSMonitor from './FPSMonitor';
import { performanceBenchmark } from '../utils/performanceBenchmark';
import { PlantModelFactory } from '../game/PlantModelFactory';
import { ZombieModelFactory } from '../game/ZombieModelFactory';
import { ProjectileModelFactory } from '../game/ProjectileModelFactory';
import { HealthBarFactory, DeathAnimationFactory } from '../game/VisualEffects';
import {
  GameEngine,
  Plant,
  Zombie,
  Pea,
  SunDrop,
  GRID_ROWS,
  GRID_COLS,
  CELL_WIDTH,
  CELL_HEIGHT
} from '../game/GameEngine';

interface ThreeViewPVZProps {
  headPose: HeadPose | null;
  calibration?: CalibrationData;
  gameEngine: GameEngine | null;
  plants: Plant[];
  zombies: Zombie[];
  peas: Array<{ id: number; row: number; x: number }>;
  sunDrops: Array<{ id: number; x: number; y: number }>;
  gameActive: boolean;
  onSunClick: (sunId: number) => void;
  onGridClick: (row: number, col: number) => void;
}

interface PlantMeshData {
  mesh: THREE.Group;
  type: string;
  row: number;
  col: number;
}

interface ZombieMeshData {
  mesh: THREE.Group;
  zombieId: number;
}

const ThreeViewPVZ: React.FC<ThreeViewPVZProps> = ({ 
  headPose, 
  calibration, 
  gameEngine, 
  plants, 
  zombies, 
  peas, 
  sunDrops, 
  gameActive, 
  onSunClick, 
  onGridClick 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const offAxisCameraRef = useRef<OffAxisCamera | null>(null);
  const plantMeshesRef = useRef<Map<string, PlantMeshData>>(new Map());
  const zombieMeshesRef = useRef<Map<number, ZombieMeshData>>(new Map());
  const peaMeshesRef = useRef<Map<number, THREE.Mesh>>(new Map());
  const sunMeshesRef = useRef<Map<number, THREE.Mesh>>(new Map());
  const animationFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [fps, setFps] = useState(0);

  // Step 3-5: Initialize Three.js scene, camera, renderer
  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    scene.fog = new THREE.Fog(0x1a1a2e, 5, 15);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      60,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 8, 15);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Create PVZ-specific OffAxisCamera instance
    const calibData = calibration || calibrationManager.getCalibration();
    offAxisCameraRef.current = new OffAxisCamera(camera, calibData);

    return () => {
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      renderer.dispose();
      PlantModelFactory.dispose();
      ZombieModelFactory.dispose();
      ProjectileModelFactory.dispose();
      HealthBarFactory.dispose();
    };
  }, []);

  // Step 6-7: Lighting system
  useEffect(() => {
    if (!sceneRef.current) return;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    sceneRef.current.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 8, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    sceneRef.current.add(directionalLight);

    return () => {
      sceneRef.current?.remove(ambientLight);
      sceneRef.current?.remove(directionalLight);
    };
  }, []);

  // Step 8-11: Game grid and ground
  useEffect(() => {
    if (!sceneRef.current) return;

    const createGrid = () => {
      const group = new THREE.Group();
      const geometryCache = new Map<string, THREE.BufferGeometry>();
      const materialCache = new Map<string, THREE.Material>();

      for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
          const isEven = (row + col) % 2 === 0;
          const color = isEven ? 0x2d5016 : 0x3d6b1e;
          const key = `cell_${color}`;

          let geometry = geometryCache.get(key);
          if (!geometry) {
            geometry = new THREE.PlaneGeometry(CELL_WIDTH, CELL_HEIGHT);
            geometryCache.set(key, geometry);
          }

          let material = materialCache.get(key);
          if (!material) {
            material = new THREE.MeshStandardMaterial({ color });
            materialCache.set(key, material);
          }

          const cell = new THREE.Mesh(geometry, material);
          cell.rotation.x = -Math.PI / 2;
          cell.position.set(
            (col - GRID_COLS / 2) * 1.5 + 0.75,
            0,
            (row - GRID_ROWS / 2) * 1.5 + 0.75
          );
          cell.receiveShadow = true;
          group.add(cell);
        }
      }

      const borderGeometry = new THREE.EdgesGeometry(
        new THREE.PlaneGeometry(GRID_COLS * 1.5, GRID_ROWS * 1.5)
      );
      const borderMaterial = new THREE.LineBasicMaterial({ color: 0x8b4513, linewidth: 2 });
      const border = new THREE.LineSegments(borderGeometry, borderMaterial);
      border.rotation.x = -Math.PI / 2;
      border.position.y = 0.01;
      group.add(border);

      return group;
    };

    const grid = createGrid();
    sceneRef.current.add(grid);

    const groundGeometry = new THREE.PlaneGeometry(20, 15);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x1a3300 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    sceneRef.current.add(ground);

    return () => {
      sceneRef.current?.remove(grid);
      sceneRef.current?.remove(ground);
    };
  }, []);

  // Update functions for game objects
  const updatePlants = useCallback((plants: Plant[]) => {
    if (!sceneRef.current) return;

    const currentIds = new Set<string>();

    plants.forEach((plant) => {
      const key = `${plant.row}-${plant.col}`;
      currentIds.add(key);

      if (!plantMeshesRef.current.has(key)) {
        const plantMesh = PlantModelFactory.createPlant(plant.type);
        plantMesh.position.set(
          (plant.col - GRID_COLS / 2) * 1.5 + 0.75,
          0.5,
          (plant.row - GRID_ROWS / 2) * 1.5 + 0.75 - 0.1
        );
        sceneRef.current!.add(plantMesh);
        plantMeshesRef.current.set(key, { mesh: plantMesh, type: plant.type, row: plant.row, col: plant.col });
      }
    });

    plantMeshesRef.current.forEach((data, key) => {
      if (!currentIds.has(key)) {
        sceneRef.current?.remove(data.mesh);
        data.mesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        plantMeshesRef.current.delete(key);
      }
    });
  }, []);

  const updateZombies = useCallback((zombies: Zombie[]) => {
    if (!sceneRef.current) return;

    const currentIds = new Set<number>();

    zombies.forEach((zombie) => {
      currentIds.add(zombie.id);

      if (!zombieMeshesRef.current.has(zombie.id)) {
        const zombieMesh = zombie.type === 'conehead' 
  ? ZombieModelFactory.createConeheadZombie()
  : ZombieModelFactory.createNormalZombie();
        zombieMesh.position.set(
          GRID_COLS * 1.5 / 2 + 1 - zombie.x * 1.5,
          0.5,
          (zombie.row - GRID_ROWS / 2) * 1.5 + 0.75 - 0.2
        );
        sceneRef.current!.add(zombieMesh);
        zombieMeshesRef.current.set(zombie.id, { mesh: zombieMesh, zombieId: zombie.id });
      } else {
        const data = zombieMeshesRef.current.get(zombie.id)!;
        data.mesh.position.x = GRID_COLS * 1.5 / 2 + 1 - zombie.x * 1.5;
        data.mesh.position.z = (zombie.row - GRID_ROWS / 2) * 1.5 + 0.75 - 0.2;
      }
    });

    zombieMeshesRef.current.forEach((data, id) => {
      if (!currentIds.has(id)) {
        sceneRef.current?.remove(data.mesh);
        data.mesh.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose();
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        zombieMeshesRef.current.delete(id);
      }
    });
  }, []);

  const updatePeas = useCallback((peas: Pea[]) => {
    if (!sceneRef.current) return;

    const currentIds = new Set<number>();

    peas.forEach((pea) => {
      currentIds.add(pea.id);

      if (!peaMeshesRef.current.has(pea.id)) {
        const peaMesh = ProjectileModelFactory.createPea(pea);
        // Position already set by factory
        sceneRef.current!.add(peaMesh);
        peaMeshesRef.current.set(pea.id, peaMesh);
      } else {
        const peaMesh = peaMeshesRef.current.get(pea.id)!;
        ProjectileModelFactory.updatePea(peaMesh, pea);
      }
    });

    peaMeshesRef.current.forEach((mesh, id) => {
      if (!currentIds.has(id)) {
        sceneRef.current?.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        peaMeshesRef.current.delete(id);
      }
    });
  }, []);

  const updateSunDrops = useCallback((sunDrops: SunDrop[]) => {
    if (!sceneRef.current) return;

    const currentIds = new Set<number>();

    sunDrops.forEach((sun) => {
      currentIds.add(sun.id);

      if (!sunMeshesRef.current.has(sun.id)) {
        const sunMesh = ProjectileModelFactory.createSunDrop(sun);
        // Position already set by factory
        sceneRef.current!.add(sunMesh);
        sunMeshesRef.current.set(sun.id, sunMesh);
      } else {
        const sunMesh = sunMeshesRef.current.get(sun.id)!;
        // Position already set by factory
      }
    });

    sunMeshesRef.current.forEach((mesh, id) => {
      if (!currentIds.has(id)) {
        sceneRef.current?.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        sunMeshesRef.current.delete(id);
      }
    });
  }, []);

  // Render loop - updates scene based on props
  useEffect(() => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;

    const animate = (currentTime: number) => {
      const deltaTime = (currentTime - lastTimeRef.current) / 1000;
      lastTimeRef.current = currentTime;

      performanceBenchmark.beginFrame();

      // Update off-axis camera with head pose
      if (offAxisCameraRef.current && headPose) {
        offAxisCameraRef.current.updateFromHeadPose(headPose);
      }

      // Update game objects from props (game state is managed by parent)
      updatePlants(plants);
      updateZombies(zombies);
      updatePeas(peas);
      updateSunDrops(sunDrops);

      rendererRef.current!.render(sceneRef.current!, cameraRef.current!);

      performanceBenchmark.endFrame();
      setFps(performanceBenchmark.getFPS());

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      cameraRef.current.aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [headPose, plants, zombies, peas, sunDrops, updatePlants, updateZombies, updatePeas, updateSunDrops]);

  return (
    <div ref={containerRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
      <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 100 }}>
        <FPSMonitor fps={fps} />
      </div>
      {!gameActive && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 100,
          textAlign: 'center'
        }}>
          <h1 style={{ color: 'white', fontSize: '48px', marginBottom: '20px' }}>PVZ 3D</h1>
          <p style={{ color: '#ccc', fontSize: '18px' }}>Waiting for game to start...</p>
        </div>
      )}
    </div>
  );
};

export default ThreeViewPVZ;

