# halfle

**One Cut** is a daily game. Slice an odd shape into two equal areas with a single
straight line. You get one cut a day, scored on how close you land to 50/50.

- Everyone gets the same shape on the same local calendar date. There is no server:
  the date seeds the generator.
- The line runs all the way across. If it crosses the shape several times, every
  piece on the same side counts together.
- Score = smaller side ÷ larger side × 100. So 50/50 is 100, and 45/55 is 81.8.
- Results and streaks are kept in the browser's `localStorage`.

## Run it

It is a static site with no build step or dependencies.

    npm start   # http://localhost:8000 (needs Python 3)
    npm test    # needs Node 20+

To deploy, serve the repository root from any static host.

## Files

- `geometry.js`: areas, cutting, and finding the true half
- `puzzle.js`: date to puzzle number, and the daily shape generator
- `stats.js`: scoring, streaks and share text
- `app.js`: drawing, input, animation and storage

Changing the generator in `puzzle.js`, or `DAY_ONE`, changes every day's shape,
including today's.
