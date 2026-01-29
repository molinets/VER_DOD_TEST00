import React, { useRef, useEffect, useCallback } from 'react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  PLAYER_SIZE, 
  PLAYER_SPEED, 
  PLAYER_COLOR, 
  PLAYER_MAX_HEALTH,
  OBSTACLE_MIN_SIZE, 
  OBSTACLE_MAX_SIZE, 
  OBSTACLE_TYPES, 
  INITIAL_SPAWN_RATE, 
  INITIAL_GAME_SPEED, 
  SPEED_INCREMENT, 
  POWERUP_SIZE, 
  POWERUP_SPEED_BONUS, 
  POWERUP_SPAWN_MIN_INTERVAL, 
  POWERUP_SPAWN_MAX_INTERVAL, 
  POWERUP_TYPES_CONFIG, 
  LEVEL_DURATION, 
  LEVEL_TRANSITION_DURATION, 
  MAX_LEVEL, 
  DAMAGE_INCREMENT_PER_LEVEL
} from '../constants';
import { GameState, Player, Obstacle, PowerUp, Point, PowerUpType } from '../types';

interface GameCanvasProps {
  gameState: GameState;
  onGameOver: (score: number) => void;
  onScoreUpdate: (score: number) => void;
  onHealthUpdate: (health: number) => void;
  onHit: (damage: number) => void;
  onLevelUpdate: (level: number) => void;
}

// Helper to generate irregular polygon vertices
const generateIrregularPolygon = (radius: number): Point[] => {
  const numVertices = Math.floor(Math.random() * 5) + 6; // 6 to 10 vertices
  const vertices: Point[] = [];
  
  // Sort angles to prevent self-intersection (makes a convex-ish hull)
  const angles: number[] = [];
  for (let i = 0; i < numVertices; i++) {
    angles.push(Math.random() * Math.PI * 2);
  }
  angles.sort((a, b) => a - b);

  for (let i = 0; i < numVertices; i++) {
    // Vary the radius significantly to create "shards" or "geographic" looks
    const r = radius * (0.5 + Math.random() * 0.7); 
    const angle = angles[i];
    vertices.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r
    });
  }
  return vertices;
};

// Helper to render the game state
const renderGame = (
  ctx: CanvasRenderingContext2D, 
  player: Player, 
  obstacles: Obstacle[], 
  powerUps: PowerUp[], 
  activeEffects: { invincibleUntil: number, slowMotionUntil: number, shrinkUntil: number },
  isTransitioning: boolean,
  transitionTimer: number
) => {
  // Clear Canvas
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Draw Grid
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  for (let i = 0; i < CANVAS_WIDTH; i += 50) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let i = 0; i < CANVAS_HEIGHT; i += 50) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(CANVAS_WIDTH, i);
    ctx.stroke();
  }

  // Draw PowerUps (Colored Flashy Balls)
  powerUps.forEach(p => {
    ctx.save();
    ctx.translate(p.x + p.width/2, p.y + p.height/2);
    
    // Flash effect
    const pulse = 1 + Math.sin(Date.now() / 100) * 0.2;
    ctx.scale(pulse, pulse);
    
    ctx.beginPath();
    ctx.arc(0, 0, p.width/2, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 20;
    ctx.fill();
    ctx.restore();
  });

  // Draw Player
  ctx.save();
  ctx.fillStyle = player.color;
  ctx.shadowBlur = 15;
  ctx.shadowColor = player.color;
  
  // Draw Invincibility Shield
  const isInvincible = Date.now() < activeEffects.invincibleUntil;
  if (isInvincible) {
     const shieldPulse = 1 + Math.sin(Date.now() / 50) * 0.1;
     ctx.shadowColor = '#ffffff';
     ctx.shadowBlur = 20;
     ctx.strokeStyle = '#ffffff';
     ctx.lineWidth = 3;
     ctx.beginPath();
     ctx.arc(player.x + player.width/2, player.y + player.height/2, (player.width/1.5) * shieldPulse, 0, Math.PI * 2);
     ctx.stroke();
  }

  ctx.fillRect(player.x, player.y, player.width, player.height);
  ctx.restore();

  // Draw Obstacles
  obstacles.forEach(obs => {
    ctx.save();
    
    // Translate to center of obstacle to rotate
    const centerX = obs.x + obs.width / 2;
    const centerY = obs.y + obs.height / 2;
    ctx.translate(centerX, centerY);
    ctx.rotate(obs.rotation);

    ctx.fillStyle = obs.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = obs.color;
    
    ctx.beginPath();
    if (obs.vertices.length > 0) {
      ctx.moveTo(obs.vertices[0].x, obs.vertices[0].y);
      for (let i = 1; i < obs.vertices.length; i++) {
        ctx.lineTo(obs.vertices[i].x, obs.vertices[i].y);
      }
    }
    ctx.closePath();
    ctx.fill();
    
    // Add a lighter border to make the "GIS feature" look distinct
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  });

  // Draw Active PowerUp Timers (Top Left)
  let timerOffsetY = 20;
  const now = Date.now();
  
  const drawTimer = (until: number, config: { color: string; label: string }) => {
     if (now < until) {
        const remaining = Math.ceil((until - now) / 100) / 10;
        ctx.font = 'bold 20px monospace';
        ctx.fillStyle = config.color;
        ctx.shadowColor = config.color;
        ctx.shadowBlur = 10;
        ctx.textAlign = 'left';
        ctx.fillText(`${config.label}: ${remaining.toFixed(1)}s`, 20, timerOffsetY);
        timerOffsetY += 30;
        ctx.shadowBlur = 0;
     }
  };

  drawTimer(activeEffects.invincibleUntil, POWERUP_TYPES_CONFIG.INVINCIBILITY);
  drawTimer(activeEffects.slowMotionUntil, POWERUP_TYPES_CONFIG.SLOW_MOTION);
  drawTimer(activeEffects.shrinkUntil, POWERUP_TYPES_CONFIG.SHRINK);

  // Draw Level Transition Overlay
  if (isTransitioning) {
    const secondsLeft = Math.ceil((LEVEL_TRANSITION_DURATION - transitionTimer) / 1000);
    
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Level Complete Text
    ctx.font = 'bold 48px monospace';
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 20;
    ctx.fillText('LEVEL COMPLETED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 50);
    
    // Countdown Text
    ctx.font = 'bold 36px monospace';
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`NEXT LEVEL IN ${secondsLeft}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
    ctx.restore();
  }
};

export const GameCanvas: React.FC<GameCanvasProps> = ({ 
  gameState, 
  onGameOver, 
  onScoreUpdate, 
  onHealthUpdate, 
  onHit,
  onLevelUpdate
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Store callbacks in a ref to avoid dependencies in the game loop
  const callbacksRef = useRef({ onGameOver, onScoreUpdate, onHealthUpdate, onHit, onLevelUpdate });
  useEffect(() => {
    callbacksRef.current = { onGameOver, onScoreUpdate, onHealthUpdate, onHit, onLevelUpdate };
  }, [onGameOver, onScoreUpdate, onHealthUpdate, onHit, onLevelUpdate]);

  // Game state refs
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const scoreAtLevelStartRef = useRef<number>(0);
  const gameSpeedRef = useRef<number>(INITIAL_GAME_SPEED);
  const lastSpawnTimeRef = useRef<number>(0);
  
  // Level refs
  const levelRef = useRef<number>(1);
  const levelTimerRef = useRef<number>(0);
  const transitionTimerRef = useRef<number>(0);
  const isTransitioningRef = useRef<boolean>(false);

  // PowerUp refs
  const powerUpsRef = useRef<PowerUp[]>([]);
  const nextPowerUpSpawnTimeRef = useRef<number>(0);
  const invincibleUntilRef = useRef<number>(0);
  const slowMotionUntilRef = useRef<number>(0);
  const shrinkUntilRef = useRef<number>(0);

  const playerRef = useRef<Player>({
    x: CANVAS_WIDTH / 2 - PLAYER_SIZE / 2,
    y: CANVAS_HEIGHT - PLAYER_SIZE - 10,
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    vx: 0,
    vy: 0,
    speed: PLAYER_SPEED,
    color: PLAYER_COLOR,
    currentHealth: PLAYER_MAX_HEALTH
  });
  
  const obstaclesRef = useRef<Obstacle[]>([]);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Initialize Game
  const initGame = useCallback(() => {
    scoreRef.current = 0;
    scoreAtLevelStartRef.current = 0;
    gameSpeedRef.current = INITIAL_GAME_SPEED;
    obstaclesRef.current = [];
    powerUpsRef.current = [];
    
    // Reset Effects
    invincibleUntilRef.current = 0;
    slowMotionUntilRef.current = 0;
    shrinkUntilRef.current = 0;
    
    // Level Reset
    levelRef.current = 1;
    levelTimerRef.current = 0;
    transitionTimerRef.current = 0;
    isTransitioningRef.current = false;
    
    playerRef.current.x = CANVAS_WIDTH / 2 - PLAYER_SIZE / 2;
    playerRef.current.currentHealth = PLAYER_MAX_HEALTH;
    
    lastTimeRef.current = 0;
    lastSpawnTimeRef.current = 0;
    nextPowerUpSpawnTimeRef.current = performance.now() + Math.random() * (POWERUP_SPAWN_MAX_INTERVAL - POWERUP_SPAWN_MIN_INTERVAL) + POWERUP_SPAWN_MIN_INTERVAL;

    callbacksRef.current.onScoreUpdate(0);
    callbacksRef.current.onHealthUpdate(PLAYER_MAX_HEALTH);
    callbacksRef.current.onLevelUpdate(1);
  }, []);

  // Game Loop
  const update = useCallback((time: number) => {
    if (gameState !== GameState.PLAYING) return;

    if (lastTimeRef.current === 0) {
      lastTimeRef.current = time;
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;
    const cappedDelta = Math.min(deltaTime, 100); 
    const timeScale = cappedDelta / 16.67;

    // 1. Difficulty & Speed
    // Calculate speed based on score relative to the start of the current level
    const currentLevelScore = scoreRef.current - scoreAtLevelStartRef.current;
    gameSpeedRef.current = INITIAL_GAME_SPEED + (currentLevelScore * SPEED_INCREMENT);
    
    const isInvincible = Date.now() < invincibleUntilRef.current;
    const isSlowMotion = Date.now() < slowMotionUntilRef.current;
    const isShrink = Date.now() < shrinkUntilRef.current;

    // 2. Level Logic
    if (isTransitioningRef.current) {
        // Handle Transition Timer
        transitionTimerRef.current += cappedDelta;
        if (transitionTimerRef.current >= LEVEL_TRANSITION_DURATION) {
            // End Transition, Increment Level
            isTransitioningRef.current = false;
            transitionTimerRef.current = 0;
            levelTimerRef.current = 0;
            
            if (levelRef.current < MAX_LEVEL) {
              levelRef.current += 1;
              callbacksRef.current.onLevelUpdate(levelRef.current);
              // Reset baseline score for speed calculation for the new level
              scoreAtLevelStartRef.current = scoreRef.current;
            }
            
            // Reset spawn timer to avoid instant burst
            lastSpawnTimeRef.current = time; 
        }
    } else {
        // Handle Level Timer
        if (levelRef.current < MAX_LEVEL) {
          levelTimerRef.current += cappedDelta;
          if (levelTimerRef.current >= LEVEL_DURATION) {
              isTransitioningRef.current = true;
              transitionTimerRef.current = 0;
          }
        }
    }

    // 3. Player Movement
    const player = playerRef.current;
    if (keysPressed.current['ArrowLeft']) {
      player.x -= player.speed * timeScale;
    }
    if (keysPressed.current['ArrowRight']) {
      player.x += player.speed * timeScale;
    }

    // Boundary Checks
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > CANVAS_WIDTH) player.x = CANVAS_WIDTH - player.width;

    // 4. Obstacle Spawning (Only if not transitioning)
    if (!isTransitioningRef.current) {
      const currentSpawnRate = Math.max(200, INITIAL_SPAWN_RATE - (scoreRef.current * 20));
      
      if (time - lastSpawnTimeRef.current > currentSpawnRate) {
        let size = Math.random() * (OBSTACLE_MAX_SIZE - OBSTACLE_MIN_SIZE) + OBSTACLE_MIN_SIZE;
        
        // Apply Shrink Effect to new spawns
        if (isShrink) {
            size *= POWERUP_TYPES_CONFIG.SHRINK.sizeFactor;
        }

        const x = Math.random() * (CANVAS_WIDTH - size);
        
        const typeIndex = Math.floor(Math.random() * OBSTACLE_TYPES.length);
        const type = OBSTACLE_TYPES[typeIndex];

        // Apply Level Damage Multiplier
        const levelDamageMultiplier = 1 + ((levelRef.current - 1) * DAMAGE_INCREMENT_PER_LEVEL);
        const adjustedDamage = Math.ceil(type.damage * levelDamageMultiplier);

        const rotationSpeed = (Math.random() * 0.1 - 0.05);
        const vertices = generateIrregularPolygon(size / 2);

        obstaclesRef.current.push({
          id: Date.now() + Math.random(),
          x,
          y: -size,
          width: size,
          height: size,
          color: type.color,
          damage: adjustedDamage,
          vx: 0,
          vy: gameSpeedRef.current + (Math.random() * 2),
          vertices,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed
        });
        lastSpawnTimeRef.current = time;
      }
    }

    // 4b. PowerUp Spawning
    if (!isTransitioningRef.current && time > nextPowerUpSpawnTimeRef.current) {
        const x = Math.random() * (CANVAS_WIDTH - POWERUP_SIZE);
        
        // Random PowerUp Type
        const roll = Math.random();
        let type: PowerUpType = 'SLOW_MOTION';
        let config: { color: string } = POWERUP_TYPES_CONFIG.SLOW_MOTION;
        
        if (roll > 0.7) {
            type = 'INVINCIBILITY';
            config = POWERUP_TYPES_CONFIG.INVINCIBILITY;
        } else if (roll > 0.35) {
            type = 'SHRINK';
            config = POWERUP_TYPES_CONFIG.SHRINK;
        }

        powerUpsRef.current.push({
            id: Date.now() + Math.random(),
            x,
            y: -POWERUP_SIZE,
            width: POWERUP_SIZE,
            height: POWERUP_SIZE,
            vx: 0,
            vy: gameSpeedRef.current + POWERUP_SPEED_BONUS,
            color: config.color,
            type: type
        });
        
        nextPowerUpSpawnTimeRef.current = time + Math.random() * (POWERUP_SPAWN_MAX_INTERVAL - POWERUP_SPAWN_MIN_INTERVAL) + POWERUP_SPAWN_MIN_INTERVAL;
    }

    // 5. Update Obstacles & Collision Detection
    for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
      const obs = obstaclesRef.current[i];
      
      // Apply Slow Motion Multiplier to Movement
      const speedMult = isSlowMotion ? POWERUP_TYPES_CONFIG.SLOW_MOTION.speedFactor : 1;
      
      obs.y += obs.vy * speedMult * timeScale;
      obs.rotation += obs.rotationSpeed * speedMult * timeScale;

      if (obs.y > CANVAS_HEIGHT) {
        obstaclesRef.current.splice(i, 1);
        scoreRef.current += 1;
        callbacksRef.current.onScoreUpdate(scoreRef.current);
        continue;
      }

      // Collision Check
      const hitBoxSize = obs.width * 0.6;
      const centerX = obs.x + obs.width / 2;
      const centerY = obs.y + obs.height / 2;
      
      const playerCenterX = player.x + player.width / 2;
      const playerCenterY = player.y + player.height / 2;

      const dx = centerX - playerCenterX;
      const dy = centerY - playerCenterY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < (hitBoxSize / 2) + (player.width / 2)) {
         if (isInvincible) {
             obstaclesRef.current.splice(i, 1);
         } else {
             // HIT!
             player.currentHealth -= obs.damage;
             if (player.currentHealth < 0) player.currentHealth = 0;
             callbacksRef.current.onHealthUpdate(player.currentHealth);
             callbacksRef.current.onHit(obs.damage);
             obstaclesRef.current.splice(i, 1);

             if (player.currentHealth <= 0) {
               callbacksRef.current.onGameOver(scoreRef.current);
               return;
             }
         }
      }
    }

    // 6. Update PowerUps & Collision
    for (let i = powerUpsRef.current.length - 1; i >= 0; i--) {
        const p = powerUpsRef.current[i];
        p.y += p.vy * timeScale;
        
        if (p.y > CANVAS_HEIGHT) {
            powerUpsRef.current.splice(i, 1);
            continue;
        }

        // Circular Collision
        const radius = p.width / 2;
        const centerX = p.x + radius;
        const centerY = p.y + radius;
        const playerCenterX = player.x + player.width / 2;
        const playerCenterY = player.y + player.height / 2;

        const dx = centerX - playerCenterX;
        const dy = centerY - playerCenterY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < radius + (player.width / 2)) {
            // Collected!
            const now = Date.now();
            
            if (p.type === 'INVINCIBILITY') {
                invincibleUntilRef.current = now + POWERUP_TYPES_CONFIG.INVINCIBILITY.duration;
            } else if (p.type === 'SLOW_MOTION') {
                slowMotionUntilRef.current = now + POWERUP_TYPES_CONFIG.SLOW_MOTION.duration;
                scoreRef.current += POWERUP_TYPES_CONFIG.SLOW_MOTION.scoreBonus!;
                callbacksRef.current.onScoreUpdate(scoreRef.current);
            } else if (p.type === 'SHRINK') {
                shrinkUntilRef.current = now + POWERUP_TYPES_CONFIG.SHRINK.duration;
                player.currentHealth = Math.min(PLAYER_MAX_HEALTH, player.currentHealth + POWERUP_TYPES_CONFIG.SHRINK.hpBonus!);
                callbacksRef.current.onHealthUpdate(player.currentHealth);
                
                // Instantly shrink existing obstacles
                obstaclesRef.current.forEach(obs => {
                    const factor = POWERUP_TYPES_CONFIG.SHRINK.sizeFactor!;
                    obs.width *= factor;
                    obs.height *= factor;
                    obs.x += (obs.width / factor - obs.width) / 2; // Center adjustments (roughly)
                    // Scale vertices
                    obs.vertices.forEach(v => {
                        v.x *= factor;
                        v.y *= factor;
                    });
                });
            }

            powerUpsRef.current.splice(i, 1);
        }
    }

    // 7. Render
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        renderGame(
            ctx, 
            playerRef.current, 
            obstaclesRef.current, 
            powerUpsRef.current, 
            {
                invincibleUntil: invincibleUntilRef.current,
                slowMotionUntil: slowMotionUntilRef.current,
                shrinkUntil: shrinkUntilRef.current
            },
            isTransitioningRef.current, 
            transitionTimerRef.current
        );
      }
    }

    requestRef.current = requestAnimationFrame(update);
  }, [gameState]); 

  // Lifecycle
  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      initGame();
      requestRef.current = requestAnimationFrame(update);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, initGame, update]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-slate-900">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="max-w-full max-h-full object-contain shadow-2xl shadow-cyan-900/20"
        style={{ aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}` }}
      />
      
      {/* On-screen Controls */}
      {gameState === GameState.PLAYING && (
         <div className="absolute bottom-6 left-0 right-0 px-4 flex justify-between gap-4 z-20">
            <button
               className="flex-1 h-24 rounded-2xl bg-white/10 active:bg-white/20 border-2 border-white/10 backdrop-blur-sm flex items-center justify-center transition-all touch-none select-none active:scale-95 group"
               onMouseDown={() => keysPressed.current['ArrowLeft'] = true}
               onMouseUp={() => keysPressed.current['ArrowLeft'] = false}
               onMouseLeave={() => keysPressed.current['ArrowLeft'] = false}
               onTouchStart={(e) => { e.preventDefault(); keysPressed.current['ArrowLeft'] = true; }}
               onTouchEnd={(e) => { e.preventDefault(); keysPressed.current['ArrowLeft'] = false; }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-12 h-12 text-white/50 group-active:text-white group-hover:text-white transition-colors">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
            <button
               className="flex-1 h-24 rounded-2xl bg-white/10 active:bg-white/20 border-2 border-white/10 backdrop-blur-sm flex items-center justify-center transition-all touch-none select-none active:scale-95 group"
               onMouseDown={() => keysPressed.current['ArrowRight'] = true}
               onMouseUp={() => keysPressed.current['ArrowRight'] = false}
               onMouseLeave={() => keysPressed.current['ArrowRight'] = false}
               onTouchStart={(e) => { e.preventDefault(); keysPressed.current['ArrowRight'] = true; }}
               onTouchEnd={(e) => { e.preventDefault(); keysPressed.current['ArrowRight'] = false; }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-12 h-12 text-white/50 group-active:text-white group-hover:text-white transition-colors">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
         </div>
      )}
    </div>
  );
};