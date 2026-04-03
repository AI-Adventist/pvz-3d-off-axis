// Step 21: Plant 3D Design Specifications
// 植物 3D 设计方案文档

/**
 * PVZ 植物 3D 建模规范
 * 
 * 设计原则:
 * 1. 使用基本几何体组合（Box, Cylinder, Sphere）
 * 2. 保持低多边形数量（性能优先）
 * 3. 颜色鲜明易识别
 * 4. 支持缩放动画（血量可视化）
 * 
 * 坐标系:
 * - X 轴：从左到右（列方向）
 * - Y 轴：从下到上（行方向）
 * - Z 轴：深度（垂直于屏幕）
 */

export interface Plant3DDesign {
  type: string;
  geometry: {
    type: 'box' | 'cylinder' | 'sphere' | 'compound';
    dimensions: { width?: number; height?: number; depth?: number; radiusTop?: number; radiusBottom?: number; segments?: number };
    parts: PlantPart[];
  };
  materials: {
    baseColor: number;
    emissive?: number;
    transparent?: boolean;
    opacity?: number;
  };
  animations: {
    idle?: string;
    attack?: string;
    hit?: string;
    death?: string;
  };
  dimensions: {
    width: number;
    height: number;
    depth: number;
  };
}

export interface PlantPart {
  name: string;
  geometry: string;
  position: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  scale?: { x: number; y: number; z: number };
  material: string;
}

// 豌豆射手设计方案
export const PEASHOOTER_DESIGN: Plant3DDesign = {
  type: 'peashooter',
  geometry: {
    type: 'compound',
    dimensions: { segments: 8 },
    parts: [
      { name: 'body', geometry: 'cylinder', position: { x: 0, y: 0, z: 0 }, material: 'green' },
      { name: 'head', geometry: 'sphere', position: { x: 0, y: 0.4, z: 0 }, material: 'green' },
      { name: 'mouth', geometry: 'cylinder', position: { x: 0, y: 0.5, z: 0.3 }, material: 'darkGreen' }
    ]
  },
  materials: {
    baseColor: 0x00ff00,
    emissive: 0x003300
  },
  animations: {
    idle: 'slight_bob',
    attack: 'shoot_forward',
    hit: 'flash_white',
    death: 'shrink_fade'
  },
  dimensions: {
    width: 0.6,
    height: 0.8,
    depth: 0.6
  }
};

// 向日葵设计方案
export const SUNFLOWER_DESIGN: Plant3DDesign = {
  type: 'sunflower',
  geometry: {
    type: 'compound',
    dimensions: { segments: 8 },
    parts: [
      { name: 'stem', geometry: 'cylinder', position: { x: 0, y: -0.2, z: 0 }, material: 'green' },
      { name: 'face', geometry: 'cylinder', position: { x: 0, y: 0.3, z: 0 }, material: 'yellow' },
      { name: 'petals', geometry: 'torus', position: { x: 0, y: 0.3, z: 0 }, material: 'orange' }
    ]
  },
  materials: {
    baseColor: 0xffff00,
    emissive: 0x333300
  },
  animations: {
    idle: 'sway_side_to_side',
    produce: 'glow_bright',
    hit: 'shake',
    death: 'wilt_drop'
  },
  dimensions: {
    width: 0.7,
    height: 0.9,
    depth: 0.7
  }
};

// 坚果墙设计方案
export const WALLNUT_DESIGN: Plant3DDesign = {
  type: 'wall-nut',
  geometry: {
    type: 'compound',
    dimensions: { segments: 8 },
    parts: [
      { name: 'body', geometry: 'sphere', position: { x: 0, y: 0, z: 0 }, material: 'brown' },
      { name: 'eyes', geometry: 'sphere', position: { x: 0, y: 0.1, z: 0.3 }, material: 'white' }
    ]
  },
  materials: {
    baseColor: 0x8b4513,
    emissive: 0x221100
  },
  animations: {
    idle: 'breathing_scale',
    hit: 'crack_appear',
    death: 'crumble_pieces'
  },
  dimensions: {
    width: 0.7,
    height: 0.8,
    depth: 0.6
  }
};

export const PLANT_DESIGNS: Record<string, Plant3DDesign> = {
  'peashooter': PEASHOOTER_DESIGN,
  'sunflower': SUNFLOWER_DESIGN,
  'wall-nut': WALLNUT_DESIGN
};

export default PLANT_DESIGNS;
