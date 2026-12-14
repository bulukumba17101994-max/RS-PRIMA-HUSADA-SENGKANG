import React, { useEffect, useMemo, useState } from 'react';
import {
  createInitialTypewriterState,
  getCurrentTypewriterText,
  getNextTypewriterState,
  TypewriterTickState,
} from '../utils/typewriter';

interface TypewriterTextProps {
  text?: string;
  phrases?: string[];
  speedMs?: number;
  deleteSpeedMs?: number;
  pauseMs?: number;
  delayMs?: number;
  loop?: boolean;
  showCursor?: boolean;
  keepCursorOnComplete?: boolean;
  cursorClassName?: string;
  className?: string;
  as?: 'span' | 'div';
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  phrases,
  speedMs = 38,
  deleteSpeedMs = 22,
  pauseMs = 2200,
  delayMs = 0,
  loop = false,
  showCursor = true,
  keepCursorOnComplete = false,
  cursorClassName = 'bg-orange-500',
  className = '',
  as = 'span',
}) => {
  const normalizedPhrases = useMemo(() => {
    if (phrases && phrases.length > 0) return phrases;
    return [text ?? ''];
  }, [phrases, text]);

  const phrasesSignature = useMemo(
    () => normalizedPhrases.join('\u0000'),
    [normalizedPhrases]
  );

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [tickState, setTickState] = useState<TypewriterTickState>(() =>
    createInitialTypewriterState(normalizedPhrases, prefersReducedMotion)
  );
  const [hasStarted, setHasStarted] = useState(delayMs <= 0 || prefersReducedMotion);

  // Reset cleanly whenever target text/phrases change
  useEffect(() => {
    setTickState(createInitialTypewriterState(normalizedPhrases, prefersReducedMotion));
    if (delayMs > 0 && !prefersReducedMotion) {
      setHasStarted(false);
      const delayTimer = window.setTimeout(() => setHasStarted(true), delayMs);
      return () => window.clearTimeout(delayTimer);
    }
    setHasStarted(true);
    return undefined;
  }, [phrasesSignature, delayMs, prefersReducedMotion]);

  useEffect(() => {
    if (!hasStarted || prefersReducedMotion || tickState.isDone) return undefined;

    const stepInterval = tickState.isDeleting ? deleteSpeedMs : speedMs;
    const pauseSteps = Math.max(1, Math.round(pauseMs / Math.max(16, speedMs)));

    const timer = window.setTimeout(() => {
      setTickState((prev) =>
        getNextTypewriterState(prev, {
          phrases: normalizedPhrases,
          loop,
          pauseSteps,
        })
      );
    }, stepInterval);

    return () => window.clearTimeout(timer);
  }, [
    hasStarted,
    prefersReducedMotion,
    tickState,
    normalizedPhrases,
    loop,
    speedMs,
    deleteSpeedMs,
    pauseMs,
  ]);

  const visibleText = getCurrentTypewriterText(normalizedPhrases, tickState);
  const fullTarget = normalizedPhrases[tickState.phraseIndex] ?? normalizedPhrases[0] ?? '';
  const shouldRenderCursor = showCursor && (!tickState.isDone || keepCursorOnComplete);

  const Component = as;

  return (
    <Component
      className={`inline ${className}`}
      aria-label={fullTarget}
      data-typewriter-state={tickState.isDone ? 'complete' : tickState.isDeleting ? 'deleting' : 'typing'}
    >
      {visibleText || '\u200B'}
      {shouldRenderCursor && (
        <span
          aria-hidden="true"
          className={`typewriter-cursor ml-0.5 inline-block h-[0.95em] w-[2px] align-text-bottom rounded-full ${cursorClassName}`}
        />
      )}
    </Component>
  );
};
