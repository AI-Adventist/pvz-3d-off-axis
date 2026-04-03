import React, { useState, useEffect, useRef } from 'react';

interface FPSMonitorProps {
  show?: boolean;
}

const FPSMonitor: React.FC<FPSMonitorProps> = ({ show = true }) => {
  const [fps, setFps] = useState(0);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());
  const fpsHistoryRef = useRef<number[]>([]);
  const [averageFps, setAverageFps] = useState(0);

  useEffect(() => {
    if (!show) return;

    let animationId: number;
    
    const updateFPS = () => {
      frameCountRef.current++;
      const now = performance.now();
      const delta = now - lastTimeRef.current;
      
      if (delta >= 1000) {
        const currentFps = Math.round((frameCountRef.current * 1000) / delta);
        setFps(currentFps);
        
        fpsHistoryRef.current.push(currentFps);
        if (fpsHistoryRef.current.length > 10) {
          fpsHistoryRef.current.shift();
        }
        const avg = fpsHistoryRef.current.reduce((a, b) => a + b, 0) / fpsHistoryRef.current.length;
        setAverageFps(Math.round(avg));
        
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }
      
      animationId = requestAnimationFrame(updateFPS);
    };
    
    animationId = requestAnimationFrame(updateFPS);
    
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [show]);

  if (!show) return null;

  return (
    <div className="absolute top-4 right-4 z-20 bg-black bg-opacity-70 backdrop-blur-sm text-white rounded px-2 py-1 text-xs font-mono">
      <div>FPS: {fps} (avg: {averageFps})</div>
    </div>
  );
};

export default FPSMonitor;