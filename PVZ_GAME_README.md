# PVZ 3D - Head-Tracking Stereo Game

🌻 **Plants vs Zombies 3D** - A stereo game experience using head tracking!

## Features Implemented

### 🎮 Core Gameplay
- ✅ **Plant Selection**: Choose from 3 plant types
  - 🌱 Peashooter (100 sun) - Shoots peas at zombies
  - 🌻 Sunflower (50 sun) - Produces sun over time
  - 🥜 Wall-nut (50 sun) - High health barrier

- ✅ **Zombie Types**
  - 🧟 Normal Zombie (200 HP)
  - 🧟‍♂️ Conehead Zombie (560 HP)

- ✅ **Game Mechanics**
  - Sun collection (natural drops + sunflower production)
  - Plant planting on grid
  - Automatic pea shooting
  - Zombie movement and plant eating
  - Collision detection
  - Game over when zombies reach left edge

### 🎨 Visual Features
- ✅ 5x9 game grid with alternating colors
- ✅ Emoji-based character rendering
- ✅ Health-based scaling for plants
- ✅ Eating animation for zombies
- ✅ Glowing sun drops
- ✅ Pea projectiles

### 🎯 3D Stereo Effect
- ✅ Head tracking parallax
- ✅ Layer depth perception
- ✅ Smooth camera movement

### 📱 UI Elements
- ✅ Sun counter with icon
- ✅ Plant selection cards with costs
- ✅ Zombie kill counter
- ✅ Start screen with instructions
- ✅ Game over screen with restart
- ✅ Responsive design

## How to Play

1. **Start the Game**: Click the game controller icon (🎮) in the bottom left
2. **Begin**: Click "Start Game" on the welcome screen
3. **Collect Sun**: Click on falling sun drops ☀️
4. **Plant Defenses**: 
   - Select a plant from the top card bar
   - Click on any grid cell to plant
5. **Defend**: Stop zombies from reaching the left side!

## Controls

- **Mouse Click**: Select plants, collect sun, plant on grid
- **Head Movement**: Move head left/right for 3D stereo effect

## Technical Stack

- React 18 + TypeScript
- Vite build system
- TailwindCSS for UI styling
- Custom game engine (no external game libraries)

## Performance

- Optimized game loop with requestAnimationFrame
- Efficient state management
- Smooth 60 FPS rendering

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Project Structure

```
src/
├── game/
│   ├── GameEngine.ts    # Core game logic
│   └── index.ts         # Exports
├── components/
│   ├── PVZGameView.tsx  # Main game component
│   └── PVZGameUI.tsx    # UI overlay
└── App.tsx              # Integration with main app
```

## Future Enhancements

- 🎵 Sound effects and background music
- 🎨 Custom 3D models instead of emojis
- 📊 Multiple levels with increasing difficulty
- 🏆 Score system and leaderboards
- 🌟 Special plants (Cherry Bomb, Peashooter upgrades)
- 🧟 More zombie types (Buckethead, Football, etc.)

---

**Built with ❤️ for the off-axis-sneaker project**
