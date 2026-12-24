# Sudoku Knights website

[sudokuknights.com](https://sudokuknights.com): the game's front page with a puzzle to play, and the support, privacy
and terms pages the app stores link to. Plain HTML, CSS and JavaScript, no build step. **A push to `main` is live within
a minute or two** (GitHub Pages, behind Cloudflare).

Run it locally with `python3 -m http.server`.

- `index.html`, `game.js`: the front page and its puzzle. Four levels, pencil notes, one unfinished puzzle kept per level
  in the visitor's own browser, and a pop-up in which the knight on the board recruits for the wishlist.
- `how-to-play.html`, `printable-sudoku.html`: the rules, and sheets to print (`print.js`).
- `deal.js`: turns the puzzles into new-looking ones, for the front page and the sheets.
- `puzzles.js`: real puzzles from the game's generator, 60 a level; `tools/make_puzzles.dart` writes it (the command is in
  the file). The page swaps their digits and turns or mirrors them, which keeps the level and the single answer.
- `api` at the top of `game.js`: where wishlist emails go. Empty means no form. Collecting emails and `privacy.html` change
  together.
- `player/`: Rive's web player and `knights.riv`, copied from the app (`assets/rive/`). Copy it again when it changes there.
- `art/`: still knights, shown until the moving ones load, the four trophies, and the picture for shared links
  (`share-card.png`; chat apps remember it by address, so a new picture needs a new name. `share.png` is the old one).
- `privacy.html`: must match what the game really does. A version with accounts, ads or purchases changes this page first.

Pages change within minutes, but Cloudflare and browsers keep `game.js`, `deal.js`, `print.js`, `puzzles.js`, `style.css` and pictures for up to
4 hours. After changing one, raise the number after its `?v=`: in `index.html`, and for `style.css` in every page.
