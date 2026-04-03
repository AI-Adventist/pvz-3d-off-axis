# Round 12: Web Worker 可行性分析报告

## 1. 任务概述

探索将 MediaPipe Face Mesh 处理移至 Web Worker，以降低主线程阻塞。

## 2. 技术调研结果

### 旧版 API (@mediapipe/face_mesh 0.4.x)

**结论：不支持 Worker 环境**

技术障碍：
- 依赖 DOM 元素（video, canvas）获取输入
- 内部使用 WebGL 上下文进行处理
- 全局绘制函数（drawConnectors, drawLandmarks）需要 Canvas API
- WASM 模块加载依赖 DOM（locateFile 回调使用 document.createElement）
- Camera 类依赖 HTMLVideoElement

### 新版 Vision Tasks API (@mediapipe/tasks-vision 0.10.x)

**结论：理论上支持 Worker 环境**

技术优势：
- FaceLandmarker 可独立于 DOM 初始化
- 支持 ImageBitmap 作为输入（零拷贝传输）
- 不强制依赖 Canvas 进行检测
- WASM 加载使用 fetch API（Worker 中可用）

实际挑战：
- 需要完全重构现有代码（从旧版 API 迁移）
- Worker 中 WASM 加载路径需要特殊配置
- 绘制仍需在主线程完成（需要传输 landmarks 数据）
- Vite 打包 Worker 需要特殊配置
- 需要处理 Worker 的生命周期管理

## 3. 实施方案分析

### 方案 A：Vision Tasks API + Worker

**技术可行性：可行但复杂度高**

需要的工作：
1. 完全重构 FaceMeshView 组件
2. 创建 FaceMeshWorker.ts（使用 Vision Tasks API）
3. 配置 Vite Worker 打包
4. 处理 WASM CDN 加载路径
5. 实现 ImageBitmap 传输（零拷贝）
6. 主线程接收数据后绘制

**预估收益**：
- 主线程阻塞降低 50-80%
- MediaPipe 检测完全移出主线程
- 保持绘制流畅（仅传输数据）

**风险**：
- 需要大量重构
- 需要测试浏览器兼容性
- Worker 通信可能引入延迟
- 需要处理错误恢复

### 方案 B：降分辨率 + throttle（已实施）

**技术可行性：已实施**

已创建：
- src/components/FaceMeshViewOptimized.tsx
- 320x240 分辨率（原 640x480）
- 15 FPS throttle（原 30 FPS）
- 简化绘制（减少 drawConnectors 调用）
- 降低检测置信度阈值（0.3 vs 0.5）

**预估收益**：
- 主线程阻塞降低 30-50%
- 实现简单
- 无需架构改动

### 方案 C：requestIdleCallback 分片

**技术可行性：可行但收益有限**

思路：
- 将检测任务放入 requestIdleCallback
- 在浏览器空闲时执行检测
- 不阻塞用户交互

**限制**：
- requestIdleCallback 的 deadline 不稳定
- 检测仍需在主线程执行
- 无法完全消除阻塞

## 4. 决策建议

**短期建议**：使用方案 B（已实施）

理由：
- 实现简单，风险低
- 立即可用
- 收益明显（预估 30-50%）
- 不需要架构重构

**长期建议**：探索方案 A（Worker）

理由：
- 架构正确性更高
- 长期收益更大
- 可作为后续优化方向

**实施路径**：
1. 当前版本使用 FaceMeshViewOptimized（方案 B）
2. 后续版本探索 Vision Tasks API Worker（方案 A）
3. 需要专门测试 Worker 方案的 WASM 加载和通信延迟

## 5. 创建的文件

- src/components/FaceMeshViewOptimized.tsx - 降分辨率版本（方案 B）
- src/workers/FaceMeshWorker.ts - Worker 文件（方案 A 研究）
- src/hooks/useFaceMeshWorker.ts - Worker hook（方案 A 研究）
- docs/ROUND12_WORKER_ANALYSIS.md - 本报告

## 6. 技术障碍记录

### Worker 中 WASM 加载

Vision Tasks API 使用 FilesetResolver.forVisionTasks() 加载 WASM：
`
const vision = await FilesetResolver.forVisionTasks(
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
);
`

这在 Worker 中理论上可行（fetch API 可用），但需要验证：
1. WASM 文件是否能正确下载
2. WASM 是否能在 Worker 中编译和运行
3. 模型文件是否能正确加载

### Vite Worker 打包

Vite 支持 Worker 打包，但需要特殊配置：
`	ypescript
// vite.config.ts
worker: {
  format: 'es',
  plugins: () => [react()]
}
`

并且 Worker 文件需要使用正确的导入方式：
`	ypescript
new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
`

### ImageBitmap 传输

零拷贝传输需要使用 postMessage 的 transfer 参数：
`	ypescript
worker.postMessage({ type: 'process', data: { imageBitmap } }, [imageBitmap]);
`

这要求：
1. 主线程正确创建 ImageBitmap
2. Worker 正确接收和关闭 ImageBitmap
3. 不重复使用已传输的 ImageBitmap

## 7. 结论

**Worker 方案技术可行**，但需要：
- 完全重构现有代码
- 从旧版 API 迁移到 Vision Tasks API
- 处理 WASM 加载和通信

**短期采用降分辨率方案**，收益明显且实现简单。
**长期探索 Worker 方案**，作为架构优化方向。

---
Round 12 完成 - 2026-03-28
