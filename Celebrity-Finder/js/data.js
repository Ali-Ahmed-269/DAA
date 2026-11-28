/**
 * Celebrity Finder — data.js
 * Phase 2: Data and Relationship Matrix
 *
 * This file implements the data layer only:
 *   1. People generation: generatePeople(n)
 *   2. Random relationship matrix: generateRelationshipMatrix(n)
 *   3. Active scenario management: setActiveData(people, matrix)
 *   4. KNOWS(a, b) query oracle + question counter & log
 *   5. Scenario generators:
 *        - createCelebrityScenario(n)
 *        - createNoCelebrityScenario(n)
 *        - createWorstCaseScenario(n)
 *   6. Validation helpers
 *
 * Written in plain, beginner-friendly Vanilla JavaScript.
 * No ES modules, no import/export, no frameworks.
 */


/* ============================================================
   SECTION 1 — CONSTANTS & ACTIVE STATE
   ============================================================ */

/* Minimum and maximum allowed group sizes */
var MIN_GROUP_SIZE = 4;
var MAX_GROUP_SIZE = 20;

/* Pool of 20 distinct names for generating people */
var SAMPLE_NAMES = [
  'Alice Morgan',
  'Bilal Ahmed',
  'Clara Chen',
  'Daniel Brooks',
  'Elena Rostova',
  'Farhan Siddiqui',
  'Grace Hopper',
  'Hassan Raza',
  'Iris Patel',
  'Jonas Weber',
  'Kiran Nair',
  'Liam OConnor',
  'Maya Lin',
  'Noah Kim',
  'Olivia Grant',
  'Peter Novak',
  'Qasim Tariq',
  'Rosa Alvarez',
  'Samuel Wright',
  'Talia Vance'
];

/* Currently active people list and relationship matrix */
var activePeople = [];
var activeMatrix = [];

/* Question counter and history log for KNOWS(a, b) calls */
var questionCount = 0;
var questionLog = [];


/* ============================================================
   SECTION 2 — VALIDATION HELPERS
   ============================================================ */

/**
 * validateGroupSize — ensures n is an integer between 4 and 20.
 *
 * @param {number} n - Number of people in the group
 */
function validateGroupSize(n) {
  if (typeof n !== 'number' || isNaN(n) || n % 1 !== 0) {
    throw new Error('Group size n must be an integer.');
  }
  if (n < MIN_GROUP_SIZE || n > MAX_GROUP_SIZE) {
    throw new Error(
      'Group size n must be between ' + MIN_GROUP_SIZE + ' and ' + MAX_GROUP_SIZE + '. Received: ' + n
    );
  }
}


/**
 * validateMatrix — checks that a matrix is a valid n x n 2D boolean array
 * with all diagonal entries set to false.
 *
 * @param {boolean[][]} matrix - 2D relationship matrix
 * @param {number} [expectedSize] - Optional expected dimension n
 */
function validateMatrix(matrix, expectedSize) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    throw new Error('Relationship matrix must be a non-empty 2D array.');
  }

  var n = matrix.length;
  validateGroupSize(n);

  if (typeof expectedSize === 'number' && n !== expectedSize) {
    throw new Error('Matrix size (' + n + ') does not match number of people (' + expectedSize + ').');
  }

  for (var i = 0; i < n; i++) {
    if (!Array.isArray(matrix[i]) || matrix[i].length !== n) {
      throw new Error('Matrix row ' + i + ' must have length ' + n + '.');
    }
    if (matrix[i][i] !== false) {
      throw new Error('Diagonal entry matrix[' + i + '][' + i + '] must be false.');
    }
  }
}


/**
 * isCelebrityInMatrix — checks whether candidateId satisfies both
 * celebrity conditions in the given matrix:
 *   1. candidateId knows nobody (row is all false)
 *   2. everybody else knows candidateId (column is true for all i !== candidateId)
 *
 * @param {boolean[][]} matrix
 * @param {number} candidateId
 * @returns {boolean}
 */
function isCelebrityInMatrix(matrix, candidateId) {
  var n = matrix.length;
  if (candidateId < 0 || candidateId >= n) {
    return false;
  }

  for (var i = 0; i < n; i++) {
    if (i === candidateId) continue;

    /* Celebrity must NOT know person i */
    if (matrix[candidateId][i] === true) {
      return false;
    }

    /* Person i MUST know the celebrity */
    if (matrix[i][candidateId] !== true) {
      return false;
    }
  }

  return true;
}


/**
 * findActualCelebrity — scans the matrix to see if any person is a celebrity.
 * Returns the celebrity's id, or -1 if no celebrity exists.
 *
 * @param {boolean[][]} matrix
 * @returns {number}
 */
function findActualCelebrity(matrix) {
  for (var i = 0; i < matrix.length; i++) {
    if (isCelebrityInMatrix(matrix, i)) {
      return i;
    }
  }
  return -1;
}


/* ============================================================
   SECTION 3 — PEOPLE & RELATIONSHIP MATRIX GENERATORS
   ============================================================ */

/**
 * getInitials — extracts up to 2 uppercase initials from a full name.
 *
 * @param {string} fullName
 * @returns {string}
 */
function getInitials(fullName) {
  var parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].substring(0, 2).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}


/**
 * generatePeople — creates an array of n person objects.
 * Each person has: id (0-based), name, initials.
 *
 * @param {number} n - Group size (4 to 20)
 * @returns {Array<{id: number, name: string, initials: string}>}
 */
function generatePeople(n) {
  validateGroupSize(n);

  var people = [];
  for (var i = 0; i < n; i++) {
    var name = SAMPLE_NAMES[i] || ('Person ' + (i + 1));
    people.push({
      id: i,
      name: name,
      initials: getInitials(name)
    });
  }

  return people;
}


/**
 * generateRelationshipMatrix — creates an n x n 2D boolean array.
 * matrix[a][b] is true if person a knows person b, false otherwise.
 * Diagonal entries matrix[i][i] are always false.
 *
 * @param {number} n - Group size (4 to 20)
 * @returns {boolean[][]}
 */
function generateRelationshipMatrix(n) {
  validateGroupSize(n);

  var matrix = [];
  for (var a = 0; a < n; a++) {
    var row = [];
    for (var b = 0; b < n; b++) {
      if (a === b) {
        /* Nobody knows themselves */
        row.push(false);
      } else {
        /* Randomly decide whether a knows b */
        row.push(Math.random() < 0.5);
      }
    }
    matrix.push(row);
  }

  return matrix;
}


/* ============================================================
   SECTION 4 — ACTIVE DATA & KNOWS(a, b) ORACLE
   ============================================================ */

/**
 * resetQuestions — resets the question counter and clears the question log.
 */
function resetQuestions() {
  questionCount = 0;
  questionLog = [];
}


/**
 * getQuestionCount — returns the total number of valid KNOWS(a, b) calls
 * made since the last reset or scenario switch.
 *
 * @returns {number}
 */
function getQuestionCount() {
  return questionCount;
}


/**
 * getQuestionLog — returns a copy of all recorded KNOWS(a, b) questions.
 * Each entry has: questionNumber, personA, personB, answer.
 *
 * @returns {Array<{questionNumber: number, personA: number, personB: number, answer: boolean}>}
 */
function getQuestionLog() {
  return questionLog.slice();
}


/**
 * setActiveData — sets the active people list and relationship matrix,
 * and resets the question counter/log so counting stays consistent
 * across scenario switches.
 *
 * @param {Array} people - Array of person objects
 * @param {boolean[][]} matrix - 2D relationship matrix
 */
function setActiveData(people, matrix) {
  if (!Array.isArray(people)) {
    throw new Error('people must be an array.');
  }

  validateMatrix(matrix, people.length);

  activePeople = people;
  activeMatrix = matrix;

  /* Reset question tracking whenever a new active scenario is loaded */
  resetQuestions();
}


/**
 * getActivePeople — returns the currently active people array.
 *
 * @returns {Array}
 */
function getActivePeople() {
  return activePeople;
}


/**
 * getActiveMatrix — returns the currently active relationship matrix.
 *
 * @returns {boolean[][]}
 */
function getActiveMatrix() {
  return activeMatrix;
}


/**
 * KNOWS — asks whether person a knows person b using the active matrix.
 * Increments the question counter on every valid call and records the
 * question in the question log.
 *
 * @param {number} a - Zero-based index of person A
 * @param {number} b - Zero-based index of person B
 * @returns {boolean} true = YES, false = NO
 */
function KNOWS(a, b) {
  var n = activeMatrix.length;

  if (n === 0) {
    throw new Error('No active relationship matrix is set. Call setActiveData() first.');
  }

  if (
    typeof a !== 'number' || typeof b !== 'number' ||
    isNaN(a) || isNaN(b) ||
    a % 1 !== 0 || b % 1 !== 0 ||
    a < 0 || a >= n || b < 0 || b >= n
  ) {
    throw new Error('Invalid person indices for KNOWS(' + a + ', ' + b + '). Valid range: 0 to ' + (n - 1) + '.');
  }

  var answer = Boolean(activeMatrix[a][b]);

  questionCount = questionCount + 1;
  questionLog.push({
    questionNumber: questionCount,
    personA: a,
    personB: b,
    answer: answer
  });

  return answer;
}


/* ============================================================
   SECTION 5 — SCENARIO GENERATORS
   ============================================================ */

/**
 * createCelebrityScenario — generates a group of n people with a guaranteed
 * celebrity at a randomly chosen index.
 *
 * @param {number} n - Group size (4 to 20)
 * @returns {{people: Array, matrix: boolean[][], celebrityId: number}}
 */
function createCelebrityScenario(n) {
  validateGroupSize(n);

  var people = generatePeople(n);
  var matrix = generateRelationshipMatrix(n);

  /* Pick a random person to be the celebrity */
  var celebrityId = Math.floor(Math.random() * n);

  for (var i = 0; i < n; i++) {
    /* Celebrity knows nobody */
    matrix[celebrityId][i] = false;

    /* Everybody else knows the celebrity */
    if (i !== celebrityId) {
      matrix[i][celebrityId] = true;
    }
  }

  validateMatrix(matrix, n);
  if (!isCelebrityInMatrix(matrix, celebrityId)) {
    throw new Error('Validation failed: selected celebrity does not satisfy celebrity rules.');
  }

  return {
    people: people,
    matrix: matrix,
    celebrityId: celebrityId
  };
}


/**
 * createNoCelebrityScenario — generates a group of n people where nobody
 * satisfies both celebrity conditions.
 * Uses a directed cycle (each person i knows (i + 1) % n) so every person
 * knows at least one other person, guaranteeing no celebrity exists.
 *
 * @param {number} n - Group size (4 to 20)
 * @returns {{people: Array, matrix: boolean[][], celebrityId: number}}
 */
function createNoCelebrityScenario(n) {
  validateGroupSize(n);

  var people = generatePeople(n);
  var matrix = generateRelationshipMatrix(n);

  /* Enforce a directed cycle: i knows (i + 1) % n.
     Since every person knows at least one person, nobody has out-degree 0,
     which guarantees there is no celebrity for n >= 4. */
  for (var i = 0; i < n; i++) {
    var nextPerson = (i + 1) % n;
    matrix[i][nextPerson] = true;
  }

  validateMatrix(matrix, n);
  if (findActualCelebrity(matrix) !== -1) {
    throw new Error('Validation failed: no-celebrity scenario unexpectedly contains a celebrity.');
  }

  return {
    people: people,
    matrix: matrix,
    celebrityId: -1
  };
}


/**
 * createWorstCaseScenario — generates the worst-case relationship matrix:
 * KNOWS(a, b) = true whenever a < b, otherwise false (0-based indexing).
 * Person n - 1 is the celebrity (knows nobody, known by everyone 0..n-2).
 *
 * @param {number} n - Group size (4 to 20)
 * @returns {{people: Array, matrix: boolean[][], celebrityId: number}}
 */
function createWorstCaseScenario(n) {
  validateGroupSize(n);

  var people = generatePeople(n);
  var matrix = [];

  for (var a = 0; a < n; a++) {
    var row = [];
    for (var b = 0; b < n; b++) {
      row.push(a < b);
    }
    matrix.push(row);
  }

  var celebrityId = n - 1;

  validateMatrix(matrix, n);

  /* Verify exact a < b rule */
  for (var i = 0; i < n; i++) {
    for (var j = 0; j < n; j++) {
      if (matrix[i][j] !== (i < j)) {
        throw new Error('Validation failed: worst-case matrix violates a < b rule.');
      }
    }
  }

  if (!isCelebrityInMatrix(matrix, celebrityId)) {
    throw new Error('Validation failed: person n-1 is not a celebrity in worst-case scenario.');
  }

  return {
    people: people,
    matrix: matrix,
    celebrityId: celebrityId
  };
}
