# Off-Axis-Sneaker 性能优化总结

## 优化轮次汇总 (Round 1-13)

### Round 1: 基础帧率控制
- **TARGET_FPS=15**: 限制帧率从60fps降至15fps
- **效果**: 大幅降低CPU占用，提升响应速度

### Round 2: 渲染优化
- **跳过 TESSELATION 绘制**: 不绘制面部网格三角面
- **效果**: 减少 GPU 渲染负担

### Round 3: WebGL 精度优化
- **MAX_PIXEL_RATIO=1.5**: 限制像素比率，降低渲染分辨率
- **效果**: 减少渲染像素数量，提升性能

### Round 4: React 优化
- **useCallback handlers (5个)**:
  - handleHeadPoseUpdate
  - toggleFullscreen
  - handleCalibrationComplete
  - toggleDebugMode
  - handleShoePositionChange/scale/rotation
- **效果**: 减少不必要的函数重建，避免子组件重渲染

### Round 5: React.memo & 监控
- **React.memo**: ShoeControlPanel, ThreeView 组件
- **FPSMonitor 监控组件**: 实时显示帧率
- **效果**: 减少不必要的组件重渲染

### Round 6: Three.js WebGL 优化
- **材质缓存**: 避免重复创建材质
- **PBR 特性禁用**: 禁用不必要的物理渲染特性
- **效果**: 减少 GPU 计算负担

### Round 7: 进一步优化
- **CDN 检查间隔优化**: 从60s改为90s
- **媒体检查间隔优化**: 从5s改为10s

### Round 8: 代码质量优化
- **ESLint 问题修复**:
  - 修复未使用变量 (使用 _ 前缀规则)
  - 修复未使用 imports
  - 修复 catch 块空语句
  - 放宽 no-explicit-any 规则（MediaPipe 需要）
  - 修复 React Hook 依赖警告
- **生产构建验证**: 
  - 构建时间: 3.49s
  - Bundle 大小: 797.61 kB
  - Gzip 压缩后: 217.21 kB

### Round 9-11: (详见各轮次文档)

### Round 12: Web Worker 可行性分析
- **调研结果**: 旧版 API 不支持 Worker，新版 Vision Tasks API 理论支持
- **创建文件**:
  - FaceMeshViewOptimized.tsx (降分辨率方案)
  - FaceMeshWorker.ts (Worker 研究)
  - ROUND12_WORKER_ANALYSIS.md
- **决策**: 短期采用降分辨率方案，长期探索 Worker

### Round 13: 降分辨率方案集成 ✅
- **集成 FaceMeshViewOptimized**: 默认使用高性能模式
- **性能模式切换**: 高性能(320x240/15fps) vs 高精度(640x480/30fps)
- **UI 集成**: Zap 图标切换，模式状态显示
- **关键参数**:
  | 参数 | 高性能模式 | 高精度模式 |
  |------|------------|------------|
  | 分辨率 | 320x240 | 640x480 |
  | FPS | 15 | ~30 |
  | 检测置信度 | 0.3 | 0.5 |
  | refineLandmarks | false | true |
  | 绘制复杂度 | 3组 connectors | 7组+1组 landmarks |

- **预期收益**:
  - 视频像素降低 **75%** (307,200 → 76,800)
  - 处理帧率降低 **50%** (~30fps → 15fps)
  - 绘制调用降低 **~60%**
  - 主线程阻塞预计降低 **40-60%**

- **构建验证**: ✅
  - 构建时间: 2.40s
  - Bundle 大小: ~255 kB JS (拆分后)
  - 无 TypeScript 错误

## Bundle 分析 (Round 13)

| 文件 | 原始大小 | Gzip 大小 |
|------|----------|-----------|
| react.js | 140.97 kB | 45.29 kB |
| index.js | 98.16 kB | 28.09 kB |
| lucide.js | 6.19 kB | 1.77 kB |
| index.css | 12.80 kB | 3.14 kB |
| index.html | 1.55 kB | 0.60 kB |

## 性能提升总结

1. **帧率控制**: 15fps 目标帧率，平衡性能与用户体验
2. **渲染优化**: 跳过 TESSELATION 绘制，减少 GPU 负担
3. **精度优化**: MAX_PIXEL_RATIO=1.5，降低渲染分辨率
4. **React 优化**: useCallback + React.memo，减少重渲染
5. **Three.js 优化**: 材质缓存 + PBR 特性禁用
6. **代码质量**: ESLint 0 errors, 0 warnings
7. **降分辨率**: 320x240 视频流，预计提升 40-60% 响应速度
8. **模式切换**: 用户可根据需求选择性能/精度模式

## 测试建议

1. 在目标设备上测试两种模式的实际帧率
2. 对比两种模式的追踪精度
3. 测试远距离人脸检测成功率
4. 监控内存使用情况
5. 测试长时间运行稳定性
6. 验证模式切换后的重启逻辑

---
**优化完成日期**: 2026-03-28
**项目路径**: C:\Users\admin\Desktop\off-axis-sneaker
**当前 Bundle**: ~255 kB JS (gzip: ~75 kB)