// PVZ Game Engine - Core Game Loop and State Management
import { HeadPose } from '../utils/headPose';

export interface GameState {
  sun: number;
  selectedPlant: PlantType | null;
  gameActive: boolean;
  gameOver: boolean;
  zombiesEaten: number;
  level: number;
}

export type PlantType = 'peashooter' | 'sunflower' | 'wall-nut';

export interface Position {
  row: number;
  col: number;
}

export interface Plant {
  id: number;
  type: PlantType;
  position: Position;
  health: number;
  maxHealth: number;
  lastShot?: number;
  sunProductionTimer?: number;
}

export interface Zombie {
  id: number;
  type: 'normal' | 'conehead';
  row: number;
  x: number;
  health: number;
  maxHealth: number;
  speed: number;
  isEating: boolean;
  eatingTarget?: Plant;
}

export interface Pea {
  id: number;
  row: number;
  x: number;
  damage: number;
}

export interface SunDrop {
  id: number;
  x: number;
  y: number;
  value: number;
  createdAt: number;
  expiresAt: number;
}

export const GRID_ROWS = 5;
export const GRID_COLS = 9;
export const CELL_WIDTH = 80;
export const CELL_HEIGHT = 100;

export class GameEngine {
  private gameState: GameState = {
    sun: 50,
    selectedPlant: null,
    gameActive: false,
    gameOver: false,
    zombiesEaten: 0,
    level: 1
  };

  private plants: Map<string, Plant> = new Map();
  private zombies: Zombie[] = [];
  private peas: Pea[] = [];
  private sunDrops: SunDrop[] = [];
  
  private lastUpdate: number = 0;
  private zombieSpawnTimer: number = 0;
  private sunSpawnTimer: number = 0;
  private nextId: number = 1;

  private readonly ZOMBIE_SPAWN_INTERVAL = 5000;
  private readonly SUN_SPAWN_INTERVAL = 8000;
  private readonly PEA_SHOOT_INTERVAL = 1400;
  private readonly SUN_PRODUCTION_INTERVAL = 24000;
  private readonly NATURAL_SUN_VALUE = 25;
  private readonly SUNFLOWER_SUN_VALUE = 25;

  constructor() {}

  start() {
    this.gameState.gameActive = true;
    this.gameState.gameOver = false;
    this.gameState.sun = 50;
    this.plants.clear();
    this.zombies = [];
    this.peas = [];
    this.sunDrops = [];
    this.lastUpdate = performance.now();
  }

  stop() {
    this.gameState.gameActive = false;
  }

  update(currentTime: number) {
    if (!this.gameState.gameActive || this.gameState.gameOver) return;

    const deltaTime = currentTime - this.lastUpdate;
    this.lastUpdate = currentTime;

    this.zombieSpawnTimer += deltaTime;
    if (this.zombieSpawnTimer >= this.ZOMBIE_SPAWN_INTERVAL) {
      this.spawnZombie();
      this.zombieSpawnTimer = 0;
    }

    this.sunSpawnTimer += deltaTime;
    if (this.sunSpawnTimer >= this.SUN_SPAWN_INTERVAL) {
      this.spawnNaturalSun();
      this.sunSpawnTimer = 0;
    }

    this.updatePlants(currentTime, deltaTime);
    this.updateZombies(deltaTime);
    this.updatePeas(deltaTime);
    this.updateSunDrops(currentTime);
    this.checkGameOver();
  }

  private spawnZombie() {
    const row = Math.floor(Math.random() * GRID_ROWS);
    const isConehead = Math.random() < 0.3;
    
    this.zombies.push({
      id: this.nextId++,
      type: isConehead ? 'conehead' : 'normal',
      row,
      x: 8,
      health: isConehead ? 560 : 200,
      maxHealth: isConehead ? 560 : 200,
      speed: 0.0005 + (this.gameState.level * 0.0001),
      isEating: false
    });
  }

  private spawnNaturalSun() {
    const x = Math.random() * (GRID_COLS * CELL_WIDTH);
    const y = Math.random() * (GRID_ROWS * CELL_HEIGHT * 0.6) + (GRID_ROWS * CELL_HEIGHT * 0.2);
    
    this.sunDrops.push({
      id: this.nextId++,
      x,
      y,
      value: this.NATURAL_SUN_VALUE,
      createdAt: performance.now(),
      expiresAt: performance.now() + 8000
    });
  }

  private updatePlants(currentTime: number, deltaTime: number) {
    for (const [_key, plant] of this.plants) {
      if (plant.type === 'sunflower') {
        plant.sunProductionTimer = (plant.sunProductionTimer || 0) + deltaTime;
        if (plant.sunProductionTimer >= this.SUN_PRODUCTION_INTERVAL) {
          this.spawnSunflowerSun(plant);
          plant.sunProductionTimer = 0;
        }
      }

      if (plant.type === 'peashooter') {
        plant.lastShot = plant.lastShot || 0;
        if (currentTime - plant.lastShot >= this.PEA_SHOOT_INTERVAL) {
          if (this.hasZombieInRow(plant.position.row)) {
            this.shootPea(plant.position.row, plant.position.col);
            plant.lastShot = currentTime;
          }
        }
      }
    }
  }

  private hasZombieInRow(row: number): boolean {
    return this.zombies.some(z => z.row === row);
  }

  private shootPea(row: number, col: number) {
    this.peas.push({
      id: this.nextId++,
      row,
      x: col + 1,
      damage: 20
    });
  }

  private spawnSunflowerSun(plant: Plant) {
    const x = plant.position.col * CELL_WIDTH + CELL_WIDTH / 2;
    const y = plant.position.row * CELL_HEIGHT + CELL_HEIGHT / 2;
    
    this.sunDrops.push({
      id: this.nextId++,
      x,
      y,
      value: this.SUNFLOWER_SUN_VALUE,
      createdAt: performance.now(),
      expiresAt: performance.now() + 8000
    });
  }

  private updateZombies(deltaTime: number) {
    for (const zombie of this.zombies) {
      if (zombie.isEating) {
        if (zombie.eatingTarget) {
          zombie.eatingTarget.health -= 0.5;
          if (zombie.eatingTarget.health <= 0) {
            const key = `${zombie.eatingTarget.position.row}-${zombie.eatingTarget.position.col}`;
            this.plants.delete(key);
            zombie.eatingTarget = undefined;
            zombie.isEating = false;
          }
        }
      } else {
        zombie.x -= zombie.speed * deltaTime;
        
        const col = Math.floor(zombie.x);
        if (col >= 0 && col < GRID_COLS) {
          const plantKey = `${zombie.row}-${col}`;
          const plant = this.plants.get(plantKey);
          if (plant) {
            zombie.isEating = true;
            zombie.eatingTarget = plant;
          }
        }
      }
    }
  }

  private updatePeas(deltaTime: number) {
    for (let i = this.peas.length - 1; i >= 0; i--) {
      const pea = this.peas[i];
      pea.x += 0.008 * deltaTime;

      for (const zombie of this.zombies) {
        if (zombie.row === pea.row && Math.abs(zombie.x - pea.x) < 0.5) {
          zombie.health -= pea.damage;
          this.peas.splice(i, 1);
          
          if (zombie.health <= 0) {
            this.removeZombie(zombie.id);
            this.gameState.zombiesEaten++;
          }
          break;
        }
      }

      if (pea.x > GRID_COLS) {
        this.peas.splice(i, 1);
      }
    }
  }

  private updateSunDrops(currentTime: number) {
    for (let i = this.sunDrops.length - 1; i >= 0; i--) {
      if (currentTime > this.sunDrops[i].expiresAt) {
        this.sunDrops.splice(i, 1);
      }
    }
  }

  private removeZombie(id: number) {
    const index = this.zombies.findIndex(z => z.id === id);
    if (index !== -1) {
      this.zombies.splice(index, 1);
    }
  }

  private checkGameOver() {
    for (const zombie of this.zombies) {
      if (zombie.x <= 0) {
        this.gameState.gameOver = true;
        this.gameState.gameActive = false;
        break;
      }
    }
  }

  selectPlant(type: PlantType | null) {
    this.gameState.selectedPlant = type;
  }

  getSelectedPlant(): PlantType | null {
    return this.gameState.selectedPlant;
  }

  tryPlantAt(row: number, col: number): boolean {
    if (!this.gameState.selectedPlant) return false;
    
    const key = `${row}-${col}`;
    if (this.plants.has(key)) return false;
    
    const cost = this.getPlantCost(this.gameState.selectedPlant);
    if (this.gameState.sun < cost) return false;

    this.plants.set(key, {
      id: this.nextId++,
      type: this.gameState.selectedPlant,
      position: { row, col },
      health: this.getPlantHealth(this.gameState.selectedPlant),
      maxHealth: this.getPlantHealth(this.gameState.selectedPlant)
    });

    this.gameState.sun -= cost;
    return true;
  }

  collectSun(id: number): boolean {
    const index = this.sunDrops.findIndex(s => s.id === id);
    if (index === -1) return false;
    
    const sun = this.sunDrops[index];
    this.gameState.sun += sun.value;
    this.sunDrops.splice(index, 1);
    return true;
  }

  private getPlantCost(type: PlantType): number {
    switch (type) {
      case 'peashooter': return 100;
      case 'sunflower': return 50;
      case 'wall-nut': return 50;
      default: return 0;
    }
  }

  private getPlantHealth(type: PlantType): number {
    switch (type) {
      case 'peashooter': return 100;
      case 'sunflower': return 100;
      case 'wall-nut': return 400;
      default: return 100;
    }
  }

  getGameState(): GameState {
    return { ...this.gameState };
  }

  getPlants(): Plant[] {
    return Array.from(this.plants.values());
  }

  getZombies(): Zombie[] {
    return [...this.zombies];
  }

  getPeas(): Pea[] {
    return [...this.peas];
  }

  getSunDrops(): SunDrop[] {
    return [...this.sunDrops];
  }

  getLevel(): number {
    return this.gameState.level;
  }

  getParallaxOffset(headPose: HeadPose): { x: number; y: number } {
    return {
      x: (headPose.x - 0.5) * 20,
      y: (headPose.y - 0.5) * 20
    };
  }
}
