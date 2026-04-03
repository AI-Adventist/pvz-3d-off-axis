// requestIdleCallback helper for non-critical tasks
// Round 14: Optimizing background tasks with idle scheduling

export type IdleCallbackHandle = number | null;

// Polyfill for browsers without requestIdleCallback support
const requestIdleCallbackPolyfill = (
  callback: (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void,
  options?: { timeout?: number }
): number => {
  const start = Date.now();
  return window.setTimeout(() => {
    callback({
      didTimeout: false,
      timeRemaining: () => Math.max(0, 50 - (Date.now() - start))
    });
  }, options?.timeout ?? 1) as unknown as number;
};

const cancelIdleCallbackPolyfill = (handle: number): void => {
  window.clearTimeout(handle);
};

// Use native or polyfill
export const scheduleIdleTask = (
  callback: () => void,
  options?: { timeout?: number }
): IdleCallbackHandle => {
  if ('requestIdleCallback' in window) {
    return window.requestIdleCallback(callback, options);
  }
  return requestIdleCallbackPolyfill(callback, options);
};

export const cancelIdleTask = (handle: IdleCallbackHandle): void => {
  if (handle === null) return;
  if ('cancelIdleCallback' in window) {
    window.cancelIdleCallback(handle);
  } else {
    cancelIdleCallbackPolyfill(handle);
  }
};

// Schedule recurring idle checks (for CDN availability, etc.)
export class IdleScheduler {
  private handle: IdleCallbackHandle = null;
  private isRunning = false;
  
  start(task: () => void, interval: number = 60000): void {
    if (this.isRunning) return;
    this.isRunning = true;
    
    const runTask = () => {
      if (!this.isRunning) return;
      task();
      // Schedule next run after interval
      this.handle = scheduleIdleTask(runTask, { timeout: interval });
    };
    
    // Start immediately
    this.handle = scheduleIdleTask(runTask, { timeout: interval });
  }
  
  stop(): void {
    this.isRunning = false;
    cancelIdleTask(this.handle);
    this.handle = null;
  }
  
  isActive(): boolean {
    return this.isRunning;
  }
}
