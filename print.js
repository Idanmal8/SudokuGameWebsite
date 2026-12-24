// The printable page: draws the sheet that the print button sends to paper.
const press = document.querySelector('.press'), paper = document.querySelector('.paper');
const names = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' };
let dealt = [];

function grid({ board, answer }, n, solved) {
  const lines = [1, 2, 4, 5, 7, 8].map((k) => `M${k * 20} 0V180M0 ${k * 20}H180`).join('');
  const digits = cells.map((i) => (board[i] || solved
    ? `<text x="${col(i) * 20 + 10}" y="${row(i) * 20 + 14.4}"${board[i] ? '' : ' class="found"'}>${answer[i]}</text>` : '')).join('');
  return `<figure><figcaption>${n + 1}</figcaption><svg viewBox="-1.5 -1.5 183 183" role="img" aria-label="${solved ? 'Answer' : 'Puzzle'} ${n + 1}">
<path d="${lines}" stroke="#8d8b96" stroke-width=".6"/><path d="M60 0V180M120 0V180M0 60H180M0 120H180" stroke="#1b1b21" stroke-width="1.8"/>
<rect width="180" height="180" fill="none" stroke="#1b1b21" stroke-width="2.4"/>${digits}</svg></figure>`;
}

function lay(again) {
  const { level, count } = Object.fromEntries(new FormData(press));
  if (again) dealt = [];
  while (dealt.length < count) dealt.push(deal(level));
  dealt.length = count;
  const sheet = (title, solved) => `<section class="page n${count}"><header><b>${title}</b><span>sudokuknights.com</span></header><div>${
    dealt.map((p, n) => grid(p, n, solved)).join('')}</div></section>`;
  paper.innerHTML = sheet(`${names[level]} Sudoku`) + (press.answers.checked ? sheet(`${names[level]} Sudoku: answers`, true) : '');
}

press.onchange = (e) => lay(e.target.name === 'level');
press.onsubmit = (e) => { e.preventDefault(); print(); };
document.querySelector('.other').onclick = () => lay(true);
lay(true);
