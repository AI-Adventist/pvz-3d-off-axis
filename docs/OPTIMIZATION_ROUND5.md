# Round 5 Performance Optimization Report

## Date: 2026-03-28

## Summary of Optimizations

### 1. Three.js Rendering Optimization (threeScene.ts)

#### Frame Rate Limiting
- Added `TARGET_FPS = 15` constant (matching previous rounds)
- Implemented frame interval calculation `FRAME_INTERVAL = 1000 / TARGET_FPS`
- Modified animate loop to only render when elapsed time >= FRAME_INTERVAL
- This reduces CPU/GPU load while maintaining acceptable visual quality

#### WebGL Renderer Optimization
- Added `powerPreference: 'high-performance'` to request high-performance GPU
- Disabled shadow maps (`renderer.shadowMap.enabled = false`)
- These reduce GPU overhead

#### Material Caching (Wireframe Room)
- Created `cachedWallMaterial` for wireframe room walls
- Created `cachedScreenFrameMaterial` for screen frame
- Materials are initialized once in `initCachedMaterials()` and reused
- Prevents material recreation on calibration updates

#### Model Material Optimization
- Added `optimizeModelMaterials()` method to disable expensive material features:
  - envMapIntensity = 0
  - transmission = 0
  - clearcoat = 0
  - sheen = 0
  - These features are computationally expensive and unnecessary for this project

#### FPS Tracking
- Added `getCurrentFps()` method for external monitoring
- Tracks frame count and calculates actual FPS every 10 frames

### 2. React.memo Optimization

#### ShoeControlPanel.tsx
- Wrapped component with `React.memo()` to prevent unnecessary re-renders
- Added displayName for debugging

#### ThreeView.tsx
- Combined `memo` with `forwardRef` using: `memo(forwardRef<...>(...))`
- Added `getCurrentFps()` to ThreeViewHandle interface
- Added displayName for debugging

### 3. FPS Monitoring Component

#### New FPSMonitor.tsx
- Simple, lightweight FPS display component
- Shows current FPS and 10-frame average
- Toggled via debug mode button
- Uses requestAnimationFrame for accurate measurement
- Minimal UI footprint (small text overlay)

### 4. App.tsx Updates

- Added FPSMonitor import and component
- Added `showFpsMonitor` state tied to debug mode
- FPS monitor appears when debug mode is enabled

## Build Status
- Build successful (3.60s)
- No TypeScript errors
- Bundle size: 781.88 kB (gzipped: 212.68 kB)

## Previous Round Optimizations (Context)
- Round 1-2: TARGET_FPS=15, skip TESSELATION, MAX_PIXEL_RATIO=1.5
- Round 4: React useCallback optimization (5 handler functions)

## Expected Performance Improvements
1. Reduced frame rate overhead (15 FPS target)
2. Material reuse reduces garbage collection
3. React.memo prevents unnecessary component re-renders
4. Disabled expensive material features reduce GPU load
5. FPS monitoring helps identify performance issues

## Testing Notes
- Enable debug mode (Bug button) to see FPS counter
- FPS should hover around 15 when head tracking is active
- UI interactions should feel smoother due to memo optimization