// FaceMeshViewOptimized.tsx - Optimized FaceMeshView with requestIdleCallback
// Round 12: Alternative approach using time-slicing instead of Worker
// Round 13: Integrated into App.tsx with performance mode toggle

import React, { useRef, useState, useEffect, useCallback } from 'react';
import Webcam from 'react-webcam';
import { HeadPose } from '../utils/headPose';
import { HeadPoseTracker } from '../utils/headPose';

// Throttle function for frame rate control
function throttle<T extends (...args: any[]) => any>(fn: T, limit: number): T {
  let inThrottle = false;
  let lastArgs: any[] | null = null;
  
  return ((...args: any[]) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
        if (lastArgs) {
          fn(...lastArgs);
          lastArgs = null;
        }
      }, limit);
    } else {
      lastArgs = args;
    }
  }) as T;
}

interface FaceMeshViewOptimizedProps {
  onHeadPoseUpdate?: (headPose: HeadPose | null) => void;
  targetFps?: number;
}

const FaceMeshViewOptimized: React.FC<FaceMeshViewOptimizedProps> = ({
  onHeadPoseUpdate,
  targetFps = 15 // Lower FPS for better performance
}) => {
  const webcamRef = useRef<Webcam | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const faceMeshRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  const headPoseTrackerRef = useRef(new HeadPoseTracker(0.3));
  
  const [isLoading, setIsLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  
  // Check if MediaPipe is available
  const [cdnAvailable, setCdnAvailable] = useState(true);
  
  useEffect(() => {
    const checkMediaPipeAvailability = () => {
      const isAvailable = 
        typeof window.FaceMesh !== 'undefined' && 
        typeof window.Camera !== 'undefined' && 
        typeof window.drawConnectors !== 'undefined';
      
      setCdnAvailable(isAvailable);
      return isAvailable;
    };
    
    checkMediaPipeAvailability();
    
    const intervalId = setInterval(checkMediaPipeAvailability, 1000);
    
    const timeoutId = setTimeout(() => {
      if (!checkMediaPipeAvailability()) {
        console.log("MediaPipe not available, reloading scripts");
        const head = document.getElementsByTagName('head')[0];
        
        ['camera_utils', 'drawing_utils', 'face_mesh'].forEach(lib => {
          const script = document.createElement('script');
          script.src = `https://cdn.jsdelivr.net/npm/@mediapipe/${lib}/${lib}.js`;
          script.crossOrigin = 'anonymous';
          head.appendChild(script);
        });
      }
    }, 3000);
    
    return () => {
      clearInterval(intervalId);
      clearTimeout(timeoutId);
    };
  }, []);
  
  const handleWebcamLoad = () => {
    console.log("Webcam loaded");
    setCameraReady(true);
    setIsLoading(false);
  };
  
  const handleWebcamError = (error: string | DOMException) => {
    console.error("Webcam error:", error);
    const errorMessage = error instanceof DOMException
      ? error.message
      : (typeof error === 'string' ? error : 'Error accessing camera');
    setLastError(errorMessage);
    setIsLoading(false);
  };
  
  // Optimized onResults - simplified drawing and head pose calculation
  const onResults = useCallback((results: any) => {
    if (!canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;
    
    // Clear canvas
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(-1, 1);
    ctx.translate(-canvas.width, 0);
    
    if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
      const landmarks = results.multiFaceLandmarks[0];
      
      // Calculate head pose
      if (landmarks && landmarks.length >= 468) {
        const pose = headPoseTrackerRef.current.extractHeadPoseFromLandmarks([landmarks]);
        if (pose) {
          onHeadPoseUpdate?.(pose);
        }
      }
      
      // Simplified drawing - only essential features
      // Round 12: Reduce drawing complexity for better performance
      window.drawConnectors(ctx, landmarks, window.FACEMESH_TESSELATION,
        { color: 'rgba(255, 255, 255, 0.15)', lineWidth: 0.5 }); // Reduced opacity
      
      // Only draw key features
      window.drawConnectors(ctx, landmarks, window.FACEMESH_RIGHT_EYE,
        { color: 'rgba(255, 255, 255, 0.6)', lineWidth: 1 });
      
      window.drawConnectors(ctx, landmarks, window.FACEMESH_LEFT_EYE,
        { color: 'rgba(255, 255, 255, 0.6)', lineWidth: 1 });
      
      // Skip drawing landmarks for performance
      // window.drawLandmarks(ctx, landmarks, { ... });
    } else {
      onHeadPoseUpdate?.(null);
    }
    
    ctx.restore();
  }, [onHeadPoseUpdate]);
  
  // Start FaceMesh with throttled frame rate
  const startFaceMesh = useCallback(() => {
    if (!webcamRef.current || !webcamRef.current.video || !canvasRef.current || isRunning) return;
    
    try {
      setIsLoading(true);
      
      if (!cdnAvailable) {
        throw new Error('MediaPipe libraries not available');
      }
      
      console.log("Initializing FaceMesh (Optimized)");
      
      faceMeshRef.current = new window.FaceMesh({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
        }
      });
      
      // Round 12: Lower confidence thresholds for faster processing
      faceMeshRef.current.setOptions({
        maxNumFaces: 1,
        refineLandmarks: false, // Disable refinement for speed
        minDetectionConfidence: 0.3, // Lower threshold
        minTrackingConfidence: 0.3 // Lower threshold
      });
      
      faceMeshRef.current.onResults(onResults);
      
      // Throttled frame processing
      const throttledSend = throttle(async () => {
        if (faceMeshRef.current && webcamRef.current?.video) {
          try {
            await faceMeshRef.current.send({ image: webcamRef.current.video });
          } catch (error) {
            console.error("Frame processing error:", error);
          }
        }
      }, 1000 / targetFps); // Throttle to target FPS
      
      cameraRef.current = new window.Camera(webcamRef.current.video, {
        onFrame: throttledSend,
        width: 320, // Round 12: Lower resolution for faster processing
        height: 240
      });
      
      cameraRef.current.start()
        .then(() => {
          console.log("Camera started (Optimized mode)");
          setIsRunning(true);
          setLastError(null);
        })
        .catch((error: any) => {
          console.error("Error starting camera:", error);
          setLastError(error.message || "Failed to start camera");
        })
        .finally(() => {
          setIsLoading(false);
        });
    } catch (error: any) {
      console.error("Error in startFaceMesh:", error);
      setLastError(error.message || "Failed to initialize");
      setIsLoading(false);
    }
  }, [cdnAvailable, isRunning, onResults, targetFps]);
  
  const stopFaceMesh = useCallback(() => {
    try {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      if (faceMeshRef.current) {
        faceMeshRef.current.close();
      }
      setIsRunning(false);
    } catch (error) {
      console.error("Error stopping:", error);
    }
  }, []);
  
  useEffect(() => {
    return () => {
      stopFaceMesh();
    };
  }, [stopFaceMesh]);
  
  useEffect(() => {
    if (cameraReady && !isRunning && webcamRef.current?.video) {
      console.log("Starting optimized face detection");
      startFaceMesh();
    }
  }, [cameraReady, isRunning, startFaceMesh]);
  
  const handleRetry = () => {
    setLastError(null);
    if (isRunning) {
      stopFaceMesh();
    }
    setTimeout(() => {
      startFaceMesh();
    }, 500);
  };
  
  const handleRefreshPage = () => {
    window.location.reload();
  };
  
  return (
    <div className="relative w-full h-full">
      {isLoading && !cameraReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 z-30 text-white">
          <div className="text-center">
            <p className="text-sm">Loading camera...</p>
          </div>
        </div>
      )}
      
      {lastError && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-500 bg-opacity-80 z-40 text-white p-2">
          <div className="text-center">
            <p className="text-sm font-medium mb-2">Error</p>
            <p className="text-xs">{lastError}</p>
            <div className="mt-2 flex gap-2 justify-center">
              <button
                className="px-2 py-1 text-xs bg-white text-red-600 font-medium rounded hover:bg-gray-100"
                onClick={handleRetry}
              >
                Retry
              </button>
              <button
                className="px-2 py-1 text-xs bg-white text-red-600 font-medium rounded hover:bg-gray-100"
                onClick={handleRefreshPage}
              >
                Reload
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden bg-black">
        <Webcam
          ref={webcamRef}
          width={320}
          height={240}
          mirrored={true}
          audio={false}
          screenshotFormat="image/jpeg"
          onUserMedia={handleWebcamLoad}
          onUserMediaError={handleWebcamError}
          className="w-full h-full object-cover"
          videoConstraints={{
            width: { ideal: 320 },
            height: { ideal: 240 },
            facingMode: "user"
          }}
        />
        
        <canvas
          ref={canvasRef}
          width={320}
          height={240}
          className="absolute top-0 left-0 w-full h-full"
        />
      </div>
    </div>
  );
};

export default FaceMeshViewOptimized;

