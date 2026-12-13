const API_URL = ""; // ваш Worker на своём поддомене
const DEMO = false; // проверка анимаций без сервера: пароль demo, дата любая
const $ = id => document.getElementById(id);
const form = $('loginForm'), password = $('password');
const cells = [...document.querySelectorAll('.cell')], [day, month, year] = cells;
document.querySelectorAll('.box').forEach(box => box.insertAdjacentHTML('afterbegin',
  '<i class="cap l"></i><i class="cap r"></i><i class="edge l"></i><i class="edge r"></i>'));
const message = $('message');
const wait = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
let busy = false;

const UK = {
  "Opening our universe...": "Відкриваємо наш всесвіт...",
  "We need a real date and the password ♡": "Потрібні справжня дата й пароль ♡",
  "Something doesn't match. Try again ♡": "Щось не збігається. Спробуй ще раз ♡",
  "Something went wrong. Please try again later.": "Щось пішло не так. Спробуй трохи пізніше.",
  "Unable to connect. Please try again.": "Не вдалося з’єднатися. Спробуй ще раз.",
  "Too many attempts. Wait 15 minutes ♡": "Забагато спроб. Зачекай 15 хвилин ♡",
  "Show": "Показати", "Hide": "Сховати"
};

let lang = 'uk', lastMessage = '';
try { lang = localStorage.getItem('lang') || 'uk'; } catch {}
const tr = s => lang === 'uk' ? UK[s] ?? s : s;

function say(text) {
  if (text) { lastMessage = text; message.textContent = tr(text); }
  message.classList.toggle('show', !!text);
}

function applyLang() {
  const uk = lang === 'uk'; 
  const set = (sel, ua, en) => document.querySelector(sel).innerHTML = uk ? ua : en;
  document.documentElement.lang = lang;
  set('h1', 'Наш маленький всесвіт', 'Our Little Universe');
  set('.subtitle', 'Маленьке місце, створене лише для нас.<br>Введи нашу особливу дату та пароль.',
    'A little place made just for us.<br>Enter our special date and password.');
  set('.enter', 'Увійти в наш всесвіт ♡', 'Enter our universe ♡');
  set('footer', 'З любов’ю, тільки для нас.', 'Made with love, just for us.');
  set('#lang', 'EN', 'UA');
  password.placeholder = uk ? 'Пароль' : 'Your secret password';
  (uk ? ['ДД', 'ММ', 'РРРР'] : ['DD', 'MM', 'YYYY']).forEach((text, i) => cells[i].placeholder = text);
  $('eye').textContent = tr(password.type === 'password' ? 'Show' : 'Hide');
  if (lastMessage) message.textContent = tr(lastMessage);
}

let switching = false;
$('lang').addEventListener('click', async () => {
  if (switching || busy) return;
  switching = true;
  const card = document.querySelector('.card');
  card.classList.add('swap');       // старый текст гаснет
  await wait(250);
  lang = lang === 'uk' ? 'en' : 'uk';
  try { localStorage.setItem('lang', lang); } catch {}
  applyLang();
  card.classList.remove('swap');    // новый проявляется
  await wait(250);
  switching = false;
});

// резервируем высоту под самый длинный из двух языков
function lockSizes() {
  const els = [...document.querySelectorAll('.card h1,.card .subtitle,.card footer')];
  els.forEach(el => el.style.minHeight = '');
  const current = lang, max = els.map(() => 0);
  for (const l of ['uk', 'en']) {
    lang = l;
    applyLang();
    els.forEach((el, i) => max[i] = Math.max(max[i], el.offsetHeight));
  }
  lang = current;
  applyLang();
  els.forEach((el, i) => el.style.minHeight = max[i] + 'px');
}
addEventListener('resize', () => { if (!busy && !switching) lockSizes(); });

lockSizes();

const layer = document.createElement('div');
layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:5';
document.body.append(layer);

function rectOf(el) {
  const a = el.getBoundingClientRect(), o = layer.getBoundingClientRect();
  return { left: a.left - o.left, right: a.right - o.left, top: a.top - o.top,
    bottom: a.bottom - o.top, width: a.width, height: a.height };
}

// Разбирает текст поля на отдельные буквы на тех же местах
function makeChars(input) {
  const list = [...input.view.querySelectorAll('.gl')].map(src => {
    const r = rectOf(src);
    const el = src.cloneNode(true);
    el.classList.add('ch');
    el.style.transform = `translate(${r.left}px,${r.top}px)`;
    layer.append(el);
    return { el, x: r.left, y: r.top };
  });
  input.view.replaceChildren(); // оригиналы убираем в тот же миг
  return list;
}

// Неверный вход: дата падает в поле пароля, потом всё высыпается вместе
async function drain() {
  const switchVisibility = $('eye');
  switchVisibility.classList.add('hidden');

  const box = $('passBox'), date = document.querySelector('.date');
  const r = rectOf(box);
  const angle = Math.atan(22 / r.width);
  const floor = r.bottom - 17;
  const list = [password, ...cells].flatMap(input => makeChars(input));

  [...cells, password].forEach(i => i.value = '');
  box.style.setProperty('--tilt', angle + 'rad');
  box.classList.add('draining');
  date.classList.add('gone');          // уходят линии ячеек
  box.classList.add('lid-open');       // открывается верх поля
  await wait(150);                     // и символы почти сразу падают

  // раскладываем символы по нижней линии, чтобы не слипались
  const sorted = [...list].sort((a, b) => a.x - b.x);
  const gap = Math.min(10, (r.width - 30) / list.length);
  let next = r.left + 14, limit = r.right - 22;
  sorted.forEach(p => { p.tx = Math.max(p.x, next); next = p.tx + gap; });
  [...sorted].reverse().forEach(p => { p.tx = Math.min(p.tx, limit); limit = p.tx - gap; });

  await Promise.all(list.map(p => {
    const at = (x, y) => `translate(${x}px,${y}px)`;
    const fall = p.el.animate([
      { transform: at(p.x, p.y), easing: 'cubic-bezier(.5,0,1,.6)' },
      { transform: at(p.tx, floor), offset: .75, easing: 'ease-out' },
      { transform: at(p.tx, floor - 6), offset: .87, easing: 'ease-in' },
      { transform: at(p.tx, floor) }
    ], { duration: 600, delay: rand(0, 80), fill: 'backwards' });
    Object.assign(p, { x: p.tx, y: floor });
    p.el.style.transform = at(p.x, p.y);
    return fall.finished;
  }));

  box.classList.remove('lid-open');    // верх закрывается
  await wait(550);
  box.classList.add('open');           // низ открывается
  await spill(list, r, angle);
  box.classList.remove('open');
  await wait(700);
  box.classList.remove('draining');
  await wait(350);                     // поля восстанавливаются по очереди
  date.classList.remove('gone');
  await wait(700);
  switchVisibility.classList.remove('hidden');
}

function spill(list, r, angle) {
  list.forEach(p => Object.assign(p, {
    vx: rand(.1, .8), vy: 0, rot: 0, spin: rand(-3, 3),
    delay: (r.right - p.x) / r.width * 300 + rand(0, 90)
  }));
  return new Promise(done => {
    let start, last, alive = list;
    requestAnimationFrame(function frame(now) {
      start ??= now;
      const step = Math.min((now - (last ?? now)) / 16.67, 2);
      last = now;
      const a = angle * Math.min(1, (now - start) / 650);
      alive = alive.filter(p => {
        if (now - start < p.delay) return true;
        const oldY = p.y;
        p.vy += .34 * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.rot += p.spin * step;
        if (p.x < r.left + 12) { p.x = r.left + 12; p.vx = Math.abs(p.vx) * .4 + .2; }
        const line = r.bottom + (p.x - r.left - 12) * Math.tan(a) - 17;
        if (p.x < r.right - 16 && p.y > line && oldY <= line + 7) {
          p.y = line;
          p.vy = p.vy > 1.5 ? -p.vy * .3 : p.vx * Math.tan(a);
          p.vx = p.vx * .99 + .07;
        }
        const opacity = 1 - Math.max(0, p.y - r.bottom - 110) / 110;
        p.el.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.rot}deg)`;
        p.el.style.opacity = opacity;
        const keep = opacity > 0 && now - start < 7000;
        if (!keep) p.el.remove();
        return keep;
      });
      alive.length ? requestAnimationFrame(frame) : done();
    });
  });
}

// Собирает три ячейки в ГГГГ-ММ-ДД; пустая строка, если такой даты нет
function getDate() {
  if (!day.value || !month.value || year.value.length !== 4) return '';
  const iso = `${year.value}-${month.value.padStart(2, '0')}-${day.value.padStart(2, '0')}`;
  const d = new Date(iso);
  return !isNaN(d) && d.toISOString().startsWith(iso) ? iso : '';
}

// Курсор сам переходит между ячейками
cells.forEach((cell, i) => {
  cell.addEventListener('input', () => {
    cell.value = cell.value.replace(/\D/g, '');
    const full = cell.value.length === cell.maxLength;
    if (full) (cells[i + 1] ?? password).focus();
  });
  cell.addEventListener('keydown', e => {
    if (e.key === 'Backspace' && !cell.value && i) { e.preventDefault(); cells[i - 1].focus(); }
    if (['.', '/', '-', ' '].includes(e.key) && cell.value) {
      e.preventDefault();
      if (i < 2) cell.value = cell.value.padStart(2, '0');
      (cells[i + 1] ?? password).focus();
    }
  });
  cell.addEventListener('paste', e => { // вставка даты целиком
    const m = e.clipboardData.getData('text').trim().match(/^(\d{1,2})\D(\d{1,2})\D(\d{4})$/);
    if (!m) return;
    e.preventDefault();
    [day.value, month.value, year.value] = [m[1].padStart(2, '0'), m[2].padStart(2, '0'), m[3]];
    password.focus();
  });
});

// Верный вход: дата и пароль залетают в сердце, и оно улетает
async function fly() {
  $('eye').classList.add('hidden');
  const heart = $('heart');
  heart.style.animation = 'none';            // перестаёт биться
  const h = heart.getBoundingClientRect();
  const x = h.left + h.width / 2, y = h.top + h.height / 2;

  const hidden = password.type === 'password';
  const chars = [
    ...cells.flatMap(c => makeChars(c, c.value)),
    ...makeChars(password, hidden ? '•'.repeat(password.value.length) : password.value)
  ];
  form.classList.add('sending');
  [...cells, password].forEach(i => i.value = '');
  password.placeholder = '';

  heart.classList.add('full');               // наполняется красным
  const t = rectOf(heart);
  await Promise.all(chars.map((p, i) => p.el.animate([
    { transform: `translate(${p.x}px,${p.y}px)`, opacity: 1 },
    { opacity: 1, offset: .8 },
    { transform: `translate(${t.left + t.width / 2 - 4}px,${t.top + t.height / 2 - 9}px) scale(.6)`, opacity: 0 }
  ], { duration: 750, delay: i * 20, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' })
    .finished.then(() => p.el.remove())));
  await wait(200);

  await heart.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(.82)' }, { transform: 'scale(1.25)' }],
    { duration: 550, easing: 'ease-in-out', fill: 'forwards' }).finished;

  // то же сердце, того же размера и на том же месте, растёт на весь экран
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = heart.querySelector('path').cloneNode();
  svg.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;overflow:visible;z-index:10';
  path.setAttribute('stroke-width', 1.4);
  svg.append(path);

  const from = h.width / 24 * 1.25, to = Math.max(innerWidth, innerHeight) / 7, time = 1300;
  const draw = t => {
    const e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    const cx = x + (innerWidth / 2 - x) * e, cy = y + (innerHeight / 2 - y) * e;
    path.setAttribute('transform', `translate(${cx} ${cy}) scale(${from * (to / from) ** e}) translate(-12 -12)`);
  };
  draw(0);
  const red = { fill: '#c9485b', stroke: '#c9485b' };
  path.animate([red, { ...red, offset: .5 }, { fill: '#f8eee9', stroke: '#f8eee9' }],
    { duration: time, fill: 'forwards' });
  document.body.append(svg);
  heart.style.visibility = 'hidden';

  await new Promise(done => {
    let start;
    requestAnimationFrame(function frame(now) {
      start ??= now;
      const t = Math.min((now - start) / time, 1);
      draw(t);
      t < 1 ? requestAnimationFrame(frame) : done();
    });
  });
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  const date = getDate();
  if (!date || !password.value) return say('We need a real date and the password ♡');
  busy = true;
  form.querySelectorAll('input,button').forEach(el => el.disabled = true);
  document.activeElement.blur();
  if (matchMedia('(pointer: coarse)').matches) await wait(400);
  say('Opening our universe...');

  try {
    const response = DEMO
      ? { ok: password.value === 'demo', status: 401 }
      : await fetch(`${API_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ date, password: password.value })
    });
    if (response.ok) {
      say('');
      await fly();
      if (DEMO) { await wait(800); location.reload(); }
      else location.href = 'dashboard.html';
      return;
    }
    say('');
    
    if (response.status === 401) {
      await drain();
      say("Something doesn't match. Try again ♡");
    } else if (response.status === 429) {
      say('Too many attempts. Wait 15 minutes ♡');
    } else {
      say('Something went wrong. Please try again later.');
    }
  } catch {
    say('Unable to connect. Please try again.');
  }
  busy = false;
  form.querySelectorAll('input,button').forEach(el => el.disabled = false);
});

form.addEventListener('input', () => say(''));
$('eye').addEventListener('click', () => {
  const show = password.type === 'password';
  password.type = show ? 'text' : 'password';
  $('eye').textContent = tr(show ? 'Hide' : 'Show');
});

addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

const inputs = [...cells, password];
function render(input) {
  const hide = input.type === 'password';
  const items = Array.from(input.value, c => {
    const s = document.createElement('span');
    s.className = hide ? 'gl dot' : 'gl';
    s.textContent = hide ? '' : c;
    return s;
  });
  if (document.activeElement === input) {
    const caret = document.createElement('i');
    caret.className = 'caret';
    items.splice(input.selectionStart ?? items.length, 0, caret);
  }
  input.view.classList.remove('long');
  input.view.replaceChildren(...items);
  input.view.classList.toggle('long', input.view.scrollWidth > input.view.clientWidth);
}
inputs.forEach(input => {
  input.view = document.createElement('div');
  input.view.className = 'view';
  input.after(input.view);
  ['input', 'change', 'focus', 'blur', 'keyup', 'click'].forEach(type =>
    input.addEventListener(type, () => render(input)));
});
form.addEventListener('focusin', () => inputs.forEach(render));
$('eye').addEventListener('click', () => render(password));
