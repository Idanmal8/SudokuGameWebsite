// Turns the puzzles in puzzles.js into new-looking ones. The front page
// and the printable page both use it.
const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};
const bags = new Map();
const pick = (all) => {
  if (!bags.get(all)?.length) bags.set(all, shuffle([...all]));
  return bags.get(all).pop();
};
const row = (i) => Math.floor(i / 9), col = (i) => i % 9;
const cells = [...Array(81).keys()];

// One of the game's own puzzles for this level (puzzles.js), with its digits
// swapped around and the board turned or mirrored: a new puzzle to look at,
// exactly as hard, and still with one answer.
function deal(level) {
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), turn = Math.floor(Math.random() * 8), from = pick(puzzles[level]);
  const answer = [], board = [];
  for (const i of cells) {
    let r = row(i), c = col(i);
    if (turn & 1) r = 8 - r;
    if (turn & 2) c = 8 - c;
    if (turn & 4) [r, c] = [c, r];
    const mark = from[r * 9 + c], given = mark <= '9';
    answer.push(digits[(given ? Number(mark) : mark.charCodeAt(0) - 96) - 1]);
    board.push(given ? answer[i] : 0);
  }
  return { answer, board };
}
