export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Entity extends Point, Size {
  color: string;
  vx: number;
  vy: number;
}

export interface Obstacle extends Entity {
  id: number;
  vertices: Point[]; // Array of points relative to the center (0,0)
  rotation: number;
  rotationSpeed: number;
  damage: number;
}

export type PowerUpType = 'INVINCIBILITY' | 'SLOW_MOTION' | 'SHRINK';

export interface PowerUp extends Entity {
  id: number;
  type: PowerUpType;
}

export interface Player extends Entity {
  speed: number;
  currentHealth: number;
}

export interface GameConfig {
  spawnRate: number; // ms between spawns
  baseSpeed: number;
  speedMultiplier: number; // multiplier per second alive
}