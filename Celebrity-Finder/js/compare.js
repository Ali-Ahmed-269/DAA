/**
 * Celebrity Finder — compare.js
 * Phase 6: Performance Comparison
 *
 * Exposes a single global object: Compare
 * Depends on:
 *   - js/data.js: scenario generators, setActiveData, resetQuestions,
 *                 KNOWS, getQuestionCount, findActualCelebrity
 *   - js/game.js: CelebrityGame (to reset an active player game)
 *   - algorithms/bruteForce.js: bruteForce
 *   - algorithms/elimination.js: elimination
 *
 * Written in plain Vanilla JavaScript (ES5-compatible).
 * No ES modules, no import/export, no frameworks, works from file://.
 */

var Compare = (function () {
  /* ============================================================
     INTERNAL STATE
     ============================================================ */
  var initialized = false;
  var maxN = 10;
  var selectedScenario = 'worst-case';
  var results = []; /* array of { n, bfQueries, elimQueries } */
  var hasRun = false;

  /* ============================================================
     RUNNER
     ============================================================ */

  /**
   * run — runs one algorithm on a pre-activated scenario and returns
   * its result and query count.
   *
   * The caller must call setActiveData BEFORE this, and resetQuestions
   * between successive runs on the same scenario.
   *
   * @param {Function} algoFn - bruteForce or elimination
   * @param {number} n - group size
   * @returns {{ result: number, queries: number }}
   */
  function run(algoFn, n) {
    var result = algoFn(n, KNOWS, null);
    var queries = getQuestionCount();
    return { result: result, queries: queries };
  }

  /**
   * createScenario — creates a scenario of the given type.
   */
  function createScenario(n, scenarioType) {
    if (scenarioType === 'no-celebrity') {
      return createNoCelebrityScenario(n);
    }
    if (scenarioType === 'worst-case') {
      return createWorstCaseScenario(n);
    }
    return createCelebrityScenario(n);
  }

  /* ============================================================
     COMPARISON RUNNER
     ============================================================ */
  function runComparison() {
    /* If a player game is in progress, reset it */
    var noticeEl = document.getElementById('cmp-game-notice');
    var endedGame = false;
    if (typeof CelebrityGame !== 'undefined' && CelebrityGame.getState) {
      var pgState = CelebrityGame.getState();
      if (pgState && pgState.started && !pgState.finished) {
        CelebrityGame.reset();
        endedGame = true;
      }
    }
    if (noticeEl) {
      if (endedGame) {
        noticeEl.removeAttribute('hidden');
      } else {
        noticeEl.setAttribute('hidden', '');
      }
    }

    results = [];
    var errorEl = document.getElementById('cmp-error');
    if (errorEl) errorEl.setAttribute('hidden', '');

    for (var n = 4; n <= maxN; n++) {
      var scenario = createScenario(n, selectedScenario);
      var expected = findActualCelebrity(scenario.matrix);

      /* Run Brute Force first */
      setActiveData(scenario.people, scenario.matrix);
      var bfRun = run(bruteForce, n);

      /* Reset question counter, run Elimination on the SAME scenario */
      resetQuestions();
      var elimRun = run(elimination, n);

      /* Verify correctness */
      if (bfRun.result !== expected || elimRun.result !== expected) {
        if (errorEl) {
          errorEl.textContent =
            'Error at n=' + n + ': BF returned ' + bfRun.result +
            ', Elimination returned ' + elimRun.result +
            ', expected ' + expected + '.';
          errorEl.removeAttribute('hidden');
        }
        return;
      }

      results.push({
        n: n,
        bfQueries: bfRun.queries,
        elimQueries: elimRun.queries
      });
    }

    hasRun = true;
    renderTable();
    renderGraph();
  }

  /* ============================================================
     TABLE RENDERING
     ============================================================ */
  function renderTable() {
    var tbody = document.getElementById('cmp-table-body');
    if (!tbody) return;

    var isWorstCase = (selectedScenario === 'worst-case');
    var html = '';

    for (var i = 0; i < results.length; i++) {
      var r = results[i];
      var bfFormula = '';
      var elimFormula = '';
      if (isWorstCase) {
        bfFormula = String(((r.n - 1) * (r.n + 4)) / 2);
        elimFormula = String(3 * (r.n - 1));
      }
      html +=
        '<tr>' +
          '<td>' + r.n + '</td>' +
          '<td>' + r.bfQueries + '</td>' +
          '<td>' + r.elimQueries + '</td>' +
          (isWorstCase
            ? '<td>' + bfFormula + '</td><td>' + elimFormula + '</td>'
            : '') +
        '</tr>';
    }
    tbody.innerHTML = html;

    /* Show/hide formula columns */
    var formulaHeaders = document.querySelectorAll('.cmp-formula-col');
    for (var j = 0; j < formulaHeaders.length; j++) {
      if (isWorstCase) {
        formulaHeaders[j].removeAttribute('hidden');
      } else {
        formulaHeaders[j].setAttribute('hidden', '');
      }
    }
  }

  /* ============================================================
     SVG LINE GRAPH
     ============================================================ */
  function renderGraph() {
    var container = document.getElementById('cmp-graph');
    if (!container || results.length === 0) return;

    var padL = 56, padR = 24, padT = 20, padB = 56;
    var innerPadX = 20;
    var w = Math.max(560, results.length * 42 + padL + padR);
    var h = 280;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;
    var usableW = plotW - innerPadX * 2;

    var minN = results[0].n;
    var maxNVal = results[results.length - 1].n;
    var maxQ = 0;
    for (var i = 0; i < results.length; i++) {
      if (results[i].bfQueries > maxQ) maxQ = results[i].bfQueries;
      if (results[i].elimQueries > maxQ) maxQ = results[i].elimQueries;
    }
    if (maxQ === 0) maxQ = 1;

    /* Round maxQ up to a nice number */
    var step = Math.pow(10, Math.floor(Math.log(maxQ) / Math.LN10));
    if (step < 1) step = 1;
    var yMax = Math.ceil(maxQ / step) * step;
    if (yMax === 0) yMax = step;

    function xPos(n) {
      if (maxNVal === minN) return padL + plotW / 2;
      return padL + innerPadX + ((n - minN) / (maxNVal - minN)) * usableW;
    }
    function yPos(q) {
      return padT + plotH - (q / yMax) * plotH;
    }

    var svg = '';
    svg += '<svg class="cmp-svg" viewBox="0 0 ' + w + ' ' + h +
           '" xmlns="http://www.w3.org/2000/svg" role="img" ' +
           'aria-label="Query count comparison graph">';

    /* Y-axis grid lines and labels */
    var yTicks = 5;
    var yStep = yMax / yTicks;
    for (var t = 0; t <= yTicks; t++) {
      var val = Math.round(t * yStep);
      var y = yPos(val);
      svg += '<line x1="' + padL + '" y1="' + y +
             '" x2="' + (w - padR) + '" y2="' + y +
             '" class="cmp-grid-line" />';
      svg += '<text x="' + (padL - 8) + '" y="' + (y + 4) +
             '" class="cmp-axis-label" text-anchor="end">' + val + '</text>';
    }

    /* X-axis tick labels */
    var tickY = h - padB + 20;
    for (var xi = 0; xi < results.length; xi++) {
      var xp = xPos(results[xi].n);
      svg += '<text x="' + xp + '" y="' + tickY +
             '" class="cmp-axis-label" text-anchor="middle">' +
             results[xi].n + '</text>';
    }

    /* Brute Force polyline (red) */
    var bfPoints = [];
    for (var bi = 0; bi < results.length; bi++) {
      bfPoints.push(xPos(results[bi].n) + ',' + yPos(results[bi].bfQueries));
    }
    svg += '<polyline points="' + bfPoints.join(' ') + '" class="cmp-line cmp-line--bf" />';

    /* Brute Force dots */
    for (var bd = 0; bd < results.length; bd++) {
      svg += '<circle cx="' + xPos(results[bd].n) +
             '" cy="' + yPos(results[bd].bfQueries) +
             '" r="4" class="cmp-dot cmp-dot--bf" />';
    }

    /* Elimination polyline (neutral) */
    var elimPoints = [];
    for (var ei = 0; ei < results.length; ei++) {
      elimPoints.push(xPos(results[ei].n) + ',' + yPos(results[ei].elimQueries));
    }
    svg += '<polyline points="' + elimPoints.join(' ') + '" class="cmp-line cmp-line--elim" />';

    /* Elimination dots */
    for (var ed = 0; ed < results.length; ed++) {
      svg += '<circle cx="' + xPos(results[ed].n) +
             '" cy="' + yPos(results[ed].elimQueries) +
             '" r="4" class="cmp-dot cmp-dot--elim" />';
    }

    /* Axis lines */
    svg += '<line x1="' + padL + '" y1="' + padT +
           '" x2="' + padL + '" y2="' + (h - padB) +
           '" class="cmp-axis" />';
    svg += '<line x1="' + padL + '" y1="' + (h - padB) +
           '" x2="' + (w - padR) + '" y2="' + (h - padB) +
           '" class="cmp-axis" />';

    /* Axis title below tick labels */
    svg += '<text x="' + (padL + plotW / 2) + '" y="' + (h - 10) +
           '" class="cmp-axis-title" text-anchor="middle">n (group size)</text>';

    svg += '</svg>';

    /* Legend */
    svg += '<div class="cmp-legend">' +
      '<span class="cmp-legend-item">' +
        '<span class="cmp-legend-swatch cmp-legend-swatch--bf"></span>Brute Force' +
      '</span>' +
      '<span class="cmp-legend-item">' +
        '<span class="cmp-legend-swatch cmp-legend-swatch--elim"></span>Elimination' +
      '</span>' +
    '</div>';

    container.innerHTML = svg;
  }

  /* ============================================================
     DOM HELPERS & EVENT LISTENERS
     ============================================================ */
  function attachListeners() {
    var scenSel = document.getElementById('cmp-scenario-select');
    if (scenSel) {
      scenSel.addEventListener('change', function () {
        selectedScenario = scenSel.value;
      });
    }

    var nSlider = document.getElementById('cmp-n-slider');
    var nVal = document.getElementById('cmp-n-value');
    if (nSlider) {
      nSlider.addEventListener('input', function () {
        maxN = parseInt(nSlider.value, 10) || 10;
        if (nVal) nVal.textContent = String(maxN);
      });
    }

    var runBtn = document.getElementById('cmp-run-btn');
    if (runBtn) {
      runBtn.addEventListener('click', runComparison);
    }

    var backBtn = document.getElementById('cmp-back-btn');
    if (backBtn) {
      backBtn.addEventListener('click', function (e) {
        e.preventDefault();
        showView('algorithms');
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
  }

  function onEnterView() {
    if (!initialized) init();
  }

  if (typeof document !== 'undefined') {
    init();
  }

  return {
    onEnterView: onEnterView,
    run: run
  };
})();
