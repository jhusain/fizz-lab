# Fizz Lab

[Play Fizz Lab](https://jhusain.github.io/fizz-lab/)

Sort five layers of each color into a single tube. Tap a source, then an empty tube or a tube with the same top color. The whole matching run pours until the destination fills. Uncover hidden colors by pouring off the layers above them.

All 120 levels have a solution with the original tubes. Add Tube gives you more room, Undo reverses the most recent pour or tube addition, and Restart restores the original board. Double-click or double-tap the Fizz Lab logo to toggle debug mode, or open with `?debug=true`. Use **Choose Level** to jump to a puzzle.

Tap **Next Move** to perform the first pour of a shortest solution from the current position. Tap **Finish Level** to play the rest of that level automatically. Tap **Stop** to stop after the current pour. The solver can see hidden colors and uses only tubes already on the board. Every pour goes into the normal undo history.

Only when no legal pour remains on an unfinished board, the game offers to rewind five pours (or all available pours if fewer) or add a tube. Rewinding also reverses any tube additions made between those pours. Only debug mode allows dismissing this dialog without choosing an action.

## Campaign

Every puzzle starts with one empty tube. The campaign uses randomized layouts selected for increasing color spread, buried color changes, hidden layers and minimum solution length. Question marks start at level 3. From level 38 onward at least one color is entirely concealed at the start. The minimum rises from 15 pours to 49.

## Install and play offline

Open the game online once and let it finish loading. Use your browser's install option or Add to Home Screen. Progress is stored locally in the current browser.

## Development

The repository root is the website. GitHub Pages serves it directly from main. No build or package installation is required.

Run `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). Use HTTPS or localhost for service workers. Update the asset list and bump the cache version in sw.js when changing the offline bundle.

Run `node tests/puzzle.cjs` to test the rules, audio and undo history. Run `node tests/select-levels.cjs` to find the shortest solution to each level with breadth-first search, verify the progression and cross-check dead ends against the in-game solver.

The bundled Nunito font is distributed under the [SIL Open Font License](OFL.txt).

Run `node tests/autoplay.cjs` to check optimal play from fresh and partially solved boards.
