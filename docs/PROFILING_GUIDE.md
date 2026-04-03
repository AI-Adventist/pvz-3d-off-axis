# React DevTools Profiler 使用指南

## 概述

本指南说明如何使用 React DevTools Profiler 分析 off-axis-sneaker 项目的运行时性能。

---

## 1. 安装 React DevTools

### Chrome
1. 打开 Chrome Web Store
2. 搜索 "React Developer Tools"
3. 点击 "Add to Chrome"
4. 安装完成后，浏览器工具栏会出现 React 图标

### Firefox
1. 打开 Firefox Add-ons
2. 搜索 "React Developer Tools"
3. 点击 "Add to Firefox"

### Edge
1. 打开 Edge Extensions
2. 搜索 "React Developer Tools"
3. 点击 "Get"

---

## 2. 启动 Profiler

1. 打开应用 (`npm run dev`)
2. 打开 DevTools (F12 或 Ctrl+Shift+I)
3. 切换到 "Profiler" 标签
4. 点击录制按钮 (圆形图标) 或按 Ctrl+Shift+P 输入 "Start Profiling"

---

## 3. Profiler 核心概念

### Flamegraph (火焰图)
- 显示组件层级和渲染时间
- 每一行代表一个组件
- 颜色深浅表示渲染耗时：
  - **灰色**: 未渲染
  - **黄色/绿色**: 快速渲染 (< 10ms)
  - **红色**: 慢渲染 (> 10ms)

### Ranked (排名视图)
- 按渲染时间排序组件
- 快速定位最耗时的组件

### Interactions (交互追踪)
- 记录用户交互导致的渲染
- 分析交互响应延迟

---

## 4. 关键组件性能关注点

### App.tsx
**关注点**:
- `handleHeadPoseUpdate` 回调频率
- 状态更新触发重渲染的频率
- `performanceMode` 切换时的渲染成本

**潜在问题**:
- `currentHeadPose` 状态每帧更新可能触发不必要的重渲染
- 多个 useEffect 可能同时触发状态更新

**Profiler 检查方法**:
1. 录制头部移动时的渲染
2. 观察 App 组件的渲染频率
3. 检查是否因 `currentHeadPose` 变化导致子组件重渲染

### ThreeView.tsx
**关注点**:
- `headPose` prop 变化频率
- useEffect 依赖是否触发不必要的副作用
- ThreeSceneManager 的渲染循环是否阻塞主线程

**已优化**:
- ✅ 使用 `memo(forwardRef)` 防止无关 prop 变化触发重渲染
- ✅ `headPose` useEffect 依赖正确

**Profiler 检查方法**:
1. 录制 10 秒的应用运行
2. 观察 ThreeView 的渲染次数
3. 确认 headPose 变化不触发组件本身的重渲染

### FaceMeshViewOptimized.tsx
**关注点**:
- `onResults` 回调的执行时间
- Canvas 绘制时间
- MediaPipe 处理帧的时间

**已优化**:
- ✅ `onResults` 使用 useCallback
- ✅ 简化了绘制（只绘制关键特征）
- ✅ throttle 控制帧率 (15 FPS)

**Profiler 检查方法**:
1. 录制摄像头激活后的渲染
2. 观察组件的整体渲染时间
3. 检查是否有因 props 变化导致的重渲染

### ShoeControlPanel.tsx
**关注点**:
- 滑块交互时的渲染频率
- 状态同步 useEffect

**已优化**:
- ✅ 使用 `memo` 防止无关重渲染
- ✅ displayName 设置正确

**Profiler 检查方法**:
1. 录制滑块拖动交互
2. 观察 ShoeControlPanel 渲染频率
3. 确认只有相关 prop 变化时才渲染

### CalibrationWizard.tsx
**关注点**:
- 步骤切换时的渲染
- 输入框交互

**潜在优化**:
- 🔄 可考虑给 handleComplete/handleSkip 添加 useCallback
- 🔄 可考虑 memo 包装

**Profiler 检查方法**:
1. 录制整个校准流程
2. 观察每个步骤切换的渲染时间
3. 检查输入框聚焦时的渲染

---

## 5. 性能优化建议检查清单

### 检查 useCallback 使用
```
App.tsx:
✅ handleHeadPoseUpdate - useCallback
✅ toggleFullscreen - useCallback

FaceMeshViewOptimized.tsx:
✅ onResults - useCallback
✅ startFaceMesh - useCallback
✅ stopFaceMesh - useCallback
```

### 检查 memo 使用
```
ThreeView.tsx:
✅ memo(forwardRef(ThreeView))

ShoeControlPanel.tsx:
✅ memo(ShoeControlPanel)
```

### 检查 useEffect 依赖
```
App.tsx:
✅ CDN check - [] (正确)
✅ Fullscreen - [] (正确)
✅ Calibration - [] (正确)

ThreeView.tsx:
✅ Scene init - [] (正确)
✅ headPose - [headPose] (正确)
```

### 检查潜在问题
```
CalibrationWizard.tsx:
⚠️ 缺少 useCallback (handleComplete/handleSkip)
⚠️ 缺少 memo 包装
```

---

## 6. Profiler 最佳实践

### 录制技巧
1. **录制短片段**: 5-10 秒足够分析大多数问题
2. **触发目标交互**: 录制前先准备好要测试的交互
3. **多次录制**: 比较不同场景的渲染情况

### 分析技巧
1. **先看 Ranked**: 快速定位最慢组件
2. **再看 Flamegraph**: 分析组件层级关系
3. **查看 Commit 时间**: 每次渲染的总时间
4. **检查 "Why did this render?": DevTools 提供的渲染原因

### 常见问题诊断

| 问题现象 | 可能原因 | 解决方案 |
|----------|----------|----------|
| 组件频繁渲染 | props/状态频繁变化 | memo, useCallback |
| 火焰图红色区块 | 渲染时间过长 | 减少计算、虚拟化 |
| 不必要的重渲染 | 缺少 memo | 添加 React.memo |
| 子组件跟随渲染 | 父组件状态变化 | 拆分状态、memo |

---

## 7. 性能基准

### 预期渲染时间

| 组件 | 预期渲染时间 | 关注阈值 |
|------|--------------|----------|
| App | < 2ms | > 5ms |
| ThreeView | < 1ms (headPose 变化时不重渲染) | > 3ms |
| FaceMeshViewOptimized | < 5ms | > 10ms |
| ShoeControlPanel | < 2ms | > 5ms |

### 每秒渲染次数

| 场景 | 预期值 | 问题阈值 |
|------|--------|----------|
| 静止状态 | 0-1 次/秒 | > 5 次/秒 |
| 头部移动 | ~15 次/秒 (FPS) | > 30 次/秒 |
| 滑块交互 | 1 次/变化 | > 3 次/变化 |

---

## 8. 进阶分析

### 使用 React Profiler API (可选)
可在代码中嵌入 Profiler 组件：

```tsx
import { Profiler } from 'react';

<Profiler id="ThreeView" onRender={(id, phase, actualTime) => {
  console.log(`${id} ${phase}: ${actualTime}ms`);
}}>
  <ThreeView headPose={currentHeadPose} ref={threeViewRef} />
</Profiler>
```

### 结合 Chrome Performance Panel
1. 同时打开 React Profiler 和 Chrome Performance
2. 录制同一时间段
3. 对比 React 渲染和主线程活动

---

## 9. 快速问题排查流程

1. **打开 Profiler，录制 10 秒**
2. **查看 Ranked 视图，找红色条**
3. **点击最慢组件，查看 Flamegraph**
4. **检查 "Why did this render?"**
5. **根据原因决定优化方案**

---

**文档创建日期**: 2026-03-28
**项目**: off-axis-sneaker
**优化轮次**: Round 19