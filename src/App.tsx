import { useState, useEffect, useMemo, useRef, memo, RefObject } from 'react';
import { wordLists } from './lib/wordLists';
import { useTypingTest, TypingStats } from './hooks/useTypingTest';
import { Keyboard, RotateCcw, Settings, BarChart2, Globe, Clock, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

type Language = 'en' | 'en1k' | 'ru' | 'uz';

interface WordProps {
  word: string;
  typedWord: string;
  isCurrent: boolean;
  isFinished: boolean;
  state: string;
  currentWordRef: RefObject<HTMLDivElement | null>;
}

const Word = memo(({ word, typedWord, isCurrent, isFinished, state, currentWordRef }: WordProps) => {
  return (
    <div 
      ref={isCurrent ? currentWordRef : null}
      className="relative inline-block"
    >
      {word.split('').map((char, charIdx) => {
        const isTyped = charIdx < typedWord.length;
        const isCorrect = isTyped && typedWord[charIdx] === char;
        const isCurrentChar = isCurrent && charIdx === typedWord.length;

        let charClass = "";
        if (isTyped) {
          charClass = isCorrect ? 'text-text' : 'text-error border-b-2 border-error';
        } else if (isFinished) {
          charClass = 'text-error opacity-50';
        }

        return (
          <span
            key={charIdx}
            className={`char ${charClass}`}
          >
            {isCurrentChar && state !== 'idle' && (
              <motion.div 
                layoutId="caret"
                className="caret" 
                transition={{ type: 'spring', damping: 30, stiffness: 350 }}
              />
            )}
            {char}
          </span>
        );
      })}
      {typedWord.length > word.length && (
        <span className="text-error-extra opacity-80">
          {typedWord.slice(word.length)}
        </span>
      )}
    </div>
  );
}, (prev, next) => {
  // Only re-render if the word itself, the typed content, or its status changes
  return (
    prev.typedWord === next.typedWord && 
    prev.isCurrent === next.isCurrent && 
    prev.isFinished === next.isFinished &&
    prev.state === next.state
  );
});

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [duration, setDuration] = useState(30);
  const [seed, setSeed] = useState(Math.random());

  const words = useMemo(() => {
    const list = wordLists[language];
    const result = [];
    for (let i = 0; i < 200; i++) {
      result.push(list[Math.floor(Math.random() * list.length)]);
    }
    return result;
  }, [language, seed]);

  const { state, userInput, timeLeft, stats, handleInput, reset } = useTypingTest(words, duration);

  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSettings) {
          setShowSettings(false);
        } else {
          handleRestart();
        }
      } else if (!isFocused && !showSettings && e.key.length === 1) {
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFocused, showSettings]);

  useEffect(() => {
    if (state !== 'finished') {
      inputRef.current?.focus();
    }
  }, [state]);

  // Calculate which words to show and handle scrolling
  const containerRef = useRef<HTMLDivElement>(null);
  const [lineOffset, setLineOffset] = useState(0);

  useEffect(() => {
    if (state === 'idle') {
      setLineOffset(0);
    }
  }, [state]);

  // Track current word element to handle scrolling
  const currentWordRef = useRef<HTMLDivElement>(null);
  const lastScrollTop = useRef(0);

  useEffect(() => {
    if (currentWordRef.current && containerRef.current) {
      const word = currentWordRef.current;
      const wordTop = word.offsetTop;
      
      // Only scroll if the word is on a new line that we haven't scrolled to yet
      if (wordTop > lastScrollTop.current + 40) {
        setLineOffset(prev => prev - 38);
        lastScrollTop.current = wordTop;
      }
    }
    
    if (state === 'idle') {
      lastScrollTop.current = 0;
      setLineOffset(0);
    }
  }, [userInput, state]);

  const handleRestart = () => {
    setSeed(Math.random());
    setLineOffset(0);
    reset();
  };

  return (
    <div className="typing-container">
      {/* Header */}
      <header className="flex items-center justify-between mb-16">
        <div className="flex items-center gap-4 cursor-pointer" onClick={handleRestart}>
          <div className="text-caret">
            <Keyboard size={32} />
          </div>
          <h1 className="text-text text-2xl font-bold tracking-tight">najot typing</h1>
        </div>
        
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2 hover:text-text cursor-pointer transition-colors">
            <BarChart2 size={18} />
          </div>
          <div 
            className="flex items-center gap-2 hover:text-text cursor-pointer transition-colors"
            onClick={() => setShowSettings(true)}
          >
            <Settings size={18} />
          </div>
          <div className="flex items-center gap-2 hover:text-text cursor-pointer transition-colors">
            <Info size={18} />
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-bg/90 backdrop-blur-sm p-4"
            onClick={() => setShowSettings(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-sub w-full max-w-2xl rounded-2xl p-8 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-text text-2xl font-bold flex items-center gap-3">
                  <Settings className="text-caret" />
                  Settings
                </h2>
                <button 
                  onClick={() => setShowSettings(false)}
                  className="text-main hover:text-text transition-colors"
                >
                  <RotateCcw size={20} className="rotate-45" />
                </button>
              </div>

              <div className="space-y-8">
                <section>
                  <h3 className="text-main text-sm uppercase tracking-widest mb-4">Language</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {(['en', 'en1k', 'ru', 'uz'] as const).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => { setLanguage(lang); handleRestart(); setShowSettings(false); }}
                        className={`p-4 rounded-xl border-2 transition-all text-left ${
                          language === lang 
                            ? 'border-caret bg-caret/10 text-text' 
                            : 'border-main/10 hover:border-main/30 text-main'
                        }`}
                      >
                        <div className="font-bold capitalize">
                          {lang === 'en' ? 'English' : lang === 'en1k' ? 'English 1k' : lang === 'ru' ? 'Russian' : 'O\'zbekcha'}
                        </div>
                        <div className="text-xs opacity-60">
                          {lang === 'en' ? 'Basic 200 words' : lang === 'en1k' ? 'Expanded 1000 words' : lang === 'uz' ? 'O\'zbek tili lug\'ati' : 'Russian dictionary'}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-main text-sm uppercase tracking-widest mb-4">Test Duration</h3>
                  <div className="grid grid-cols-4 gap-4">
                    {[15, 30, 60, 120].map((t) => (
                      <button
                        key={t}
                        onClick={() => { setDuration(t); handleRestart(); setShowSettings(false); }}
                        className={`p-4 rounded-xl border-2 transition-all text-center ${
                          duration === t 
                            ? 'border-caret bg-caret/10 text-text' 
                            : 'border-main/10 hover:border-main/30 text-main'
                        }`}
                      >
                        <div className="font-bold">{t}s</div>
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-main text-sm uppercase tracking-widest mb-4">Theme (Coming Soon)</h3>
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-[#323437] border-2 border-caret shadow-lg cursor-pointer" title="Monkeytype"></div>
                    <div className="w-8 h-8 rounded-full bg-[#ffffff] border-2 border-main/10 cursor-not-allowed opacity-30" title="Light"></div>
                    <div className="w-8 h-8 rounded-full bg-[#1a1c1e] border-2 border-main/10 cursor-not-allowed opacity-30" title="Carbon"></div>
                  </div>
                </section>
              </div>

              <div className="mt-12 pt-8 border-t border-main/10 text-center">
                <button 
                  onClick={() => setShowSettings(false)}
                  className="bg-caret text-bg font-bold px-8 py-3 rounded-xl hover:scale-105 transition-transform"
                >
                  Save & Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {state !== 'finished' ? (
            <motion.div
              key="test"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full"
            >
              {/* Controls */}
              <div className="flex justify-center mb-12">
                <div className="bg-sub flex items-center gap-6 px-8 py-3 rounded-2xl text-sm shadow-lg border border-main/5">
                  <div className="flex items-center gap-3 border-r border-main/10 pr-6">
                    <Globe size={16} className="text-main/60" />
                    <div className="flex gap-3">
                      {(['en', 'en1k', 'ru', 'uz'] as const).map((lang) => (
                        <button
                          key={lang}
                          onClick={() => { setLanguage(lang); handleRestart(); }}
                          className={`hover:text-text transition-all font-medium ${
                            language === lang ? 'text-caret border-b-2 border-caret' : 'text-main'
                          }`}
                        >
                          {lang === 'en' ? 'english' : lang === 'en1k' ? 'english 1k' : lang === 'ru' ? 'russian' : 'uzbek'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Clock size={16} className="text-main/60" />
                    <div className="flex gap-4">
                      {[15, 30, 60, 120].map((t) => (
                        <button
                          key={t}
                          onClick={() => { setDuration(t); handleRestart(); }}
                          className={`hover:text-text transition-all font-medium ${
                            duration === t ? 'text-caret border-b-2 border-caret' : 'text-main'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Timer & WPM */}
              <div className="flex justify-center gap-12 mb-4 h-8 text-3xl">
                <div className="text-caret">
                  {state === 'running' && timeLeft}
                </div>
                <div className="text-main opacity-50">
                  {state === 'running' && `${stats.wpm} wpm`}
                </div>
              </div>

              {/* Typing Area */}
              <div 
                className="relative text-2xl leading-relaxed select-none cursor-text h-[120px] overflow-hidden"
                onClick={() => inputRef.current?.focus()}
              >
                <input
                  ref={inputRef}
                  type="text"
                  className="absolute opacity-0 pointer-events-none"
                  value={userInput}
                  onChange={(e) => handleInput(e.target.value)}
                  onBlur={() => setIsFocused(false)}
                  onFocus={() => setIsFocused(true)}
                  autoFocus
                />

                <AnimatePresence>
                  {!isFocused && state !== 'finished' && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 z-50 flex items-center justify-center bg-bg/80 backdrop-blur-[2px] cursor-pointer"
                      onClick={() => inputRef.current?.focus()}
                    >
                      <div className="flex items-center gap-2 text-text">
                        <Keyboard size={20} />
                        <span>Click or press any key to focus</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                
                <motion.div 
                  ref={containerRef}
                  animate={{ y: lineOffset }}
                  transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                  className="flex flex-wrap gap-x-[0.6em] gap-y-[0.3em] justify-start max-w-4xl mx-auto will-change-transform"
                >
                  {(() => {
                    const typedWords = userInput.split(' ');
                    const currentIdx = typedWords.length - 1;
                    
                    // Windowing: only render words near the current index
                    const startIdx = Math.max(0, currentIdx - 20);
                    const endIdx = Math.min(words.length, currentIdx + 40);
                    
                    return words.slice(startIdx, endIdx).map((word, i) => {
                      const wordIdx = startIdx + i;
                      return (
                        <Word 
                          key={wordIdx}
                          word={word}
                          typedWord={typedWords[wordIdx] || ''}
                          isCurrent={wordIdx === currentIdx}
                          isFinished={wordIdx < currentIdx}
                          state={state}
                          currentWordRef={currentWordRef}
                        />
                      );
                    });
                  })()}
                </motion.div>
              </div>

              <div className="flex justify-center mt-12">
                <button 
                  onClick={handleRestart}
                  className="p-4 hover:text-text transition-all hover:bg-sub rounded-full"
                  title="Restart Test"
                >
                  <RotateCcw size={24} />
                </button>
              </div>
            </motion.div>
          ) : (
            <Results stats={stats} onRestart={handleRestart} />
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-16 flex flex-col items-center gap-4 text-xs opacity-50">
        <div className="flex gap-6">
          <a href="#" className="hover:text-text transition-colors">github</a>
          <a href="#" className="hover:text-text transition-colors">discord</a>
          <a href="#" className="hover:text-text transition-colors">twitter</a>
          <a href="#" className="hover:text-text transition-colors">terms</a>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-sub px-2 py-0.5 rounded">esc</span>
          <span>- reset</span>
        </div>
      </footer>
    </div>
  );
}

function Results({ stats, onRestart }: { stats: TypingStats; onRestart: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full max-w-4xl mx-auto"
    >
      <div className="grid grid-cols-4 gap-8 mb-12">
        <div className="flex flex-col">
          <span className="text-main text-xl">wpm</span>
          <span className="text-caret text-6xl font-bold">{stats.wpm}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-main text-xl">acc</span>
          <span className="text-caret text-6xl font-bold">{stats.accuracy}%</span>
        </div>
        <div className="flex flex-col">
          <span className="text-main text-xl">raw</span>
          <span className="text-text text-6xl font-bold opacity-50">{stats.rawWpm}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-main text-xl">time</span>
          <span className="text-text text-6xl font-bold opacity-50">{stats.time}s</span>
        </div>
      </div>

      <div className="h-64 w-full mb-12">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={stats.history}>
            <XAxis dataKey="time" hide />
            <YAxis hide domain={['dataMin - 10', 'dataMax + 10']} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#2c2e31', border: 'none', borderRadius: '8px', color: '#d1d0c5' }}
              itemStyle={{ color: '#e2b714' }}
            />
            <Line 
              type="monotone" 
              dataKey="wpm" 
              stroke="#e2b714" 
              strokeWidth={2} 
              dot={false} 
              animationDuration={1500}
            />
            <Line 
              type="monotone" 
              dataKey="raw" 
              stroke="#646669" 
              strokeWidth={2} 
              strokeDasharray="5 5"
              dot={false} 
              animationDuration={1500}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex justify-center gap-8">
        <button 
          onClick={onRestart}
          className="flex items-center gap-2 px-8 py-3 bg-sub hover:bg-main/20 text-text rounded-lg transition-all"
        >
          <RotateCcw size={20} />
          Restart
        </button>
      </div>
    </motion.div>
  );
}
