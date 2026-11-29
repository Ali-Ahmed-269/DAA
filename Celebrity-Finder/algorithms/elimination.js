/**
 * Celebrity Finder — algorithms/elimination.js
 * Phase 4: Elimination (Decrease & Conquer) algorithm
 *
 * Exposes a single global function: elimination(n, knows, trace)
 *
 *   n      — number of people (0-based ids 0..n-1)
 *   knows  — function knows(a, b) → boolean (the KNOWS oracle from data.js)
 *   trace  — optional array; if provided, step objects are pushed into it
 *
 * Returns the celebrity id (0-based 0..n-1), or -1 if no celebrity exists.
 * Query counts are tracked by data.js via the knows function.
 *
 * Strategy (matches Assignment pseudocode — Decrease & Conquer):
 *
 *   Pass 1 — Elimination (n-1 queries):
 *     Start with candidate = 0.
 *     For each i from 1 to n-1:
 *       Ask knows(candidate, i).
 *       YES → candidate knows someone → candidate = i (i becomes new candidate).
 *       NO  → i is not known by candidate → i is eliminated.
 *     One survivor remains.
 *
 *   Pass 2 — Verification (at most 2(n-1) queries):
 *     a. For each i ≠ candidate: if knows(candidate, i) → not a celebrity → return -1.
 *     b. For each i ≠ candidate: if !knows(i, candidate) → not a celebrity → return -1.
 *     Both checks pass → return candidate.
 *
 * Worst-case queries: (n-1) + 2(n-1) = 3(n-1).
 *
 * Written in plain Vanilla JS. No ES modules, no DOM, no matrix access.
 */

function elimination(n, knows, trace) {
  var candidate = 0;

  // Pass 1: eliminate non-celebrities pairwise until one candidate remains
  for (var i = 1; i < n; i++) {
    var cKnowsI = knows(candidate, i);
    if (trace) trace.push({ action: 'ask', a: candidate, b: i, answer: cKnowsI, candidate: candidate, stage: 'elimination', note: 'Asked if Person ' + candidate + ' knows Person ' + i + ': ' + (cKnowsI ? 'YES.' : 'NO.') });
    if (cKnowsI) {
      if (trace) trace.push({ action: 'switch', a: candidate, b: i, candidate: i, stage: 'elimination', note: 'Person ' + candidate + ' knows Person ' + i + ', so Person ' + i + ' becomes the candidate.' });
      candidate = i;
    }
    if (trace && !cKnowsI) trace.push({ action: 'eliminate', a: candidate, b: i, candidate: candidate, stage: 'elimination', note: 'Person ' + candidate + ' does not know Person ' + i + ', so Person ' + i + ' is out.' });
  }

  // Pass 2a: verify the survivor knows nobody
  for (var j = 0; j < n; j++) {
    if (j === candidate) continue;
    var candKnowsJ = knows(candidate, j);
    if (trace) trace.push({ action: 'ask', a: candidate, b: j, answer: candKnowsJ, candidate: candidate, stage: 'verify-knows-nobody', note: 'Asked if Person ' + candidate + ' knows Person ' + j + ': ' + (candKnowsJ ? 'YES.' : 'NO.') });
    if (candKnowsJ) {
      if (trace) trace.push({ action: 'fail', a: candidate, b: j, candidate: candidate, stage: 'verify-knows-nobody', note: 'Person ' + candidate + ' knows Person ' + j + ', so no celebrity exists.' });
      return -1;
    }
  }

  // Pass 2b: verify everyone knows the survivor
  for (var k = 0; k < n; k++) {
    if (k === candidate) continue;
    var kKnowsCand = knows(k, candidate);
    if (trace) trace.push({ action: 'ask', a: k, b: candidate, answer: kKnowsCand, candidate: candidate, stage: 'verify-known-by-all', note: 'Asked if Person ' + k + ' knows Person ' + candidate + ': ' + (kKnowsCand ? 'YES.' : 'NO.') });
    if (!kKnowsCand) {
      if (trace) trace.push({ action: 'fail', a: k, b: candidate, candidate: candidate, stage: 'verify-known-by-all', note: 'Person ' + k + ' does not know Person ' + candidate + ', so no celebrity exists.' });
      return -1;
    }
  }

  if (trace) trace.push({ action: 'found', candidate: candidate, stage: 'verify-known-by-all', note: 'Person ' + candidate + ' is the celebrity.' });
  return candidate;
}

