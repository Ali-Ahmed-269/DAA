/**
 * Celebrity Finder — algorithms/elimination.js
 * Phase 4: Elimination (Decrease & Conquer) algorithm
 *                (matches Assignment #3 PDF pseudocode)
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
 * Strategy (matches Assignment #3 PDF pseudocode — Decrease & Conquer):
 *
 *   Phase 1 — Elimination (n-1 queries):
 *     Start with candidate = 0.
 *     For each i from 1 to n-1:
 *       Ask knows(candidate, i).
 *       YES → candidate knows someone → candidate = i (i becomes new candidate).
 *       NO  → i is eliminated.
 *     One survivor remains.
 *
 *   Phase 2 — Verification (one loop, at most 2(n-1) queries):
 *     For each i != candidate:
 *       Ask knows(candidate, i). If YES → not a celebrity → return -1.
 *       Ask knows(i, candidate). If NO  → not a celebrity → return -1.
 *     Both checks pass for all i → return candidate.
 *
 * Worst-case queries: (n-1) + 2(n-1) = 3(n-1).
 *
 * Written in plain Vanilla JS. No ES modules, no DOM, no matrix access.
 */

function elimination(n, knows, trace) {
  var candidate = 0;

  // Phase 1: eliminate non-celebrities pairwise until one candidate remains
  for (var i = 1; i < n; i++) {
    var cKnowsI = knows(candidate, i);
    if (trace) trace.push({ action: 'ask', a: candidate, b: i, answer: cKnowsI, candidate: candidate, stage: 'elimination', note: 'Asked if Person ' + candidate + ' knows Person ' + i + ': ' + (cKnowsI ? 'YES.' : 'NO.') });
    if (cKnowsI) {
      if (trace) trace.push({ action: 'switch', a: candidate, b: i, candidate: i, stage: 'elimination', note: 'Person ' + candidate + ' knows Person ' + i + ', so Person ' + i + ' becomes the candidate.' });
      candidate = i;
    }
    if (trace && !cKnowsI) trace.push({ action: 'eliminate', a: candidate, b: i, candidate: candidate, stage: 'elimination', note: 'Person ' + candidate + ' does not know Person ' + i + ', so Person ' + i + ' is out.' });
  }

  // Phase 2: verify candidate — one loop, two questions per person
  for (var j = 0; j < n; j++) {
    if (j === candidate) continue;

    // Does candidate know j? If YES → not a celebrity.
    var candKnowsJ = knows(candidate, j);
    if (trace) trace.push({ action: 'ask', a: candidate, b: j, answer: candKnowsJ, candidate: candidate, stage: 'verify', note: 'Asked if Person ' + candidate + ' knows Person ' + j + ': ' + (candKnowsJ ? 'YES.' : 'NO.') });
    if (candKnowsJ) {
      if (trace) trace.push({ action: 'fail', a: candidate, b: j, candidate: candidate, stage: 'verify', note: 'Person ' + candidate + ' knows Person ' + j + ', so no celebrity exists.' });
      return -1;
    }

      // Does j know candidate? If NO → not a celebrity.
      var jKnowsCand = knows(j, candidate);
      if (trace) trace.push({ action: 'ask', a: j, b: candidate, answer: jKnowsCand, candidate: candidate, stage: 'verify', note: 'Asked if Person ' + j + ' knows Person ' + candidate + ': ' + (jKnowsCand ? 'YES.' : 'NO.') });
      if (!jKnowsCand) {
        if (trace) trace.push({ action: 'fail', a: j, b: candidate, candidate: candidate, stage: 'verify', note: 'Person ' + j + ' does not know Person ' + candidate + ', so no celebrity exists.' });
        return -1;
      }
    }

    if (trace) trace.push({ action: 'found', candidate: candidate, stage: 'verify', note: 'Person ' + candidate + ' is the celebrity.' });
    return candidate;
  }
