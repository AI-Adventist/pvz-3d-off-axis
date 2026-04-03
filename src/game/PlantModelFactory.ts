// Steps 22-24: Plant 3D Model Factory
// 创建豌豆射手、向日葵、坚果墙 3D 模型

import * as THREE from 'three';
import { PlantType } from '../game/GameEngine';

export interface PlantModel {
  mesh: THREE.Group;
  type: PlantType;
  health: number;
  maxHealth: number;
}

export class PlantModelFactory {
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

  // Step 22: 创建豌豆射手 3D 模型（方块 + 圆柱组合）
  static createPeashooter(): THREE.Group {
    const group = new THREE.Group();

    // Body (cylinder)
    const bodyGeometry = this.getGeometry('peashooter-body', () => 
      new THREE.CylinderGeometry(0.25, 0.3, 0.5, 8)
    );
    const bodyMaterial = this.getMaterial('peashooter-body', () => 
      new THREE.MeshLambertMaterial({ color: 0x00aa00 })
    );
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.25;
    body.castShadow = true;
    group.add(body);

    // Head (sphere)
    const headGeometry = this.getGeometry('peashooter-head', () => 
      new THREE.SphereGeometry(0.35, 8, 8)
    );
    const headMaterial = this.getMaterial('peashooter-head', () => 
      new THREE.MeshLambertMaterial({ color: 0x00ff00 })
    );
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 0.6;
    head.castShadow = true;
    group.add(head);

    // Mouth/Shooter (short cylinder)
    const mouthGeometry = this.getGeometry('peashooter-mouth', () => 
      new THREE.CylinderGeometry(0.15, 0.2, 0.3, 8)
    );
    const mouthMaterial = this.getMaterial('peashooter-mouth', () => 
      new THREE.MeshLambertMaterial({ color: 0x008800 })
    );
    const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
    mouth.rotation.x = Math.PI / 2;
    mouth.position.set(0, 0.65, 0.25);
    mouth.castShadow = true;
    group.add(mouth);

    // Eyes (small spheres)
    const eyeGeometry = this.getGeometry('peashooter-eye', () => 
      new THREE.SphereGeometry(0.08, 8, 8)
    );
    const eyeMaterial = this.getMaterial('peashooter-eye', () => 
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.12, 0.65, 0.28);
    group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.12, 0.65, 0.28);
    group.add(rightEye);

    group.userData.type = 'peashooter';
    return group;
  }

  // Step 23: 创建向日葵 3D 模型（圆柱 + 圆盘）
  static createSunflower(): THREE.Group {
    const group = new THREE.Group();

    // Stem (cylinder)
    const stemGeometry = this.getGeometry('sunflower-stem', () => 
      new THREE.CylinderGeometry(0.15, 0.2, 0.5, 8)
    );
    const stemMaterial = this.getMaterial('sunflower-stem', () => 
      new THREE.MeshLambertMaterial({ color: 0x228b22 })
    );
    const stem = new THREE.Mesh(stemGeometry, stemMaterial);
    stem.position.y = 0.25;
    stem.castShadow = true;
    group.add(stem);

    // Face (flat cylinder)
    const faceGeometry = this.getGeometry('sunflower-face', () => 
      new THREE.CylinderGeometry(0.35, 0.35, 0.15, 12)
    );
    const faceMaterial = this.getMaterial('sunflower-face', () => 
      new THREE.MeshLambertMaterial({ color: 0xffd700, emissive: 0x333300 })
    );
    const face = new THREE.Mesh(faceGeometry, faceMaterial);
    face.position.y = 0.55;
    face.rotation.x = -Math.PI / 6;
    face.castShadow = true;
    group.add(face);

    // Petals (torus segments)
    const petalMaterial = this.getMaterial('sunflower-petal', () => 
      new THREE.MeshLambertMaterial({ color: 0xffa500 })
    );
    for (let i = 0; i < 8; i++) {
      const petalGeometry = this.getGeometry(`sunflower-petal-${i}`, () => 
        new THREE.CapsuleGeometry(0.08, 0.25, 4, 8)
      );
      const petal = new THREE.Mesh(petalGeometry, petalMaterial);
      const angle = (i / 8) * Math.PI * 2;
      petal.position.x = Math.cos(angle) * 0.35;
      petal.position.y = 0.55;
      petal.position.z = Math.sin(angle) * 0.35;
      petal.rotation.z = angle;
      petal.rotation.x = Math.PI / 4;
      petal.castShadow = true;
      group.add(petal);
    }

    // Eyes
    const eyeGeometry = this.getGeometry('sunflower-eye', () => 
      new THREE.SphereGeometry(0.06, 8, 8)
    );
    const eyeMaterial = this.getMaterial('sunflower-eye', () => 
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.12, 0.58, 0.25);
    group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.12, 0.58, 0.25);
    group.add(rightEye);

    group.userData.type = 'sunflower';
    return group;
  }

  // Step 24: 创建坚果墙 3D 模型（椭球体）
  static createWallNut(): THREE.Group {
    const group = new THREE.Group();

    // Body (scaled sphere - oval shape)
    const bodyGeometry = this.getGeometry('wallnut-body', () => {
      const geometry = new THREE.SphereGeometry(0.4, 8, 8);
      geometry.scale(1, 1.1, 0.8);
      return geometry;
    });
    const bodyMaterial = this.getMaterial('wallnut-body', () => 
      new THREE.MeshLambertMaterial({ color: 0x8b4513 })
    );
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.35;
    body.castShadow = true;
    group.add(body);

    // Lighter front area
    const frontGeometry = this.getGeometry('wallnut-front', () => {
      const geometry = new THREE.SphereGeometry(0.35, 8, 8);
      geometry.scale(0.9, 1, 0.7);
      return geometry;
    });
    const frontMaterial = this.getMaterial('wallnut-front', () => 
      new THREE.MeshLambertMaterial({ color: 0xa0522d })
    );
    const front = new THREE.Mesh(frontGeometry, frontMaterial);
    front.position.set(0, 0.35, 0.15);
    front.castShadow = true;
    group.add(front);

    // Eyes (worry expression)
    const eyeGeometry = this.getGeometry('wallnut-eye', () => 
      new THREE.SphereGeometry(0.07, 8, 8)
    );
    const eyeMaterial = this.getMaterial('wallnut-eye', () => 
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.12, 0.45, 0.32);
    group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.12, 0.45, 0.32);
    group.add(rightEye);

    // Pupils
    const pupilGeometry = this.getGeometry('wallnut-pupil', () => 
      new THREE.SphereGeometry(0.03, 8, 8)
    );
    const pupilMaterial = this.getMaterial('wallnut-pupil', () => 
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
    leftPupil.position.set(-0.1, 0.45, 0.37);
    group.add(leftPupil);

    const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
    rightPupil.position.set(0.1, 0.45, 0.37);
    group.add(rightPupil);

    // Mouth (worry line)
    const mouthGeometry = this.getGeometry('wallnut-mouth', () => 
      new THREE.TorusGeometry(0.08, 0.02, 8, 16, Math.PI)
    );
    const mouthMaterial = this.getMaterial('wallnut-mouth', () => 
      new THREE.MeshBasicMaterial({ color: 0x3d1f0f })
    );
    const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
    mouth.position.set(0, 0.3, 0.35);
    mouth.rotation.x = Math.PI;
    group.add(mouth);

    group.userData.type = 'wall-nut';
    return group;
  }

  // Main factory method
  static createPlant(type: PlantType): THREE.Group {
    switch (type) {
      case 'peashooter':
        return this.createPeashooter();
      case 'sunflower':
        return this.createSunflower();
      case 'wall-nut':
        return this.createWallNut();
      default:
        return this.createPeashooter();
    }
  }

  // Update plant model based on health
  static updatePlantHealth(group: THREE.Group, health: number, maxHealth: number): void {
    const healthScale = 0.5 + 0.5 * (health / maxHealth);
    group.scale.set(healthScale, healthScale, healthScale);

    // Visual damage indicator
    if (health < maxHealth * 0.3) {
      // Critical health - add red tint
      group.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshLambertMaterial) {
          child.material.emissive = new THREE.Color(0x330000);
        }
      });
    }
  }

  // Clear caches (for cleanup)
  static dispose(): void {
    this.geometryCache.forEach((geometry) => geometry.dispose());
    this.materialCache.forEach((material) => material.dispose());
    this.geometryCache.clear();
    this.materialCache.clear();
  }
}

export default PlantModelFactory;
