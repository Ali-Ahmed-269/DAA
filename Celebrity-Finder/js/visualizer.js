/**
 * Celebrity Finder — visualizer.js
 * Phase 5: Algorithm Visualizer
 *
 * Exposes a single global object: Visualizer
 * Depends on:
 *   - js/data.js: createCelebrityScenario, createNoCelebrityScenario,
 *                 createWorstCaseScenario, setActiveData, KNOWS, getQuestionCount
 *   - js/game.js: CelebrityGame (to reset an active player game if needed)
 *   - algorithms/bruteForce.js: bruteForce
 *   - algorithms/elimination.js: elimination
 *
 * Written in plain Vanilla JavaScript (ES5-compatible).
 * No ES modules, no import/export, no frameworks, works from file://.
 */

var Visualizer = (function () {
  /* ============================================================
     INTERNAL STATE
     ============================================================ */
  var initialized = false;
  var selectedAlgo = 'brute-force'; /* 'brute-force' | 'elimination' */
  var selectedScenario = 'celebrity'; /* 'celebrity' | 'no-celebrity' | 'worst-case' */
  var selectedN = 6;
  var speedMs = 550;

  /* Stored run data (populated once per Run, never re-computed during replay) */
  var runData = {
    hasRun: false,
    algo: 'brute-force',
    scenarioType: 'celebrity',
    n: 6,
    people: [],
    matrix: null,
    trace: [],
    resultId: -1,
    questionCount: 0
  };

  /* Replay cursor (-1 = before step 0, 0..trace.length-1 = current step) */
  var currentStepIndex = -1;
  var playTimer = null;
  var matrixVisible = false;

  /* ============================================================
     PURE REPLAY & FORMATTING HELPERS (also testable in Node vm)
     ============================================================ */

  /**
   * buildReplayState — reconstructs the exact visual state at stepIndex
   * by scanning trace[0..stepIndex]. Supports stepping forward or backward.
   *
   * @param {Array} trace - Array of step objects from bruteForce or elimination
   * @param {number} stepIndex - -1 for initial state, or 0..trace.length-1
   * @param {number} n - Number of people
   * @returns {Object}
   */
  function buildReplayState(trace, stepIndex, n) {
    var eliminated = [];
    for (var p = 0; p < n; p++) {
      eliminated.push(false);
    }

    var askCount = 0;
    var candidate = -1;
    var askingPair = null;
    var foundCelebrity = -1;
    var currentStep = null;

    var limit = (trace && trace.length > 0)
      ? Math.min(stepIndex, trace.length - 1)
      : -1;

    for (var i = 0; i <= limit; i++) {
      var step = trace[i];
      currentStep = step;
      candidate = (typeof step.candidate === 'number') ? step.candidate : -1;

      if (step.action === 'ask') {
        askCount += 1;
      } else if (step.action === 'reject' || step.action === 'fail') {
        if (typeof step.candidate === 'number' && step.candidate >= 0 && step.candidate < n) {
          eliminated[step.candidate] = true;
        }
      } else if (step.action === 'eliminate') {
        if (typeof step.b === 'number' && step.b >= 0 && step.b < n) {
          eliminated[step.b] = true;
        }
      } else if (step.action === 'switch') {
        if (typeof step.a === 'number' && step.a >= 0 && step.a < n) {
          eliminated[step.a] = true;
        }
      } else if (step.action === 'found') {
        foundCelebrity = step.candidate;
      }
    }

    if (currentStep && currentStep.action === 'ask') {
      askingPair = {
        a: currentStep.a,
        b: currentStep.b,
        answer: currentStep.answer
      };
    }

    var isDone = Boolean(trace && trace.length > 0 && limit === trace.length - 1);

    return {
      stepIndex: limit,
      eliminated: eliminated,
      candidate: candidate,
      askCount: askCount,
      askingPair: askingPair,
      foundCelebrity: foundCelebrity,
      isDone: isDone,
      currentStep: currentStep
    };
  }

  /**
   * formatNote — replaces "Person <id>" references in a trace note with real names.
   */
  function formatNote(note, people) {
    if (!note) return '';
    if (!people || people.length === 0) return note;
    return note.replace(/\bPerson (\d+)\b/g, function (match, idStr) {
      var id = parseInt(idStr, 10);
      return (people[id] && people[id].name) ? people[id].name : match;
    });
  }

  /**
   * getCleanedSource — returns fn.toString() with every line containing "trace"
   * removed (preserving line 0 function signature for readability).
   */
  function getCleanedSource(fn) {
    if (typeof fn !== 'function') return '';
    return fn.toString()
      .split('\n')
      .filter(function (line, idx) {
        return idx === 0 || line.indexOf('trace') === -1;
      })
      .join('\n');
  }

  /**
   * getWorstCaseFormulaValue — computes theoretical worst-case query count.
   * Brute Force worst case: n²-1 (PDF Assignment #3).
   * Elimination worst case: 3(n-1).
   */
  function getWorstCaseFormulaValue(algo, n) {
    if (algo === 'brute-force') {
      return {
        label: 'n\u00B2\u22121',
        value: n * n - 1
      };
    }
    return {
      label: '3(n\u22121)',
      value: 3 * (n - 1)
    };
  }

  /* ============================================================
     DOM HELPERS
     ============================================================ */
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setVisible(el, visible) {
    if (!el) return;
    if (visible) {
      el.removeAttribute('hidden');
    } else {
      el.setAttribute('hidden', '');
    }
  }

  /* ============================================================
     PLAYBACK TIMER
     ============================================================ */
  function stopPlayback() {
    if (playTimer !== null) {
      clearInterval(playTimer);
      playTimer = null;
    }
    updatePlayButtonLabel();
  }

  function startPlayback() {
    if (!runData.hasRun || runData.trace.length === 0) return;
    if (currentStepIndex >= runData.trace.length - 1) {
      currentStepIndex = -1;
      renderAll();
    }
    stopPlayback();
    playTimer = setInterval(function () {
      if (currentStepIndex < runData.trace.length - 1) {
        currentStepIndex += 1;
        renderAll();
        if (currentStepIndex >= runData.trace.length - 1) {
          stopPlayback();
        }
      } else {
        stopPlayback();
      }
    }, speedMs);
    updatePlayButtonLabel();
  }

  function togglePlayback() {
    if (playTimer !== null) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  function updatePlayButtonLabel() {
    var btn = $('viz-play-btn');
    if (!btn) return;
    var isPlaying = playTimer !== null;
    btn.textContent = isPlaying ? 'Pause' : 'Play';
    btn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
  }

  /* ============================================================
     RUN ALGORITHM (4-STEP PIPELINE)
     ============================================================ */
  function runSimulation() {
    stopPlayback();
    matrixVisible = false;

    /* 1. If a player game is in progress, reset it and show a short note */
    var noticeEl = $('viz-game-notice');
    var endedGame = false;
    if (typeof CelebrityGame !== 'undefined' && CelebrityGame.getState) {
      var pgState = CelebrityGame.getState();
      if (pgState && pgState.started && !pgState.finished) {
        CelebrityGame.reset();
        endedGame = true;
      }
    }
    setVisible(noticeEl, endedGame);

    /* 2. Create scenario with data.js and activate it with setActiveData */
    var scenario;
    if (selectedScenario === 'no-celebrity') {
      scenario = createNoCelebrityScenario(selectedN);
    } else if (selectedScenario === 'worst-case') {
      scenario = createWorstCaseScenario(selectedN);
    } else {
      scenario = createCelebrityScenario(selectedN);
    }
    setActiveData(scenario.people, scenario.matrix);

    /* 3. Call the algorithm ONCE with knows = KNOWS and a fresh trace array */
    var trace = [];
    var resultId = (selectedAlgo === 'elimination')
      ? elimination(selectedN, KNOWS, trace)
      : bruteForce(selectedN, KNOWS, trace);

    /* 4. Store the full trace, returned id, and getQuestionCount() */
    runData = {
      hasRun: true,
      algo: selectedAlgo,
      scenarioType: selectedScenario,
      n: selectedN,
      people: scenario.people.slice(),
      matrix: scenario.matrix,
      trace: trace,
      resultId: resultId,
      questionCount: getQuestionCount()
    };

    currentStepIndex = -1;
    renderSourceViewer();
    renderAll();
  }

  /* ============================================================
     RENDERING
     ============================================================ */
  function renderSourceViewer() {
    var codeEl = $('viz-source-code');
    if (codeEl) {
      var fn = (selectedAlgo === 'elimination') ? elimination : bruteForce;
      codeEl.textContent = getCleanedSource(fn);
    }
  }

  function renderSetupControls() {
    var algoBtns = document.querySelectorAll('.viz-algo-btn');
    for (var i = 0; i < algoBtns.length; i++) {
      var b = algoBtns[i];
      var isActive = b.getAttribute('data-viz-algo') === selectedAlgo;
      b.classList.toggle('is-active', isActive);
      b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }

    var scenSel = $('viz-scenario-select');
    if (scenSel) scenSel.value = selectedScenario;

    var nSlider = $('viz-n-slider');
    var nVal = $('viz-n-value');
    if (nSlider) nSlider.value = String(selectedN);
    if (nVal) nVal.textContent = String(selectedN);
  }

  function renderPeopleRow(state) {
    var row = $('viz-people-row');
    var pairBanner = $('viz-pair-banner');
    if (!row) return;

    if (!runData.hasRun) {
      row.innerHTML = '<p class="viz-empty-hint">Choose settings above and click <strong>Run</strong> to start.</p>';
      setVisible(pairBanner, false);
      return;
    }

    var html = '';
    for (var i = 0; i < runData.people.length; i++) {
      var person = runData.people[i];
      var classes = ['viz-person'];
      var roleTag = '';

      if (state.foundCelebrity === i) {
        classes.push('viz-person--found');
        roleTag = 'Celebrity';
      } else if (state.eliminated[i]) {
        classes.push('viz-person--eliminated');
        roleTag = 'Out';
      } else if (state.candidate === i) {
        classes.push('viz-person--candidate');
        roleTag = 'Candidate';
      }

      var pairBadge = '';
      if (state.askingPair) {
        if (state.askingPair.a === i) {
          classes.push('viz-person--asking-a');
          pairBadge = '<span class="viz-person__tag viz-person__tag--pair">A</span>';
        } else if (state.askingPair.b === i) {
          classes.push('viz-person--asking-b');
          pairBadge = '<span class="viz-person__tag viz-person__tag--pair">B</span>';
        }
      }

      html +=
        '<div class="' + classes.join(' ') + '" role="listitem">' +
          pairBadge +
          '<div class="viz-person__circle" aria-hidden="true">' + escapeHtml(person.initials) + '</div>' +
          '<span class="viz-person__name">' + escapeHtml(person.name) + '</span>' +
          (roleTag ? '<span class="viz-person__status">' + roleTag + '</span>' : '') +
        '</div>';
    }
    row.innerHTML = html;

    if (pairBanner) {
      if (state.askingPair) {
        var nameA = runData.people[state.askingPair.a].name;
        var nameB = runData.people[state.askingPair.b].name;
        var ansText = state.askingPair.answer ? 'YES' : 'NO';
        var ansClass = state.askingPair.answer ? 'viz-pair-ans--yes' : 'viz-pair-ans--no';
        pairBanner.innerHTML =
          '<span class="viz-pair-label">Asking:</span> ' +
          '<strong class="viz-pair-name">' + escapeHtml(nameA) + '</strong>' +
          '<svg class="viz-pair-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>' +
          '<strong class="viz-pair-name">' + escapeHtml(nameB) + '</strong>' +
          '<span class="viz-pair-ans ' + ansClass + '">' + ansText + '</span>';
        setVisible(pairBanner, true);
      } else {
        setVisible(pairBanner, false);
      }
    }
  }

  function renderStepLog(state) {
    var list = $('viz-step-log');
    if (!list) return;

    if (!runData.hasRun || state.stepIndex < 0) {
      list.innerHTML = '<li class="history-empty">No steps replayed yet.</li>';
      return;
    }

    var html = '';
    for (var i = 0; i <= state.stepIndex; i++) {
      var step = runData.trace[i];
      var isCurrent = (i === state.stepIndex);
      var noteText = formatNote(step.note, runData.people);
      html +=
        '<li class="viz-log-item' + (isCurrent ? ' is-current' : '') + '">' +
          '<span class="viz-log-item__num">#' + (i + 1) + '</span>' +
          '<span class="viz-log-item__stage">' + escapeHtml(step.stage) + '</span>' +
          '<span class="viz-log-item__text">' + escapeHtml(noteText) + '</span>' +
        '</li>';
    }
    list.innerHTML = html;
    list.scrollTop = list.scrollHeight;
  }

  function renderMatrixTable() {
    var wrap = $('viz-matrix-wrap');
    if (!wrap) return;
    if (!matrixVisible || !runData.hasRun || !runData.matrix) {
      wrap.innerHTML = '';
      setVisible(wrap, false);
      return;
    }

    var n = runData.n;
    var people = runData.people;
    var matrix = runData.matrix;
    var actual = runData.resultId;

    var html = '<table class="result-matrix-table" aria-label="Relationship matrix"><thead><tr><th></th>';
    for (var col = 0; col < n; col++) {
      var colCls = (col === actual) ? ' class="matrix-celeb-col"' : '';
      html += '<th scope="col"' + colCls + ' title="' + escapeHtml(people[col].name) + '">' + escapeHtml(people[col].initials) + '</th>';
    }
    html += '</tr></thead><tbody>';

    for (var row = 0; row < n; row++) {
      var rowCls = (row === actual) ? ' class="matrix-celeb-row"' : '';
      html += '<tr' + rowCls + '><th scope="row" title="' + escapeHtml(people[row].name) + '">' + escapeHtml(people[row].initials) + '</th>';
      for (var c = 0; c < n; c++) {
        var isCelebCell = (row === actual || c === actual);
        var cellClasses = [];
        var label;
        if (row === c) {
          cellClasses.push('matrix-cell--diag');
          label = '—';
        } else if (matrix[row][c]) {
          cellClasses.push('matrix-cell--yes');
          label = 'YES';
        } else {
          cellClasses.push('matrix-cell--no');
          label = 'NO';
        }
        if (isCelebCell) {
          cellClasses.push('matrix-celeb-cell');
        }
        html += '<td class="' + cellClasses.join(' ') + '">' + label + '</td>';
      }
      html += '</tr>';
    }
    html += '</tbody></table>';
    wrap.innerHTML = html;
    setVisible(wrap, true);
  }

  function renderFinalPanel(state) {
    var panel = $('viz-final-panel');
    var resultEl = $('viz-final-result');
    var queriesEl = $('viz-final-queries');
    var formulaBox = $('viz-final-formula-box');
    var formulaLabel = $('viz-final-formula-label');
    var formulaValue = $('viz-final-formula-value');
    var matrixBtn = $('viz-show-matrix-btn');

    if (!panel) return;
    if (!runData.hasRun || !state.isDone) {
      setVisible(panel, false);
      return;
    }

    setVisible(panel, true);
    if (resultEl) {
      resultEl.textContent = (runData.resultId >= 0 && runData.people[runData.resultId])
        ? runData.people[runData.resultId].name
        : 'No celebrity';
    }
    if (queriesEl) {
      queriesEl.textContent = String(runData.questionCount);
    }

    if (runData.scenarioType === 'worst-case') {
      var f = getWorstCaseFormulaValue(runData.algo, runData.n);
      if (formulaLabel) formulaLabel.textContent = 'Formula ' + f.label;
      if (formulaValue) formulaValue.textContent = String(f.value);
      setVisible(formulaBox, true);
    } else {
      setVisible(formulaBox, false);
    }

    if (matrixBtn) {
      matrixBtn.textContent = matrixVisible ? 'Hide matrix' : 'Show matrix';
      matrixBtn.setAttribute('aria-expanded', matrixVisible ? 'true' : 'false');
    }
    renderMatrixTable();
  }

  function renderAll() {
    var state = buildReplayState(runData.trace, currentStepIndex, runData.n);

    /* Counter & step progress */
    var counterEl = $('viz-question-count');
    var stepPosEl = $('viz-step-pos');
    var captionEl = $('viz-caption');
    var errEl = $('viz-count-error');

    if (counterEl) {
      counterEl.textContent = 'Questions: ' + state.askCount;
    }
    if (stepPosEl) {
      stepPosEl.textContent = runData.hasRun
        ? 'Step ' + (state.stepIndex + 1) + ' / ' + runData.trace.length
        : 'Step 0 / 0';
    }

    if (captionEl) {
      if (!runData.hasRun) {
        captionEl.textContent = 'Select an algorithm, scenario, and group size, then click Run.';
      } else if (state.stepIndex < 0) {
        captionEl.textContent = 'Ready — press Play or Step forward to begin replaying the trace.';
      } else {
        captionEl.textContent = formatNote(state.currentStep.note, runData.people);
      }
    }

    /* Counter integrity check on final step */
    var hasCountMismatch = Boolean(runData.hasRun && state.isDone && state.askCount !== runData.questionCount);
    if (errEl) {
      if (hasCountMismatch) {
        errEl.textContent = 'Error: Replayed ask steps (' + state.askCount + ') do not match getQuestionCount() (' + runData.questionCount + ').';
      }
      setVisible(errEl, hasCountMismatch);
    }

    /* Replay buttons disabled state */
    var playBtn = $('viz-play-btn');
    var backBtn = $('viz-step-back-btn');
    var fwdBtn = $('viz-step-fwd-btn');
    var resetBtn = $('viz-reset-btn');
    var totalSteps = runData.hasRun ? runData.trace.length : 0;

    if (playBtn) playBtn.disabled = !runData.hasRun || totalSteps === 0;
    if (backBtn) backBtn.disabled = !runData.hasRun || state.stepIndex < 0;
    if (fwdBtn) fwdBtn.disabled = !runData.hasRun || state.stepIndex >= totalSteps - 1;
    if (resetBtn) resetBtn.disabled = !runData.hasRun || state.stepIndex < 0;

    updatePlayButtonLabel();
    renderPeopleRow(state);
    renderStepLog(state);
    renderFinalPanel(state);
  }

  /* ============================================================
     EVENT LISTENERS
     ============================================================ */
  function attachListeners() {
    var algoBtns = document.querySelectorAll('.viz-algo-btn');
    for (var i = 0; i < algoBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          selectedAlgo = btn.getAttribute('data-viz-algo');
          renderSetupControls();
          renderSourceViewer();
        });
      })(algoBtns[i]);
    }

    var scenSel = $('viz-scenario-select');
    if (scenSel) {
      scenSel.addEventListener('change', function () {
        selectedScenario = scenSel.value;
      });
    }

    var nSlider = $('viz-n-slider');
    if (nSlider) {
      nSlider.addEventListener('input', function () {
        selectedN = parseInt(nSlider.value, 10) || 6;
        var nVal = $('viz-n-value');
        if (nVal) nVal.textContent = String(selectedN);
      });
    }

    var runBtn = $('viz-run-btn');
    if (runBtn) {
      runBtn.addEventListener('click', runSimulation);
    }

    var playBtn = $('viz-play-btn');
    if (playBtn) {
      playBtn.addEventListener('click', togglePlayback);
    }

    var fwdBtn = $('viz-step-fwd-btn');
    if (fwdBtn) {
      fwdBtn.addEventListener('click', function () {
        stopPlayback();
        if (runData.hasRun && currentStepIndex < runData.trace.length - 1) {
          currentStepIndex += 1;
          renderAll();
        }
      });
    }

    var backBtn = $('viz-step-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        stopPlayback();
        if (runData.hasRun && currentStepIndex >= 0) {
          currentStepIndex -= 1;
          renderAll();
        }
      });
    }

    var resetBtn = $('viz-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        stopPlayback();
        if (runData.hasRun) {
          currentStepIndex = -1;
          matrixVisible = false;
          renderAll();
        }
      });
    }

    var speedSlider = $('viz-speed-slider');
    if (speedSlider) {
      speedSlider.addEventListener('input', function () {
        /* Slider is 1..10 (faster on right): map to 1100ms..150ms */
        var val = parseInt(speedSlider.value, 10) || 5;
        speedMs = 1200 - val * 105;
        if (playTimer !== null) {
          startPlayback();
        }
      });
    }

    var matrixBtn = $('viz-show-matrix-btn');
    if (matrixBtn) {
      matrixBtn.addEventListener('click', function () {
        matrixVisible = !matrixVisible;
        renderAll();
      });
    }
  }

  /* ============================================================
     PUBLIC LIFECYCLE
     ============================================================ */
  function init() {
    if (initialized) return;
    initialized = true;
    attachListeners();
    renderSetupControls();
    renderSourceViewer();
    renderAll();
  }

  function onEnterView(algo) {
    if (!initialized) init();
    stopPlayback();
    if (algo === 'brute-force' || algo === 'elimination') {
      selectedAlgo = algo;
      renderSetupControls();
      renderSourceViewer();
    }
  }

  /* Auto-init when running in a browser DOM */
  if (typeof document !== 'undefined') {
    init();
  }

  return {
    onEnterView: onEnterView,
    buildReplayState: buildReplayState,
    formatNote: formatNote,
    getCleanedSource: getCleanedSource,
    getWorstCaseFormulaValue: getWorstCaseFormulaValue
  };
})();
