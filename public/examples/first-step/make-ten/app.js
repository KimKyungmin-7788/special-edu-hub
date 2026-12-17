(() => {
  const W = 1280, H = 800, TOTAL = 5;
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), s1 = $('s1'), s2 = $('s2'), tray = $('tray'), lid = $('lid'), pile = $('pile');
  const box = $('box'), eqA = $('eqA'), cardsEl = $('cards'), msg = $('msg'), nextBtn = $('nextBtn');
  const COUNT_WORDS = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const SINO = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'];
  const BATCHIM = [false, true, false, true, false, false, true, true, true, false, true]; // 일·삼·육·칠·팔·십 받침 있음

  let scale = 1;
  function fit() {
    scale = Math.min(innerWidth / W, innerHeight / H);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  addEventListener('resize', fit); fit();

  /* ---------- 소리 ---------- */
  let muted = false, actx = null, koVoice = null;
  function pickVoice() {
    const vs = speechSynthesis.getVoices();
    koVoice = vs.find(v => v.lang === 'ko-KR') || vs.find(v => v.lang && v.lang.startsWith('ko')) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

  function speak(text, cancel) {
    return new Promise(resolve => {
      if (muted || !('speechSynthesis' in window)) return setTimeout(resolve, 700);
      if (cancel) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; if (koVoice) u.voice = koVoice;
      u.rate = 0.9; u.pitch = 1.1;
      let done = false;
      const fin = () => { if (!done) { done = true; resolve(); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, 4500);
      speechSynthesis.speak(u);
    });
  }

  function audio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC();
      // 아이패드는 첫 터치 안에서 한 번 말해야 이후 음성이 나옴
      if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
    }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, at, dur, type = 'sine', vol = 0.25, toFreq) {
    const c = audio(); if (!c || muted) return;
    const t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (toFreq) o.frequency.exponentialRampToValueAtTime(toFreq, t + dur * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const sfx = {
    tap() { tone(700, 0, 0.12, 'sine', 0.2); },
    drop() { tone(500, 0, 0.18, 'sine', 0.25, 900); },
    appear() { tone(880, 0, 0.1, 'triangle', 0.12); },
    ding() { // 딩동댕
      [[1318.5, 0], [1046.5, 0.32], [1568, 0.64]].forEach(([f, at], i) => {
        const d = i === 2 ? 1.4 : 0.6;
        tone(f, at, d, 'sine', 0.3); tone(f * 2, at, d * 0.6, 'sine', 0.06);
      });
    },
    wrong() { tone(392, 0, 0.25, 'triangle', 0.25); tone(294, 0.25, 0.45, 'triangle', 0.25); },
  };

  $('soundBtn').addEventListener('click', () => {
    muted = !muted;
    $('soundBtn').classList.toggle('muted', muted);
    $('soundBtn').setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
    if (muted && 'speechSynthesis' in window) speechSynthesis.cancel();
  });

  /* ---------- 화면 만들기 ---------- */
  const svgUse = (id) => `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#${id}"/></svg>`;

  for (let i = 0; i < TOTAL; i++) {
    $('stars').insertAdjacentHTML('beforeend', `<svg class="star" viewBox="0 0 60 60"><path d="M30 4 L37.6 21.2 L56 23 L42 35.4 L46.2 54 L30 44.4 L13.8 54 L18 35.4 L4 23 L22.4 21.2 Z"/></svg>`);
  }
  for (let n = 1; n <= 9; n++) {
    const b = document.createElement('button');
    b.className = 'num'; b.textContent = n; b.dataset.n = n;
    b.addEventListener('click', () => pick(n, b));
    cardsEl.appendChild(b);
  }
  const cells = [];
  for (let i = 0; i < 10; i++) { const c = document.createElement('div'); c.className = 'cell'; tray.appendChild(c); cells.push(c); }

  /* ---------- 놀이 상태 ---------- */
  let problems = [], round = 0, apples = 0, chosen = 0, placed = 0, phase = 'pick', busy = false, found = [];
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function setPhase(p) {
    phase = p;
    const pickStep = p === 'pick';
    s1.classList.toggle('active', pickStep); s1.classList.toggle('dim', !pickStep);
    s2.classList.toggle('active', !pickStep); s2.classList.toggle('dim', pickStep);
  }

  function hideMsg() { msg.className = ''; nextBtn.classList.remove('show'); }
  function showMsg(kind, title, sub) {
    $('msgTitle').textContent = title; $('msgSub').textContent = sub || '';
    msg.className = 'show ' + kind;
  }

  function startGame() {
    problems = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, TOTAL);
    round = 0; found = [];
    document.querySelectorAll('.star').forEach(s => s.classList.remove('on'));
    $('end').classList.remove('show');
    startRound();
  }

  function startRound() {
    apples = problems[round];
    eqA.textContent = apples;
    cells.forEach((c, i) => {
      c.className = 'cell'; c.innerHTML = '';
      if (i < apples) { c.classList.add('full'); c.innerHTML = svgUse('apple'); }
    });
    tray.classList.remove('shine');
    document.querySelectorAll('.spark').forEach(s => s.remove());
    toPick();
  }

  function toPick() {
    chosen = 0; placed = 0; busy = false;
    box.textContent = ''; box.classList.remove('filled');
    document.querySelectorAll('.num.sel').forEach(b => b.classList.remove('sel'));
    pile.innerHTML = '';
    lid.classList.toggle('open', round < 3);   // 4~5번 문제는 1단계에서 쟁반을 가림
    hideMsg();
    setPhase('pick');
  }

  function pick(n, btn) {
    if (phase !== 'pick' || chosen) return;
    audio(); sfx.tap();
    chosen = n;
    btn.classList.add('sel');
    box.textContent = n; box.classList.remove('filled'); void box.offsetWidth; box.classList.add('filled');
    later(toCount, 800);
  }

  function toCount() {
    setPhase('count');
    lid.classList.add('open');
    for (let i = 0; i < chosen; i++) {
      later(() => {
        const o = document.createElement('button');
        o.className = 'orange'; o.setAttribute('aria-label', '귤');
        o.innerHTML = svgUse('tangerine');
        o.addEventListener('click', () => moveOrange(o));
        pile.appendChild(o); sfx.appear();
      }, 300 + i * 120);
    }
  }

  function rel(el) {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: (r.left - s.left) / scale, y: (r.top - s.top) / scale, w: r.width / scale, h: r.height / scale };
  }

  function moveOrange(o) {
    if (phase !== 'count' || busy) return;
    const idx = apples + placed;
    if (idx >= 10) return;
    busy = true; audio();
    const cell = cells[idx];
    const from = rel(o), to = rel(cell);
    const fly = document.createElement('div');
    fly.className = 'flyer'; fly.innerHTML = svgUse('tangerine');
    Object.assign(fly.style, { left: from.x + 'px', top: from.y + 'px', width: from.w + 'px', height: from.h + 'px' });
    stage.appendChild(fly);
    o.remove();
    const k = 96 / from.w;
    const dx = to.x + to.w / 2 - (from.x + from.w / 2), dy = to.y + to.h / 2 - (from.y + from.h / 2);
    requestAnimationFrame(() => requestAnimationFrame(() => { fly.style.transform = `translate(${dx}px, ${dy}px) scale(${k})`; }));
    later(() => {
      fly.remove();
      cell.classList.add('full');
      cell.innerHTML = svgUse('tangerine');
      cell.firstChild.classList.add('in');
      placed++;
      sfx.drop();
      showCount(placed, to);
      speak(COUNT_WORDS[placed], true);
      busy = false;
      check();
    }, 470);
  }

  function showCount(n, at) {
    const p = document.createElement('div');
    p.className = 'countPop'; p.textContent = n;
    p.style.left = (at.x + at.w / 2 - 70) + 'px';
    p.style.top = (at.y + at.h / 2 - 70) + 'px';
    stage.appendChild(p);
    setTimeout(() => p.remove(), 1150);
  }

  function check() {
    const left = pile.children.length;
    if (apples + placed === 10) {
      setPhase('wait');
      if (left === 0) later(correct, 900);
      else later(tooMany, 900);
    } else if (left === 0) {
      setPhase('wait');
      later(tooFew, 900);
    }
  }

  function correct() {
    setPhase('done');
    const a = apples, b = chosen;
    found.push([a, b]);
    tray.classList.add('shine');
    addSparks();
    sfx.ding();
    document.querySelectorAll('.star')[round].classList.add('on');
    showMsg('good', '정답이에요!', `${a} 더하기 ${b}${BATCHIM[b] ? '은' : '는'} 10`);
    nextBtn.textContent = round === TOTAL - 1 ? '결과 보기' : '다음 문제';
    later(() => speak(`${SINO[a]} 더하기 ${SINO[b]}${BATCHIM[b] ? '은' : '는'} 십`), 1300);
    later(() => nextBtn.classList.add('show'), 1500);
  }

  function addSparks() {
    const t = rel(tray);
    [[-10, -14], [t.w - 34, -18], [-18, t.h - 40], [t.w - 30, t.h - 36], [t.w / 2 - 23, -28], [t.w / 2 - 23, t.h - 20]].forEach(([x, y], i) => {
      const s = document.createElement('div');
      s.className = 'spark';
      s.style.left = (t.x + x) + 'px'; s.style.top = (t.y + y) + 'px';
      s.style.animationDelay = (i * 0.15) + 's';
      stage.appendChild(s);
    });
  }

  function tooFew() {
    setPhase('done');
    sfx.wrong();
    cells.forEach(c => { if (!c.classList.contains('full')) c.classList.add('blink'); });
    showMsg('bad', '몇 개 더 필요할까요?');
    speak('몇 개 더 필요할까요?').then(() => later(retry, 1800));
  }

  function tooMany() {
    setPhase('done');
    sfx.wrong();
    [...pile.children].forEach(o => o.classList.add('shake'));
    showMsg('bad', '너무 많아요');
    speak('너무 많아요').then(() => later(retry, 1800));
  }

  function retry() {
    cells.forEach((c, i) => {
      c.classList.remove('blink');
      if (i >= apples && c.firstChild) c.firstChild.classList.add('out');
    });
    [...pile.children].forEach(o => { o.style.transition = 'opacity .4s'; o.style.opacity = '0'; });
    later(() => {
      cells.forEach((c, i) => { if (i >= apples) { c.innerHTML = ''; c.classList.remove('full'); } });
      toPick();
    }, 450);
  }

  nextBtn.addEventListener('click', () => {
    audio(); sfx.tap();
    timers.forEach(clearTimeout); timers.length = 0;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    round++;
    if (round >= TOTAL) showEnd(); else startRound();
  });

  function showEnd() {
    hideMsg();
    tray.classList.remove('shine');
    document.querySelectorAll('.spark').forEach(s => s.remove());
    const pairs = $('pairs'); pairs.innerHTML = '';
    found.forEach(([a, b], i) => {
      const d = document.createElement('div');
      d.className = 'pair'; d.style.animationDelay = (i * 0.12) + 's';
      d.innerHTML = `<div class="big"><span class="r">${a}</span>${BATCHIM[a] ? '과' : '와'} <span class="o">${b}</span></div>
        <div class="small">${a} + ${b} = <span class="g">10</span></div>`;
      pairs.appendChild(d);
    });
    $('end').classList.add('show');
    sfx.ding();
  }

  $('againBtn').addEventListener('click', () => { audio(); sfx.tap(); startGame(); });

  startGame();
})();
