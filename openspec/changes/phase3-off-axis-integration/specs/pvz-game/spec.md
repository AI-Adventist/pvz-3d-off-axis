## ADDED Requirements

### Requirement: Off-Axis Projection Integration
The PVZ 3D game SHALL integrate off-axis camera projection for stereoscopic parallax effect.

#### Scenario: Head movement produces parallax
- **GIVEN** the game is running with head tracking enabled
- **WHEN** the user moves their head left/right
- **THEN** the game scene shifts with different parallax for different depth layers

#### Scenario: Depth layer separation
- **GIVEN** plants at z=-0.1, zombies at z=-0.2, grid at z=0
- **WHEN** head moves
- **THEN** each layer moves at different speed creating 3D effect

### Requirement: Head Pose Data Integration
The system SHALL receive and process head pose data in real-time.

#### Scenario: Real-time head tracking
- **GIVEN** camera is capturing face landmarks
- **WHEN** head position changes
- **THEN** ThreeViewPVZ receives updated headPose within 50ms

#### Scenario: Head tracking loss
- **GIVEN** camera loses face detection
- **WHEN** headPose becomes null
- **THEN** camera resets to default position smoothly

### Requirement: Parallax Calibration
The system SHALL provide parallax intensity adjustment.

#### Scenario: Parallax strength adjustment
- **GIVEN** user accesses calibration settings
- **WHEN** user adjusts parallax slider
- **THEN** effect intensity changes in real-time