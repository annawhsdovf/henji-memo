/* ============================================================
   痕迹备忘录 · 全站状态与公共交互（组员C 独占维护）
   - 页面的唯一真相是 DOM：每个 <section class="pg" data-page data-sec
     data-title data-seal> 自带元数据；导航、备忘表、页码都从它派生
   - 翻页只做一件事：把上一张纸往一边推走，下一张从另一边推上来
   - 不收集、不上传：只写 sessionStorage，file:// 下也能跑
   ============================================================ */

const SECTIONS = [
  { no: '第一幕', name: '未拆封',   act: '起' },
  { no: '第二幕', name: '放久了会没', act: '规则' },
  { no: '第三幕', name: '只剩钱',   act: '证物' },
  { no: '第四幕', name: '由你决定', act: '合' }
];

const DEFAULT_STATE = {
  v: 2, state: 'sealed', page: 0, sound: false,
  done: [],            // 已落章的页
  checks: [],          // P14 勾选
  keeper: null,        // P15 保管期限
  wish: null           // P15 处置愿望
};
const KEY = 'trace-memo-v2';

function readStore () {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? Object.assign({}, DEFAULT_STATE, JSON.parse(raw)) : Object.assign({}, DEFAULT_STATE);
  } catch (e) { return Object.assign({}, DEFAULT_STATE); }
}
function writeStore (s) { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
function emit (name, detail) { document.dispatchEvent(new CustomEvent(name, { detail })); }
function clone (o) { return JSON.parse(JSON.stringify(o)); }

let _state = readStore();

const TraceApp = {
  getState () { return clone(_state); },
  setState (patch) {
    _state = Object.assign({}, _state, patch);
    writeStore(_state);
    emit('trace:statechange', clone(_state));
    return clone(_state);
  },
  toggleList (key, val) {
    const arr = (_state[key] || []).slice();
    const i = arr.indexOf(val);
    if (i > -1) arr.splice(i, 1); else arr.push(val);
    return this.setState({ [key]: arr });
  },
  goTo (n, opts) { return go(n, opts); },
  on (event, cb) { document.addEventListener(event, e => cb(e.detail)); }
};
window.TraceApp = TraceApp;

/* ---------- 页面清单 ---------- */
function pages () { return Array.from(document.querySelectorAll('.pg')); }
function pgEl (n) { return document.querySelector('.pg[data-page="' + n + '"]'); }
function total () { return pages().length; }

/* ---------- 印章 SVG：朱文双圈、略缺角 ---------- */
function sealSVG (text, size) {
  const L = text.length;
  /* 四个字以上一律两行：中文方印本来就是 2×2 排的，
     一行四个字必然压到圈上 */
  const twoLine = L > 3;
  const lines = twoLine ? [text.slice(0, Math.ceil(L / 2)), text.slice(Math.ceil(L / 2))] : [text];
  const maxLen = Math.max.apply(null, lines.map(l => l.length));
  const fs = twoLine ? Math.min(13, 34 / maxLen) : Math.min(17, 40 / maxLen);
  const dy = twoLine ? fs * .56 : 0;
  const tspans = lines.map((l, i) =>
    '<tspan x="25" dy="' + (i === 0 ? (lines.length === 1 ? 0 : -dy) : dy * 2) + '">' + l + '</tspan>'
  ).join('');
  return '<svg viewBox="0 0 50 50" aria-hidden="true" width="' + (size || 50) + '" height="' + (size || 50) + '">' +
    '<circle cx="25" cy="25" r="22.4" fill="none" stroke="#B4442C" stroke-width="1.5" opacity=".84"/>' +
    '<circle cx="25" cy="25" r="19" fill="none" stroke="#B4442C" stroke-width=".6" opacity=".44" stroke-dasharray="34 3.2"/>' +
    '<text x="25" y="25" text-anchor="middle" dominant-baseline="middle" ' +
      'font-family="Noto Serif SC,Songti SC,SimSun,serif" font-weight="700" font-size="' + fs.toFixed(1) + '" ' +
      'fill="#B4442C" opacity=".88">' + tspans + '</text>' +
    '</svg>';
}

/* ---------- 备忘表（只出现在 P01）：从各页元数据长出 ---------- */
function buildMemo () {
  const ol = document.getElementById('memo-rows');
  if (!ol) return;
  const ps = pages();
  let out = '', lastSec = -1;
  ps.forEach(p => {
    if (p.dataset.memo === 'off') return;      // 幕扉页不进备忘表
    const sec = +p.dataset.sec;
    if (sec !== lastSec) {
      const s = SECTIONS[sec - 1];
      const range = secRange(sec);
      out += '<li class="sec"><span class="sn">' + '一二三四'[sec - 1] + '</span>' +
             '<span class="snm">' + s.name + '</span>' +
             '<span class="srg">' + range + '</span></li>';
      lastSec = sec;
    }
    out += '<li class="row"><span class="no">' + String(p.dataset.page).padStart(2, '0') + '</span>' +
           '<span class="tx">' + p.dataset.title + '</span><span class="val"></span></li>';
  });
  ol.innerHTML = out;
}
function secRange (sec) {
  const list = pages().filter(p => +p.dataset.sec === sec).map(p => +p.dataset.page);
  const a = Math.min.apply(null, list), b = Math.max.apply(null, list);
  const f = n => 'P' + String(n).padStart(2, '0');
  return a === b ? f(a) : f(a) + '–' + f(b);
}

/* ---------- 索引签：全站唯一的导航 ---------- */
function renderSecNav () {
  const nav = document.getElementById('sec-nav');
  if (!nav) return;
  nav.innerHTML = '';
  SECTIONS.forEach((s, i) => {
    const list = pages().filter(p => +p.dataset.sec === i + 1).map(p => +p.dataset.page);
    if (!list.length) return;
    const b = document.createElement('button');
    b.className = 'tab';
    /* 第一幕的第一页就是封面那张封着的档案袋：签若也指向 P01，
       在封面上点第一幕就等于"跳到自己"，看起来就是跳不动。
       所以第一幕的落点取该幕第一张正文页（P02）。 */
    const body1 = list.filter(n => n > 1);
    b.dataset.from = i === 0 && body1.length ? Math.min.apply(null, body1) : Math.min.apply(null, list);
    b.dataset.sec = i + 1;
    b.innerHTML = '<span class="paper"></span>' +
      '<span class="no">' + s.no + ' ｜ ' + secRange(i + 1) + '</span>' +
      '<span class="nm">' + s.name + '</span>' +
      '<span class="rg">' + s.act + '</span>';
    b.setAttribute('aria-label', s.no + '：' + s.name + '，' + secRange(i + 1));
    /* 标签是导航，点一下就该跳到那一幕；不要被翻页动画的锁吞掉。
       若此时档案袋还封着，先把封拆了再去正文，别让人落在半拆的封面上。 */
    b.addEventListener('click', () => {
      const target = +b.dataset.from;
      if (target > 1 && _state.state === 'sealed' && typeof window.__unseal === 'function') {
        window.__unseal();
      }
      go(target, { force: true });
    });
    nav.appendChild(b);
  });
  paintSecNav();
}
function paintSecNav () {
  const nav = document.getElementById('sec-nav');
  if (!nav) return;
  const p = +(_state.page || 1);
  const cover = p === 1;                 // 封面上四张签一律平等，不强调当前幕
  nav.classList.toggle('is-cover', cover);
  nav.classList.toggle('is-paper', !cover);
  nav.querySelectorAll('.tab').forEach((b, i) => {
    const from = +b.dataset.from;
    const list = pages().filter(x => +x.dataset.sec === +b.dataset.sec).map(x => +x.dataset.page);
    const to = Math.max.apply(null, list);
    const active = p >= from && p <= to;
    b.classList.toggle('is-active', active && !cover);
    b.setAttribute('aria-current', active ? 'true' : 'false');
    /* 纸签互相压着：上面那张盖住下面那张，当前幕再浮到最顶 */
    b.style.zIndex = (active && !cover) ? 12 : String(8 - i);
  });
}

/* ---------- 翻页控件 ---------- */
function renderPager () {
  let pg = document.getElementById('pager');
  if (!pg) {
    pg = document.createElement('div');
    pg.id = 'pager'; pg.className = 'pager';
    pg.innerHTML = '<button type="button" id="pg-prev" aria-label="上一页">←</button>' +
                   '<button type="button" id="pg-next" aria-label="下一页">→</button>';
    document.querySelector('.desk').appendChild(pg);
  }
  if (!pg.dataset.wired) {          // 静态写好的 pager 也要接上事件
    pg.dataset.wired = '1';

    /* 翻一页：方向由调用方给，到头了就晃一下告诉人"已经是头了" */
    const step = dir => {
      /* 站在已拆封的封面上再往左：不是"到头了"，而是把封重新贴回去，
         回到最开始那个未拆封的样子。 */
      if (dir < 0 && +_state.page === 1 && _state.state === 'reading' &&
          typeof window.__reseal === 'function') {
        window.__reseal();
        return;
      }
      const n = +_state.page + dir;
      if (n < 1 || n > total()) { nudge(dir); return; }
      if (dir > 0) advance({ force: true });
      else go(n, { force: true });
    };
    window.__pagerStep = step;

    /* 指针事件直接压在整条 pager 上，不看按钮的命中区：
       ① 按钮按下时会被 :active 缩 4%，点在边缘上，抬手的坐标就落到按钮外，
          click 直接不触发——这是"点了没反应"的隐藏来源；
       ② 两个键中间有 7px 缝、外面还有 6px 内边距，点歪一点就落空。
       现在按"左半边=上一页，右半边=下一页"判，整条都能按。 */
    let downX = null, downY = null, downAt = 0;
    pg.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      downX = e.clientX; downY = e.clientY; downAt = Date.now();
    }, true);
    pg.addEventListener('pointerup', e => {
      if (downX === null) return;
      const dx = e.clientX - downX, dy = e.clientY - downY;
      downX = null;
      if (Math.hypot(dx, dy) > 14 || Date.now() - downAt > 1200) return;
      const b = e.target.closest && e.target.closest('#pg-prev,#pg-next');
      const dir = b ? (b.id === 'pg-prev' ? -1 : 1)
                    : (e.clientX < pg.getBoundingClientRect().left + pg.offsetWidth / 2 ? -1 : 1);
      step(dir);
    }, true);
    /* 鼠标/触摸已经由 pointerup 处理；这里只留键盘（Enter/空格）这一种，
       e.detail === 0 正是键盘触发的 click */
    pg.addEventListener('click', e => {
      if (e.detail !== 0) return;
      const b = e.target.closest && e.target.closest('#pg-prev,#pg-next');
      step(b && b.id === 'pg-prev' ? -1 : 1);
    });
  }
  paintPager();
}

/* 下一页 = 封面上就是拆封，其余页就是翻过去 */
function advance (opts) {
  if (_state.state === 'sealed' && +_state.page === 1 && typeof window.__unseal === 'function') {
    if (busy()) return;
    hold(900);
    window.__unseal();
    return;
  }
  go(+_state.page + 1, opts);
}
function paintPager () {
  const pg = document.getElementById('pager');
  if (!pg) return;
  const n = Math.max(1, +_state.page || 1), t = total();
  const prev = pg.querySelector('#pg-prev'), next = pg.querySelector('#pg-next');
  const f = x => 'P' + String(x).padStart(2, '0');
  /* 不用 disabled：disabled 会让按钮彻底不接事件、也没有悬停反馈，
     按下去像块死木头。改成 aria-disabled + 淡一档，照样能按，按了给个回弹。 */
  prev.classList.toggle('is-dead', n <= 1);
  next.classList.toggle('is-dead', n >= t);
  prev.setAttribute('aria-disabled', String(n <= 1));
  next.setAttribute('aria-disabled', String(n >= t));
  next.setAttribute('aria-label', n < t ? '下一页：' + (pgEl(n + 1).dataset.title) : '已经是最后一页');
  prev.setAttribute('aria-label', n > 1 ? '上一页：' + (pgEl(n - 1).dataset.title) : '已经是第一页');
  const num = document.getElementById('pgnum');
  if (num) num.textContent = f(n) + ' / ' + t;
}

/* 到头了：把整条翻页条往那一侧顶一下，再出一行小字，
   明确"这边没有了"——不然按键看着像坏的 */
let nudgeTimer = 0, toastTimer = 0;
function toastLine (text) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast'; t.className = 'toast';
    document.querySelector('.desk').appendChild(t);
  }
  t.textContent = text;
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 1700);
}
function nudge (dir) {
  const pg = document.getElementById('pager');
  if (!pg) return;
  clearTimeout(nudgeTimer);
  pg.classList.remove('is-capped');
  void pg.offsetWidth;
  pg.classList.add('is-capped');
  pg.style.setProperty('--cap', (-6 * dir) + 'px');
  nudgeTimer = setTimeout(() => pg.classList.remove('is-capped'), 420);
  toastLine(dir < 0 ? '这是封面，前面没有了。' : '到卷终了，后面没有了。');
}

/* ---------- 落章 ---------- */
function stamp (p) {
  const slot = p.querySelector('.pg-seal');
  if (!slot || !p.dataset.seal) return;
  if (_state.done.indexOf(+p.dataset.page) > -1 && slot.classList.contains('is-on')) return;
  slot.innerHTML = sealSVG(p.dataset.seal, 64);
  requestAnimationFrame(() => {
    slot.classList.add('is-on');
    if (!reduce()) {
      slot.animate(
        [{ opacity: 0, transform: 'rotate(-8deg) scale(1.34)' },
         { opacity: .95, transform: 'rotate(-8deg) scale(.96)' },
         { opacity: .9, transform: 'rotate(-8deg) scale(1)' }],
        { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' });
      if (window.__playSound) window.__playSound('stamp');
    }
  });
  if (_state.done.indexOf(+p.dataset.page) === -1) {
    const d = _state.done.slice(); d.push(+p.dataset.page);
    TraceApp.setState({ done: d });
  }
}

/* ---------- 翻页主函数 ---------- */
const EASE = 'cubic-bezier(.22,.61,.36,1)';

/* 一次只翻一张：连点的时候，第二下别插进第一张还没走完的动画里 */
let busyUntil = 0;
function busy () { return Date.now() < busyUntil; }
function hold (ms) { busyUntil = Date.now() + ms; }

function reduce () { return matchMedia('(prefers-reduced-motion: reduce)').matches; }

function go (n, opts) {
  opts = opts || {};
  const t = total();
  n = Math.max(1, Math.min(t, n | 0));
  const next = pgEl(n);
  if (!next) return;
  /* 任何途径回到 P01，都先把它恢复成未拆封——不然从正文退回来，
     封面还是摊开的备忘表，回不到"最开始那个封面"。 */
  if (n === 1 && _state.state !== 'sealed' && typeof window.__reseal === 'function') {
    window.__reseal();
  }
  if (!opts.force && busy()) return;

  const cur = document.querySelector('.pg.is-active');
  const prevN = +(_state.page || 0);
  const dir = opts.dir || (prevN ? (n >= prevN ? 1 : -1) : 1);

  if (cur === next) {
    TraceApp.setState({ page: n });
    paintSecNav(); paintPager();
    return;
  }

  /* 只允许一张纸是 active——动画走到一半改了页，会留下两张叠着 */
  pages().forEach(p => { if (p !== next && p !== cur) p.classList.remove('is-active'); });

  next.classList.add('is-active');
  next.style.zIndex = 30;
  if (!opts.noStamp) stamp(next);
  if (window.__playSound && _state.state !== 'sealed' && !opts.silent) window.__playSound('paper');
  TraceApp.setState({ page: n });
  paintSecNav(); paintPager();
  /* 预览面板 / 沙箱 iframe 里不允许改地址栏（replaceState 会抛 SecurityError）。
     地址不同步不影响浏览，但绝不能让异常把后面的收尾和翻页动画带走——
     以前这里一抛，标签就停在封面态、页码停在 P00。 */
  try {
    if (location.hash !== '#p' + n) history.replaceState(null, '', '#p' + n);
  } catch (e) {}

  /* 首次进入（没有上一页）不动画：直接落页，别让人看一次半截滑入 */
  if (!cur) {
    next.style.zIndex = '';
    if (innerWidth <= 820) scrollTo(0, 0);
    return;
  }
  hold(360);

  if (innerWidth <= 820) {
    cur.classList.remove('is-active');
    next.style.zIndex = '';
    scrollTo(0, 0);
    return;
  }

  /* 走掉的那张立刻交出 active（否则它会盖住导航和翻页条，点不动），
     再挂一个 is-leaving 把动画演完；动画时钟被打断也有 setTimeout 收尾 */
  if (cur) {
    cur.getAnimations().forEach(a => a.cancel());
    cur.classList.remove('is-active');
    if (!reduce()) {
      cur.classList.add('is-leaving');
      const a = cur.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (-30 * dir) + '%,' + (1 * dir) + '%) rotate(' + (-2.6 * dir) + 'deg)', opacity: 0 }
      ], { duration: 460, easing: EASE, fill: 'forwards' });
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        a.cancel(); cur.classList.remove('is-leaving');
      };
      a.onfinish = finish;
      setTimeout(finish, 520);
    }
  }
  if (!reduce()) {
    next.getAnimations().forEach(a => a.cancel());
    const a = next.animate([
      { transform: 'translate(' + (24 * dir) + '%,' + (-1.2 * dir) + '%) rotate(' + (1.8 * dir) + 'deg)', opacity: 0 },
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 }
    ], { duration: 470, easing: EASE, fill: 'both' });
    a.onfinish = () => a.cancel();
  }
  next.style.zIndex = '';
}

/* ---------- 点纸面即翻页（桌面端） ----------
   一张纸摊在桌上，想往下看就该能直接把它拿走，不必回头找角落的小箭头。
   除了页面上真正能操作的东西（索引签、翻页条、绳结、勾选框、输入框），
   纸面任意位置都是“下一页”。 */
const NO_FLIP = 'a,button,input,textarea,select,label,summary,' +
  '[contenteditable="true"],[data-no-flip],' +
  '#sec-nav,#pager,#sound-toggle,.p01-bag,.p01-hook,.p15-card,.p14-list,' +
  '[data-prop],.prop-bubble';

function initClickAdvance () {
  let dx = null, dy = null;
  document.addEventListener('pointerdown', e => { dx = e.clientX; dy = e.clientY; }, true);
  document.addEventListener('click', e => {
    if (innerWidth <= 820) return;              // 手机是长滚动，点一下就翻页会很难受
    if (e.button !== 0) return;
    if (dx !== null && Math.hypot(e.clientX - dx, e.clientY - dy) > 7) return;  // 拖绳子、框选文字不算点击
    if (window.getSelection && String(window.getSelection()).length > 0) return;
    const t = e.target;
    if (!t || !t.closest || t.closest(NO_FLIP)) return;
    if (+_state.page >= total()) return;        // 最后一页，点不出下一页了
    advance();
  });
}

/* ---------- 开关与键位 ---------- */
function initControls () {
  const snd = document.getElementById('sound-toggle');
  if (snd) {
    snd.addEventListener('click', () => {
      const on = !_state.sound;
      TraceApp.setState({ sound: on });
      snd.setAttribute('aria-pressed', String(on));
      snd.textContent = on ? '声音 开' : '开声音';
      if (on) playSound('paper');
    });
  }
  document.addEventListener('keydown', e => {
    /* 只在真正要打字的地方让路；焦点落在按钮上时方向键照样翻页 */
    if (e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); advance({ force: true }); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(+_state.page - 1, { force: true }); }
  });
}

/* ---------- 音效：WebAudio 合成，无音频文件 ---------- */
let AC = null;
function playSound (kind) {
  if (!_state.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const dur = kind === 'stamp' ? .12 : .30;
    const buf = AC.createBuffer(1, Math.floor(AC.sampleRate * dur), AC.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, kind === 'stamp' ? 6 : 2.2);
    }
    const src = AC.createBufferSource(); src.buffer = buf;
    const bp = AC.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = kind === 'stamp' ? 180 : 1500;
    bp.Q.value = kind === 'stamp' ? 1.2 : .7;
    const g = AC.createGain(); g.gain.value = kind === 'stamp' ? .2 : .09;
    src.connect(bp).connect(g).connect(AC.destination);
    src.start();
  } catch (e) {}
}
window.__playSound = playSound;

/* ---------- 桌面等比缩放 ---------- */
function initFit () {
  const desk = document.querySelector('.desk');
  if (!desk) return;
  const fit = () => {
    if (innerWidth <= 820) { desk.style.transform = ''; return; }
    const s = Math.min(innerWidth / 1440, innerHeight / 900);
    /* 缩放锚在桌子顶边中点：窗口再矮，桌子也只往上收，不会把底下的
       翻页条推出屏幕外。窗口比 16:10 更高时再补一点上边距，让桌子居中。 */
    const dy = Math.max(0, (innerHeight - 900 * s) / 2);
    desk.style.transform = 'translate(-50%,' + dy.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
  };
  fit();
  addEventListener('resize', fit, { passive: true });
}

/* ---------- 视差 ---------- */
function initParallax () {
  const layers = Array.from(document.querySelectorAll('[data-parallax]'));
  if (!layers.length || reduce()) return;
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  addEventListener('pointermove', e => {
    tx = (e.clientX / innerWidth - .5) * 2;
    ty = (e.clientY / innerHeight - .5) * 2;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  function tick () {
    cx += (tx - cx) * .08; cy += (ty - cy) * .08;
    layers.forEach(el => {
      const k = parseFloat(el.dataset.parallax) || 2;
      el.style.setProperty('--px', (cx * k).toFixed(2) + 'px');
      el.style.setProperty('--py', (cy * k).toFixed(2) + 'px');
    });
    raf = (Math.abs(tx - cx) > .002 || Math.abs(ty - cy) > .002) ? requestAnimationFrame(tick) : 0;
  }
}

/* ---------- 手势：手机左右滑 ---------- */
function initSwipe () {
  let sx = 0, sy = 0, on = false;
  addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; on = true;
  }, { passive: true });
  addEventListener('touchend', e => {
    if (!on) return; on = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      go(+_state.page + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
}

/* ---------- 启动 ---------- */
document.addEventListener('DOMContentLoaded', () => {
  buildMemo();
  /* 幕扉页的印章：跟正文页的落章同一套画法 */
  document.querySelectorAll('.mu-seal[data-seal-text]').forEach(el => {
    el.innerHTML = sealSVG(el.dataset.sealText, 86);
  });
  renderSecNav();
  renderPager();
  initControls();
  initClickAdvance();
  initFit();
  initParallax();
  initSwipe();

  const fromHash = /^#p(\d+)$/.exec(location.hash);
  const start = fromHash ? +fromHash[1] : (_state.page || 1);
  /* 不管什么状态都先把当页点亮：以前“未拆封”开局没激活任何一页，
     整张桌子是空的，点什么都没反应 */
  if (_state.state === 'sealed' && !fromHash) _state.page = 1;
  go(start, { silent: true, dir: 1, force: true, noStamp: _state.state === 'sealed' && !fromHash });
  if (document.getElementById('pgnum') === null) {
    const num = document.createElement('p');
    num.id = 'pgnum'; num.className = 'pgnum';
    document.querySelector('.desk').appendChild(num);
    paintPager();
  }
});
