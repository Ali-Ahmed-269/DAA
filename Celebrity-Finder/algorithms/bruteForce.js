/**
 * Celebrity Finder — algorithms/bruteForce.js
 * Phase 4: Brute Force algorithm (matches Assignment #3 PDF pseudocode)
 *
 * Exposes a single global function: bruteForce(n, knows, trace)
 *
 *   n      — number of people (0-based ids 0..n-1)
 *   knows  — function knows(a, b) → boolean (the KNOWS oracle from data.js)
 *   trace  — optional array; if provided, step objects are pushed into it
 *
 * Returns the celebrity id (0..n-1), or -1 if no celebrity exists.
 * Query counts are tracked by data.js via the knows function.
 *
 * Strategy (matches Assignment #3 PDF pseudocode):
 *   For each candidate i (0..n-1):
 *     For each j != i:
 *       1. Ask knows(i, j). If YES → i knows someone → reject i, break.
 *       2. Ask knows(j, i). If NO  → j does not know i → reject i, break.
 *     If i survives all j checks → i is the celebrity.
 *   Return -1 if no candidate survives.
 *
 * Best case:  n questions (celebrity is candidate 0 and everyone says YES to
 *             knows(j, 0) immediately in question 2 of each pair).
 * Worst case: between n²-1 and 2n(n-1) questions.
 * Space: O(1) extra (beyond the optional trace array).
 *
 * Written in plain Vanilla JS. No ES modules, no DOM, no matrix access.
 */

function bruteForce(n, knows, trace) {
  // Try each person i as a potential celebrity
  for (var i = 0; i < n; i++) {
    var rejected = false;

    // Check i against every other person j
    for (var j = 0; j < n; j++) {
      if (j === i) continue;

      // Question 1: does i know j? If YES, i is not a celebrity.
      var iKnowsJ = knows(i, j);
      if (trace) trace.push({ action: 'ask', a: i, b: j, answer: iKnowsJ, candidate: i, stage: 'check-candidate', note: 'Asked if Person ' + i + ' knows Person ' + j + ': ' + (iKnowsJ ? 'YES.' : 'NO.') });
      if (iKnowsJ) {
        if (trace) trace.push({ action: 'reject', a: i, b: j, candidate: i, stage: 'check-candidate', note: 'Person ' + i + ' knows Person ' + j + ', so Person ' + i + ' is out.' });
        rejected = true;
        break;
      }

      // Question 2: does j know i? If NO, i is not a celebrity.
      var jKnowsI = knows(j, i);
      if (trace) trace.push({ action: 'ask', a: j, b: i, answer: jKnowsI, candidate: i, stage: 'check-candidate', note: 'Asked if Person ' + j + ' knows Person ' + i + ': ' + (jKnowsI ? 'YES.' : 'NO.') });
      if (!jKnowsI) {
        if (trace) trace.push({ action: 'reject', a: j, b: i, candidate: i, stage: 'check-candidate', note: 'Person ' + j + ' does not know Person ' + i + ', so Person ' + i + ' is out.' });
        rejected = true;
        break;
      }
    }

    if (!rejected) {
      if (trace) trace.push({ action: 'found', candidate: i, stage: 'check-candidate', note: 'Person ' + i + ' is the celebrity.' });
      return i;
    }
  }

  if (trace) trace.push({ action: 'none', candidate: -1, stage: 'check-candidate', note: 'No celebrity exists in this group.' });
  return -1;
}
