// The puzzle on the front page, and the knights that watch it.
const $ = (s, el = document) => el.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ knights
// Each .k holds a still picture. Once the player has loaded, a moving knight
// from the game's own file takes its place.
const machines = new Map();

function loadPlayer() {
  const script = document.createElement('script');
  script.src = 'player/rive.js';
  script.onload = async () => {
    const file = await fetch('player/knights.riv').then((r) => r.arrayBuffer());
    rive.RuntimeLoader.setWasmUrl('player/rive.wasm');
    for (const el of document.querySelectorAll('.k')) wake(el, file.slice(0));
  };
  document.head.append(script);
}

let bytes;
function wake(el, file) {
  bytes ??= file.slice(0);
  machines.get(el)?.cleanup();
  machines.delete(el);
  el.classList.remove('live');
  $('canvas', el)?.remove();
  const canvas = document.createElement('canvas');
  el.append(canvas);
  const player = new rive.Rive({
    buffer: file, canvas, artboard: el.dataset.knight, stateMachines: 'Knight', autoplay: true,
    layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
    onLoad() {
      player.resizeDrawingSurfaceToCanvas();
      player.inputs = Object.fromEntries((player.stateMachineInputs('Knight') ?? []).map((i) => [i.name, i]));
      if (still && player.inputs.still) player.inputs.still.value = true;
      machines.set(el, player);
      el.classList.add('live');
    },
  });
}

function mood(el, name) {
  const inputs = machines.get(el)?.inputs;
  if (!inputs || still) return;
  if (inputs.celebrate) inputs.celebrate.value = name === 'celebrate';
  if (inputs.out) inputs.out.value = name === 'out';
  if (['happy', 'oops', 'amazed'].includes(name)) inputs[name]?.fire();
}

addEventListener('resize', () => machines.forEach((p) => p.resizeDrawingSurfaceToCanvas()));

// ------------------------------------------------------------------ the puzzle
const cheers = ['Amazing!', 'Superb!', 'WOAH!', 'Brilliant!', 'Genius!', 'Sharp!', 'Clever!', 'Nice one!'];
const ouches = ['Ouch!', 'Yikes!', 'Oops!', 'Uh-oh!', 'Whoops!', 'Eek!'];
const wins = ['Victory!', 'You did it!', 'Huzzah!', 'Hooray!'];
const pastels = ['sun', 'mint', 'sky', 'iris', 'violet'];
const holes = 14, lives = 3;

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
const box = (i) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);
const units = [row, col, box];
const cells = [...Array(81).keys()];
const near = (a, b) => units.some((u) => u(a) === u(b));

// A full board, then squares emptied one by one, each only while its digit is
// the single one that fits: so the puzzle has exactly one answer.
function deal() {
  const bands = () => shuffle([0, 1, 2]).flatMap((b) => shuffle([0, 1, 2]).map((n) => b * 3 + n));
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), rows = bands(), cols = bands();
  const answer = cells.map((i) => digits[(rows[row(i)] * 3 + Math.floor(rows[row(i)] / 3) + cols[col(i)]) % 9]);
  const board = [...answer];
  let left = holes;
  for (const i of shuffle([...cells])) {
    if (!left) break;
    const seen = new Set(cells.filter((j) => j !== i && near(i, j)).map((j) => board[j]));
    seen.delete(0);
    if (seen.size === 8) { board[i] = 0; left--; }
  }
  return { answer, board };
}

const boardEl = $('.board'), pad = $('.pad'), mate = $('.mate .k'), bubble = $('.bubble'), over = $('.over'), live = $('.spoken');
let game, picked, quiet;

boardEl.append(...cells.map((i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.append(document.createElement('span'));
  b.onclick = () => { picked = i; draw(); };
  return b;
}));
pad.append(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = n;
  b.setAttribute('aria-label', `Place ${n}`);
  b.onclick = () => place(n);
  return b;
}));

function start() {
  const { answer, board } = deal();
  game = { answer, board, given: board.map(Boolean), wrong: Array(81).fill(0), mistakes: 0, over: false };
  picked = board.indexOf(0);
  over.hidden = true;
  mood(mate, 'idle');
  draw();
}

function draw(fresh) {
  const { board, wrong, given } = game, digit = board[picked];
  cells.forEach((i) => {
    const b = boardEl.children[i], shown = wrong[i] || board[i];
    b.firstChild.textContent = shown || '';
    b.className = [
      i === picked ? 'on' : digit && board[i] === digit ? 'same' : near(i, picked) ? 'near' : '',
      wrong[i] ? 'bad' : !given[i] && board[i] ? 'mine' : '', i === fresh ? 'new' : '',
      [...b.classList].includes('shine') ? 'shine' : '',
    ].join(' ').trim();
    b.tabIndex = i === picked ? 0 : -1;
    b.setAttribute('aria-label', `Row ${row(i) + 1}, column ${col(i) + 1}, ${wrong[i] ? `${shown}, wrong` : shown || 'empty'}`);
  });
  [...pad.children].forEach((b, n) => { b.disabled = game.over || board.filter((d) => d === n + 1).length === 9; });
  [...$('.lives').children].forEach((h, n) => h.classList.toggle('gone', n >= lives - game.mistakes));
  $('.lives').setAttribute('aria-label', `${lives - game.mistakes} of ${lives} hearts left`);
}

function say(words, colour) {
  bubble.textContent = live.textContent = words;
  bubble.style.setProperty('--b', `var(--${colour})`);
  bubble.classList.add('on');
  clearTimeout(quiet);
  quiet = setTimeout(() => bubble.classList.remove('on'), 1900);
}

function shine(from, list) {
  list.forEach((i) => {
    const b = boardEl.children[i];
    const far = Math.abs(row(i) - row(from)) + Math.abs(col(i) - col(from));
    b.style.setProperty('--h', `var(--${['rose', 'peach', 'sun', 'mint', 'sky', 'iris', 'violet', 'pink'][far % 8]})`);
    b.style.setProperty('--d', `${far * 45}ms`);
    b.classList.remove('shine');
    void b.offsetWidth;
    b.classList.add('shine');
  });
}

function place(n) {
  const i = picked;
  if (game.over || game.board[i]) return;
  if (n !== game.answer[i]) {
    if (game.wrong[i] === n) return;
    game.wrong[i] = n;
    game.mistakes++;
    if (game.mistakes >= lives) return finish(false);
    draw(i);
    mood(mate, 'oops');
    return say(pick(ouches), 'mistake-soft');
  }
  game.wrong[i] = 0;
  game.board[i] = n;
  if (!game.board.includes(0)) return finish(true);
  const done = units.map((u) => cells.filter((j) => u(j) === u(i))).filter((unit) => unit.every((j) => game.board[j]));
  draw(i);
  if (done.length) {
    shine(i, [...new Set(done.flat())]);
    mood(mate, 'amazed');
    say(pick(cheers), pick(pastels));
  } else {
    bubble.classList.remove('on');
    mood(mate, 'happy');
  }
}

function finish(won) {
  game.over = true;
  draw(picked);
  if (won) shine(picked, cells);
  mood(mate, won ? 'celebrate' : 'out');
  won ? say(pick(wins), pick(pastels)) : bubble.classList.remove('on');
  over.classList.toggle('lost', !won);
  $('h2', over).textContent = won ? 'Solved!' : 'Out of hearts';
  $('p', over).textContent = won
    ? 'The game has four levels and a new daily challenge every day.'
    : 'Your knight is down, but not for long.';
  $('button', over).textContent = won ? 'Play another' : 'Get up and try again';
  setTimeout(() => { over.hidden = false; $('button', over).focus({ preventScroll: true }); }, still ? 0 : 1100);
}

$('button', over).onclick = () => { start(); boardEl.children[picked].focus({ preventScroll: true }); };
boardEl.onkeydown = (e) => {
  const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (step) {
    e.preventDefault();
    const to = picked + step;
    if (to < 0 || to > 80 || (Math.abs(step) === 1 && row(to) !== row(picked))) return;
    picked = to;
    draw();
    boardEl.children[to].focus();
  }
};
// A square is picked from the start, so digits work wherever the focus is.
addEventListener('keydown', (e) => {
  if (/^[1-9]$/.test(e.key) && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) place(Number(e.key));
});

// ------------------------------------------------------------------ choosing a knight
for (const button of document.querySelectorAll('.cast button')) {
  button.onclick = () => {
    const k = $('.k', button), name = k.dataset.knight;
    mood(k, 'amazed');
    if (mate.dataset.knight !== name) {
      mate.dataset.knight = name;
      $('img', mate).src = `art/${name.toLowerCase()}.svg`;
      if (bytes) wake(mate, bytes.slice(0));
    }
    say(`${name} at your side!`, pick(pastels));
  };
}

start();
if (document.readyState === 'complete') loadPlayer();
else addEventListener('load', loadPlayer);
