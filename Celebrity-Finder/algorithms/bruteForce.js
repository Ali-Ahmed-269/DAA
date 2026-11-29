/**
 * Celebrity Finder — algorithms/bruteForce.js
 * Phase 4: Brute Force algorithm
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
 * Strategy (matches Assignment pseudocode):
 *   For each candidate c (0..n-1):
 *     Loop 1 — does c know anyone? First YES → reject c immediately.
 *     Loop 2 — does everyone know c? First NO  → reject c immediately.
 *   The first candidate that passes both loops is the celebrity.
 *
 * Time:  Θ(n) best-case (celebrity is candidate 0, everyone knows them),
 *        Θ(n²) worst-case (up to about n^2 queries).
 * Space: O(1) extra (beyond the optional trace array).
 *
 * Written in plain Vanilla JS. No ES modules, no DOM, no matrix access.
 */

function bruteForce(n, knows, trace) {
  for (var c = 0; c < n; c++) {
    var ok = true;

    // Check that candidate c knows nobody
    for (var i = 0; i < n; i++) {
      if (i === c) continue;
      var cKnowsI = knows(c, i);
      if (trace) trace.push({ action: 'ask', a: c, b: i, answer: cKnowsI, candidate: c, stage: 'knows-anyone', note: 'Asked if Person ' + c + ' knows Person ' + i + ': ' + (cKnowsI ? 'YES.' : 'NO.') });
      if (cKnowsI) {
        ok = false;
        if (trace) trace.push({ action: 'reject', a: c, b: i, candidate: c, stage: 'knows-anyone', note: 'Person ' + c + ' knows Person ' + i + ', so Person ' + c + ' is out.' });
        break;
      }
    }

    if (!ok) continue;

    // Check that everyone knows candidate c
    for (var j = 0; j < n; j++) {
      if (j === c) continue;
      var jKnowsC = knows(j, c);
      if (trace) trace.push({ action: 'ask', a: j, b: c, answer: jKnowsC, candidate: c, stage: 'known-by-all', note: 'Asked if Person ' + j + ' knows Person ' + c + ': ' + (jKnowsC ? 'YES.' : 'NO.') });
      if (!jKnowsC) {
        ok = false;
        if (trace) trace.push({ action: 'reject', a: j, b: c, candidate: c, stage: 'known-by-all', note: 'Person ' + j + ' does not know Person ' + c + ', so Person ' + c + ' is out.' });
        break;
      }
    }

    if (ok) {
      if (trace) trace.push({ action: 'found', candidate: c, stage: 'known-by-all', note: 'Person ' + c + ' is the celebrity.' });
      return c;
    }
  }

  if (trace) trace.push({ action: 'none', candidate: -1, stage: 'known-by-all', note: 'No celebrity exists in this group.' });
  return -1;
}
