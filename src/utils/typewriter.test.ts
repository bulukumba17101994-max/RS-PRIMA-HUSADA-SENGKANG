import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialTypewriterState,
  getCurrentTypewriterText,
  getNextTypewriterState,
} from './typewriter';

describe('Typewriter Engine', () => {
  it('types single phrase character by character and settles cleanly', () => {
    const phrases = ['SIM-ALKES'];
    let state = createInitialTypewriterState(phrases, false);
    assert.equal(getCurrentTypewriterText(phrases, state), '');

    for (let i = 1; i <= phrases[0].length; i++) {
      state = getNextTypewriterState(state, { phrases, loop: false });
      assert.equal(getCurrentTypewriterText(phrases, state), phrases[0].slice(0, i));
    }

    assert.equal(state.isDone, true);
    const afterDone = getNextTypewriterState(state, { phrases, loop: false });
    assert.deepEqual(afterDone, state);
  });

  it('pauses, deletes, and cycles through multiple phrases when loop is enabled', () => {
    const phrases = ['AB', 'XY'];
    let state = createInitialTypewriterState(phrases, false);

    // Type 'A', 'B'
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    assert.equal(getCurrentTypewriterText(phrases, state), 'AB');
    assert.equal(state.isDeleting, false);

    // Pause 2 steps, then transition to deleting
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    assert.equal(state.isDeleting, true);

    // Delete 'B', 'A', then switch to next phrase
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    assert.equal(getCurrentTypewriterText(phrases, state), 'A');
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    assert.equal(getCurrentTypewriterText(phrases, state), '');
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    assert.equal(state.phraseIndex, 1);
    assert.equal(state.isDeleting, false);

    // Type 'X', 'Y'
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    state = getNextTypewriterState(state, { phrases, loop: true, pauseSteps: 2 });
    assert.equal(getCurrentTypewriterText(phrases, state), 'XY');
  });

  it('respects reduced motion by rendering full text immediately', () => {
    const phrases = ['RS PRIMA HUSADA SENGKANG'];
    const state = createInitialTypewriterState(phrases, true);
    assert.equal(getCurrentTypewriterText(phrases, state), 'RS PRIMA HUSADA SENGKANG');
    assert.equal(state.isDone, true);
  });
});
