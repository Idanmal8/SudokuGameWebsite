# Sudoku Knights website

[sudokuknights.com](https://sudokuknights.com): the game's front page with a puzzle to play, and the support, privacy
and terms pages the app stores link to. Plain HTML, CSS and JavaScript, no build step. **A push to `main` is live within
a minute or two** (GitHub Pages, behind Cloudflare).

Run it locally with `python3 -m http.server`.

- `index.html`, `game.js`: the front page and its puzzle. Every board is made on the spot and has exactly one answer.
- `player/`: Rive's web player and `knights.riv`, copied from the app (`assets/rive/`). Copy it again when it changes there.
- `art/`: still knights, shown until the moving ones load, the four trophies, and the picture for shared links.
- `privacy.html`: must match what the game really does. A version with accounts, ads or purchases changes this page first.

Pages change within minutes, but Cloudflare and browsers keep `game.js`, `style.css` and pictures for up to 4 hours. After
changing `game.js`, raise the number in `game.js?v=2` in `index.html`; do the same for `style.css` (add `?v=2`) in every page.
