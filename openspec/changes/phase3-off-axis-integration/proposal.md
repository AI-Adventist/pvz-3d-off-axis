# Change: Phase 3 - Off-Axis Projection Integration (Steps 41-60)

## Why
将 off-axis 视差效果深度集成到 PVZ 3D 游戏中，实现真正的 3D 立体视觉体验。

## What Changes
- 集成 OffAxisCamera 到 PVZ 游戏场景
- 传递 headPose 数据到 Three.js 摄像机
- 应用 off-axis 投影矩阵计算
- 调整深度层次实现视差效果
- 校准和测试视差强度

## Impact
- Affected specs: pvz-game, three-view
- Affected code: ThreeViewPVZ.tsx, OffAxisCamera.ts, PVZGameView.tsx
- 用户体验：头部移动时游戏场景产生 3D 视差效果

## 阶段目标 (步 41-60)
- 步 41-45: OffAxisCamera 集成
- 步 46-50: headPose 数据传递
- 步 51-55: 深度层次调整
- 步 56-60: 视差效果校准和测试