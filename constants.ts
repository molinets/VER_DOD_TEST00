export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const PLAYER_SIZE = 40;
export const PLAYER_SPEED = 7;
export const PLAYER_COLOR = '#06b6d4'; // Cyan-500
export const PLAYER_MAX_HEALTH = 100;

// Doubled sizes
export const OBSTACLE_MIN_SIZE = 100;
export const OBSTACLE_MAX_SIZE = 220;

// 3 Types of obstacles with specific damage values
export const OBSTACLE_TYPES = [
  { color: '#4ade80', damage: 10 }, // Green - Low Damage
  { color: '#fb923c', damage: 20 }, // Orange - Medium Damage
  { color: '#ef4444', damage: 40 }, // Red - High Damage
];

// Increased by 20% (800 * 1.2 = 960) to make them scarcer
export const INITIAL_SPAWN_RATE = 960; 
export const INITIAL_GAME_SPEED = 4;
export const SPEED_INCREMENT = 0.05; // Amount to increase speed by every second

export const STORAGE_KEY_HIGHSCORE = 'vertical_dodger_highscore';

// Power-Up Configuration
export const POWERUP_SIZE = 30;
export const POWERUP_SPEED_BONUS = 3; // Faster than obstacles
export const POWERUP_SPAWN_MIN_INTERVAL = 5000; // 5 seconds
export const POWERUP_SPAWN_MAX_INTERVAL = 15000; // 15 seconds

export const POWERUP_TYPES_CONFIG = {
  INVINCIBILITY: { 
    color: '#00ff00', 
    duration: 5000,
    label: 'INVINCIBLE'
  },
  SLOW_MOTION: { 
    color: '#3b82f6', 
    duration: 15000, 
    scoreBonus: 10,
    speedFactor: 0.5,
    label: 'SLOW MO'
  },
  SHRINK: { 
    color: '#d946ef', 
    duration: 15000, 
    hpBonus: 20,
    sizeFactor: 0.5, // Shrink to 50%
    label: 'MINI SIZE'
  }
};

// Level Configuration
export const LEVEL_DURATION = 30000; // 30 seconds
export const LEVEL_TRANSITION_DURATION = 5000; // 5 seconds
export const MAX_LEVEL = 3;
export const DAMAGE_INCREMENT_PER_LEVEL = 0.10; // 10% increase per level