/**
 * Celebrity Finder — player-ui.js
 * Phase 3B: Player Mode UI
 *
 * Exposes a single global object: PlayerUI
 * Calls ONLY the CelebrityGame API (start, ask, getStatus, mark,
 * getHistory, getState, guess, reset). Never reads the matrix directly.
 *
 * Written in plain, beginner-friendly Vanilla JavaScript.
 * No ES modules, no import/export, no frameworks.
 */

var PlayerUI = (function () {
  /* ============================================================
     LOCAL UI STATE (selection only — game state lives in CelebrityGame)
     ============================================================ */
  var selectedA = null;
  var selectedB = null;
  var lastDifficulty = 'easy';
  var initialized = false;

  /* ============================================================
     DOM HELPERS
     ============================================================ */
  function $(id) {
    return document.getElementById(id);
  }

  function showScreen(screenId) {
    var screens = ['play-setup', 'play-game', 'play-result'];
    for (var i = 0; i < screens.length; i++) {
      var el = $(screens[i]);
      if (!el) continue;
      if (screens[i] === screenId) {
        el.removeAttribute('hidden');
      } else {
        el.setAttribute('hidden', '');
      }
    }
  }

  function findPersonName(people, id) {
    if (id === -1) return 'No celebrity exists';
    for (var i = 0; i < people.length; i++) {
      if (people[i].id === id) return people[i].name;
    }
    return 'Person ' + id;
  }

  function findPersonInitials(people, id) {
    for (var i = 0; i < people.length; i++) {
      if (people[i].id === id) return people[i].initials;
    }
    return '?';
  }

  /* ============================================================
     RENDERING — GAME SCREEN
     ============================================================ */
  function renderTopBar(gameState) {
    var diffBadge = $('play-difficulty-badge');
    var hintsBadge = $('play-hints-badge');
    var countEl = $('play-question-count');

    if (diffBadge && gameState.difficulty) {
      diffBadge.textContent =
        gameState.difficulty.charAt(0).toUpperCase() + gameState.difficulty.slice(1);
    }

    if (hintsBadge) {
      hintsBadge.textContent = gameState.hints ? 'Auto-hints on' : 'Hints off';
      hintsBadge.className = gameState.hints
        ? 'play-hints-pill play-hints-pill--on'
        : 'play-hints-pill';
    }

    if (countEl) {
      var history = CelebrityGame.getHistory();
      countEl.textContent = 'Questions: ' + history.length;
    }
  }

  function renderPeopleGrid(gameState) {
    var grid = $('play-people-grid');
    if (!grid) return;

    grid.innerHTML = '';
    var people = gameState.people;

    for (var i = 0; i < people.length; i++) {
      (function (person) {
        var status = CelebrityGame.getStatus(person.id) || 'unknown';
        var isA = (selectedA === person.id);
        var isB = (selectedB === person.id);

        var card = document.createElement('div');
        card.className = 'person-card person-card--' + status;
        if (isA) card.classList.add('person-card--selected-a');
        if (isB) card.classList.add('person-card--selected-b');

        /* Main clickable button inside the card (keyboard accessible) */
        var selectBtn = document.createElement('button');
        selectBtn.type = 'button';
        selectBtn.className = 'person-card__btn';
        selectBtn.disabled = gameState.finished;
        selectBtn.setAttribute(
          'aria-label',
          person.name + ', status ' + status + (isA ? ', selected as A' : '') + (isB ? ', selected as B' : '')
        );

        var tagHtml = '';
        if (isA) tagHtml = '<span class="person-card__role person-card__role--a">A</span>';
        if (isB) tagHtml = '<span class="person-card__role person-card__role--b">B</span>';

        selectBtn.innerHTML =
          tagHtml +
          '<span class="person-card__avatar" aria-hidden="true">' + person.initials + '</span>' +
          '<span class="person-card__name">' + person.name + '</span>' +
          '<span class="person-card__status-label">' +
          (status === 'unknown' ? 'Unknown' : (status === 'suspect' ? 'Suspect' : 'Rejected')) +
          '</span>';

        selectBtn.addEventListener('click', function () {
          handlePersonCardClick(person.id);
        });

        card.appendChild(selectBtn);

        /* Manual marking controls only when hints are OFF */
        if (!gameState.hints) {
          var markBar = document.createElement('div');
          markBar.className = 'person-card__marks';

          var marks = [
            { value: 'suspect',  label: 'Suspect' },
            { value: 'rejected', label: 'Rejected' },
            { value: 'unknown',  label: 'Clear' }
          ];

          for (var m = 0; m < marks.length; m++) {
            (function (mItem) {
              var mBtn = document.createElement('button');
              mBtn.type = 'button';
              mBtn.className = 'mark-btn' + (status === mItem.value && mItem.value !== 'unknown' ? ' is-active' : '');
              mBtn.textContent = mItem.label;
              mBtn.disabled = gameState.finished;
              mBtn.addEventListener('click', function () {
                CelebrityGame.mark(person.id, mItem.value);
                renderPeopleGrid(CelebrityGame.getState());
              });
              markBar.appendChild(mBtn);
            })(marks[m]);
          }

          card.appendChild(markBar);
        }

        grid.appendChild(card);
      })(people[i]);
    }
  }

  function populateDropdowns(gameState) {
    var selA = $('ask-person-a');
    var selB = $('ask-person-b');
    var selGuess = $('guess-select');
    if (!selA || !selB || !selGuess) return;

    var people = gameState.people;

    selA.innerHTML = '<option value="">Select A...</option>';
    selB.innerHTML = '<option value="">Select B...</option>';
    selGuess.innerHTML = '<option value="">Select a person...</option>';
    selGuess.value = '';

    for (var i = 0; i < people.length; i++) {
      var p = people[i];
      var optA = document.createElement('option');
      optA.value = String(p.id);
      optA.textContent = p.name;
      selA.appendChild(optA);

      var optB = document.createElement('option');
      optB.value = String(p.id);
      optB.textContent = p.name;
      selB.appendChild(optB);

      var optG = document.createElement('option');
      optG.value = String(p.id);
      optG.textContent = p.name;
      selGuess.appendChild(optG);
    }

    var optNone = document.createElement('option');
    optNone.value = '-1';
    optNone.textContent = 'No celebrity exists';
    selGuess.appendChild(optNone);
  }

  function syncAskControls(gameState) {
    var selA = $('ask-person-a');
    var selB = $('ask-person-b');
    var askBtn = $('ask-submit-btn');
    var selGuess = $('guess-select');
    var guessBtn = $('guess-submit-btn');

    if (selA) {
      selA.value = (selectedA !== null) ? String(selectedA) : '';
      selA.disabled = gameState.finished;
    }
    if (selB) {
      selB.value = (selectedB !== null) ? String(selectedB) : '';
      selB.disabled = gameState.finished;
    }

    var canAsk = !gameState.finished &&
      selectedA !== null &&
      selectedB !== null &&
      selectedA !== selectedB;

    if (askBtn) askBtn.disabled = !canAsk;
    if (selGuess) selGuess.disabled = gameState.finished;
    if (guessBtn) guessBtn.disabled = gameState.finished || !selGuess || selGuess.value === '';
  }

  function renderHistory(gameState) {
    var list = $('play-history-list');
    if (!list) return;

    var history = CelebrityGame.getHistory();
    if (history.length === 0) {
      list.innerHTML = '<li class="history-empty">No questions asked yet.</li>';
      return;
    }

    list.innerHTML = '';
    for (var i = 0; i < history.length; i++) {
      var item = history[i];
      var li = document.createElement('li');
      li.className = 'history-item';

      var nameA = findPersonName(gameState.people, item.personA);
      var nameB = findPersonName(gameState.people, item.personB);
      var verdictClass = item.answer ? 'history-verdict--yes' : 'history-verdict--no';
      var verdictText = item.answer ? 'YES' : 'NO';

      li.innerHTML =
        '<span class="history-num">#' + item.questionNumber + '</span>' +
        '<span class="history-text">' + nameA + ' → ' + nameB + '</span>' +
        '<span class="history-verdict ' + verdictClass + '">' + verdictText + '</span>';

      list.appendChild(li);
    }

    list.scrollTop = list.scrollHeight;
  }

  function renderAnswer(a, b, result, gameState) {
    var box = $('play-answer-box');
    var qEl = $('play-answer-question');
    var vEl = $('play-answer-verdict');
    var nEl = $('play-answer-note');
    if (!box || !qEl || !vEl || !nEl) return;

    var nameA = findPersonName(gameState.people, a);
    var nameB = findPersonName(gameState.people, b);

    qEl.textContent = 'Does ' + nameA + ' know ' + nameB + '?';
    vEl.textContent = result.answer ? 'YES' : 'NO';
    vEl.className = result.answer
      ? 'answer-box__verdict answer-box__verdict--yes'
      : 'answer-box__verdict answer-box__verdict--no';

    if (result.repeated) {
      nEl.removeAttribute('hidden');
    } else {
      nEl.setAttribute('hidden', '');
    }

    box.removeAttribute('hidden');
  }

  /* ============================================================
     RENDERING — RESULT SCREEN
     ============================================================ */
  function renderResultScreen(result, gameState) {
    var banner = $('result-banner');
    var iconEl = $('result-banner-icon');
    var titleEl = $('result-banner-title');
    var subEl = $('result-banner-sub');

    if (banner && iconEl && titleEl && subEl) {
      if (result.correct) {
        banner.className = 'result-banner result-banner--correct';
        iconEl.innerHTML =
          '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
        titleEl.textContent = 'Correct!';
        subEl.textContent = result.actual === -1
          ? 'You proved there is no celebrity in this group.'
          : 'You identified the celebrity: ' + findPersonName(gameState.people, result.actual) + '.';
      } else {
        banner.className = 'result-banner result-banner--wrong';
        iconEl.innerHTML =
          '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
        titleEl.textContent = 'Incorrect Guess';
        subEl.textContent = result.actual === -1
          ? 'There was actually no celebrity in this group.'
          : 'The actual celebrity was ' + findPersonName(gameState.people, result.actual) + '.';
      }
    }

    $('res-guess').textContent = findPersonName(gameState.people, result.guess);
    $('res-actual').textContent = findPersonName(gameState.people, result.actual);
    $('res-questions').textContent = String(result.questionsUsed);
    $('res-par').textContent = String(result.par);
    $('res-min-proof').textContent = result.minProof + ' questions';
    $('res-efficiency').textContent = result.efficiency ? result.efficiency : 'N/A (wrong guess)';

    renderResultMatrix(result.matrix, gameState.people, result.actual);
    showScreen('play-result');
  }

  function renderResultMatrix(matrix, people, actualCelebrityId) {
    var wrap = $('result-matrix-wrap');
    if (!wrap) return;

    var n = people.length;
    var table = document.createElement('table');
    table.className = 'result-matrix-table';
    table.setAttribute('aria-label', 'Revealed relationship matrix');

    /* Header row */
    var thead = document.createElement('thead');
    var headRow = document.createElement('tr');
    var corner = document.createElement('th');
    corner.scope = 'col';
    corner.textContent = 'A \\ B';
    headRow.appendChild(corner);

    for (var c = 0; c < n; c++) {
      var thCol = document.createElement('th');
      thCol.scope = 'col';
      thCol.textContent = findPersonInitials(people, c);
      thCol.title = findPersonName(people, c);
      if (c === actualCelebrityId) thCol.classList.add('matrix-celeb-col');
      headRow.appendChild(thCol);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    /* Body rows */
    var tbody = document.createElement('tbody');
    for (var r = 0; r < n; r++) {
      var tr = document.createElement('tr');
      if (r === actualCelebrityId) tr.classList.add('matrix-celeb-row');

      var thRow = document.createElement('th');
      thRow.scope = 'row';
      thRow.textContent = findPersonInitials(people, r);
      thRow.title = findPersonName(people, r);
      tr.appendChild(thRow);

      for (var j = 0; j < n; j++) {
        var td = document.createElement('td');
        var isCelebCell = (r === actualCelebrityId || j === actualCelebrityId);
        if (isCelebCell) td.classList.add('matrix-celeb-cell');

        if (r === j) {
          td.classList.add('matrix-cell--diag');
          td.textContent = '—';
        } else if (matrix[r][j]) {
          td.classList.add('matrix-cell--yes');
          td.textContent = 'YES';
        } else {
          td.classList.add('matrix-cell--no');
          td.textContent = 'NO';
        }

        tr.appendChild(td);
      }

      tbody.appendChild(tr);
    }
    table.appendChild(tbody);

    wrap.innerHTML = '';
    wrap.appendChild(table);
  }

  /* ============================================================
     INTERACTION HANDLERS
     ============================================================ */
  function startNewGame(difficulty) {
    lastDifficulty = difficulty;
    selectedA = null;
    selectedB = null;

    var gameState = CelebrityGame.start(difficulty);
    if (gameState.error) return;

    var answerBox = $('play-answer-box');
    var confirmBox = $('guess-confirm-box');
    if (answerBox) answerBox.setAttribute('hidden', '');
    if (confirmBox) confirmBox.setAttribute('hidden', '');

    populateDropdowns(gameState);
    renderTopBar(gameState);
    renderPeopleGrid(gameState);
    syncAskControls(gameState);
    renderHistory(gameState);

    showScreen('play-game');
  }

  function handlePersonCardClick(personId) {
    var gameState = CelebrityGame.getState();
    if (!gameState.started || gameState.finished) return;

    if (selectedA === personId) {
      selectedA = null;
    } else if (selectedB === personId) {
      selectedB = null;
    } else if (selectedA === null) {
      selectedA = personId;
    } else {
      selectedB = personId;
    }

    renderPeopleGrid(gameState);
    syncAskControls(gameState);
  }

  function handleAskSubmit() {
    var gameState = CelebrityGame.getState();
    if (!gameState.started || gameState.finished) return;
    if (selectedA === null || selectedB === null || selectedA === selectedB) return;

    var result = CelebrityGame.ask(selectedA, selectedB);
    if (result.error) return;

    var updatedState = CelebrityGame.getState();
    renderAnswer(selectedA, selectedB, result, updatedState);
    renderTopBar(updatedState);
    renderPeopleGrid(updatedState);
    renderHistory(updatedState);
    syncAskControls(updatedState);
  }

  function handleConfirmGuess() {
    var selGuess = $('guess-select');
    if (!selGuess || selGuess.value === '') return;

    var guessId = parseInt(selGuess.value, 10);
    var result = CelebrityGame.guess(guessId);
    if (result.error) return;

    var confirmBox = $('guess-confirm-box');
    if (confirmBox) confirmBox.setAttribute('hidden', '');
    selGuess.value = '';

    var updatedState = CelebrityGame.getState();
    renderPeopleGrid(updatedState);
    syncAskControls(updatedState);
    renderResultScreen(result, updatedState);
  }

  function attachListeners() {
    /* Difficulty cards on Setup screen */
    var diffCards = document.querySelectorAll('.difficulty-card');
    for (var i = 0; i < diffCards.length; i++) {
      (function (card) {
        card.addEventListener('click', function () {
          var diff = card.getAttribute('data-difficulty');
          startNewGame(diff);
        });
      })(diffCards[i]);
    }

    /* Dropdown changes stay synced with card selection */
    var selA = $('ask-person-a');
    var selB = $('ask-person-b');
    if (selA) {
      selA.addEventListener('change', function () {
        selectedA = (selA.value === '') ? null : parseInt(selA.value, 10);
        var st = CelebrityGame.getState();
        renderPeopleGrid(st);
        syncAskControls(st);
      });
    }
    if (selB) {
      selB.addEventListener('change', function () {
        selectedB = (selB.value === '') ? null : parseInt(selB.value, 10);
        var st = CelebrityGame.getState();
        renderPeopleGrid(st);
        syncAskControls(st);
      });
    }

    /* Ask button */
    var askBtn = $('ask-submit-btn');
    if (askBtn) {
      askBtn.addEventListener('click', handleAskSubmit);
    }

    /* Final Guess -> confirm step */
    var selGuess = $('guess-select');
    var guessBtn = $('guess-submit-btn');
    var confirmBox = $('guess-confirm-box');
    var confirmYes = $('guess-confirm-yes');
    var confirmNo = $('guess-confirm-no');

    if (selGuess) {
      selGuess.addEventListener('change', function () {
        if (confirmBox) confirmBox.setAttribute('hidden', '');
        syncAskControls(CelebrityGame.getState());
      });
    }
    if (guessBtn && confirmBox) {
      guessBtn.addEventListener('click', function () {
        if (!selGuess || selGuess.value === '') return;
        confirmBox.removeAttribute('hidden');
      });
    }
    if (confirmNo && confirmBox) {
      confirmNo.addEventListener('click', function () {
        confirmBox.setAttribute('hidden', '');
      });
    }
    if (confirmYes) {
      confirmYes.addEventListener('click', handleConfirmGuess);
    }

    /* Give up / New game */
    var newGameBtn = $('play-new-game-btn');
    if (newGameBtn) {
      newGameBtn.addEventListener('click', function () {
        CelebrityGame.reset();
        selectedA = null;
        selectedB = null;
        if (confirmBox) confirmBox.setAttribute('hidden', '');
        if (selGuess) selGuess.value = '';
        showScreen('play-setup');
      });
    }

    /* Result screen actions */
    var playAgainBtn = $('result-play-again');
    if (playAgainBtn) {
      playAgainBtn.addEventListener('click', function () {
        startNewGame(lastDifficulty);
      });
    }

    var changeDiffBtn = $('result-change-diff');
    if (changeDiffBtn) {
      changeDiffBtn.addEventListener('click', function () {
        CelebrityGame.reset();
        selectedA = null;
        selectedB = null;
        showScreen('play-setup');
      });
    }

    var backHomeBtn = $('result-back-home');
    if (backHomeBtn) {
      backHomeBtn.addEventListener('click', function () {
        CelebrityGame.reset();
        selectedA = null;
        selectedB = null;
        showScreen('play-setup');
        if (typeof showView === 'function') {
          showView('home');
        }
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
    showScreen('play-setup');
  }

  function onEnterView() {
    if (!initialized) init();
    var st = CelebrityGame.getState();
    if (!st.started) {
      showScreen('play-setup');
    } else if (st.finished) {
      showScreen('play-result');
    } else {
      showScreen('play-game');
    }
  }

  /* Auto-init when script loads at bottom of body */
  init();

  return {
    onEnterView: onEnterView
  };
})();
