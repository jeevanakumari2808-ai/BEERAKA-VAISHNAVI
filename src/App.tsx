/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Trophy, Gamepad2, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const GRID_SIZE = 20;
const CELL_SIZE = 100 / GRID_SIZE;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 120;

const TRACKS = [
  { id: 1, title: 'Neon Drift', artist: 'AI Gen', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', cover: 'https://picsum.photos/seed/neondrift/400/400' },
  { id: 2, title: 'Cybernetic Pulse', artist: 'AI Gen', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', cover: 'https://picsum.photos/seed/cyberpulse/400/400' },
  { id: 3, title: 'Digital Horizon', artist: 'AI Gen', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', cover: 'https://picsum.photos/seed/digitalhorizon/400/400' },
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);

  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const directionRef = useRef(direction);
  directionRef.current = direction;

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => console.error("Audio play failed:", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const handleNextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const handlePrevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  const handleTrackEnded = () => handleNextTrack();

  // --- Snake Game Logic ---
  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const handleDirectionInput = useCallback((newDir: {x: number, y: number}) => {
    if (directionRef.current.x !== 0 && newDir.x !== 0) return;
    if (directionRef.current.y !== 0 && newDir.y !== 0) return;
    setDirection(newDir);
    if (!isGameRunning && !gameOver) setIsGameRunning(true);
  }, [isGameRunning, gameOver]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }

    if (!isGameRunning && !gameOver && e.key === ' ') {
      setIsGameRunning(true);
      return;
    }

    if (gameOver && e.key === ' ') {
      resetGame();
      return;
    }

    if (e.key === 'ArrowUp') handleDirectionInput({ x: 0, y: -1 });
    if (e.key === 'ArrowDown') handleDirectionInput({ x: 0, y: 1 });
    if (e.key === 'ArrowLeft') handleDirectionInput({ x: -1, y: 0 });
    if (e.key === 'ArrowRight') handleDirectionInput({ x: 1, y: 0 });
  }, [isGameRunning, gameOver, handleDirectionInput]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameRunning(true);
  };

  useEffect(() => {
    if (!isGameRunning || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = { x: head.x + directionRef.current.x, y: head.y + directionRef.current.y };

        // Wall collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          setIsGameRunning(false);
          return prevSnake;
        }

        // Self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          setIsGameRunning(false);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => {
            const newScore = s + 10;
            if (newScore > highScore) setHighScore(newScore);
            return newScore;
          });
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(intervalId);
  }, [isGameRunning, gameOver, food, highScore, generateFood]);

  return (
    <div id="app-root" className="min-h-screen bg-[#050505] text-white font-sans flex flex-col items-center p-4 md:p-8 relative overflow-x-hidden">
      {/* Atmospheric background */}
      <div id="atmosphere-bg" className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] bg-cyan-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-pink-500/10 rounded-full blur-[120px]" />
      </div>

      <header id="app-header" className="w-full max-w-6xl flex flex-col md:flex-row justify-between items-center z-10 mb-8 gap-4">
        <div id="brand-container" className="flex items-center gap-3">
          <Gamepad2 id="brand-icon" className="w-8 h-8 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
          <h1 id="app-title" className="font-display text-3xl md:text-4xl font-bold tracking-tight text-white uppercase">
            Neon<span className="text-cyan-400">Snake</span>
          </h1>
        </div>
        <div id="score-board" className="flex gap-8 bg-[#151619] border border-white/10 rounded-2xl px-6 py-3 shadow-xl">
          <div id="current-score-container" className="flex flex-col items-end">
            <span id="score-label" className="text-[10px] text-white/50 uppercase tracking-widest font-mono">Score</span>
            <span id="score-value" className="text-2xl font-bold text-cyan-400 font-mono drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]">{score}</span>
          </div>
          <div id="high-score-container" className="flex flex-col items-end">
            <span id="high-score-label" className="text-[10px] text-white/50 uppercase tracking-widest font-mono flex items-center gap-1">
              <Trophy className="w-3 h-3" /> High
            </span>
            <span id="high-score-value" className="text-2xl font-bold text-pink-400 font-mono drop-shadow-[0_0_5px_rgba(236,72,153,0.5)]">{highScore}</span>
          </div>
        </div>
      </header>

      <main id="main-content" className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 z-10 flex-1">
        {/* Game Section */}
        <section id="game-section" className="lg:col-span-8 flex flex-col items-center justify-center bg-[#151619] border border-white/10 rounded-[32px] p-6 shadow-2xl relative">
          <div id="game-board-container" className="w-full max-w-[500px] aspect-square bg-[#0a0a0a] border border-white/5 rounded-2xl relative overflow-hidden shadow-[inset_0_0_40px_rgba(0,0,0,0.8)]">
            {/* Grid lines */}
            <div id="game-grid-lines" className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                 style={{
                   backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
                   backgroundSize: `${CELL_SIZE}% ${CELL_SIZE}%`
                 }} 
            />

            {/* Snake */}
            {snake.map((segment, i) => (
              <div
                key={`snake-${i}`}
                id={`snake-segment-${i}`}
                className="absolute bg-cyan-400 rounded-sm shadow-[0_0_10px_rgba(34,211,238,0.6)]"
                style={{
                  left: `${segment.x * CELL_SIZE}%`,
                  top: `${segment.y * CELL_SIZE}%`,
                  width: `${CELL_SIZE}%`,
                  height: `${CELL_SIZE}%`,
                  opacity: i === 0 ? 1 : 0.8,
                  zIndex: i === 0 ? 10 : 5,
                  transform: 'scale(0.9)', // Slight gap between segments
                }}
              />
            ))}

            {/* Food */}
            <div
              id="food-item"
              className="absolute bg-pink-500 rounded-full shadow-[0_0_15px_rgba(236,72,153,0.8)] animate-pulse"
              style={{
                left: `${food.x * CELL_SIZE}%`,
                top: `${food.y * CELL_SIZE}%`,
                width: `${CELL_SIZE}%`,
                height: `${CELL_SIZE}%`,
                transform: 'scale(0.8)',
              }}
            />

            {/* Overlays */}
            <AnimatePresence>
              {!isGameRunning && !gameOver && (
                <motion.div
                  id="start-overlay"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center z-20"
                >
                  <Gamepad2 id="start-icon" className="w-12 h-12 text-cyan-400 mb-4 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                  <h2 id="start-title" className="font-display text-3xl font-bold text-white mb-4 tracking-widest">READY?</h2>
                  <p id="start-instruction-desktop" className="text-white/70 font-mono text-sm animate-pulse hidden md:block">Press SPACE to start</p>
                  <p id="start-instruction-mobile" className="text-white/70 font-mono text-sm animate-pulse md:hidden">Tap any arrow to start</p>
                </motion.div>
              )}

              {gameOver && (
                <motion.div
                  id="game-over-overlay"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center z-20 border-2 border-pink-500/30"
                >
                  <h2 id="game-over-title" className="font-display text-4xl font-bold text-pink-500 mb-2 tracking-widest drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]">GAME OVER</h2>
                  <p id="game-over-score" className="font-mono text-xl text-cyan-400 mb-8">Score: {score}</p>
                  <button 
                    id="btn-restart"
                    onClick={resetGame}
                    className="px-8 py-3 bg-pink-500/10 border border-pink-500 text-pink-500 hover:bg-pink-500 hover:text-black hover:shadow-[0_0_20px_rgba(236,72,153,0.6)] transition-all duration-300 uppercase tracking-widest text-sm font-bold rounded-full min-h-[44px] min-w-[44px] cursor-pointer"
                  >
                    Play Again
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Mobile Controls (D-Pad) */}
          <div id="mobile-controls" className="grid grid-cols-3 grid-rows-3 gap-2 w-48 h-48 mt-8 md:hidden">
            <div id="dpad-empty-1" />
            <button id="btn-up" onClick={() => handleDirectionInput({x: 0, y: -1})} className="bg-white/5 rounded-2xl flex items-center justify-center active:bg-white/20 min-h-[44px] min-w-[44px] text-white/50 hover:text-white transition-colors cursor-pointer"><ChevronUp className="w-8 h-8" /></button>
            <div id="dpad-empty-2" />
            <button id="btn-left" onClick={() => handleDirectionInput({x: -1, y: 0})} className="bg-white/5 rounded-2xl flex items-center justify-center active:bg-white/20 min-h-[44px] min-w-[44px] text-white/50 hover:text-white transition-colors cursor-pointer"><ChevronLeft className="w-8 h-8" /></button>
            <button id="btn-down" onClick={() => handleDirectionInput({x: 0, y: 1})} className="bg-white/5 rounded-2xl flex items-center justify-center active:bg-white/20 min-h-[44px] min-w-[44px] text-white/50 hover:text-white transition-colors cursor-pointer"><ChevronDown className="w-8 h-8" /></button>
            <button id="btn-right" onClick={() => handleDirectionInput({x: 1, y: 0})} className="bg-white/5 rounded-2xl flex items-center justify-center active:bg-white/20 min-h-[44px] min-w-[44px] text-white/50 hover:text-white transition-colors cursor-pointer"><ChevronRight className="w-8 h-8" /></button>
          </div>
        </section>

        {/* Music Player Section */}
        <section id="music-player-section" className="lg:col-span-4 flex flex-col bg-[#151619] border border-white/10 rounded-[32px] p-6 shadow-2xl justify-between">
          <div id="player-top-content" className="flex flex-col gap-6">
            <div id="album-art-container" className="w-full aspect-square rounded-2xl overflow-hidden relative shadow-2xl border border-white/5">
              <img 
                id="album-art-image" 
                src={TRACKS[currentTrackIndex].cover} 
                alt="Album Art" 
                referrerPolicy="no-referrer" 
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-105" 
              />
              <div id="album-art-gradient" className="absolute inset-0 bg-gradient-to-t from-[#151619] via-transparent to-transparent pointer-events-none" />
            </div>
            
            <div id="track-info" className="text-center px-4">
              <AnimatePresence mode="wait">
                <motion.h3
                  key={currentTrackIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  id="track-title"
                  className="font-display text-2xl font-bold text-white tracking-tight"
                >
                  {TRACKS[currentTrackIndex].title}
                </motion.h3>
              </AnimatePresence>
              <p id="track-artist" className="text-white/50 font-mono text-xs mt-2 uppercase tracking-widest">{TRACKS[currentTrackIndex].artist}</p>
            </div>
          </div>

          <div id="player-bottom-content" className="mt-8 flex flex-col gap-6">
            {/* Playback Controls */}
            <div id="playback-controls" className="flex items-center justify-center gap-4">
              <button id="btn-prev" onClick={handlePrevTrack} className="p-3 rounded-full text-white/50 hover:text-white hover:bg-white/5 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer">
                <SkipBack className="w-6 h-6" />
              </button>
              <button id="btn-play-pause" onClick={togglePlay} className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)] min-h-[44px] min-w-[44px] cursor-pointer">
                {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
              </button>
              <button id="btn-next" onClick={handleNextTrack} className="p-3 rounded-full text-white/50 hover:text-white hover:bg-white/5 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer">
                <SkipForward className="w-6 h-6" />
              </button>
            </div>

            {/* Volume Control */}
            <div id="volume-control" className="flex items-center gap-3 px-4 bg-black/20 rounded-full py-2 border border-white/5">
              <button id="btn-mute" onClick={() => setIsMuted(!isMuted)} className="text-white/50 hover:text-white min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer">
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input 
                id="volume-slider" 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  if (isMuted) setIsMuted(false);
                }}
                className="flex-1 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-white"
              />
            </div>
          </div>
        </section>
      </main>

      {/* Hidden Audio Element */}
      <audio 
        id="audio-element"
        ref={audioRef}
        src={TRACKS[currentTrackIndex].url}
        onEnded={handleTrackEnded}
        crossOrigin="anonymous"
      />
    </div>
  );
}
