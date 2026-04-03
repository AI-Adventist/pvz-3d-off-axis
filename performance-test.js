// 性能测试脚本 - Performance Test Script
// 用于测量FPS、加载时间和内存使用

console.log('=== Performance Test Script ===');
console.log('Project: off-axis-sneaker');
console.log('Date: 2026-03-28');

// 1. FPS监控
let frameCount = 0;
let lastTime = performance.now();
let fpsArray = [];

function measureFPS() {
  frameCount++;
  const currentTime = performance.now();
  const elapsed = currentTime - lastTime;
  
  if (elapsed >= 1000) {
    const fps = Math.round((frameCount * 1000) / elapsed);
    fpsArray.push(fps);
    console.log('FPS:', fps);
    frameCount = 0;
    lastTime = currentTime;
  }
  
  requestAnimationFrame(measureFPS);
}

// 2. 加载时间测量
const loadMetrics = {
  domContentLoaded: 0,
  loadComplete: 0,
  firstPaint: 0,
  firstContentfulPaint: 0
};

window.addEventListener('DOMContentLoaded', () => {
  loadMetrics.domContentLoaded = performance.now();
  console.log('DOMContentLoaded:', loadMetrics.domContentLoaded.toFixed(2), 'ms');
});

window.addEventListener('load', () => {
  loadMetrics.loadComplete = performance.now();
  console.log('Load Complete:', loadMetrics.loadComplete.toFixed(2), 'ms');
  
  // 启动FPS监控
  measureFPS();
});

// 3. Performance API指标
function getPerformanceMetrics() {
  const perfData = performance.getEntriesByType('navigation')[0];
  if (perfData) {
    console.log('\n=== Navigation Timing ===');
    console.log('DNS Lookup:', perfData.domainLookupEnd - perfData.domainLookupStart, 'ms');
    console.log('TCP Connection:', perfData.connectEnd - perfData.connectStart, 'ms');
    console.log('Request Time:', perfData.responseStart - perfData.requestStart, 'ms');
    console.log('Response Time:', perfData.responseEnd - perfData.responseStart, 'ms');
    console.log('DOM Processing:', perfData.domComplete - perfData.domInteractive, 'ms');
    console.log('Total Load Time:', perfData.loadEventEnd - perfData.fetchStart, 'ms');
  }
  
  const paintEntries = performance.getEntriesByType('paint');
  if (paintEntries.length > 0) {
    console.log('\n=== Paint Timing ===');
    paintEntries.forEach(entry => {
      console.log(entry.name, ':', entry.startTime.toFixed(2), 'ms');
    });
  }
}

// 4. 内存使用（如果可用）
function getMemoryUsage() {
  if (performance.memory) {
    console.log('\n=== Memory Usage ===');
    console.log('Used JS Heap:', (performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(2), 'MB');
    console.log('Total JS Heap:', (performance.memory.totalJSHeapSize / 1024 / 1024).toFixed(2), 'MB');
    console.log('JS Heap Limit:', (performance.memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2), 'MB');
  } else {
    console.log('Memory API not available in this browser');
  }
}

// 5. 生成报告
function generateReport() {
  console.log('\n=== Performance Report ===');
  console.log('Test Duration: 10 seconds');
  console.log('FPS Samples:', fpsArray.length);
  
  if (fpsArray.length > 0) {
    const avgFps = fpsArray.reduce((a, b) => a + b, 0) / fpsArray.length;
    const minFps = Math.min(...fpsArray);
    const maxFps = Math.max(...fpsArray);
    console.log('Average FPS:', avgFps.toFixed(2));
    console.log('Min FPS:', minFps);
    console.log('Max FPS:', maxFps);
  }
  
  getPerformanceMetrics();
  getMemoryUsage();
}

// 10秒后生成报告
setTimeout(generateReport, 10000);

console.log('\nTest started. Report will be generated in 10 seconds...');
