import { PerspectiveCamera } from 'three';
import { HeadPose } from './headPose';
import { CalibrationData } from './calibration';

export interface HeadPositionWorld {
  x: number;
  y: number;
  z: number;
}

export class OffAxisCamera {
  private camera: PerspectiveCamera;
  private calibration: CalibrationData;
  private screenWidthWorld: number;
  private screenHeightWorld: number;
  private nearPlane: number = 0.05;
  private farPlane: number = 1000;
  private parallaxStrength: number = 1.0;
  private cameraBounds = {
    minX: -2,
    maxX: 2,
    minY: -1.5,
    maxY: 1.5,
    minZ: 0.3,
    maxZ: 1.5
  };

  constructor(camera: PerspectiveCamera, calibration: CalibrationData) {
    this.camera = camera;
    this.calibration = calibration;

    const worldScale = 0.01;
    this.screenWidthWorld = calibration.screenWidthCm * worldScale;
    this.screenHeightWorld = calibration.screenHeightCm * worldScale;
  }

  setParallaxStrength(strength: number): void {
    this.parallaxStrength = Math.max(0.1, Math.min(3.0, strength));
  }

  setCameraBounds(bounds: Partial<typeof this.cameraBounds>): void {
    this.cameraBounds = { ...this.cameraBounds, ...bounds };
  }

  updateCalibration(calibration: CalibrationData): void {
    this.calibration = calibration;
    const worldScale = 0.01;
    this.screenWidthWorld = calibration.screenWidthCm * worldScale;
    this.screenHeightWorld = calibration.screenHeightCm * worldScale;
  }

  headPoseToWorldPosition(headPose: HeadPose): HeadPositionWorld {
    const worldScale = 0.01;
    const movementScale = 1.5 * this.parallaxStrength;

    const normalizedX = headPose.x;
    const normalizedY = headPose.y;

    let headXWorld = -(normalizedX - 0.5) * this.screenWidthWorld * movementScale;
    let headYWorld = -(normalizedY - 0.5) * this.screenHeightWorld * movementScale;

    const baseDistance = this.calibration.viewingDistanceCm * worldScale;
    const depthScale = 1.0 / headPose.z;
    let headZWorld = baseDistance * depthScale;

    // Apply camera bounds (Step 58.1)
    headXWorld = Math.max(this.cameraBounds.minX, Math.min(this.cameraBounds.maxX, headXWorld));
    headYWorld = Math.max(this.cameraBounds.minY, Math.min(this.cameraBounds.maxY, headYWorld));
    headZWorld = Math.max(this.cameraBounds.minZ, Math.min(this.cameraBounds.maxZ, headZWorld));

    return {
      x: headXWorld,
      y: headYWorld,
      z: headZWorld,
    };
  }

  updateProjectionMatrix(headPosition: HeadPositionWorld): void {
    const near = this.nearPlane;
    const far = this.farPlane;

    const screenLeft = -this.screenWidthWorld / 2;
    const screenRight = this.screenWidthWorld / 2;
    const screenBottom = -this.screenHeightWorld / 2;
    const screenTop = this.screenHeightWorld / 2;

    const eyeX = headPosition.x;
    const eyeY = headPosition.y;
    const eyeZ = headPosition.z;

    const screenZ = 0;

    const viewerToScreenDistance = eyeZ - screenZ;

    if (viewerToScreenDistance <= 0) {
      return;
    }

    const n_over_d = near / viewerToScreenDistance;

    const left = (screenLeft - eyeX) * n_over_d;
    const right = (screenRight - eyeX) * n_over_d;
    const bottom = (screenBottom - eyeY) * n_over_d;
    const top = (screenTop - eyeY) * n_over_d;

    this.camera.projectionMatrix.makePerspective(left, right, top, bottom, near, far);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }

  setCameraPosition(headPosition: HeadPositionWorld): void {
    this.camera.position.set(headPosition.x, headPosition.y, headPosition.z);
    this.camera.lookAt(headPosition.x, headPosition.y, 0);
  }

  updateFromHeadPose(headPose: HeadPose): void {
    const worldPos = this.headPoseToWorldPosition(headPose);
    this.setCameraPosition(worldPos);
    this.updateProjectionMatrix(worldPos);
  }

  getScreenDimensions(): { width: number; height: number } {
    return {
      width: this.screenWidthWorld,
      height: this.screenHeightWorld,
    };
  }
}