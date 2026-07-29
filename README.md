# TYR Hardwood Lab

A TYR Inc learning app that teaches you hardwood lumber, one lab at a time. Switch modules
with the pill at the top left (the choice is kept in the URL hash).

## Board Grader

The interactive lab: understand a hardwood board. One screen, one board.

- Rotate with a drag, zoom with scroll or pinch, double-click to reset the view.
- Pick a species and dimensions; Board Feet and Surface Measure update instantly.
- Click a defect chip, then click the board to place it. Drag moves it, Delete removes it.
- The estimated grade updates live. **Show me why** walks through the clear
  cuttings and every defect that limited them.

## The Grades

A non-interactive reference (`#grades`): a comprehensive guide to the standard
NHLA grades. Covers the measurements (Surface Measure, cutting units, board
feet), how a board is graded, all eight standard grades from FAS to No. 3B
Common — including the sound-cutting grades the lab doesn't simulate — a
worked example, and a quick-reference table.

Grading uses a deliberately simplified interpretation of NHLA-style rules
(FAS, FAS 1F, Selects, No.1 Common, No.2A Common, No.3A Common) and is always
labeled an estimate — it is not official NHLA grading.

## Run

```sh
npm install
npm run dev
```

Built with React, TypeScript, Vite, React Three Fiber, and Three.js.
