# Celebrity Finder

An interactive Design & Analysis of Algorithms (DAA) web project for the Celebrity Problem: find the one person in a group who is known by everyone else but knows nobody, using only binary `KNOWS(a, b)` queries.

## How to Run

Open `index.html` directly in any modern browser (`file://` works; no build step, server, or dependencies required).

## Folder Structure

```text
Celebrity-Finder/
├── index.html               # Single-page app shell and all views
├── README.md                # Project overview
├── css/
│   └── style.css            # Light/dark themes, layout, visualizer, and comparison styles
├── algorithms/
│   ├── bruteForce.js        # Brute Force algorithm — best 2(n-1), worst Θ(n²)
│   └── elimination.js       # Elimination (Decrease & Conquer) — ≤ 3(n-1), Θ(n)
└── js/
    ├── data.js              # Scenario generators, KNOWS() oracle, and query counter
    ├── game.js              # Player Mode game logic (Easy 5, Medium 8, Hard 12)
    ├── player-ui.js         # Player Mode UI
    ├── visualizer.js        # Step-by-step algorithm trace visualizer
    ├── compare.js           # Empirical performance comparison table and SVG graph
    └── app.js               # Navigation, theme toggle, and mobile menu
```

## Scenarios

- **Celebrity exists**: Generates a random `n x n` relationship matrix with one guaranteed celebrity who knows nobody and is known by everyone else.
- **No celebrity**: Generates a random matrix with a directed cycle so every person knows at least one other person, guaranteeing no celebrity exists.
- **Worst case**: Deterministic `a < b` matrix where person `n - 1` is the celebrity, triggering `(n - 1)(n + 4) / 2` queries for Brute Force and `3(n - 1)` queries for Elimination.
