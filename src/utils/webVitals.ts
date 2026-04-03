/**
 * Web Vitals Monitoring Utility
 * Round 19: Runtime Performance Monitoring
 * 
 * Tracks Core Web Vitals metrics:
 * - LCP (Largest Contentful Paint)
 * - FID (First Input Delay)
 * - CLS (Cumulative Layout Shift)
 * - TTFB (Time to First Byte) - optional
 * - INP (Interaction to Next Paint) - optional
 */

interface WebVitalsMetric {
  name: string;
  value: number;
  delta: number;
  id: string;
  timestamp: number;
}

type MetricCallback = (metric: WebVitalsMetric) => void;

// Storage for metrics
const metrics: Map<string, WebVitalsMetric> = new Map();
const callbacks: Set<MetricCallback> = new Set();

// Generate unique ID for each metric
const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Notify all registered callbacks
const notifyCallbacks = (metric: WebVitalsMetric): void => {
  callbacks.forEach(callback => callback(metric));
};

// Store and log metric
const recordMetric = (name: string, value: number, delta: number = 0): void => {
  const metric: WebVitalsMetric = {
    name,
    value,
    delta,
    id: generateId(),
    timestamp: Date.now()
  };
  
  metrics.set(name, metric);
  notifyCallbacks(metric);
  
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Web Vitals] ${name}: ${value.toFixed(2)}ms`);
  }
};

/**
 * Observe performance entries using PerformanceObserver
 */
const observePerformance = (type: string, callback: (entry: PerformanceEntry) => void): PerformanceObserver | null => {
  try {
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach(callback);
    });
    observer.observe({ type, buffered: true });
    return observer;
  } catch (e) {
    // PerformanceObserver not supported or type not available
    console.warn(`[Web Vitals] Cannot observe ${type}:`, e);
    return null;
  }
};

/**
 * Measure LCP (Largest Contentful Paint)
 * The time when the largest content element becomes visible
 */
const measureLCP = (): void => {
  const _observer = observePerformance('largest-contentful-paint', (entry) => {
    const lcpEntry = entry as PerformanceEntry & { startTime: number; size: number };
    recordMetric('LCP', lcpEntry.startTime);
    
    // Disconnect after first valid LCP
    if (observer) {
      observer.disconnect();
    }
  });
};

/**
 * Measure FID (First Input Delay)
 * The delay between a user's first interaction and the browser's response
 */
const measureFID = (): void => {
  const _observer = observePerformance('first-input', (entry) => {
    const fidEntry = entry as PerformanceEntry & { processingStart: number; startTime: number };
    const delay = fidEntry.processingStart - fidEntry.startTime;
    recordMetric('FID', delay);
    
    if (observer) {
      observer.disconnect();
    }
  });
};

/**
 * Measure CLS (Cumulative Layout Shift)
 * The total of all unexpected layout shifts
 */
const measureCLS = (): void => {
  let clsValue = 0;
  let sessionValue = 0;
  const sessionEntries: PerformanceEntry[] = [];
  
  const _observer = observePerformance('layout-shift', (entry) => {
    const clsEntry = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
    
    // Only count unexpected shifts (not user-initiated)
    if (!clsEntry.hadRecentInput) {
      sessionEntries.push(entry);
      sessionValue += clsEntry.value;
      
      // Use max session value for CLS
      if (sessionValue > clsValue) {
        clsValue = sessionValue;
        recordMetric('CLS', clsValue * 1000, clsEntry.value * 1000); // Convert to ms-like unit
      }
    }
  });
  
  // Report final CLS on page hide
  const reportCLS = () => {
    if (clsValue > 0) {
      recordMetric('CLS', clsValue * 1000);
    }
  };
  
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      reportCLS();
    }
  });
  
  window.addEventListener('pagehide', reportCLS);
};

/**
 * Measure TTFB (Time to First Byte)
 * The time from navigation start to the first byte of the response
 */
const measureTTFB = (): void => {
  const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
  if (navigationEntry) {
    const ttfb = navigationEntry.responseStart - navigationEntry.requestStart;
    recordMetric('TTFB', ttfb);
  }
};

/**
 * Measure INP (Interaction to Next Paint)
 * New metric replacing FID, measures all interaction latency
 */
const measureINP = (): void => {
  let inpValue = 0;
  
  const _observer = observePerformance('event', (entry) => {
    const eventEntry = entry as PerformanceEntry & { duration: number; interactionId: number };
    
    // Only measure interactions
    if (eventEntry.interactionId > 0) {
      const duration = eventEntry.duration;
      if (duration > inpValue) {
        inpValue = duration;
        recordMetric('INP', inpValue);
      }
    }
  });
};

/**
 * Initialize Web Vitals monitoring
 */
export const initWebVitals = (): void => {
  // Wait for page to be ready
  if (document.readyState === 'complete') {
    startMeasuring();
  } else {
    window.addEventListener('load', startMeasuring);
  }
};

const startMeasuring = (): void => {
  // Core metrics (always measure)
  measureLCP();
  measureFID();
  measureCLS();
  
  // Optional metrics
  measureTTFB();
  
  // INP requires newer PerformanceObserver support
  if ('interactionId' in PerformanceEventTiming.prototype) {
    measureINP();
  }
};

/**
 * Register callback for metric updates
 */
export const onMetric = (callback: MetricCallback): (() => void) => {
  callbacks.add(callback);
  return () => callbacks.delete(callback);
};

/**
 * Get all recorded metrics
 */
export const getMetrics = (): Map<string, WebVitalsMetric> => {
  return new Map(metrics);
};

/**
 * Get a specific metric
 */
export const getMetric = (name: string): WebVitalsMetric | undefined => {
  return metrics.get(name);
};

/**
 * Log all metrics summary
 */
export const logMetricsSummary = (): void => {
  console.group('[Web Vitals Summary]');
  
  const lcp = metrics.get('LCP');
  const fid = metrics.get('FID');
  const cls = metrics.get('CLS');
  const ttfb = metrics.get('TTFB');
  const inp = metrics.get('INP');
  
  if (lcp) console.log(`LCP (Largest Contentful Paint): ${lcp.value.toFixed(2)}ms`, getRating('LCP', lcp.value));
  if (fid) console.log(`FID (First Input Delay): ${fid.value.toFixed(2)}ms`, getRating('FID', fid.value));
  if (cls) console.log(`CLS (Cumulative Layout Shift): ${cls.value.toFixed(2)}`, getRating('CLS', cls.value));
  if (ttfb) console.log(`TTFB (Time to First Byte): ${ttfb.value.toFixed(2)}ms`, getRating('TTFB', ttfb.value));
  if (inp) console.log(`INP (Interaction to Next Paint): ${inp.value.toFixed(2)}ms`, getRating('INP', inp.value));
  
  console.groupEnd();
};

/**
 * Get performance rating based on thresholds
 */
const getRating = (name: string, value: number): string => {
  const thresholds: Record<string, [number, number]> = {
    LCP: [2500, 4000],    // Good < 2.5s, Needs Improvement < 4s
    FID: [100, 300],      // Good < 100ms, Needs Improvement < 300ms
    CLS: [0.1, 0.25],     // Good < 0.1, Needs Improvement < 0.25
    TTFB: [800, 1800],    // Good < 800ms, Needs Improvement < 1800ms
    INP: [200, 500]       // Good < 200ms, Needs Improvement < 500ms
  };
  
  const [good, needsImprovement] = thresholds[name] || [0, 0];
  
  if (value <= good) return '? Good';
  if (value <= needsImprovement) return '?? Needs Improvement';
  return '? Poor';
};

/**
 * Export metrics as JSON for external reporting
 */
export const exportMetrics = (): object => {
  const result: Record<string, { value: number; rating: string }> = {};
  
  metrics.forEach((metric, name) => {
    result[name] = {
      value: metric.value,
      rating: getRating(name, metric.value)
    };
  });
  
  return result;
};

// Auto-initialize in development mode
if (process.env.NODE_ENV === 'development') {
  initWebVitals();
  
  // Log summary on page unload
  window.addEventListener('beforeunload', logMetricsSummary);
}

export default {
  initWebVitals,
  onMetric,
  getMetrics,
  getMetric,
  logMetricsSummary,
  exportMetrics
};