// Steps 27-30: Zombie 3D Model Factory
// 创建普通僵尸、路障僵尸 3D 模型和生成逻辑

import * as THREE from 'three';
import { Zombie } from '../game/GameEngine';

export interface ZombieModel {
  mesh: THREE.Group;
  type: 'normal' | 'conehead';
  health: number;
  maxHealth: number;
}

export class ZombieModelFactory {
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

  // Step 28: 创建普通僵尸 3D 模型
  static createNormalZombie(): THREE.Group {
    const group = new THREE.Group();

    // Body (box)
    const bodyGeometry = this.getGeometry('zombie-body', () => 
      new THREE.BoxGeometry(0.4, 0.5, 0.3)
    );
    const bodyMaterial = this.getMaterial('zombie-body', () => 
      new THREE.MeshLambertMaterial({ color: 0x3a5f0b }) // Dark green
    );
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.65;
    body.castShadow = true;
    group.add(body);

    // Head (box)
    const headGeometry = this.getGeometry('zombie-head', () => 
      new THREE.BoxGeometry(0.35, 0.35, 0.35)
    );
    const headMaterial = this.getMaterial('zombie-head', () => 
      new THREE.MeshLambertMaterial({ color: 0x4a7f0b })
    );
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 1.05;
    head.castShadow = true;
    group.add(head);

    // Eyes (white with red pupils)
    const eyeGeometry = this.getGeometry('zombie-eye', () => 
      new THREE.SphereGeometry(0.06, 8, 8)
    );
    const eyeMaterial = this.getMaterial('zombie-eye', () => 
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-0.1, 1.08, 0.16);
    group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(0.1, 1.08, 0.16);
    group.add(rightEye);

    // Pupils (red)
    const pupilGeometry = this.getGeometry('zombie-pupil', () => 
      new THREE.SphereGeometry(0.025, 8, 8)
    );
    const pupilMaterial = this.getMaterial('zombie-pupil', () => 
      new THREE.MeshBasicMaterial({ color: 0xff0000 })
    );
    const leftPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
    leftPupil.position.set(-0.09, 1.08, 0.19);
    group.add(leftPupil);

    const rightPupil = new THREE.Mesh(pupilGeometry, pupilMaterial);
    rightPupil.position.set(0.09, 1.08, 0.19);
    group.add(rightPupil);

    // Arms (boxes)
    const armGeometry = this.getGeometry('zombie-arm', () => 
      new THREE.BoxGeometry(0.1, 0.35, 0.1)
    );
    const armMaterial = this.getMaterial('zombie-arm', () => 
      new THREE.MeshLambertMaterial({ color: 0x4a7f0b })
    );
    
    const leftArm = new THREE.Mesh(armGeometry, armMaterial);
    leftArm.position.set(-0.28, 0.7, 0.1);
    leftArm.rotation.x = -Math.PI / 3;
    leftArm.castShadow = true;
    leftArm.userData.isArm = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeometry, armMaterial);
    rightArm.position.set(0.28, 0.7, 0.1);
    rightArm.rotation.x = -Math.PI / 3;
    rightArm.castShadow = true;
    rightArm.userData.isArm = true;
    group.add(rightArm);

    // Legs (boxes)
    const legGeometry = this.getGeometry('zombie-leg', () => 
      new THREE.BoxGeometry(0.15, 0.5, 0.15)
    );
    const legMaterial = this.getMaterial('zombie-leg', () => 
      new THREE.MeshLambertMaterial({ color: 0x2a3f5f }) // Blue pants
    );

    const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
    leftLeg.position.set(-0.12, 0.25, 0);
    leftLeg.castShadow = true;
    leftLeg.userData.isLeftLeg = true;
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
    rightLeg.position.set(0.12, 0.25, 0);
    rightLeg.castShadow = true;
    rightLeg.userData.isRightLeg = true;
    group.add(rightLeg);

    // Feet
    const footGeometry = this.getGeometry('zombie-foot', () => 
      new THREE.BoxGeometry(0.15, 0.1, 0.25)
    );
    const footMaterial = this.getMaterial('zombie-foot', () => 
      new THREE.MeshLambertMaterial({ color: 0x1a1a1a }) // Black shoes
    );

    const leftFoot = new THREE.Mesh(footGeometry, footMaterial);
    leftFoot.position.set(-0.12, 0.05, 0.1);
    leftFoot.castShadow = true;
    group.add(leftFoot);

    const rightFoot = new THREE.Mesh(footGeometry, footMaterial);
    rightFoot.position.set(0.12, 0.05, 0.1);
    rightFoot.castShadow = true;
    group.add(rightFoot);

    group.userData.type = 'normal';
    return group;
  }

  // Step 29: 创建路障僵尸 3D 模型（带交通锥）
  static createConeheadZombie(): THREE.Group {
    const group = this.createNormalZombie();

    // Traffic cone (orange cone on head)
    const coneGeometry = this.getGeometry('conehead-cone', () => 
      new THREE.ConeGeometry(0.2, 0.35, 8)
    );
    const coneMaterial = this.getMaterial('conehead-cone', () => 
      new THREE.MeshLambertMaterial({ color: 0xff6600, emissive: 0x331100 })
    );
    const cone = new THREE.Mesh(coneGeometry, coneMaterial);
    cone.position.y = 1.35;
    cone.castShadow = true;
    group.add(cone);

    // Cone base ring (white stripe)
    const stripeGeometry = this.getGeometry('conehead-stripe', () => 
      new THREE.CylinderGeometry(0.18, 0.18, 0.05, 8)
    );
    const stripeMaterial = this.getMaterial('conehead-stripe', () => 
      new THREE.MeshLambertMaterial({ color: 0xffffff })
    );
    const stripe = new THREE.Mesh(stripeGeometry, stripeMaterial);
    stripe.position.y = 1.25;
    group.add(stripe);

    group.userData.type = 'conehead';
    return group;
  }

  // Step 30: 僵尸生成工厂方法
  static createZombie(zombie: Zombie): THREE.Group {
    const group = zombie.type === 'conehead' 
      ? this.createConeheadZombie()
      : this.createNormalZombie();

    // Position based on game state
    const CELL_SIZE_WORLD = 1;
    const GRID_WIDTH = 9 * CELL_SIZE_WORLD;
    const GRID_HEIGHT = 5 * CELL_SIZE_WORLD;
    
    const x = zombie.x * CELL_SIZE_WORLD - GRID_WIDTH / 2;
    const y = zombie.row * CELL_SIZE_WORLD - GRID_HEIGHT / 2 + CELL_SIZE_WORLD / 2;
    group.position.set(x, y, 0.4);

    // Store zombie data in mesh
    group.userData.zombieId = zombie.id;
    group.userData.health = zombie.health;
    group.userData.maxHealth = zombie.maxHealth;
    group.userData.isEating = zombie.isEating;

    return group;
  }

  // Update zombie model position and state
  static updateZombie(group: THREE.Group, zombie: Zombie): void {
    const CELL_SIZE_WORLD = 1;
    const GRID_WIDTH = 9 * CELL_SIZE_WORLD;
    const GRID_HEIGHT = 5 * CELL_SIZE_WORLD;

    const x = zombie.x * CELL_SIZE_WORLD - GRID_WIDTH / 2;
    const y = zombie.row * CELL_SIZE_WORLD - GRID_HEIGHT / 2 + CELL_SIZE_WORLD / 2;
    group.position.set(x, y, 0.4);

    // Eating animation
    if (zombie.isEating) {
      group.rotation.z = 0.2;
      // Animate arms
      group.traverse((child) => {
        if (child.userData.isArm) {
          child.rotation.x = -Math.PI / 2;
        }
      });
    } else {
      group.rotation.z = 0;
      group.traverse((child) => {
        if (child.userData.isArm) {
          child.rotation.x = -Math.PI / 3;
        }
      });
    }

    // Health-based visual damage
    const healthPercent = zombie.health / zombie.maxHealth;
    if (healthPercent < 0.3) {
      group.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshLambertMaterial) {
          child.material.emissive = new THREE.Color(0x330000);
        }
      });
    }
  }

  // Zombie walking animation
  static animateWalk(group: THREE.Group, time: number): void {
    const walkCycle = Math.sin(time * 0.005) * 0.1;
    
    // Leg animation
    group.traverse((child) => {
      if (child.userData.isLeftLeg) {
        child.rotation.x = walkCycle;
      } else if (child.userData.isRightLeg) {
        child.rotation.x = -walkCycle;
      }
    });

    // Body bob
    group.position.y += Math.sin(time * 0.01) * 0.02;
  }

  // Clear caches
  static dispose(): void {
    this.geometryCache.forEach((geometry) => geometry.dispose());
    this.materialCache.forEach((material) => material.dispose());
    this.geometryCache.clear();
    this.materialCache.clear();
  }
}

export default ZombieModelFactory;
