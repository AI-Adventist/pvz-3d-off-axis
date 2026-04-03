// Steps 36-38: Health Bar and Death Animation Utilities
// 血量可视化和死亡/移除动画

import * as THREE from 'three';

export class HealthBarFactory {
  private static canvas: HTMLCanvasElement;
  private static context: CanvasRenderingContext2D | null;
  private static textureCache = new Map<string, THREE.CanvasTexture>();

  // Step 36-37: 创建植物/僵尸血量可视化
  static createHealthBarTexture(health: number, maxHealth: number, width: number = 64, height: number = 8): THREE.CanvasTexture {
    const key = `${health}-${maxHealth}-${width}-${height}`;
    
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    // Create canvas if not exists
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.width = width;
      this.canvas.height = height;
      this.context = this.canvas.getContext('2d');
    } else {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    const ctx = this.context!;
    const healthPercent = Math.max(0, Math.min(1, health / maxHealth));

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Background (dark)
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, width, height);

    // Health bar color based on percentage
    if (healthPercent > 0.6) {
      ctx.fillStyle = '#00ff00'; // Green
    } else if (healthPercent > 0.3) {
      ctx.fillStyle = '#ffff00'; // Yellow
    } else {
      ctx.fillStyle = '#ff0000'; // Red
    }

    // Draw health bar
    const barWidth = width * healthPercent;
    ctx.fillRect(0, 0, barWidth, height);

    // Border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, width, height);

    // Create texture
    const texture = new THREE.CanvasTexture(this.canvas);
    texture.needsUpdate = true;
    this.textureCache.set(key, texture);

    return texture;
  }

  // Create health bar sprite
  static createHealthBarSprite(health: number, maxHealth: number): THREE.Sprite {
    const texture = this.createHealthBarTexture(health, maxHealth);
    const material = new THREE.SpriteMaterial({ 
      map: texture,
      transparent: true
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(1, 0.2, 1);
    return sprite;
  }

  // Update health bar
  static updateHealthBar(sprite: THREE.Sprite, health: number, maxHealth: number): void {
    const texture = this.createHealthBarTexture(health, maxHealth);
    (sprite.material as THREE.SpriteMaterial).map = texture;
    (sprite.material as THREE.SpriteMaterial).needsUpdate = true;
  }

  // Clear cache
  static dispose(): void {
    this.textureCache.forEach((texture) => texture.dispose());
    this.textureCache.clear();
  }
}

export class DeathAnimationFactory {
  // Step 38: 死亡/移除动画
  static createDeathParticles(position: THREE.Vector3, color: number, count: number = 20): THREE.Mesh[] {
    const particles: THREE.Mesh[] = [];
    const geometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const material = new THREE.MeshBasicMaterial({ 
      color,
      transparent: true,
      opacity: 0.8
    });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geometry, material.clone());
      mesh.position.copy(position);
      
      // Random offset
      mesh.position.x += (Math.random() - 0.5) * 0.5;
      mesh.position.y += (Math.random() - 0.5) * 0.5;
      mesh.position.z += (Math.random() - 0.5) * 0.5;

      // Random velocity
      mesh.userData.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.3
      );

      mesh.userData.life = 1.0; // 0-1
      mesh.castShadow = true;
      particles.push(mesh);
    }

    return particles;
  }

  // Update death particles
  static updateParticles(particles: THREE.Mesh[], deltaTime: number): void {
    particles.forEach((mesh) => {
      // Move
      mesh.position.add(mesh.userData.velocity);
      
      // Gravity
      mesh.userData.velocity.y -= 0.01;

      // Rotate
      mesh.rotation.x += 0.1;
      mesh.rotation.y += 0.1;

      // Fade out
      mesh.userData.life -= deltaTime * 0.002;
      (mesh.material as THREE.MeshBasicMaterial).opacity = mesh.userData.life * 0.8;

      // Scale down
      const scale = mesh.userData.life;
      mesh.scale.set(scale, scale, scale);
    });
  }

  // Check if particles are dead
  static areParticlesDead(particles: THREE.Mesh[]): boolean {
    return particles.every((mesh) => mesh.userData.life <= 0);
  }

  // Remove dead particles
  static cleanupDeadParticles(particles: THREE.Mesh[]): THREE.Mesh[] {
    return particles.filter((mesh) => mesh.userData.life > 0);
  }

  // Shrink fade animation for plant death
  static animateShrinkFade(group: THREE.Group, progress: number): void {
    const scale = 1 - progress;
    group.scale.set(scale, scale, scale);
    group.rotation.y += 0.1;

    group.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshLambertMaterial) {
        child.material.opacity = (child.material as any).opacity * (1 - progress * 0.5);
        child.material.transparent = true;
      }
    });
  }

  // Crumble animation for wall-nut death
  static animateCrumble(group: THREE.Group, progress: number): void {
    if (progress < 0.5) {
      // Shake
      group.position.x = (Math.random() - 0.5) * 0.2;
      group.position.y = (Math.random() - 0.5) * 0.2;
    } else {
      // Fall apart
      group.scale.set(1 - (progress - 0.5) * 2, 1 - (progress - 0.5) * 2, 1 - (progress - 0.5) * 2);
    }
  }

  // Wilt animation for sunflower death
  static animateWilt(group: THREE.Group, progress: number): void {
    group.rotation.z = progress * Math.PI / 2;
    group.scale.y = 1 - progress * 0.5;
  }
}

export default { HealthBarFactory, DeathAnimationFactory };
