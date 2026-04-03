// Steps 31-35: Projectile and Sun Drop 3D Models
// 创建豌豆、阳光 3D 模型和动画

import * as THREE from 'three';
import { Pea, SunDrop } from '../game/GameEngine';

export class ProjectileModelFactory {
  private static geometryCache = new Map<string, THREE.BufferGeometry>();
  private static materialCache = new Map<string, THREE.Material>();

  private static getGeometry(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
    if (!this.geometryCache.has(key)) {
      this.geometryCache.set(key, factory());
    }
    return this.geometryCache.get(key)!;
  }

  private static getMaterial(key: string, factory: () => THREE.Material): THREE.Material {
    if (!this.materialCache.has(key)) {
      this.materialCache.set(key, factory());
    }
    return this.materialCache.get(key)!;
  }

  // Step 31-32: 创建豌豆投射物 3D 模型和发射动画
  static createPea(pea: Pea): THREE.Mesh {
    const CELL_SIZE_WORLD = 1.5;
    const GRID_WIDTH = 9 * CELL_SIZE_WORLD;
    const GRID_HEIGHT = 5 * CELL_SIZE_WORLD;

    // Pea geometry (sphere with trail)
    const geometry = this.getGeometry('pea', () => 
      new THREE.SphereGeometry(0.15, 12, 12)
    );
    const material = this.getMaterial('pea', () => 
      new THREE.MeshLambertMaterial({ 
        color: 0x90ee90,
        emissive: 0x003300
      })
    );
    const mesh = new THREE.Mesh(geometry, material);

    const x = (pea.x - GRID_COLS / 2) * CELL_SIZE_WORLD + CELL_SIZE_WORLD / 2;
    const y = (pea.row - GRID_ROWS / 2) * CELL_SIZE_WORLD + CELL_SIZE_WORLD / 2;
    mesh.position.set(x, y, 0.3);

    mesh.castShadow = true;
    mesh.userData.peaId = pea.id;
    mesh.userData.row = pea.row;

    return mesh;
  }

  // Update pea position
  static updatePea(mesh: THREE.Mesh, pea: Pea): void {
    const CELL_SIZE_WORLD = 1.5;
    const GRID_WIDTH = 9 * CELL_SIZE_WORLD;
    const GRID_HEIGHT = 5 * CELL_SIZE_WORLD;

    const x = (pea.x - GRID_COLS / 2) * CELL_SIZE_WORLD + CELL_SIZE_WORLD / 2;
    const y = (pea.row - GRID_ROWS / 2) * CELL_SIZE_WORLD + CELL_SIZE_WORLD / 2;
    mesh.position.set(x, y, 0.3);
  }

  // Step 33-35: 创建阳光 3D 模型和收集效果
  static createSunDrop(sun: SunDrop): THREE.Group {
    const CELL_SIZE_WORLD = 1.5;
    const GRID_WIDTH = 9 * CELL_SIZE_WORLD;
    const GRID_HEIGHT = 5 * CELL_SIZE_WORLD;

    const group = new THREE.Group();

    // Main sun sphere
    const sunGeometry = this.getGeometry('sun-main', () => 
      new THREE.SphereGeometry(0.25, 16, 16)
    );
    const sunMaterial = this.getMaterial('sun-main', () => 
      new THREE.MeshBasicMaterial({ 
        color: 0xffd700,
        transparent: true,
        opacity: 0.95
      })
    );
    const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
    group.add(sunMesh);

    // Inner glow (smaller sphere)
    const glowGeometry = this.getGeometry('sun-glow', () => 
      new THREE.SphereGeometry(0.18, 12, 12)
    );
    const glowMaterial = this.getMaterial('sun-glow', () => 
      new THREE.MeshBasicMaterial({ 
        color: 0xffff00,
        transparent: true,
        opacity: 0.7
      })
    );
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    group.add(glowMesh);

    // Point light for glow effect
    const light = new THREE.PointLight(0xffd700, 0.8, 3);
    light.position.set(0, 0, 0.5);
    group.add(light);

    // Sun rays (small cylinders around)
    const rayMaterial = this.getMaterial('sun-ray', () => 
      new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.6 })
    );
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const rayGeometry = this.getGeometry(`sun-ray-${i}`, () => 
        new THREE.CylinderGeometry(0.02, 0.04, 0.3, 6)
      );
      const ray = new THREE.Mesh(rayGeometry, rayMaterial);
      ray.position.x = Math.cos(angle) * 0.4;
      ray.position.y = Math.sin(angle) * 0.4;
      ray.rotation.z = angle;
      group.add(ray);
    }

    // Position
    const x = (sun.x / 80 - GRID_COLS / 2) * CELL_SIZE_WORLD + CELL_SIZE_WORLD / 2;
    const y = (sun.y / 100 - GRID_ROWS / 2) * CELL_SIZE_WORLD + CELL_SIZE_WORLD / 2;
    group.position.set(x, y, 0.5);

    group.userData.sunId = sun.id;
    group.userData.value = sun.value;

    return group;
  }

  // Update sun drop position (for falling animation)
  static updateSunDrop(group: THREE.Group, sun: SunDrop, targetY: number): void {
    const CELL_SIZE_WORLD = 1.5;
    const GRID_WIDTH = 9 * CELL_SIZE_WORLD;
    const GRID_HEIGHT = 5 * CELL_SIZE_WORLD;

    const x = (sun.x / 80 - GRID_COLS / 2) * CELL_SIZE_WORLD + CELL_SIZE_WORLD / 2;
    group.position.x = x;
    
    // Smooth transition to target Y
    group.position.y += (targetY - group.position.y) * 0.1;
  }

  // Sun collection animation (scale up and fade out)
  static animateCollection(group: THREE.Group, progress: number): void {
    // progress: 0-1
    const scale = 1 + progress * 1.5;
    group.scale.set(scale, scale, scale);
    group.rotation.z += 0.2;
    
    group.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
        child.material.opacity = (child.material as any).opacity * (1 - progress);
      }
    });
  }

  // Sun idle animation (pulsing and rotating)
  static animateIdle(group: THREE.Group, time: number): void {
    const timeInSeconds = time * 0.001;
    
    // Pulsing scale
    const scale = 1 + Math.sin(timeInSeconds * 3) * 0.1;
    group.scale.set(scale, scale, scale);
    
    // Slow rotation
    group.rotation.y += 0.01;
    
    // Ray rotation
    group.children.forEach((child) => {
      if (child.userData.isRay) {
        child.rotation.z += 0.02;
      }
    });
  }

  // Clear caches
  static dispose(): void {
    this.geometryCache.forEach((geometry) => geometry.dispose());
    this.materialCache.forEach((material) => material.dispose());
    this.geometryCache.clear();
    this.materialCache.clear();
  }
}

export default ProjectileModelFactory;
