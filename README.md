# TYR Hardwood Lab

A TYR Inc learning app for hardwood lumber, one module at a time.

Live at https://tyrinc.github.io/hardwoodlab/

Switch modules with the pill at the top left. The choice is kept in the URL hash
(`#lab`, `#grades`, `#convert`), and the board you built in the lab is kept while
you visit the other modules.

## Board Grader

The interactive lab: one screen, one board.

- Rotate with a drag or the rotate ball, zoom with scroll or pinch, double-click to reset the view.
- Pick a species, thickness, width and length. Board Feet and Surface Measure update instantly.
- Click a defect chip, then click the board to place it. Drag moves it, Delete removes it.
  Splits and wane can be resized by their handles.
- Wane removes wood from the edge, so it shows and counts on both faces.
- The estimated grade updates live. **Show me why** walks through the clear
  cuttings and every defect that limited them.

Grades are written the way the Wood Group writes them: FAS, FAS1F, Selects, #1C,
#2AC, #3AC.

Grading is a deliberately simplified reading of NHLA-style rules and is always
labeled an estimate. It is not official NHLA grading. Two things to know:

- The yield test is in cutting units against the rounded Surface Measure, so the
  readout quotes units (for example "41.2 clear cutting units, FAS needs 40").
- Cuttings are laid out by a bounded search over clear rectangles. It is a strong
  heuristic, not a proof of the best possible layout.

## Grades

A reference page (`#grades`) for the standard NHLA grades: the measurements
(Surface Measure, cutting units, board feet), how a board is graded, all eight
standard grades from FAS to No. 3B Common (including the sound-cutting grades
the lab doesn't simulate), a worked example, and a quick-reference table.

## Converter

A volume converter (`#convert`): enter a quantity in MBF, board feet, cubic
meters, cubic feet, square feet, square meters or lineal feet and get all the
others. Square and lineal units need a thickness and width. Results can be
copied or saved as an image.

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # Vitest: grading engine and defect fitting
npm run build    # type-check and production build
```

The grading logic lives in `src/lumber/grading.ts` and is pure, so it is covered
by tests in `src/lumber/*.test.ts`.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and
publishes to GitHub Pages. It can also be run by hand from the Actions tab.
Pull requests run the same tests and build without deploying.

Built with React, TypeScript, Vite, React Three Fiber, and Three.js.
