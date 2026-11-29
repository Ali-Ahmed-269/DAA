/**
 * Celebrity Finder — game.js
 * Phase 3A: Player Mode Game Logic
 *
 * Exposes a single global object: CelebrityGame
 * Depends on global functions from js/data.js:
 *   createCelebrityScenario, createNoCelebrityScenario,
 *   setActiveData, resetQuestions, KNOWS, getQuestionCount,
 *   getQuestionLog, getActiveMatrix, findActualCelebrity
 *
 * Written in plain, beginner-friendly Vanilla JavaScript.
 * No ES modules, no import/export, no frameworks.
 */

var CelebrityGame = (function () {
  /* ============================================================
     DIFFICULTY PRESETS
     ============================================================ */
  var DIFFICULTY_PRESETS = {
    easy:   { n: 5,  hints: true },
    medium: { n: 8,  hints: false },
    hard:   { n: 12, hints: false }
  };

  /* Allowed manual/auto candidate status values */
  var VALID_STATUSES = {
    unknown:  true,
    rejected: true,
    suspect:  true
  };

  /* ============================================================
     INTERNAL GAME STATE
     (Matrix and celebrity identity stay hidden until guess())
     ============================================================ */
  var state = {
    started:    false,
    difficulty: null,
    n:          0,
    people:     [],
    hints:      false,
    startTime:  null,
    finished:   false,
    statuses:   [],
    askedCache: {}
  };

  /**
   * isValidPersonId — checks whether id is an integer in [0, state.n - 1].
   */
  function isValidPersonId(id) {
    return (
      typeof id === 'number' &&
      !isNaN(id) &&
      id % 1 === 0 &&
      id >= 0 &&
      id < state.n
    );
  }

  /**
   * computeEfficiency — rates player performance against minProof and benchmark.
   * Returns null when the guess is incorrect.
   */
  function computeEfficiency(correct, questionsUsed, minProof, par, n) {
    if (!correct) {
      return null;
    }
    if (questionsUsed < minProof) {
      return 'Lucky guess';
    }
    if (questionsUsed <= par) {
      return 'Excellent';
    }
    if (questionsUsed <= 1.5 * par) {
      return 'Good';
    }
    if (questionsUsed <= n * (n - 1)) {
      return 'Fair';
    }
    return 'Wasteful';
  }

  /* ============================================================
     PUBLIC API
     ============================================================ */

  /**
   * start — initializes a new Player Mode game for the chosen difficulty.
   * Picks celebrity-exists (~70%) or no-celebrity (~30%) at random.
   *
   * @param {string} difficulty - "easy" | "medium" | "hard"
   * @returns {Object} Safe game state snapshot (no matrix exposed)
   */
  function start(difficulty) {
    var key = (typeof difficulty === 'string') ? difficulty.toLowerCase() : 'easy';
    if (!Object.prototype.hasOwnProperty.call(DIFFICULTY_PRESETS, key)) {
      return { error: 'Invalid difficulty: ' + difficulty + '. Use easy, medium, or hard.' };
    }

    var preset = DIFFICULTY_PRESETS[key];
    var hasCelebrity = Math.random() < 0.7;
    var scenario = hasCelebrity
      ? createCelebrityScenario(preset.n)
      : createNoCelebrityScenario(preset.n);

    resetQuestions();
    setActiveData(scenario.people, scenario.matrix);

    var initialStatuses = [];
    for (var i = 0; i < preset.n; i++) {
      initialStatuses.push('unknown');
    }

    state.started    = true;
    state.difficulty = key;
    state.n          = preset.n;
    state.people     = scenario.people.slice();
    state.hints      = preset.hints;
    state.startTime  = Date.now();
    state.finished   = false;
    state.statuses   = initialStatuses;
    state.askedCache = {};

    return getState();
  }

  /**
   * ask — asks whether person a knows person b.
   * Rejects self-questions (a === b) and out-of-range IDs with an error object.
   * Repeated (a, b) pairs return the cached answer without calling KNOWS().
   *
   * @param {number} a - Person A index
   * @param {number} b - Person B index
   * @returns {Object} { answer, repeated, questionNumber } or { error }
   */
  function ask(a, b) {
    if (!state.started) {
      return { error: 'Game has not started. Call CelebrityGame.start(difficulty) first.' };
    }
    if (state.finished) {
      return { error: 'Game is already finished. Call CelebrityGame.start(difficulty) to play again.' };
    }
    if (!isValidPersonId(a) || !isValidPersonId(b)) {
      return { error: 'Invalid person ID. Valid range is 0 to ' + (state.n - 1) + '.' };
    }
    if (a === b) {
      return { error: 'A person cannot be asked whether they know themselves (a === b).' };
    }

    var cacheKey = a + '->' + b;
    if (Object.prototype.hasOwnProperty.call(state.askedCache, cacheKey)) {
      var cached = state.askedCache[cacheKey];
      return {
        answer:         cached.answer,
        repeated:       true,
        questionNumber: cached.questionNumber
      };
    }

    /* New pair: delegate to KNOWS(a, b) and read count from getQuestionCount() */
    var answer = KNOWS(a, b);
    var questionNumber = getQuestionCount();

    state.askedCache[cacheKey] = {
      answer:         answer,
      questionNumber: questionNumber
    };

    /* Auto-elimination hints (easy mode only): remove impossible candidates */
    if (state.hints) {
      if (answer === true) {
        /* A knows B -> A cannot be the celebrity */
        state.statuses[a] = 'rejected';
      } else {
        /* A does not know B -> B cannot be the celebrity */
        state.statuses[b] = 'rejected';
      }
    }

    return {
      answer:         answer,
      repeated:       false,
      questionNumber: questionNumber
    };
  }

  /**
   * getStatus — returns the tracking status for a person.
   *
   * @param {number} personId
   * @returns {string|null} "unknown" | "rejected" | "suspect", or null if invalid
   */
  function getStatus(personId) {
    if (!state.started || !isValidPersonId(personId)) {
      return null;
    }
    return state.statuses[personId];
  }

  /**
   * mark — lets the player manually mark a person's status.
   *
   * @param {number} personId
   * @param {string} status - "unknown" | "rejected" | "suspect"
   * @returns {Object} { personId, status } or { error }
   */
  function mark(personId, status) {
    if (!state.started) {
      return { error: 'Game has not started.' };
    }
    if (state.finished) {
      return { error: 'Game is already finished.' };
    }
    if (!isValidPersonId(personId)) {
      return { error: 'Invalid person ID.' };
    }
    if (!Object.prototype.hasOwnProperty.call(VALID_STATUSES, status)) {
      return { error: 'Invalid status. Use "unknown", "rejected", or "suspect".' };
    }

    state.statuses[personId] = status;
    return { personId: personId, status: status };
  }

  /**
   * getHistory — returns the ordered list of asked questions from data.js.
   *
   * @returns {Array<{questionNumber: number, personA: number, personB: number, answer: boolean}>}
   */
  function getHistory() {
    return getQuestionLog();
  }

  /**
   * guess — submits the player's final answer (0..n-1, or -1 for no celebrity).
   * Reveals the relationship matrix and computes the benchmark comparison.
   *
   * @param {number} personId - Guessed celebrity ID, or -1 if none exists
   * @returns {Object} { correct, guess, actual, questionsUsed, minProof, par, efficiency, matrix } or { error }
   */
  function guess(personId) {
    if (!state.started) {
      return { error: 'Game has not started. Call CelebrityGame.start(difficulty) first.' };
    }
    if (state.finished) {
      return { error: 'Game is already finished.' };
    }
    if (personId !== -1 && !isValidPersonId(personId)) {
      return { error: 'Invalid guess. Provide a person ID (0..' + (state.n - 1) + ') or -1.' };
    }

    var matrix = getActiveMatrix();
    var actual = findActualCelebrity(matrix);
    var correct = (personId === actual);
    var questionsUsed = getQuestionCount();

    /* Minimum questions required to prove the answer (2*(n-1) for a person, (n-1) for none) */
    var minProof = (personId !== -1) ? 2 * (state.n - 1) : (state.n - 1);

    /* Elimination algorithm's worst-case benchmark (algorithms implemented in Phase 4) */
    var par = 3 * (state.n - 1);
    var efficiency = computeEfficiency(correct, questionsUsed, minProof, par, state.n);

    state.finished = true;

    return {
      correct:       correct,
      guess:         personId,
      actual:        actual,
      questionsUsed: questionsUsed,
      minProof:      minProof,
      par:           par,
      efficiency:    efficiency,
      matrix:        matrix
    };
  }

  /**
   * reset — clears current game state and resets question tracking.
   */
  function reset() {
    resetQuestions();
    state.started    = false;
    state.difficulty = null;
    state.n          = 0;
    state.people     = [];
    state.hints      = false;
    state.startTime  = null;
    state.finished   = false;
    state.statuses   = [];
    state.askedCache = {};
  }

  /**
   * getState — returns a safe read-only snapshot without exposing the matrix.
   */
  function getState() {
    return {
      started:    state.started,
      difficulty: state.difficulty,
      n:          state.n,
      people:     state.people.slice(),
      hints:      state.hints,
      startTime:  state.startTime,
      finished:   state.finished
    };
  }

  return {
    start:      start,
    ask:        ask,
    getStatus:  getStatus,
    mark:       mark,
    getHistory: getHistory,
    guess:      guess,
    reset:      reset,
    getState:   getState
  };
})();
