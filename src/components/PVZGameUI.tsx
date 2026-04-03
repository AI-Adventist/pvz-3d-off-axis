import React, { useCallback } from 'react';
import { PlantType } from '../game/GameEngine';

interface PVZGameUIProps {
  sun: number;
  selectedPlant: PlantType | null;
  zombiesEaten: number;
  gameOver: boolean;
  gameActive: boolean;
  onSelectPlant: (type: PlantType | null) => void;
  onStartGame: () => void;
  onRestartGame: () => void;
}

const PLANT_CARDS: { type: PlantType; name: string; cost: number; emoji: string }[] = [
  { type: 'peashooter', name: 'Peashooter', cost: 100, emoji: '🌱' },
  { type: 'sunflower', name: 'Sunflower', cost: 50, emoji: '🌻' },
  { type: 'wall-nut', name: 'Wall-nut', cost: 50, emoji: '🥜' }
];

const PVZGameUI: React.FC<PVZGameUIProps> = ({
  sun,
  selectedPlant,
  zombiesEaten,
  gameOver,
  gameActive,
  onSelectPlant,
  onStartGame,
  onRestartGame
}) => {
  const handlePlantSelect = useCallback((type: PlantType) => {
    onSelectPlant(type === selectedPlant ? null : type);
  }, [selectedPlant, onSelectPlant]);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Top UI Bar */}
      <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-4 pointer-events-auto">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          {/* Sun Counter */}
          <div className="flex items-center gap-4 bg-yellow-600/80 px-6 py-3 rounded-lg backdrop-blur-sm">
            <span className="text-3xl">☀️</span>
            <span className="text-2xl font-bold text-white">{sun}</span>
          </div>

          {/* Plant Selection Cards */}
          <div className="flex gap-2">
            {PLANT_CARDS.map(card => (
              <button
                key={card.type}
                onClick={() => handlePlantSelect(card.type)}
                disabled={!gameActive || sun < card.cost}
                className={`
                  relative p-3 rounded-lg border-2 transition-all transform hover:scale-105
                  ${selectedPlant === card.type 
                    ? 'border-yellow-400 bg-yellow-600/60 scale-110' 
                    : 'border-green-700 bg-green-900/60'}
                  ${sun < card.cost ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                  ${!gameActive ? 'opacity-50' : ''}
                `}
              >
                <div className="text-3xl mb-1">{card.emoji}</div>
                <div className="text-xs text-white font-semibold">{card.name}</div>
                <div className="text-xs text-yellow-300 font-bold">{card.cost} ☀️</div>
              </button>
            ))}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 bg-purple-600/80 px-6 py-3 rounded-lg backdrop-blur-sm">
            <span className="text-xl">🧟</span>
            <span className="text-xl font-bold text-white">{zombiesEaten}</span>
          </div>
        </div>
      </div>

      {/* Game Over Screen */}
      {gameOver && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center pointer-events-auto">
          <div className="text-center">
            <h1 className="text-6xl font-bold text-red-500 mb-4">GAME OVER</h1>
            <p className="text-2xl text-white mb-8">Zombies Ate Your Brains!</p>
            <p className="text-xl text-yellow-400 mb-8">Zombies Defeated: {zombiesEaten}</p>
            <button
              onClick={onRestartGame}
              className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white text-2xl font-bold rounded-lg transition-colors"
            >
              Play Again
            </button>
          </div>
        </div>
      )}

      {/* Start Screen */}
      {!gameActive && !gameOver && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center pointer-events-auto">
          <div className="text-center">
            <h1 className="text-6xl font-bold text-green-500 mb-4">🌻 PVZ 3D 🧟</h1>
            <p className="text-xl text-white mb-2">Head-Tracking Stereo Edition</p>
            <p className="text-lg text-gray-300 mb-8 max-w-md">
              Move your head left/right for 3D effect!<br/>
              Plant defenses, collect sun, stop the zombies!
            </p>
            <button
              onClick={onStartGame}
              className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white text-2xl font-bold rounded-lg transition-colors"
            >
              Start Game
            </button>
          </div>
        </div>
      )}

      {/* Instructions (during game) */}
      {gameActive && !gameOver && (
        <div className="absolute bottom-4 left-4 bg-black/60 px-4 py-2 rounded-lg pointer-events-auto">
          <p className="text-white text-sm">
            <span className="text-yellow-400 font-bold">Click grid</span> to plant | 
            <span className="text-yellow-400 font-bold"> Click sun</span> to collect
          </p>
        </div>
      )}
    </div>
  );
};

export default PVZGameUI;
