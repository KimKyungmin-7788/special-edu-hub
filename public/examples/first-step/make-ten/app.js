const TOTAL = 5;          // 문제 수
const COVER_FROM = 3;     // 4번째 문제(0부터 3)부터 쟁반 가리기
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const wait = ms => new Promise(r => setTimeout(r, ms));

let problems = [], idx = 0, apples = 0, busy = false, found = [], muted = false, covered = false;

/* ---------- 소리 (Web Audio) ---------- */
let ctx = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, start, dur, type = 'sine', vol = .3, endFreq) {
  if (muted) return;
  const c = audio(), t = c.currentTime + start;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
const soundPop = () => tone(950, 0, .1, 'sine', .45, 320);              // 톡
const soundDing = () => {                                             // 딩동댕
  tone(784, 0, .45, 'triangle', .35);
  tone(659, .3, .45, 'triangle', .35);
  tone(1047, .6, 1.0, 'triangle', .38);
};

const ICON_ON = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#555"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" stroke="#555" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const ICON_OFF = '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#aaa"/><path d="M16 9l5 6M21 9l-5 6" stroke="#e5533c" stroke-width="2.2" stroke-linecap="round"/></svg>';
function drawSoundBtn() {
  $('soundBtn').innerHTML = muted ? ICON_OFF : ICON_ON;
  $('soundBtn').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
}
$('soundBtn').onclick = () => { muted = !muted; drawSoundBtn(); };
drawSoundBtn();

/* ---------- 조사 (와/과, 을/를) ---------- */
const HAS_BATCHIM = { 1: true, 3: true, 6: true, 7: true, 8: true }; // 일 삼 육 칠 팔
const wa = n => HAS_BATCHIM[n] ? '과' : '와';
const eul = n => HAS_BATCHIM[n] ? '을' : '를';

/* ---------- 화면 만들기 ---------- */
function fruit(kind) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 100 100');
  s.setAttribute('class', 'fruit ' + kind);
  const u = document.createElementNS(NS, 'use');
  u.setAttribute('href', '#' + kind);
  s.appendChild(u);
  return s;
}
function starSvg() {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 100 100');
  s.setAttribute('class', 'star');
  s.innerHTML = '<path d="M50 6L63 34L94 38L71 59L77 90L50 75L23 90L29 59L6 38L37 34Z"/>';
  return s;
}

const cells = [];
for (let i = 0; i < 10; i++) {
  const c = document.createElement('div');
  c.className = 'cell';
  $('tray').appendChild(c);
  cells.push(c);
}
// 반짝이
[[-3, -6], [-5, 40], [97, -4], [100, 55], [30, 92], [70, 95], [48, -9]].forEach(([x, y], i) => {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', 'sparkle');
  s.setAttribute('viewBox', '0 0 40 40');
  s.style.left = x + '%'; s.style.top = y + '%';
  s.style.animationDelay = (i * 0.13) + 's';
  s.innerHTML = '<use href="#spark"/>';
  $('trayWrap').appendChild(s);
});

const stars = [];
for (let i = 0; i < TOTAL; i++) { const s = starSvg(); $('stars').appendChild(s); stars.push(s); }

const cards = [];
for (let n = 1; n <= 9; n++) {
  const b = document.createElement('button');
  b.className = 'card';
  b.textContent = n;
  b.onclick = () => pick(n, b);
  $('cards').appendChild(b);
  cards.push(b);
}
const setCards = on => cards.forEach(b => { b.disabled = !on; if (on) b.classList.remove('picked'); });

/* ---------- 진행 ---------- */
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function start() {
  problems = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, TOTAL);
  idx = 0; found = [];
  stars.forEach(s => s.classList.remove('on'));
  $('end').classList.remove('show');
  load();
}

function load() {
  apples = problems[idx];
  covered = idx >= COVER_FROM;
  cells.forEach(c => { c.innerHTML = ''; c.classList.remove('blink'); });
  for (let i = 0; i < apples; i++) cells[i].appendChild(fruit('apple'));
  $('tray').classList.remove('win');
  $('trayWrap').classList.remove('win');
  $('eqA').textContent = apples;
  $('box').textContent = '';
  $('msg').innerHTML = '';
  $('spill').innerHTML = '';
  $('nextBtn').classList.remove('show');
  const lid = $('lid');
  lid.classList.toggle('hide', !covered);
  lid.classList.remove('open');
  busy = false;
  setCards(true);
}

async function pick(n, btn) {
  if (busy) return;
  busy = true;
  audio();
  setCards(false);
  btn.classList.add('picked');
  $('box').textContent = n;
  $('box').classList.remove('pop'); void $('box').offsetWidth; $('box').classList.add('pop');

  if (covered) {                         // 4~5번: 고르면 쟁반을 연다
    await wait(350);
    $('lid').classList.add('open');
    await wait(700);
  }

  const empty = 10 - apples;
  for (let i = 0; i < n; i++) {
    await wait(i === 0 ? 150 : 420);
    const f = fruit('orange');
    f.classList.add('drop');
    if (i < empty) cells[apples + i].appendChild(f);
    else $('spill').appendChild(f);      // 넘친 귤은 쟁반 밖
    soundPop();
  }
  await wait(450);

  const total = apples + n;
  if (total === 10) {
    win(n);
  } else {
    if (total < 10) {
      cells.slice(total).forEach(c => c.classList.add('blink'));
      $('msg').textContent = '몇 개 더 필요할까요?';
    } else {
      $('msg').textContent = '너무 많아요';
    }
    await wait(2800);
    await clearTry();
  }
}

async function clearTry() {
  const oranges = document.querySelectorAll('.fruit.orange');
  oranges.forEach(f => { f.classList.remove('drop'); f.classList.add('out'); });
  await wait(380);
  oranges.forEach(f => f.remove());
  cells.forEach(c => c.classList.remove('blink'));
  $('msg').innerHTML = '';
  $('box').textContent = '';
  if (covered) {                         // 다시 가리고 식만 보고 고르게
    $('lid').classList.remove('open');
    await wait(500);
  }
  busy = false;
  setCards(true);
}

function win(n) {
  $('tray').classList.add('win');
  $('trayWrap').classList.add('win');
  soundDing();
  $('msg').innerHTML =
    `<span class="r">${apples}</span>${wa(apples)} <span class="o">${n}</span>${eul(n)} 더하면 <span class="g">10</span>`;
  found.push([apples, n]);
  stars[idx].classList.add('on');
  $('nextBtn').classList.add('show');
}

$('nextBtn').onclick = () => {
  idx++;
  if (idx >= TOTAL) showEnd(); else load();
};

function showEnd() {
  $('endStars').innerHTML = '';
  for (let i = 0; i < TOTAL; i++) { const s = starSvg(); s.classList.add('on'); $('endStars').appendChild(s); }
  $('pairs').innerHTML = found.map(([a, b]) =>
    `<div class="pair"><b><span class="r">${a}</span>${wa(a)} <span class="o">${b}</span></b><small>${a} + ${b} = 10</small></div>`
  ).join('');
  $('end').classList.add('show');
  soundDing();
}

$('againBtn').onclick = start;

start();
