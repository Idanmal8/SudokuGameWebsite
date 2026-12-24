// The puzzle on the front page, and the knights that watch it.
const $ = (s, el = document) => el.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ knights
// Each .k holds a still picture. Once the player has loaded, a moving knight
// from the game's own file takes its place.
const machines = new Map();

// Where the wishlist lives. Empty = no form, the pop-up only offers another puzzle.
const api = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:3001' : 'https://sudoku-backend-production-967783477811.europe-west3.run.app';

// Kept in this browser only. A visitor who blocks storage just starts afresh.
const keep = {
  get(key) { try { return JSON.parse(localStorage.getItem(`knights-${key}`)); } catch { return null; } },
  set(key, value) {
    try { value == null ? localStorage.removeItem(`knights-${key}`) : localStorage.setItem(`knights-${key}`, JSON.stringify(value)); } catch { /* not kept */ }
  },
};

function loadPlayer() {
  const script = document.createElement('script');
  script.src = 'player/rive.js';
  script.onload = async () => {
    const file = await fetch('player/knights.riv').then((r) => r.arrayBuffer());
    rive.RuntimeLoader.setWasmUrl('player/rive.wasm');
    bytes = file;
    for (const el of document.querySelectorAll('.k')) if (!el.closest('dialog')) wake(el);
  };
  document.head.append(script);
}

let bytes;
function wake(el, first) {
  if (!bytes) return;
  machines.get(el)?.cleanup();
  machines.delete(el);
  el.classList.remove('live');
  $('canvas', el)?.remove();
  const canvas = document.createElement('canvas');
  el.append(canvas);
  const player = new rive.Rive({
    buffer: bytes.slice(0), canvas, artboard: el.dataset.knight, stateMachines: 'Knight', autoplay: true,
    layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }),
    onLoad() {
      player.resizeDrawingSurfaceToCanvas();
      player.inputs = Object.fromEntries((player.stateMachineInputs('Knight') ?? []).map((i) => [i.name, i]));
      if (still && player.inputs.still) player.inputs.still.value = true;
      machines.set(el, player);
      el.classList.add('live');
      if (first) mood(el, first);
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
const lives = 3;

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

const boardEl = $('.board'), pad = $('.pad'), mate = $('.mate .k'), bubble = $('.bubble'), live = $('.spoken');
const notesButton = $('.notes'), box9 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
let game, picked, quiet, level, noting = false;

boardEl.append(...cells.map((i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.append(document.createElement('span'));
  b.onclick = () => { picked = i; draw(); };
  return b;
}));
pad.append(...box9.map((n) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = n;
  b.onclick = () => enter(n);
  return b;
}));

function begin({ answer, board, given = board.map(Boolean), wrong, notes, mistakes = 0 }) {
  game = { answer, board: [...board], given, wrong: wrong ?? Array(81).fill(0), notes: notes ?? Array(81).fill(0), mistakes, over: false };
  picked = game.board.indexOf(0);
  mood(mate, 'idle');
  draw();
}

// Each level keeps its own unfinished puzzle, so looking at another loses nothing.
function play(next, fresh) {
  level = next;
  keep.set('level', level);
  if (fresh) keep.set(level, null);
  for (const b of document.querySelectorAll('.levels button')) b.setAttribute('aria-pressed', b.dataset.level === level);
  const kept = keep.get(level);
  begin(kept?.answer?.length === 81 && kept.board?.includes(0) ? kept : deal(level));
}

function save() {
  const { answer, board, given, wrong, notes, mistakes, over } = game;
  keep.set(level, over ? null : { answer, board, given, wrong, notes, mistakes });
}

function toBoard() {
  const at = $('.play').getBoundingClientRect();
  if (at.top < 0 || at.bottom > innerHeight) $('.play').scrollIntoView({ block: 'center' });
  boardEl.children[picked].focus({ preventScroll: true });
}

function draw(fresh) {
  const { board, wrong, given, notes } = game, digit = board[picked];
  cells.forEach((i) => {
    const b = boardEl.children[i], shown = wrong[i] || board[i];
    const jotted = shown ? [] : box9.filter((n) => notes[i] & (1 << n));
    b.firstChild.className = jotted.length ? 'jots' : '';
    if (jotted.length) b.firstChild.innerHTML = box9.map((n) => `<i>${jotted.includes(n) ? n : ''}</i>`).join('');
    else b.firstChild.textContent = shown || '';
    b.className = [
      i === picked ? 'on' : digit && board[i] === digit ? 'same' : near(i, picked) ? 'near' : '',
      wrong[i] ? 'bad' : !given[i] && board[i] ? 'mine' : '', i === fresh ? 'new' : '',
      [...b.classList].includes('shine') ? 'shine' : '',
    ].join(' ').trim();
    b.tabIndex = i === picked ? 0 : -1;
    b.setAttribute('aria-label', `Row ${row(i) + 1}, column ${col(i) + 1}, ${wrong[i] ? `${shown}, wrong` : shown || (jotted.length ? `empty, notes ${jotted.join(' ')}` : 'empty')}`);
  });
  [...pad.children].forEach((b, n) => {
    b.disabled = game.over || board.filter((d) => d === n + 1).length === 9;
    b.setAttribute('aria-label', `${noting ? 'Note' : 'Place'} ${n + 1}`);
  });
  pad.classList.toggle('noting', noting);
  notesButton.setAttribute('aria-pressed', noting);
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

function enter(n) {
  noting ? jot(n) : place(n);
  save();
}

function jot(n) {
  if (game.over || game.board[picked]) return;
  game.wrong[picked] = 0;
  game.notes[picked] ^= 1 << n;
  draw();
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
  game.notes[i] = 0;
  cells.filter((j) => near(i, j)).forEach((j) => { game.notes[j] &= ~(1 << n); });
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
  setTimeout(() => recruit(won), still ? 0 : 1300);
}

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
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || popup.open || e.target.matches?.('input')) return;
  if (/^[1-9]$/.test(e.key)) enter(Number(e.key));
  else if (e.key === 'n' || e.key === 'N') notesButton.click();
  else if ((e.key === 'Backspace' || e.key === 'Delete') && !game.over) {
    game.wrong[picked] = game.notes[picked] = 0;
    draw();
    save();
  }
});
notesButton.onclick = () => { noting = !noting; draw(); };
$('.fresh').onclick = () => { play(level, true); toBoard(); };
for (const b of document.querySelectorAll('[data-level]')) b.onclick = () => { play(b.dataset.level); toBoard(); };

// ------------------------------------------------------------------ the knight recruits
// What the knight on the board says when a puzzle ends: [won, its offer, the
// button, lost, joined].
const lines = {
  King: ['Quite a steed you are!', 'Join my army!', 'Join the army', 'Even kings fall down.', 'Arise, brave knight!'],
  Warrior: ['You fight like ten of us!', 'March with me!', 'March with us', 'Just a scratch. Up!', 'Welcome to the ranks!'],
  Wizard: ['What sorcery was that?', 'My tower needs an apprentice!', 'Become an apprentice', 'Hm. Wrong spell.', 'It is written in the stars!'],
  Bishop: ['Bless that brain!', 'Come, join the order!', 'Take the vow', 'You are forgiven. Again!', 'Welcome to the order!'],
  Bowman: ['Bullseye!', 'My band needs an eye like yours!', 'Join the band', 'The wind did that.', 'Right on target!'],
  Jester: ['And they call ME the fool!', 'Join the circus!', 'Join the circus', 'I laughed. Sorry!', 'No joke, you’re in!'],
};
const popup = $('.recruit'), form = $('form', popup), email = $('input[type=email]', popup), oops = $('.oops', popup);
const show = (el, on) => { el.hidden = !on; };
let after;

function recruit(won) {
  const who = mate.dataset.knight, [cheer, offer, join, fell] = lines[who], joined = keep.get('joined');
  const asks = Boolean(api) && !joined;
  after = won === false ? () => begin({ answer: game.answer, board: game.board.map((d, i) => (game.given[i] ? d : 0)) }) : won ? () => play(level, true) : null;
  $('h2', popup).textContent = won === false ? fell : won ? cheer : offer;
  show($('.offer', popup), asks && won);
  $('.offer', popup).textContent = offer;
  $('.about', popup).textContent = asks
    ? 'Sudoku Knights is coming to iPhone and Android. Leave your email and we’ll write once, when it’s out.'
    : joined ? 'You’re on the list. We’ll write when the game is out on iPhone and Android.' : 'Sudoku Knights is coming soon to iPhone and Android.';
  show($('.about', popup), won !== false);
  show(form, asks && won !== false);
  $('button', form).textContent = join;
  oops.textContent = '';
  show($('.enlist', popup), asks && won === false);
  $('.on', popup).textContent = won === false ? 'Get up and try again' : won ? 'Play another' : 'Back to the puzzle';
  $('.on', popup).classList.toggle('main', !asks || won === false);
  popup.classList.toggle('lost', won === false);
  popup.showModal();
  dress($('.k', popup), who, won === false ? 'out' : 'celebrate');
  if (won !== false && asks && matchMedia('(hover: hover)').matches) email.focus();
  else $('.on', popup).focus();
}

$('.enlist', popup).onclick = () => { const again = after; popup.close('stay'); recruit(); after = again; $('.on', popup).textContent = 'Get up and try again'; };
$('.on', popup).onclick = () => popup.close();
popup.onclick = (e) => { if (e.target === popup) popup.close(); };
popup.onclose = () => {
  if (popup.returnValue === 'stay') { popup.returnValue = ''; return; }
  const k = $('.k', popup);
  machines.get(k)?.cleanup();
  machines.delete(k);
  after?.();
  after = null;
  toBoard();
};

// Joining shows at once and is sent behind the scenes: a sleeping server needs
// about six seconds. The address waits in this browser until the server has it,
// so a closed tab or a lost signal only delays it. Sending twice is safe.
let waiting = keep.get('waiting'), sending = false, pause = 2000;

async function deliver() {
  if (!waiting || sending) return;
  sending = true;
  let status = 0;
  try {
    const answer = await fetch(`${api}/wishlist`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(waiting), keepalive: true, signal: AbortSignal.timeout?.(20000),
    });
    status = answer.status;
  } catch { /* it stays waiting */ }
  sending = false;
  if (status === 200 || status === 400) {
    waiting = null;
    keep.set('waiting', null);
    if (status === 400) refused();
    return;
  }
  setTimeout(deliver, pause);
  pause = Math.min(pause * 2, 300000);
}

const typo = 'That email doesn’t look right. Is there a typo?';

// The check below lets through what the server doesn't, which is rare.
function refused() {
  keep.set('joined', null);
  document.body.classList.remove('joined');
  if (!popup.open) return;
  const again = after;
  popup.close('stay');
  recruit();
  after = again;
  oops.textContent = typo;
  mood($('.k', popup), 'oops');
}

form.onsubmit = (e) => {
  e.preventDefault();
  const address = email.value.trim();
  // Browsers accept name@place; the server wants name@place.com.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(address)) {
    oops.textContent = typo;
    mood($('.k', popup), 'oops');
    email.focus();
    return;
  }
  waiting = { email: address, website: form.website.value };
  keep.set('waiting', waiting);
  keep.set('joined', true);
  deliver();
  document.body.classList.add('joined');
  $('h2', popup).textContent = lines[mate.dataset.knight][4];
  $('.about', popup).textContent = 'You’re on the list. We’ll write once, when the game is out.';
  show(form, false);
  show($('.offer', popup), false);
  $('.on', popup).classList.add('main');
  $('.on', popup).focus();
  mood($('.k', popup), 'amazed');
};

// Whoever starts typing is about to join: wake the server meanwhile.
email.addEventListener('input', () => { fetch(`${api}/health`).catch(() => {}); }, { once: true });
addEventListener('online', deliver);
deliver();
$('.wish').onclick = () => recruit();
show($('.wish'), Boolean(api));
if (keep.get('joined')) document.body.classList.add('joined');

// ------------------------------------------------------------------ choosing a knight
function dress(k, name, first) {
  k.dataset.knight = name;
  $('img', k).src = `art/${name.toLowerCase()}.svg`;
  wake(k, first);
}

for (const button of document.querySelectorAll('.cast button')) {
  button.onclick = () => {
    const k = $('.k', button), name = k.dataset.knight;
    mood(k, 'amazed');
    if (mate.dataset.knight !== name) dress(mate, name);
    keep.set('mate', name);
    say(`${name} at your side!`, pick(pastels));
  };
}

if (lines[keep.get('mate')]) dress(mate, keep.get('mate'));
play(puzzles[keep.get('level')] ? keep.get('level') : 'easy');
if (document.readyState === 'complete') loadPlayer();
else addEventListener('load', loadPlayer);
