import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { StartScreen } from './components/StartScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { GameState } from './types';
import { STORAGE_KEY_HIGHSCORE, PLAYER_MAX_HEALTH } from './constants';

interface DamageMessage {
  id: number;
  text: string;
}

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [health, setHealth] = useState(PLAYER_MAX_HEALTH);
  const [level, setLevel] = useState(1);
  const [isShaking, setIsShaking] = useState(false);
  const [damageMessages, setDamageMessages] = useState<DamageMessage[]>([]);
  
  // Use a ref to access the latest high score in callbacks without adding dependencies
  const highScoreRef = useRef(0);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY_HIGHSCORE);
    if (stored) {
      const parsed = parseInt(stored, 10);
      setHighScore(parsed);
      highScoreRef.current = parsed;
    }
  }, []);

  const startGame = useCallback(() => {
    setScore(0);
    setHealth(PLAYER_MAX_HEALTH);
    setLevel(1);
    setGameState(GameState.PLAYING);
    setDamageMessages([]);
  }, []);

  const handleGameOver = useCallback((finalScore: number) => {
    setScore(finalScore);
    if (finalScore > highScoreRef.current) {
      setHighScore(finalScore);
      highScoreRef.current = finalScore;
      localStorage.setItem(STORAGE_KEY_HIGHSCORE, finalScore.toString());
    }
    setGameState(GameState.GAME_OVER);
  }, []);

  const handleHit = useCallback((damage: number) => {
    // Trigger Shake
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);

    // Trigger Damage Message
    const id = Date.now();
    setDamageMessages(prev => [...prev, { id, text: `You got hit! Minus ${damage} points!` }]);
    
    // Remove message after animation
    setTimeout(() => {
      setDamageMessages(prev => prev.filter(msg => msg.id !== id));
    }, 1500);
  }, []);

  return (
    <div className="relative w-full h-screen flex flex-row items-stretch justify-center bg-slate-900 text-white overflow-hidden font-mono">
      
      {/* Game Area (Left/Center) */}
      <div className={`relative flex-grow h-full overflow-hidden ${isShaking ? 'animate-shake' : ''}`}>
        <GameCanvas 
          gameState={gameState} 
          onGameOver={handleGameOver} 
          onScoreUpdate={setScore}
          onHealthUpdate={setHealth}
          onHit={handleHit}
          onLevelUpdate={setLevel}
        />

        {/* Floating Damage Text Overlay */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-30">
          {damageMessages.map(msg => (
            <div key={msg.id} className="absolute top-1/3 animate-damage-text">
               <h2 className="text-3xl md:text-5xl font-black text-red-500 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] stroke-white tracking-tighter text-center">
                 {msg.text}
               </h2>
            </div>
          ))}
        </div>

        {/* Controls Hint */}
        {gameState === GameState.PLAYING && (
           <div className="absolute bottom-4 left-0 right-0 text-center opacity-50 pb-32 pointer-events-none hidden md:block z-10">
              <p className="text-sm">Tap buttons or use <span className="font-bold border px-1 rounded mx-1">←</span> <span className="font-bold border px-1 rounded mx-1">→</span> to move</p>
           </div>
        )}
      </div>

      {/* Right Sidebar HUD */}
      <div className="flex-shrink-0 w-24 md:w-32 h-full bg-slate-800 border-l border-slate-700 shadow-2xl z-20 flex flex-col items-center py-6 gap-6">
        
        {/* Score Display */}
        <div className="flex flex-col items-center gap-1 w-full px-2 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Score</p>
          <p className="text-xl font-bold text-cyan-400">{Math.floor(score)}</p>
        </div>

        <div className="w-full h-px bg-slate-700"></div>

        {/* Level Display */}
        <div className="flex flex-col items-center gap-1 w-full px-2 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Level</p>
          <p className="text-2xl font-black text-white">{level}</p>
        </div>

        <div className="w-full h-px bg-slate-700"></div>

        {/* High Score */}
        <div className="flex flex-col items-center gap-1 w-full px-2 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Best</p>
          <p className="text-lg font-bold text-yellow-400">{highScore}</p>
        </div>

        <div className="w-full h-px bg-slate-700"></div>

        {/* Vertical Health Bar */}
        <div className="flex-grow flex flex-col items-center w-full gap-2 relative">
          <span className="text-[10px] text-slate-400 uppercase font-bold absolute -top-1">HP</span>
          <div className="relative w-6 md:w-8 flex-grow bg-slate-900 rounded-full overflow-hidden border border-slate-600 my-4">
             <div className="absolute bottom-0 left-0 right-0 transition-all duration-300 ease-out"
                  style={{ 
                    height: `${(health / PLAYER_MAX_HEALTH) * 100}%`,
                    backgroundColor: health > 50 ? '#22c55e' : health > 25 ? '#f97316' : '#dc2626'
                  }}
             >
                {/* Shine effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
             </div>
          </div>
          <span className="text-xs font-bold text-slate-300 mb-2">{Math.ceil(health)}</span>
        </div>
      </div>

      {/* Menus - Pointer events enabled (Overlay on top of everything) */}
      <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center">
        <div className="pointer-events-auto">
          {gameState === GameState.START && (
            <StartScreen onStart={startGame} highScore={highScore} />
          )}
          {gameState === GameState.GAME_OVER && (
            <GameOverScreen score={score} highScore={highScore} onRestart={startGame} />
          )}
        </div>
      </div>
    </div>
  );
};

export default App;