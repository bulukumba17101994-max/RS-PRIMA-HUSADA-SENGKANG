export interface TypewriterTickState {
  phraseIndex: number;
  charCount: number;
  isDeleting: boolean;
  pauseTicks: number;
  isDone: boolean;
}

export interface TypewriterStepOptions {
  phrases: string[];
  loop?: boolean;
  pauseSteps?: number;
}

export const createInitialTypewriterState = (
  phrases: string[],
  reducedMotion = false
): TypewriterTickState => {
  const firstPhrase = phrases[0] ?? '';
  if (reducedMotion) {
    return {
      phraseIndex: 0,
      charCount: firstPhrase.length,
      isDeleting: false,
      pauseTicks: 0,
      isDone: true,
    };
  }
  return {
    phraseIndex: 0,
    charCount: 0,
    isDeleting: false,
    pauseTicks: 0,
    isDone: firstPhrase.length === 0 && phrases.length <= 1,
  };
};

export const getCurrentTypewriterText = (
  phrases: string[],
  state: TypewriterTickState
): string => {
  if (phrases.length === 0) return '';
  const safeIndex = ((state.phraseIndex % phrases.length) + phrases.length) % phrases.length;
  const target = phrases[safeIndex] ?? '';
  return target.slice(0, Math.max(0, Math.min(state.charCount, target.length)));
};

export const getNextTypewriterState = (
  state: TypewriterTickState,
  options: TypewriterStepOptions
): TypewriterTickState => {
  const { phrases, loop = false, pauseSteps = 18 } = options;
  if (phrases.length === 0 || state.isDone) {
    return state;
  }

  const safeIndex = ((state.phraseIndex % phrases.length) + phrases.length) % phrases.length;
  const currentPhrase = phrases[safeIndex] ?? '';
  const shouldCycle = loop || phrases.length > 1;

  if (!state.isDeleting) {
    if (state.charCount < currentPhrase.length) {
      const nextCount = state.charCount + 1;
      const finishedSinglePhrase = !shouldCycle && nextCount >= currentPhrase.length;
      return {
        ...state,
        charCount: nextCount,
        isDone: finishedSinglePhrase,
      };
    }

    if (!shouldCycle) {
      return { ...state, isDone: true };
    }

    if (state.pauseTicks < pauseSteps) {
      return {
        ...state,
        pauseTicks: state.pauseTicks + 1,
      };
    }

    return {
      ...state,
      isDeleting: true,
      pauseTicks: 0,
    };
  }

  if (state.charCount > 0) {
    return {
      ...state,
      charCount: state.charCount - 1,
    };
  }

  const nextIndex = (safeIndex + 1) % phrases.length;
  if (!loop && nextIndex === 0) {
    return {
      phraseIndex: safeIndex,
      charCount: currentPhrase.length,
      isDeleting: false,
      pauseTicks: 0,
      isDone: true,
    };
  }

  return {
    phraseIndex: nextIndex,
    charCount: 0,
    isDeleting: false,
    pauseTicks: 0,
    isDone: false,
  };
};
