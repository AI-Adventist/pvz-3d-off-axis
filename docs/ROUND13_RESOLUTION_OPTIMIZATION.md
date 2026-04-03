# Round 13: 降分辨率方案集成

## 1. 任务概述

将 Round 12 创建的 `FaceMeshViewOptimized` 组件集成到主应用，实施降分辨率优化方案。

## 2. 实施内容

### 2.1 性能模式切换

在 App.tsx 中添加了两种性能模式：

| 模式 | 分辨率 | FPS | 适用场景 |
|------|--------|-----|----------|
| **高性能模式** (默认) | 320x240 | 15 FPS | 低性能设备、追求响应速度 |
| **高精度模式** | 640x480 | 30 FPS | 高性能设备、追求追踪精度 |

### 2.2 UI 集成

- 添加 Zap 图标按钮切换性能模式
- 摄像头预览窗口底部显示当前模式状态
- 按钮颜色区分：绿色=高性能模式，黑色=高精度模式

### 2.3 FaceMeshViewOptimized 关键参数

```typescript
// 视频流分辨率
width: 320, height: 240  // 原: 640x480

// 处理帧率
targetFps: 15  // 原: ~30 FPS

// 检测参数
minDetectionConfidence: 0.3  // 原: 0.5
minTrackingConfidence: 0.3   // 原: 0.5
refineLandmarks: false       // 原: true

// 简化绘制
- 仅绘制 TESSELATION（低透明度）
- 仅绘制左右眼轮廓
- 跳过所有 landmarks 点绘制
```

## 3. 预期性能提升

### 3.1 计算量对比

| 指标 | 原版 | 优化版 | 降低幅度 |
|------|------|--------|----------|
| 视频像素 | 640x480 = 307,200 | 320x240 = 76,800 | **75%** |
| 处理帧率 | ~30 FPS | 15 FPS | **50%** |
| 绘制调用 | 7组 drawConnectors + 1组 drawLandmarks | 3组 drawConnectors | **~60%** |
| Landmark 细化 | 启用 | 禁用 | 节省额外计算 |

### 3.2 预期响应速度改善

- **主线程阻塞**: 预计降低 40-60%
- **帧处理时间**: 从 ~33ms 降至 ~15ms（降低 50%+）
- **UI 响应延迟**: 显著改善，用户交互更流畅

## 4. 权衡分析

### 4.1 精度影响

**降分辨率可能影响：**
- 远距离人脸检测成功率降低
- 小幅度头部运动追踪精度下降
- 边缘情况（侧脸、遮挡）检测失败率增加

**缓解措施：**
- 降低检测置信度阈值（0.3 vs 0.5）
- 保持 HeadPoseTracker 平滑处理
- 提供高精度模式作为备选

### 4.2 用户体验

**正面影响：**
- 响应速度更快，交互更流畅
- 低性能设备可用性提升
- CPU/GPU 占用降低

**负面影响：**
- 视频画质降低（320x240）
- 追踪可能略显"迟钝"
- 极端情况可能丢失追踪

## 5. 测试建议

### 5.1 功能验证

1. **人脸检测测试**
   - 近距离（0.5m）：应该正常
   - 中距离（1-1.5m）：观察检测稳定性
   - 远距离（2m+）：可能不稳定

2. **追踪精度测试**
   - 快速头部运动：观察延迟
   - 缓慢运动：应该平滑
   - 侧脸角度：观察检测成功率

3. **模式切换测试**
   - 确认切换后摄像头正确重启
   - 确认参数正确应用
   - 确认 UI 状态正确显示

### 5.2 性能测试

1. **帧率监控**
   - 使用 FPSMonitor 组件
   - 对比两种模式的实际帧率

2. **响应延迟测试**
   - 测试头部运动 → 3D 场景响应延迟
   - 对比两种模式的延迟差异

3. **长时间运行稳定性**
   - 测试 30 分钟连续运行
   - 观察内存使用情况

## 6. 构建验证

执行命令：
```bash
npm run build
```

预期结果：
- 构建成功，无 TypeScript 错误
- Bundle 大小应相近（组件差异很小）
- 生成的 index.html 正确引用组件

## 7. 后续优化方向

### 7.1 如果精度影响过大

**方案 A**: 调整参数平衡
- 增加分辨率至 480x360
- 保持 15 FPS
- 微调置信度阈值

**方案 B**: 动态自适应
- 根据检测成功率自动切换模式
- 成功率高时用高性能模式
- 成功率低时临时切换高精度模式

### 7.2 如果性能提升不足

**考虑其他优化**：
- Vision Tasks API + Web Worker（Round 12 探索的方案 A）
- requestIdleCallback 分片处理
- Canvas 传输优化

## 8. 文件变更

| 文件 | 变更类型 | 说明 |
|------|----------|------|
| `src/App.tsx` | 修改 | 添加性能模式切换 |
| `src/components/FaceMeshViewOptimized.tsx` | 已存在 | Round 12 创建 |
| `docs/ROUND13_RESOLUTION_OPTIMIZATION.md` | 新增 | 本文档 |

## 9. 代码示例

### App.tsx 关键变更

```typescript
// 引入优化组件
import FaceMeshViewOptimized from './components/FaceMeshViewOptimized';

// 性能模式类型
type PerformanceMode = 'high-performance' | 'high-precision';

// 状态
const [performanceMode, setPerformanceMode] = useState<PerformanceMode>('high-performance');

// 切换按钮
<button onClick={togglePerformanceMode}>
  <Zap size={14} />
</button>

// 条件渲染
{performanceMode === 'high-performance' ? (
  <FaceMeshViewOptimized onHeadPoseUpdate={handleHeadPoseUpdate} targetFps={15} />
) : (
  <FaceMeshView onHeadPoseUpdate={handleHeadPoseUpdate} />
)}
```

## 10. 结论

**Round 13 完成内容**：
- ✅ 集成 FaceMeshViewOptimized 组件
- ✅ 实施降分辨率参数（320x240, 15 FPS）
- ✅ 提供用户可切换的性能模式
- ✅ UI 状态显示（模式指示器）
- ✅ 性能对比分析文档

**预期收益**：
- 主线程阻塞降低 40-60%
- 响应速度显著改善
- 低性能设备可用性提升

**权衡提醒**：
- 追踪精度可能略有下降
- 远距离检测成功率可能降低
- 提供高精度模式作为备选

---
**Round 13 完成日期**: 2026-03-28
**项目路径**: C:\Users\admin\Desktop\off-axis-sneaker
**Bundle 大小**: ~236.70 KB JS（预期相近）