import React from 'react';

interface GameOverScreenProps {
  score: number;
  highScore: number;
  onRestart: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({ score, highScore, onRestart }) => {
  const isNewRecord = score >= highScore && score > 0;

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-slate-900/95 backdrop-blur-md rounded-2xl border border-red-500/30 shadow-2xl shadow-red-900/20 max-w-sm mx-4 animate-bounce-in">
      <h2 className="text-4xl font-black text-white mb-2 tracking-tight">GAME OVER</h2>
      
      {isNewRecord && (
        <div className="mb-4 px-3 py-1 bg-yellow-500/20 text-yellow-300 text-xs font-bold uppercase rounded-full border border-yellow-500/50 animate-pulse">
          New High Score!
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 w-full mb-8">
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center">
          <p className="text-slate-400 text-xs uppercase mb-1">Score</p>
          <p className="text-3xl font-bold text-white">{score}</p>
        </div>
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center">
          <p className="text-slate-400 text-xs uppercase mb-1">Best</p>
          <p className="text-3xl font-bold text-yellow-400">{highScore}</p>
        </div>
      </div>

      <button
        onClick={onRestart}
        className="w-full px-8 py-3 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-lg transition-colors border border-slate-600 hover:border-slate-500"
      >
        TRY AGAIN
      </button>
    </div>
  );
};
