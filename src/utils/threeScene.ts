import { Scene, PerspectiveCamera, WebGLRenderer, Color, Object3D, LineBasicMaterial, LineSegments, BufferGeometry, Float32BufferAttribute, EdgesGeometry, PlaneGeometry, AxesHelper, Mesh, SphereGeometry, MeshBasicMaterial, MeshStandardMaterial, AmbientLight, DirectionalLight, Material } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { HeadPose } from './headPose';
import { OffAxisCamera } from './offAxisCamera';
import { calibrationManager, CalibrationData } from './calibration';

export interface ThreeSceneOptions {
  container: HTMLElement;
  width?: number;
  height?: number;
}

// Performance constants - Round 5 optimization
const TARGET_FPS = 15; // Limit frame rate for performance
const FRAME_INTERVAL = 1000 / TARGET_FPS;

export class ThreeSceneManager {
  private scene: Scene;
  private camera: PerspectiveCamera;
  private renderer: WebGLRenderer;
  private offAxisCamera: OffAxisCamera;
  private model: Object3D | null = null;
  private animationFrameId: number | null = null;
  private isRunning = false;
  private currentHeadPose: HeadPose = { x: 0.5, y: 0.5, z: 1 };
  private debugMode: boolean = false;
  private debugHelpers: Object3D[] = [];
  private roomObjects: Object3D[] = [];
  
  // Performance tracking
  private lastFrameTime: number = 0;
  private frameCount: number = 0;
  private currentFps: number = 0;
  
  // Cached materials for wireframe room (Round 5 optimization)
  private cachedWallMaterial: LineBasicMaterial | null = null;
  private cachedScreenFrameMaterial: LineBasicMaterial | null = null;

  constructor(options: ThreeSceneOptions) {
    const width = options.width || options.container.clientWidth;
    const height = options.height || options.container.clientHeight;

    this.scene = new Scene();
    this.scene.background = new Color(0x1a1a1a);

    this.camera = new PerspectiveCamera(75, width / height, 0.1, 1000);
    this.camera.position.z = 5;

    const calibration = calibrationManager.getCalibration();
    calibration.pixelWidth = width;
    calibration.pixelHeight = height;
    calibrationManager.updatePixelDimensions(width, height);

    this.offAxisCamera = new OffAxisCamera(this.camera, calibration);

    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance' // Round 5: Request high-performance GPU
    });
    this.renderer.setSize(width, height);
    const MAX_PIXEL_RATIO = 1.5; // Performance optimization
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    
    // Round 5: Disable unnecessary features
    this.renderer.shadowMap.enabled = false;
    
    options.container.appendChild(this.renderer.domElement);

    // Initialize cached materials before creating wireframe room
    this.initCachedMaterials();
    
    this.loadShoeModel();
    this.createWireframeRoom();
    this.createDebugHelpers();
  }

  // Round 5: Initialize cached materials to avoid recreating them
  private initCachedMaterials(): void {
    this.cachedWallMaterial = new LineBasicMaterial({
      color: 0xff8c00,
      transparent: true,
      opacity: 0.8,
      depthTest: true,
      depthWrite: true,
      linewidth: 8
    });
    
    this.cachedScreenFrameMaterial = new LineBasicMaterial({
      color: 0xff0000,
      linewidth: 4,
      depthTest: true,
      depthWrite: true
    });
  }

  private loadShoeModel(): void {
    const ambientLight = new AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    const directionalLight1 = new DirectionalLight(0xffffff, 0.8);
    directionalLight1.position.set(1, 1, 1);
    this.scene.add(directionalLight1);

    const directionalLight2 = new DirectionalLight(0xffffff, 0.5);
    directionalLight2.position.set(-1, -1, 0.5);
    this.scene.add(directionalLight2);

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    dracoLoader.setDecoderConfig({ type: 'js' });

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      '/models/shoe.glb',
      (gltf) => {
        this.model = gltf.scene;
        this.model.position.set(0, -0.09, -0.03);
        this.model.rotation.set(0, -0.628, 0);
        this.model.scale.set(0.071, 0.071, 0.071);
        
        // Round 5: Optimize model materials
        this.optimizeModelMaterials(this.model);
        
        this.scene.add(this.model);
      },
      undefined,
      (error) => {
        console.error('Error loading shoe model:', error);
      }
    );
  }

  // Round 5: Optimize model materials for better performance
  private optimizeModelMaterials(model: Object3D): void {
    model.traverse((child) => {
      if (child instanceof Mesh) {
        const material = child.material;
        if (material instanceof MeshStandardMaterial) {
          // Disable expensive material features
          material.envMapIntensity = 0;
          material.transmission = 0;
          material.clearcoat = 0;
          material.clearcoatRoughness = 0;
          material.ior = 1;
          material.sheen = 0;
          material.sheenRoughness = 0;
          material.sheenColor.setHex(0);
        }
      }
    });
  }

  private createWireframeRoom(): void {
    this.removeWireframeRoom();

    const screenDims = this.offAxisCamera.getScreenDimensions();
    const roomWidth = screenDims.width;
    const roomHeight = screenDims.height;
    const roomDepth = 0.35;
    const gridDivisions = 8;

    // Round 5: Use cached material instead of creating new one each time
    const wallMaterial = this.cachedWallMaterial!;

    // Round 5: Create reusable grid geometry template
    const createGridWall = (width: number, height: number): LineSegments => {
      const geometry = new BufferGeometry();
      const vertices: number[] = [];

      for (let i = 0; i <= gridDivisions; i++) {
        const t = i / gridDivisions;
        vertices.push(-width / 2 + t * width, -height / 2, 0);
        vertices.push(-width / 2 + t * width, height / 2, 0);
      }

      for (let i = 0; i <= gridDivisions; i++) {
        const t = i / gridDivisions;
        vertices.push(-width / 2, -height / 2 + t * height, 0);
        vertices.push(width / 2, -height / 2 + t * height, 0);
      }

      geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
      return new LineSegments(geometry, wallMaterial);
    };

    const backWall = createGridWall(roomWidth, roomHeight);
    backWall.position.z = -roomDepth;
    this.scene.add(backWall);
    this.roomObjects.push(backWall);

    const leftWall = createGridWall(roomDepth, roomHeight);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.x = -roomWidth / 2;
    leftWall.position.z = -roomDepth / 2;
    this.scene.add(leftWall);
    this.roomObjects.push(leftWall);

    const rightWall = createGridWall(roomDepth, roomHeight);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.x = roomWidth / 2;
    rightWall.position.z = -roomDepth / 2;
    this.scene.add(rightWall);
    this.roomObjects.push(rightWall);

    const floor = createGridWall(roomWidth, roomDepth);
    floor.rotation.x = Math.PI / 2;
    floor.position.y = -roomHeight / 2;
    floor.position.z = -roomDepth / 2;
    this.scene.add(floor);
    this.roomObjects.push(floor);

    const ceiling = createGridWall(roomWidth, roomDepth);
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = roomHeight / 2;
    ceiling.position.z = -roomDepth / 2;
    this.scene.add(ceiling);
    this.roomObjects.push(ceiling);

    // Round 5: Use cached screen frame material
    const screenFrame = new LineSegments(
      new EdgesGeometry(new PlaneGeometry(roomWidth, roomHeight)),
      this.cachedScreenFrameMaterial!
    );
    screenFrame.position.z = 0.001;
    this.scene.add(screenFrame);
    this.roomObjects.push(screenFrame);
  }

  private removeWireframeRoom(): void {
    this.roomObjects.forEach(obj => {
      this.scene.remove(obj);
      if (obj instanceof LineSegments) {
        obj.geometry.dispose();
        // Round 5: Don't dispose cached materials - they're reused
      }
    });
    this.roomObjects = [];
  }

  private createDebugHelpers(): void {
    const axesHelper = new AxesHelper(0.1);
    axesHelper.visible = false;
    this.debugHelpers.push(axesHelper);
    this.scene.add(axesHelper);

    const headPositionMarker = new Mesh(
      new SphereGeometry(0.02, 8, 8),
      new MeshBasicMaterial({ color: 0xff00ff })
    );
    headPositionMarker.visible = false;
    this.debugHelpers.push(headPositionMarker);
    this.scene.add(headPositionMarker);
  }

  updateHeadPose(headPose: HeadPose): void {
    this.currentHeadPose = headPose;
  }

  setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
    this.debugHelpers.forEach(helper => {
      helper.visible = enabled;
    });
  }

  updateCalibration(calibration: CalibrationData): void {
    this.offAxisCamera.updateCalibration(calibration);
    this.createWireframeRoom();
  }

  updateModelPosition(x: number, y: number, z: number): void {
    if (this.model) {
      this.model.position.set(x, y, z);
    }
  }

  updateModelScale(scale: number): void {
    if (this.model) {
      this.model.scale.set(scale, scale, scale);
    }
  }

  getModelPosition(): { x: number; y: number; z: number } {
    if (this.model) {
      return {
        x: this.model.position.x,
        y: this.model.position.y,
        z: this.model.position.z
      };
    }
    return { x: 0, y: -0.09, z: -0.03 };
  }

  getModelScale(): number {
    if (this.model) {
      return this.model.scale.x;
    }
    return 0.071;
  }

  updateModelRotation(x: number, y: number, z: number): void {
    if (this.model) {
      this.model.rotation.set(x, y, z);
    }
  }

  getModelRotation(): { x: number; y: number; z: number } {
    if (this.model) {
      return {
        x: this.model.rotation.x,
        y: this.model.rotation.y,
        z: this.model.rotation.z
      };
    }
    return { x: 0, y: -0.628, z: 0 };
  }

  // Round 5: Get current FPS for monitoring
  getCurrentFps(): number {
    return this.currentFps;
  }

  // Round 5: Optimized animate loop with frame limiting
  private animate = (): void => {
    if (!this.isRunning) return;

    const now = performance.now();
    const elapsed = now - this.lastFrameTime;

    // Frame rate limiting - only render at target FPS
    if (elapsed >= FRAME_INTERVAL) {
      this.lastFrameTime = now - (elapsed % FRAME_INTERVAL);
      
      // Calculate actual FPS
      this.frameCount++;
      if (this.frameCount >= 10) {
        this.currentFps = Math.round(1000 / elapsed);
        this.frameCount = 0;
      }

      this.offAxisCamera.updateFromHeadPose(this.currentHeadPose);

      if (this.debugMode && this.debugHelpers.length > 1) {
        const worldPos = this.offAxisCamera.headPoseToWorldPosition(this.currentHeadPose);
        this.debugHelpers[1].position.set(worldPos.x, worldPos.y, worldPos.z);
      }

      this.renderer.render(this.scene, this.camera);
    }

    this.animationFrameId = requestAnimationFrame(this.animate);
  };

  start(): void {
    if (!this.isRunning) {
      this.isRunning = true;
      this.lastFrameTime = performance.now();
      this.animate();
    }
  }

  stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  dispose(): void {
    this.stop();

    if (this.model) {
      this.model.traverse((child) => {
        if (child instanceof Mesh) {
          child.geometry.dispose();
          if (child.material instanceof Material) {
            child.material.dispose();
          }
        }
      });
    }

    // Round 5: Dispose cached materials
    if (this.cachedWallMaterial) {
      this.cachedWallMaterial.dispose();
      this.cachedWallMaterial = null;
    }
    if (this.cachedScreenFrameMaterial) {
      this.cachedScreenFrameMaterial.dispose();
      this.cachedScreenFrameMaterial = null;
    }

    this.renderer.dispose();

    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}