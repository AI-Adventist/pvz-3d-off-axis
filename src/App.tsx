import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Maximize, Minimize, Settings, Bug, Zap, Gamepad2 } from 'lucide-react';
import FaceMeshView from './components/FaceMeshView';
import FaceMeshViewOptimized from './components/FaceMeshViewOptimized';
import ThreeView, { ThreeViewHandle } from './components/ThreeView';
import PVZGameView from './components/PVZGameView';
import CalibrationWizard from './components/CalibrationWizard';
import ShoeControlPanel from './components/ShoeControlPanel';
import { HeadPose, HeadPoseTracker } from './utils/headPose';
import { calibrationManager, CalibrationData } from './utils/calibration';
import { scheduleIdleTask, IdleScheduler } from './utils/idleCallback';

type PerformanceMode = 'high-performance' | 'high-precision';

function App() {
  const [isCdnAvailable, setIsCdnAvailable] = useState(true);
  const [isCheckingCdn, setIsCheckingCdn] = useState(true);
  const [currentHeadPose, setCurrentHeadPose] = useState<HeadPose | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCalibration, setShowCalibration] = useState(false);
  const [_calibration, setCalibration] = useState<CalibrationData>(calibrationManager.getCalibration());
  const [debugMode, setDebugMode] = useState(false);
  const [performanceMode, setPerformanceMode] = useState<PerformanceMode>('high-performance');
  const [gameMode, setGameMode] = useState(false);
  
  const [shoePosition, setShoePosition] = useState({ x: 0, y: -0.09, z: -0.03 });
  const [shoeScale, setShoeScale] = useState(0.071);
  const [shoeRotation, setShoeRotation] = useState({ x: 0, y: -0.628, z: 0 });
  const headPoseTrackerRef = useRef(new HeadPoseTracker(0.3));
  const threeViewRef = useRef<ThreeViewHandle>(null);

  useEffect(() => {
    // MediaPipe libraries are now hosted locally, no CDN check needed
    setIsCdnAvailable(true);
    setIsCheckingCdn(false);
  }, []);

  const handleHeadPoseUpdate = useCallback((rawPose: HeadPose | null) => {
    if (rawPose) {
      const smoothedPose = headPoseTrackerRef.current.extractHeadPoseFromLandmarks([
        Array(468).fill(null).map((_, i) => {
          if (i === 133) return { x: rawPose.x - 0.05, y: rawPose.y, z: 0 };
          if (i === 362) return { x: rawPose.x + 0.05, y: rawPose.y, z: 0 };
          if (i === 1) return { x: rawPose.x, y: rawPose.y, z: 0 };
          if (i === 33) return { x: rawPose.x - 0.08, y: rawPose.y, z: 0 };
          if (i === 263) return { x: rawPose.x + 0.08, y: rawPose.y, z: 0 };
          return { x: 0, y: 0, z: 0 };
        })
      ]);
      if (smoothedPose) {
        setCurrentHeadPose(smoothedPose);
      }
    } else {
      setCurrentHeadPose(null);
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } catch (error) {
        console.error('Error entering fullscreen:', error);
      }
    } else {
      try {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } catch (error) {
        console.error('Error exiting fullscreen:', error);
      }
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!calibrationManager.isCalibrated()) {
      setShowCalibration(true);
    }
  }, []);

  const handleCalibrationComplete = (newCalibration: CalibrationData) => {
    setCalibration(newCalibration);
    if (threeViewRef.current) {
      threeViewRef.current.updateCalibration(newCalibration);
    }
  };

  const toggleDebugMode = () => {
    const newDebugMode = !debugMode;
    setDebugMode(newDebugMode);
    if (threeViewRef.current) {
      threeViewRef.current.setDebugMode(newDebugMode);
    }
  };

  const togglePerformanceMode = () => {
    setPerformanceMode(prev => prev === 'high-performance' ? 'high-precision' : 'high-performance');
  };

  const toggleGameMode = () => {
    setGameMode(prev => !prev);
  };

  const handleShoePositionChange = (x: number, y: number, z: number) => {
    setShoePosition({ x, y, z });
    if (threeViewRef.current) {
      threeViewRef.current.updateModelPosition(x, y, z);
    }
  };

  const handleShoeScaleChange = (scale: number) => {
    setShoeScale(scale);
    if (threeViewRef.current) {
      threeViewRef.current.updateModelScale(scale);
    }
  };

  const handleShoeRotationChange = (x: number, y: number, z: number) => {
    setShoeRotation({ x, y, z });
    if (threeViewRef.current) {
      threeViewRef.current.updateModelRotation(x, y, z);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (threeViewRef.current) {
        const pos = threeViewRef.current.getModelPosition();
        const scale = threeViewRef.current.getModelScale();
        const rot = threeViewRef.current.getModelRotation();
        setShoePosition(pos);
        setShoeScale(scale);
        setShoeRotation(rot);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col relative">
      <main className="flex-1 relative">
        {!isCheckingCdn && !isCdnAvailable && (
          <div className="absolute top-4 left-4 right-4 z-30 max-w-2xl mx-auto p-3 bg-yellow-50 text-yellow-800 rounded-md">
            <p className="text-sm">We're having trouble connecting to the required resources. Please check your internet connection.</p>
          </div>
        )}

        <div className="absolute inset-0">
          {gameMode ? (
            <PVZGameView headPose={currentHeadPose} debugMode={debugMode} />
          ) : (
            <ThreeView headPose={currentHeadPose} ref={threeViewRef} />
          )}
        </div>

        {!gameMode && (
          <ShoeControlPanel
            onPositionChange={handleShoePositionChange}
            onScaleChange={handleShoeScaleChange}
            onRotationChange={handleShoeRotationChange}
            initialPosition={shoePosition}
            initialScale={shoeScale}
            initialRotation={shoeRotation}
          />
        )}

        <div className="absolute bottom-4 right-4 z-10 rounded-lg overflow-hidden shadow-2xl border-2 border-white">
          <div className="w-64 h-48">
            {performanceMode === 'high-performance' ? (
              <FaceMeshViewOptimized onHeadPoseUpdate={handleHeadPoseUpdate} targetFps={15} />
            ) : (
              <FaceMeshView onHeadPoseUpdate={handleHeadPoseUpdate} />
            )}
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white text-xs px-2 py-1 text-center">
            {performanceMode === 'high-performance' ? '⚡ Performance Mode' : '🎯 Precision Mode'}
          </div>
        </div>

        <div className="absolute bottom-4 left-4 z-10 flex flex-col gap-2">
          <button
            onClick={toggleFullscreen}
            className="p-1.5 bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded transition-colors backdrop-blur-sm"
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
          </button>

          <button
            onClick={toggleGameMode}
            className={`p-1.5 ${gameMode ? 'bg-purple-600' : 'bg-black bg-opacity-50'} hover:bg-opacity-70 text-white rounded transition-colors backdrop-blur-sm`}
            aria-label="Toggle game mode"
            title={gameMode ? 'Switch to shoe view' : 'Play PVZ game'}
          >
            <Gamepad2 size={14} />
          </button>

          <button
            onClick={() => setShowCalibration(true)}
            className="p-1.5 bg-black bg-opacity-50 hover:bg-opacity-70 text-white rounded transition-colors backdrop-blur-sm"
            aria-label="Calibration settings"
            title="Calibration settings"
          >
            <Settings size={14} />
          </button>

          <button
            onClick={toggleDebugMode}
            className={`p-1.5 ${debugMode ? 'bg-blue-600' : 'bg-black bg-opacity-50'} hover:bg-opacity-70 text-white rounded transition-colors backdrop-blur-sm`}
            aria-label="Toggle debug mode"
            title="Toggle debug mode"
          >
            <Bug size={14} />
          </button>

          <button
            onClick={togglePerformanceMode}
            className={`p-1.5 ${performanceMode === 'high-performance' ? 'bg-green-600' : 'bg-black bg-opacity-50'} hover:bg-opacity-70 text-white rounded transition-colors backdrop-blur-sm`}
            aria-label="Toggle performance mode"
            title={performanceMode === 'high-performance' ? 'Switch to precision mode (640x480)' : 'Switch to performance mode (320x240, 15fps)'}
          >
            <Zap size={14} />
          </button>
        </div>
      </main>

      {showCalibration && (
        <CalibrationWizard
          onComplete={handleCalibrationComplete}
          onSkip={() => setShowCalibration(false)}
          onClose={() => setShowCalibration(false)}
        />
      )}
    </div>
  );
}

export default App;



