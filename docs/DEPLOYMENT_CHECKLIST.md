# Off-Axis-Sneaker 部署检查清单

## 部署前必须确认事项

---

## 1. 构建验证

### 1.1 构建命令执行
```bash
npm run build
```

### 1.2 构建产物检查

| 检查项 | 命令/方法 | 预期结果 |
|--------|-----------|----------|
| 构建无错误 | 查看终端输出 | 0 errors, 0 warnings |
| dist 目录存在 | `ls dist` | index.html, assets/, media/ |
| JS Bundle 大小 | `ls -la dist/assets/*.js` | 总计 < 250 KB |
| CSS 文件存在 | `ls dist/assets/*.css` | 存在且 < 15 KB |
| Hash 文件名 | 检查文件名格式 | 包含 hash (如 index-[hash].js) |

### 1.3 Bundle 大小基准

| 文件类型 | 预期大小 (gzip) | 验收标准 |
|----------|-----------------|----------|
| JS Bundle | ~75 KB | < 100 KB ? |
| CSS | ~3 KB | < 10 KB ? |
| Media | ~67 KB (webp) | 已优化 ? |

---

## 2. 代码质量检查

### 2.1 TypeScript 检查
```bash
npm run type-check  # 或 tsc --noEmit
```
**预期**: 0 errors

### 2.2 ESLint 检查
```bash
npm run lint
```
**预期**: 0 errors, 0 warnings

### 2.3 未使用代码检查
```bash
npx ts-prune
```
**预期**: 无意外的未使用导出

---

## 3. 性能优化验证

### 3.1 React 优化确认

| 组件 | 优化项 | 状态 |
|------|--------|------|
| ThreeView | memo(forwardRef) | ? 已优化 |
| ShoeControlPanel | memo | ? 已优化 |
| App | useCallback handlers | ? 已优化 |
| FaceMeshViewOptimized | useCallback | ? 已优化 |

### 3.2 useEffect 依赖确认

| 组件 | useEffect | 依赖数组 | 状态 |
|------|-----------|----------|------|
| App | CDN check | [] | ? 正确 |
| App | Fullscreen | [] | ? 正确 |
| ThreeView | Scene init | [] | ? 正确 |
| ThreeView | headPose | [headPose] | ? 正确 |

### 3.3 帧率控制确认

| 参数 | 值 | 位置 |
|------|-----|------|
| TARGET_FPS | 15 | threeScene.ts |
| targetFps | 15 | FaceMeshViewOptimized.tsx |
| 摄像头分辨率 | 320x240 | FaceMeshViewOptimized.tsx |

---

## 4. 外部依赖检查

### 4.1 CDN 可用性

| CDN | URL | 用途 |
|-----|-----|------|
| MediaPipe FaceMesh | cdn.jsdelivr.net/npm/@mediapipe/face_mesh | 人脸追踪 |
| MediaPipe Camera | cdn.jsdelivr.net/npm/@mediapipe/camera_utils | 摄像头控制 |
| MediaPipe Drawing | cdn.jsdelivr.net/npm/@mediapipe/drawing_utils | 绘制工具 |

**测试方法**: 在浏览器中打开上述 URL，确认可访问

### 4.2 模型资源检查

| 资源 | 来源 | 状态 |
|------|------|------|
| Sneaker GLB | public/models/ | ? 存在 |
| demo-shot.webp | public/media/ | ? 已优化 (67KB) |

---

## 5. 浏览器兼容性

### 5.1 最低支持浏览器

| 浏览器 | 最低版本 | 原因 |
|--------|----------|------|
| Chrome | 88+ | ES2020, PerformanceObserver |
| Firefox | 78+ | ES2020 |
| Safari | 14+ | ES2020, WebGL 2 |
| Edge | 88+ | Chromium 内核 |

### 5.2 功能依赖

| 功能 | 用途 | 兼容性检查 |
|------|------|------------|
| WebGL 2 | Three.js 渲染 | 现代浏览器均支持 |
| MediaPipe | 人脸追踪 | 需要 WebAssembly |
| requestIdleCallback | 背景任务 | 已有 polyfill |
| getUserMedia | 摄像头访问 | 现代浏览器均支持 |

---

## 6. 环境配置

### 6.1 环境变量
检查 `.env` 文件（如有）：

```
# 示例配置（实际按项目需求）
VITE_APP_TITLE=Off-Axis Sneaker
```

### 6.2 生产环境配置

| 配置项 | 开发环境 | 生产环境 | 位置 |
|--------|----------|----------|------|
| NODE_ENV | development | production | 自动 |
| API URL | localhost | CDN/生产服务器 | .env |
| Log level | verbose | minimal | vite.config.ts |

---

## 7. 安全检查

### 7.1 HTTPS 要求

| 功能 | HTTPS 要求 | 原因 |
|------|------------|------|
| getUserMedia | **必须** | 摄像头权限 |
| MediaPipe CDN | 推荐 | 安全连接 |

**部署确认**: 确保生产环境使用 HTTPS

### 7.2 CORS 配置

| 资源 | 来源 | CORS 状态 |
|------|------|-----------|
| MediaPipe CDN | jsdelivr.net | ? 已配置 |
| GLB 模型 | 同源 | 无 CORS 问题 |

---

## 8. 缓存策略

### 8.1 推荐缓存配置

| 文件类型 | Cache-Control | 原因 |
|----------|---------------|------|
| Hashed JS/CSS | `public, immutable, max-age=31536000` | 长期缓存 |
| index.html | `no-store, must-revalidate` | 入口文件不缓存 |
| Media (webp) | `public, max-age=31536000` | 长期缓存 |

### 8.2 CDN 配置

| CDN 资源 | 缓存时间 | 来源 |
|----------|----------|------|
| MediaPipe JS | 依赖 jsdelivr.net 缓存 | CDN 自动 |
| MediaPipe WASM | 依赖 jsdelivr.net 缓存 | CDN 自动 |

---

## 9. 部署平台配置

### 9.1 Vercel 部署

```bash
# 安装 Vercel CLI
npm i -g vercel

# 部署
vercel --prod
```

**检查项**:
- ? 部署成功
- ? HTTPS 启用
- ? 域名配置正确
- ? 环境变量已设置

### 9.2 Netlify 部署

```bash
# 安装 Netlify CLI
npm i -g netlify-cli

# 部署
netlify deploy --prod
```

**检查项**:
- ? 部署成功
- ? HTTPS 启用
- ? Headers 配置正确

### 9.3 静态服务器部署

```bash
# 构建
npm run build

# 复制到服务器
scp -r dist/* user@server:/var/www/html/
```

---

## 10. 部署后验证

### 10.1 功能测试

| 功能 | 测试方法 | 预期结果 |
|------|----------|----------|
| 页面加载 | 打开 URL | < 3 秒加载完成 |
| 摄像头启动 | 授权摄像头 | FaceMesh 正常工作 |
| 3D 渲染 | 检查 sneaker 显示 | 正常显示 |
| 头部追踪 | 移动头部 | 视角响应正确 |
| 全屏模式 | 点击全屏按钮 | 正常切换 |
| 校准流程 | 完成校准 | 数据保存正确 |

### 10.2 性能测试

| 指标 | 测试方法 | 目标值 |
|------|----------|--------|
| LCP | Web Vitals / Lighthouse | < 2.5s |
| FID | Web Vitals / Lighthouse | < 100ms |
| CLS | Web Vitals / Lighthouse | < 0.1 |
| FPS | 观察流畅度 | ~15 FPS 稳定 |
| CPU 占用 | 浏览器任务管理器 | < 50% |

### 10.3 错误检查

| 检查项 | 方法 |
|--------|------|
| Console 错误 | DevTools Console |
| Network 失败 | DevTools Network |
| WebGL 错误 | DevTools Console + WebGL Inspector |

---

## 11. 监控设置

### 11.1 Web Vitals 监控

**可选**: 集成 webVitals.ts 监控

```typescript
// 在 App.tsx 中导入
import { initWebVitals, logMetricsSummary } from './utils/webVitals';

// 初始化监控
initWebVitals();

// 在开发环境记录指标
useEffect(() => {
  const timer = setInterval(logMetricsSummary, 10000);
  return () => clearInterval(timer);
}, []);
```

### 11.2 错误监控

**推荐**: 集成 Sentry 或类似服务

```typescript
// 示例：Sentry 初始化
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: 'YOUR_DSN',
  environment: process.env.NODE_ENV
});
```

---

## 12. 回滚计划

### 12.1 版本标记

```bash
# Git tag
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
```

### 12.2 回滚步骤

1. 确认问题版本
2. 切换到稳定版本 tag
3. 重新构建部署
4. 清除 CDN 缓存（如有）

```bash
git checkout v0.9.0
npm run build
# 重新部署
```

---

## 13. 文档检查

### 13.1 必要文档

| 文档 | 位置 | 状态 |
|------|------|------|
| README.md | 项目根目录 | ? 已更新 |
| PROFILING_GUIDE.md | docs/ | ? Round 19 创建 |
| OPTIMIZATION_SUMMARY.md | docs/ | ? 已更新 |
| 本检查清单 | docs/ | ? Round 19 创建 |

---

## 快速部署命令汇总

```bash
# 1. 代码检查
npm run lint
npm run type-check

# 2. 构建
npm run build

# 3. 本地预览
npm run preview

# 4. 部署 (选择平台)
vercel --prod    # Vercel
netlify deploy --prod  # Netlify

# 5. 验证
curl -I https://your-domain.com
# 检查 HTTPS, headers, 缓存配置
```

---

**文档创建日期**: 2026-03-28
**项目**: off-axis-sneaker
**优化轮次**: Round 19