// Performance Benchmark Tool for PVZ 3D
export interface PerformanceMetrics {
  fps: number;
  frameTime: number;
  memoryUsage: number;
  objectCount: number;
  drawCalls: number;
}

class PerformanceBenchmark {
  private metrics: PerformanceMetrics = {
    fps: 0,
    frameTime: 0,
    memoryUsage: 0,
    objectCount: 0,
    drawCalls: 0
  };
  
  private frameTimes: number[] = [];
  private sampleCount: number = 60;
  private listener: ((metrics: PerformanceMetrics) => void) | null = null;

  setListener(listener: (metrics: PerformanceMetrics) => void) {
    this.listener = listener;
  }

  recordFrame(deltaTime: number, objectCount: number, renderer: any) {
    this.frameTimes.push(deltaTime);
    if (this.frameTimes.length > this.sampleCount) {
      this.frameTimes.shift();
    }

    const avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    const fps = 1000 / avgFrameTime;

    // Get memory usage (if available)
    let memoryUsage = 0;
    if (performance && (performance as any).memory) {
      memoryUsage = (performance as any).memory.usedJSHeapSize / 1048576; // MB
    }

    // Get draw calls from renderer
    const drawCalls = renderer ? renderer.info.render.calls : 0;

    this.metrics = {
      fps: Math.round(fps * 10) / 10,
      frameTime: Math.round(avgFrameTime * 10) / 10,
      memoryUsage: Math.round(memoryUsage * 10) / 10,
      objectCount,
      drawCalls
    };

    if (this.listener) {
      this.listener(this.metrics);
    }
  }

  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  runStressTest(duration: number = 10000): Promise<PerformanceMetrics> {
    return new Promise((resolve) => {
      const startTime = performance.now();
      const results: PerformanceMetrics[] = [];

      const interval = setInterval(() => {
        results.push(this.getMetrics());
        
        if (performance.now() - startTime >= duration) {
          clearInterval(interval);
          
          const avgFps = results.reduce((sum, r) => sum + r.fps, 0) / results.length;
          const _minFps = Math.min(...results.map(r => r.fps));
          const _maxFps = Math.max(...results.map(r => r.fps));
          
          resolve({
            fps: Math.round(avgFps * 10) / 10,
            frameTime: Math.round((1000 / avgFps) * 10) / 10,
            memoryUsage: results[results.length - 1].memoryUsage,
            objectCount: results[results.length - 1].objectCount,
            drawCalls: results[results.length - 1].drawCalls
          });
        }
      }, 100);
    });
  }

  getPerformanceRating(): string {
    if (this.metrics.fps >= 55) return 'Excellent';
    if (this.metrics.fps >= 30) return 'Good';
    if (this.metrics.fps >= 20) return 'Fair';
    return 'Poor';
  }
}

export const performanceBenchmark = new PerformanceBenchmark();
