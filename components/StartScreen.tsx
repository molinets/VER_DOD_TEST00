import React from 'react';

interface StartScreenProps {
  onStart: () => void;
  highScore: number;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart, highScore }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-700 shadow-2xl max-w-sm mx-4 animate-fade-in-up">
      <div className="mb-6 relative">
        <div className="w-16 h-16 bg-cyan-500 rounded animate-spin-slow absolute -top-4 -left-4 opacity-50 blur-lg"></div>
        <div className="w-16 h-16 bg-purple-500 rounded animate-reverse-spin absolute -bottom-4 -right-4 opacity-50 blur-lg"></div>
        <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 relative z-10 text-center uppercase italic tracking-tighter">
          Vertical<br/>Dodger
        </h1>
      </div>
      
      <div className="text-center space-y-4 mb-8">
        <p className="text-slate-300 text-sm">Tap Buttons or use Arrow Keys to Move</p>
        <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
           <p className="text-slate-400 text-xs uppercase">High Score</p>
           <p className="text-2xl font-bold text-yellow-400">{highScore}</p>
        </div>
      </div>

      <button
        onClick={onStart}
        className="group relative px-8 py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-full transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-lg shadow-cyan-500/30 overflow-hidden"
      >
        <span className="relative z-10 text-lg tracking-wider">START GAME</span>
        <div className="absolute inset-0 h-full w-full scale-0 rounded-full transition-all duration-300 group-hover:scale-100 group-hover:bg-cyan-400/30"></div>
      </button>
    </div>
  );
};
