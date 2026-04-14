import { useState, useEffect, useCallback, useRef } from 'react';

export type TestState = 'idle' | 'running' | 'finished';

export interface TypingStats {
  wpm: number;
  accuracy: number;
  rawWpm: number;
  errors: number;
  correctChars: number;
  totalChars: number;
  time: number;
  history: { wpm: number; raw: number; time: number }[];
}

export const useTypingTest = (words: string[], duration: number) => {
  const [state, setState] = useState<TestState>('idle');
  const [userInput, setUserInput] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [stats, setStats] = useState<TypingStats>({
    wpm: 0,
    accuracy: 0,
    rawWpm: 0,
    errors: 0,
    correctChars: 0,
    totalChars: 0,
    time: 0,
    history: [],
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number | null>(null);

  const reset = useCallback(() => {
    setState('idle');
    setUserInput('');
    setCurrentIndex(0);
    setTimeLeft(duration);
    setStats({
      wpm: 0,
      accuracy: 0,
      rawWpm: 0,
      errors: 0,
      correctChars: 0,
      totalChars: 0,
      time: 0,
      history: [],
    });
    if (timerRef.current) clearInterval(timerRef.current);
    startTimeRef.current = null;
  }, [duration]);

  const start = useCallback(() => {
    setState('running');
    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setState('finished');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const handleInput = useCallback((value: string) => {
    if (state === 'idle') start();
    if (state === 'finished') return;

    // Prevent multiple spaces
    if (value.endsWith('  ')) return;

    setUserInput(value);
    
    // Calculate stats
    const typedWords = value.split(' ');
    let correctChars = 0;
    let totalErrors = 0;
    let totalTypedChars = value.length;

    typedWords.forEach((typedWord, wordIdx) => {
      const targetWord = words[wordIdx];
      if (!targetWord) return;

      // Compare characters within the word
      for (let i = 0; i < typedWord.length; i++) {
        if (i < targetWord.length) {
          if (typedWord[i] === targetWord[i]) {
            correctChars++;
          } else {
            totalErrors++;
          }
        } else {
          // Extra characters are errors
          totalErrors++;
        }
      }

      // If word is finished (not the current one), check for missing characters
      if (wordIdx < typedWords.length - 1) {
        if (typedWord.length < targetWord.length) {
          totalErrors += (targetWord.length - typedWord.length);
        }
        // Add space as a correct character if it was "typed" (by moving to next word)
        correctChars++; 
      }
    });

    const timeElapsed = (duration - timeLeft) || 1;
    const wpm = Math.round((correctChars / 5) / (timeElapsed / 60));
    const rawWpm = Math.round((totalTypedChars / 5) / (timeElapsed / 60));
    const accuracy = totalTypedChars > 0 ? Math.round((correctChars / totalTypedChars) * 100) : 100;

    setStats(prev => {
      const newHistory = [...prev.history];
      if (timeElapsed > prev.time) {
        newHistory.push({ wpm, raw: rawWpm, time: timeElapsed });
      }
      return {
        ...prev,
        wpm,
        rawWpm,
        accuracy,
        errors: totalErrors,
        correctChars,
        totalChars: totalTypedChars,
        time: timeElapsed,
        history: newHistory,
      };
    });
  }, [state, start, words, duration, timeLeft]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return {
    state,
    userInput,
    currentIndex,
    timeLeft,
    stats,
    handleInput,
    reset,
  };
};
