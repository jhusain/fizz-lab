# Fizz Lab

[Play Fizz Lab](https://jhusain.github.io/fizz-lab/)

Sort five layers of each color into a single tube. Tap a source, then an empty tube or a tube with the same top color. The whole matching run pours until the destination fills. Uncover hidden colors by pouring off the layers above them.

All 120 levels have a solution with the original tubes. Add Tube gives you more room, Undo reverses the most recent pour or tube addition, and Restart restores the original board. Double-click or double-tap **Level** to jump to a puzzle.

## Install and play offline

Open the game online once and let it finish loading. Use your browser's install option or Add to Home Screen. Progress is stored locally in the current browser.

## Development

The repository root is the website. GitHub Pages serves it directly from main. No build or package installation is required.

Run `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). Use HTTPS or localhost for service workers. Update the asset list and bump the cache version in sw.js when changing the offline bundle.

Run `node tests/puzzle.cjs` to verify every level, including matching pours, hidden layers, minimum move counts, and undo. Run `node tests/select-levels.cjs` to reproduce the campaign seeds.

The bundled Nunito font is distributed under the [SIL Open Font License](OFL.txt).
