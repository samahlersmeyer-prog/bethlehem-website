# UI Feel — code patterns

Vanilla CSS/JS, copy-ready. Assumes the motion tokens from SKILL.md are in `:root`. Each section matches a pattern number in SKILL.md.

Contents: 0 Press states · 1 Pulse · 2 Expand · 3 Icon crossfade · 4 Rubber band · 5 Mask reveal · 6 Stage focus · 7 Hit areas · 9 Optimistic UI + skeleton · 10 Origin-aware · Micro-interactions · Haptics and sound · Empty, loading and error states · Forms · Undo · Gestures · Game feel · Dark mode · Reduced motion

## 0. Press states (do this everywhere first)

```css
button, .tap{
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: transform var(--dur-tap) var(--ease-out), filter var(--dur-tap) var(--ease-out);
}
button:active, .tap:active{ transform: scale(.96); filter: brightness(.92); }
@media (hover:hover){ button:hover{ filter: brightness(1.05); } }
```
```js
// iOS Safari only applies :active if something listens for touchstart
document.addEventListener('touchstart', () => {}, { passive: true });
```

## 1. Pulse to confirm

```css
@keyframes pulse{ 0%{transform:scale(1)} 40%{transform:scale(1.12)} 100%{transform:scale(1)} }
.pulse{ animation: pulse var(--dur-micro) var(--ease-spring); }
```
```js
function pulse(el){
  el.classList.remove('pulse'); void el.offsetWidth; // restart if already running
  el.classList.add('pulse');
  el.addEventListener('animationend', () => el.classList.remove('pulse'), { once: true });
}
// call after success: save().then(() => pulse(btn))
```

## 2. Expand the same element

```js
// card and detail share a view-transition-name while the transition runs
function openDetail(card, render){
  const go = () => { render(); };            // swap the DOM to the detail view
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
  card.style.viewTransitionName = 'hero';
  const t = document.startViewTransition(() => {
    card.style.viewTransitionName = '';
    go();
    document.querySelector('.detail-hero').style.viewTransitionName = 'hero';
  });
  t.finished.finally(() => {
    const d = document.querySelector('.detail-hero'); if (d) d.style.viewTransitionName = '';
  });
}
```
```css
::view-transition-group(hero){ animation-duration: var(--dur-move); animation-timing-function: var(--ease-out); }
```
FLIP fallback (when View Transitions aren't available and the element stays in the DOM):
```js
function flip(el, change){
  const a = el.getBoundingClientRect(); change(); const b = el.getBoundingClientRect();
  el.animate([
    { transform: `translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width},${a.height/b.height})` },
    { transform: 'none' }
  ], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
```
Set `transform-origin: top left` on the element for FLIP.

## 3. Crossfade icons with blur

```html
<button class="swap" data-on="false" aria-pressed="false" aria-label="Play">
  <span class="ic a">▶</span><span class="ic b">❚❚</span>
</button>
```
```css
.swap{ display:grid; place-items:center; }
.swap .ic{ grid-area:1/1; transition: opacity var(--dur-micro) var(--ease-out), filter var(--dur-micro) var(--ease-out), transform var(--dur-micro) var(--ease-out); }
.swap .b, .swap[data-on="true"] .a{ opacity:0; filter:blur(4px); transform:scale(.6); }
.swap[data-on="true"] .b{ opacity:1; filter:none; transform:none; }
```
```js
btn.onclick = () => { const on = btn.dataset.on !== 'true'; btn.dataset.on = on; btn.setAttribute('aria-pressed', on); };
```

## 4. Rubber band past the edge

```js
// limit = how far it may visually travel past the edge (px)
const rubber = (over, limit = 120) => limit * (1 - 1 / (over / limit * 0.55 + 1));

// example: a bottom sheet dragged down past its open position
let y0 = 0, dy = 0;
sheet.addEventListener('pointerdown', e => { y0 = e.clientY; sheet.style.transition = 'none'; sheet.setPointerCapture(e.pointerId); });
sheet.addEventListener('pointermove', e => {
  if (!sheet.hasPointerCapture(e.pointerId)) return;
  dy = e.clientY - y0;
  const y = dy > 0 ? dy : -rubber(-dy);          // free downward (to close), resisted upward
  sheet.style.transform = `translateY(${y}px)`;
});
sheet.addEventListener('pointerup', () => {
  sheet.style.transition = 'transform var(--dur-move) var(--ease-spring)';
  if (dy > 120) closeSheet(); else sheet.style.transform = '';
  dy = 0;
});
```
Give the sheet `touch-action: none` so the browser doesn't scroll instead.

## 5. Reveal with masks

```css
.reveal{ clip-path: inset(0 0 100% 0 round 12px); }
.reveal.in{ clip-path: inset(0 0 0 0 round 12px); transition: clip-path var(--dur-big) var(--ease-out); }

/* circle from a point: set --x/--y in px from JS */
.circle{ clip-path: circle(0 at var(--x,50%) var(--y,50%)); }
.circle.in{ clip-path: circle(150% at var(--x,50%) var(--y,50%)); transition: clip-path var(--dur-big) var(--ease-out); }
```
```js
requestAnimationFrame(() => el.classList.add('in')); // add after the element is in the DOM
```

## 6. Stage the focus

```css
.backdrop{ position:fixed; inset:0; background:rgba(0,0,0,.4); opacity:0; transition:opacity var(--dur-move) var(--ease-out); }
.backdrop.on{ opacity:1; }
@supports (backdrop-filter: blur(2px)){ .backdrop.on{ backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); } }

.stagger > *{ opacity:0; transform:translateY(8px); }
.stagger.in > *{ opacity:1; transform:none;
  transition: opacity var(--dur-move) var(--ease-out), transform var(--dur-move) var(--ease-out);
  transition-delay: calc(min(var(--i,0), 6) * 45ms); }
```
```js
[...list.children].forEach((c, i) => c.style.setProperty('--i', i));
requestAnimationFrame(() => list.classList.add('in'));
```

## 7. Hit areas bigger than the icon

```css
.icon-btn{ position:relative; width:28px; height:28px; }
.icon-btn::before{ content:''; position:absolute; inset:-8px; } /* 44px tap area */
.actions{ display:flex; gap:8px; }
.primary{ min-height:48px; }
```
Thumb zone: put the main action in a bottom bar padded with `padding-bottom: max(12px, env(safe-area-inset-bottom))`.

## 9. Optimistic UI + skeleton

```js
async function markDone(item, el){
  el.classList.add('done'); pulse(el);                  // show it now
  try { await callServer('done', item.id); }
  catch { el.classList.remove('done'); toast("Didn't save — try again"); }
}
```
```css
.skel{ background: linear-gradient(90deg, #0001 25%, #0002 50%, #0001 75%); background-size: 200% 100%;
  animation: skel 1.2s linear infinite; border-radius: 8px; }
@keyframes skel{ to{ background-position: -200% 0; } }
```
Only show a skeleton if the wait passes ~300ms (start a timer), so fast loads don't flicker.

## 10. Animate from the origin

```js
// popover grows from its trigger
function openMenu(btn, menu){
  const r = btn.getBoundingClientRect();
  menu.style.transformOrigin = `${r.left + r.width/2 > innerWidth/2 ? 'right' : 'left'} top`;
  menu.classList.add('open');
}
// circle reveal from the tap point
el.addEventListener('pointerdown', e => {
  const r = target.getBoundingClientRect();
  target.style.setProperty('--x', `${e.clientX - r.left}px`);
  target.style.setProperty('--y', `${e.clientY - r.top}px`);
});
```
```css
.menu{ opacity:0; transform:scale(.95); pointer-events:none;
  transition: opacity var(--dur-micro) var(--ease-in), transform var(--dur-micro) var(--ease-in); }
.menu.open{ opacity:1; transform:none; pointer-events:auto;
  transition-timing-function: var(--ease-out); }
```

## Micro-interactions

### Toggle squash
```html
<button class="tgl" role="switch" aria-checked="false" aria-label="Notifications"><span class="knob"></span></button>
```
```css
.tgl{ --w:52px; width:var(--w); height:32px; border-radius:16px; background:var(--surface-2); position:relative; touch-action:manipulation; }
.tgl[aria-checked="true"]{ background:#34c759; }
.knob{ position:absolute; top:2px; left:2px; width:28px; height:28px; border-radius:14px; background:#fff;
  transform-origin:left center; transition: transform var(--dur-micro) var(--ease-spring); }
.tgl[aria-checked="true"] .knob{ transform: translateX(20px); transform-origin:right center; }
.tgl:active .knob{ transform: scaleX(1.25); }                       /* stretch toward travel */
.tgl[aria-checked="true"]:active .knob{ transform: translateX(20px) scaleX(1.25); }
```
```js
tgl.onclick = () => tgl.setAttribute('aria-checked', tgl.getAttribute('aria-checked') !== 'true');
```

### Hold to confirm
```html
<button class="hold" aria-describedby="hold-hint"><span class="fill"></span><span class="lbl">Hold to delete</span></button>
```
```css
.hold{ position:relative; overflow:hidden; color:#c0392b; border:1px solid currentColor; }
.hold .fill{ position:absolute; inset:0; background:#c0392b33; transform:scaleX(0); transform-origin:left;
  transition: transform 200ms var(--ease-in); }                     /* drain fast */
.hold.holding .fill{ transform:scaleX(1); transition: transform var(--hold,1000ms) linear; }
```
```js
function holdToConfirm(btn, fn, ms = 1000){
  let t; btn.style.setProperty('--hold', ms + 'ms');
  const start = e => { e.preventDefault(); btn.classList.add('holding'); t = setTimeout(() => { btn.classList.remove('holding'); pulse(btn); fn(); }, ms); };
  const stop = () => { clearTimeout(t); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', start);
  ['pointerup','pointerleave','pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
  btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (confirm('Delete for good?')) fn(); } }); // keyboard/SR fallback
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
```

### Magnetic button (desktop only)
```js
if (matchMedia('(hover:hover) and (pointer:fine)').matches && !reduced){
  document.querySelectorAll('.magnet').forEach(b => {
    b.style.transition = 'transform var(--dur-micro) var(--ease-out)';
    addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect(), cx = r.left + r.width/2, cy = r.top + r.height/2;
      const dx = e.clientX - cx, dy = e.clientY - cy, near = Math.hypot(dx, dy) < Math.max(r.width, r.height)/2 + 40;
      b.style.transform = near ? `translate(${dx*.15|0}px,${dy*.15|0}px)` : ''; // ~6px max on a normal button
    });
  });
}
```

### Tap pill glide
```html
<div class="seg" role="tablist"><span class="pill-bg"></span>
  <button role="tab" aria-selected="true">Today</button><button role="tab" aria-selected="false">Week</button><button role="tab" aria-selected="false">All</button>
</div>
```
```css
.seg{ position:relative; display:flex; padding:3px; border-radius:12px; background:var(--surface-2); }
.seg button{ position:relative; z-index:1; flex:1; min-height:44px; background:none; }
.pill-bg{ position:absolute; top:3px; bottom:3px; left:0; width:100px; border-radius:9px; background:var(--surface);
  transform-origin:left; transition: transform 250ms var(--ease-out); }
```
```js
function glide(seg, tab){
  const pill = seg.querySelector('.pill-bg'), r = tab.getBoundingClientRect(), s = seg.getBoundingClientRect();
  pill.style.transform = `translateX(${r.left - s.left}px) scaleX(${r.width / 100})`;  // 100 = base width in CSS
  seg.querySelectorAll('[role=tab]').forEach(t => t.setAttribute('aria-selected', t === tab));
}
seg.addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) glide(seg, t); });
glide(seg, seg.querySelector('[aria-selected=true]'));  // place on load
```
scaleX stretches the pill's rounded corners a little when tabs differ a lot in width; if that shows, make the tabs equal width (`flex:1`, as above) so only translateX changes.

### Skeleton handoff
```html
<div class="slot"><div class="skel" style="height:72px"></div><div class="real"></div></div>
```
```css
.slot{ display:grid; } .slot > *{ grid-area:1/1; }                 /* stacked: no layout shift */
.slot .real{ opacity:0; transition: opacity 200ms var(--ease-out) 60ms; }
.slot .skel{ transition: opacity 150ms var(--ease-in); }
.slot.ready .skel{ opacity:0; } .slot.ready .real{ opacity:1; }
```
```js
async function fill(slot, load){ slot.querySelector('.real').innerHTML = await load(); slot.classList.add('ready'); }
```
Size the skeleton from the real content's known height so the handoff doesn't jump.

### Button to progress
```html
<button class="bp" data-state="idle"><span class="t">Save</span><span class="spin" aria-hidden="true"></span><span class="ok" aria-hidden="true">✓</span></button>
```
```css
.bp{ display:grid; place-items:center; min-height:48px; }
.bp > *{ grid-area:1/1; transition: opacity var(--dur-micro) var(--ease-out), transform var(--dur-micro) var(--ease-out), filter var(--dur-micro) var(--ease-out); }
.bp .spin, .bp .ok{ opacity:0; transform:scale(.6); filter:blur(4px); }
.bp[data-state=busy] .t, .bp[data-state=done] .t{ opacity:0; transform:scale(.6); filter:blur(4px); }
.bp[data-state=busy] .spin, .bp[data-state=done] .ok{ opacity:1; transform:none; filter:none; }
.spin{ width:18px; height:18px; border:2px solid currentColor; border-right-color:transparent; border-radius:50%; animation: rot .7s linear infinite; }
@keyframes rot{ to{ rotate:360deg; } }
@keyframes shake{ 25%{ transform:translateX(-3px) } 75%{ transform:translateX(3px) } }
.bp.err{ animation: shake 200ms 2; }
```
```js
async function run(btn, work){
  btn.style.width = btn.offsetWidth + 'px'; btn.dataset.state = 'busy'; btn.setAttribute('aria-busy', 'true');
  try { await work(); btn.dataset.state = 'done'; pulse(btn); await new Promise(r => setTimeout(r, 1000)); }
  catch { btn.classList.add('err'); btn.addEventListener('animationend', () => btn.classList.remove('err'), { once:true }); toast("Didn't save — try again"); }
  btn.dataset.state = 'idle'; btn.removeAttribute('aria-busy'); btn.style.width = '';
}
```

### Search expand
```html
<header class="hdr"><h1>Scores</h1><form class="srch" role="search"><button type="button" class="s-ic" aria-label="Search">🔍</button>
  <input type="search" enterkeyhint="search" placeholder="Search" aria-label="Search"></form></header>
```
```css
.hdr{ position:relative; display:flex; align-items:center; min-height:52px; }
.hdr h1{ transition: opacity var(--dur-micro) var(--ease-out); }
.srch{ position:absolute; inset:4px 0; display:flex; justify-content:flex-end; pointer-events:none; }
.srch .s-ic{ pointer-events:auto; width:44px; height:44px; }
.srch input{ position:absolute; inset:0; font-size:16px; border-radius:12px; padding:0 12px;
  transform:scaleX(.1); transform-origin:right; opacity:0;
  transition: transform var(--dur-move) var(--ease-out), opacity var(--dur-micro) var(--ease-out); }
.hdr.open h1, .hdr.open .s-ic{ opacity:0; }
.hdr.open .srch input{ transform:none; opacity:1; pointer-events:auto; }
```
```js
const hdr = document.querySelector('.hdr'), inp = hdr.querySelector('input');
hdr.querySelector('.s-ic').onclick = () => { hdr.classList.add('open'); inp.focus(); }; // focus in the tap handler so iOS opens the keyboard
inp.addEventListener('blur', () => { if (!inp.value) hdr.classList.remove('open'); });
```

### Velocity tilt
```js
// add to any pointer drag: tilt by horizontal speed, spring flat on release
function tiltDrag(el){
  let lastX, lastT, vx = 0, x0, dx = 0;
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', e => { x0 = lastX = e.clientX; lastT = e.timeStamp; el.style.transition = 'none'; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    const dt = Math.max(1, e.timeStamp - lastT);
    vx = vx * .7 + ((e.clientX - lastX) / dt) * .3;                  // smoothed px/ms
    lastX = e.clientX; lastT = e.timeStamp; dx = e.clientX - x0;
    const deg = reduced ? 0 : Math.max(-10, Math.min(10, vx * 6));
    el.style.transform = `translateX(${dx}px) rotate(${deg}deg)`;
  });
  el.addEventListener('pointerup', () => {
    el.style.transition = 'transform var(--dur-move) var(--ease-spring)';
    el.style.transform = ''; vx = 0;                                  // or fling off if |dx| > threshold
  });
}
```

### Liquid heart
```html
<button class="like" aria-pressed="false" aria-label="Like">
  <svg viewBox="0 0 24 24" width="28" height="28"><path class="o" d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3.3 5 6.6 5c2 0 3.4 1.1 4.4 2.6C12 6.1 13.4 5 15.4 5 18.7 5 21 8.3 19.5 11.8 17.5 16.4 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="2"/>
  <path class="f" d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3.3 5 6.6 5c2 0 3.4 1.1 4.4 2.6C12 6.1 13.4 5 15.4 5 18.7 5 21 8.3 19.5 11.8 17.5 16.4 12 21 12 21z" fill="#ff3b5c"/></svg>
</button>
```
```css
.like{ position:relative; width:44px; height:44px; display:grid; place-items:center; }
.like .f{ clip-path: inset(100% 0 0 0); transition: clip-path 180ms var(--ease-in); }      /* drain */
.like[aria-pressed=true] .f{ clip-path: inset(0 0 0 0); transition: clip-path 250ms var(--ease-out); } /* fill bottom-up */
.like .dot{ position:absolute; width:5px; height:5px; border-radius:50%; background:#ff3b5c; pointer-events:none;
  animation: burst 400ms var(--ease-out) forwards; }
@keyframes burst{ from{ transform:translate(0,0) scale(1); opacity:1 } to{ transform:translate(var(--dx),var(--dy)) scale(.3); opacity:0 } }
```
```js
like.onclick = () => {
  const on = like.getAttribute('aria-pressed') !== 'true';
  like.setAttribute('aria-pressed', on);
  if (!on) return;                                      // unlike: just drain
  pulse(like);
  if (reduced) return;
  for (let i = 0; i < 6; i++){
    const d = document.createElement('span'), a = i / 6 * Math.PI * 2;
    d.className = 'dot'; d.style.setProperty('--dx', Math.cos(a) * 22 + 'px'); d.style.setProperty('--dy', Math.sin(a) * 22 + 'px');
    like.append(d); d.addEventListener('animationend', () => d.remove());
  }
  // save in background; on failure set aria-pressed back to false (see #9)
};
```

### Reduced motion for these
```css
@media (prefers-reduced-motion: reduce){
  .tgl:active .knob{ transform:none; } .tgl[aria-checked="true"]:active .knob{ transform:translateX(20px); }
  .pill-bg{ transition: none; }
  .bp > *{ filter:none !important; transform:none !important; } .bp.err{ animation:none; outline:2px solid #c0392b; }
  .srch input{ transform:none; }                         /* fade only */
  .like .f{ transition: clip-path 1ms; }                 /* instant fill, color change still confirms */
}
```

## Clarity helpers

### Sticky action bar
```css
.action-bar{ position:sticky; bottom:0; display:flex; gap:12px; align-items:center;
  padding:12px 16px max(12px, env(safe-area-inset-bottom)); background:var(--surface);
  border-top:1px solid #0001; z-index:10; }
.action-bar .primary{ flex:1; min-height:48px; }
```
`position:sticky` keeps it in flow, so the last field is never hidden. For a fixed bar instead, add `padding-bottom` equal to the bar's height on the page.

### Forgiving search
```js
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const SYN = { bbq: 'barbecue', cle: 'guardians' };               // app-specific
function lev(a, b){                                                // edit distance, small strings only
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return d[a.length][b.length];
}
function search(items, q, key = x => x.name){
  const terms = norm(q).split(' ').filter(Boolean).map(t => SYN[t] || t);
  if (!terms.length) return items;
  return items.map(it => {
    const words = norm(key(it)).split(' ');
    let score = 0;
    for (const t of terms){
      const best = Math.min(...words.map(w => w.startsWith(t) ? 0 : lev(t, w.slice(0, t.length)) + 1));
      if (best > (t.length > 4 ? 3 : 2)) return null;              // ≤1–2 typos allowed
      score += best;
    }
    return { it, score };
  }).filter(Boolean).sort((a, b) => a.score - b.score).map(r => r.it);
}
// debounce: input.oninput = () => { clearTimeout(t); t = setTimeout(() => render(search(all, input.value)), 150); };
```
For lists over a few thousand items, use a library such as Fuse.js instead.

### Smart defaults
```js
const last = (k, fallback) => { try { return localStorage.getItem('def:' + k) ?? fallback; } catch { return fallback; } };
const remember = (k, v) => { try { localStorage.setItem('def:' + k, v); } catch {} };
dateInput.value = new Date().toISOString().slice(0, 10);         // today
fieldSel.value = last('field', 'Field 1');                       // last choice
fieldSel.onchange = () => remember('field', fieldSel.value);
```

### Recently viewed
```js
const RV_KEY = 'recent', RV_MAX = 10;
function addRecent(item){                                         // call when a detail opens
  try {
    const list = JSON.parse(localStorage.getItem(RV_KEY) || '[]').filter(x => x.id !== item.id);
    list.unshift({ id: item.id, name: item.name, img: item.img, t: Date.now() });
    localStorage.setItem(RV_KEY, JSON.stringify(list.slice(0, RV_MAX)));
  } catch {}
}
function getRecent(){ try { return JSON.parse(localStorage.getItem(RV_KEY) || '[]'); } catch { return []; } }
// render: const r = getRecent(); row.hidden = !r.length; row.innerHTML = r.map(cardHtml).join('');
```
Store only what's needed to draw the card; look up live price/status when it renders so stale data never shows.

## Arcs, anticipation and follow-through

```js
// fly an element (e.g. a clone of a product thumb) to a target in an arc, with a wind-up first
function flyTo(el, target, ms = 450){
  if (reduced) return Promise.resolve();
  const a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
  const dx = b.left + b.width/2 - (a.left + a.width/2), dy = b.top + b.height/2 - (a.top + a.height/2);
  // anticipation: small dip the opposite way
  const wind = el.animate([{ transform:'none' }, { transform:`translate(${-dx*.02}px,${-dy*.02}px) scale(.97)` }],
    { duration: 80, easing: 'ease-out', fill: 'forwards' });
  return wind.finished.then(() => {
    // arc: x linear, y ease-in (falls into the target); two animations composed
    el.animate([{ translate:'0 0' }, { translate:`${dx}px 0` }], { duration: ms, easing: 'linear', fill: 'forwards' });
    return el.animate([{ transform:'scale(.97)' }, { transform:`translateY(${dy}px) scale(.4)`, opacity:.6 }],
      { duration: ms, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).finished;
  }).then(() => { el.remove(); pulse(target); });                  // target confirms on arrival
}
```
```css
/* follow-through: children settle a beat after the card */
.card.in{ transform:none; transition: transform var(--dur-move) var(--ease-out); }
.card .badge{ transform:translateY(6px); opacity:0; }
.card.in .badge{ transform:none; opacity:1; transition: transform 220ms var(--ease-out) 60ms, opacity 220ms var(--ease-out) 60ms; }
```

## Haptics and sound

```js
const fx = {
  muted: localStorage.getItem('fx:mute') === '1',
  clips: {},
  load(name, src){ const a = new Audio(src); a.preload = 'auto'; a.volume = .5; this.clips[name] = a; },
  play(name){ if (this.muted) return; const a = this.clips[name]; if (!a) return;
    const c = a.cloneNode(); c.volume = a.volume; c.play().catch(() => {}); },
  buzz(ms = 12){ if (!this.muted && navigator.vibrate) navigator.vibrate(ms); } // Android only; iPhone ignores it
};
// on success: pulse(el); fx.play('ding'); fx.buzz();
```
iOS only allows audio after a user gesture, so the first sound must come from a tap handler.

## Empty, loading and error states

```js
function renderList(el, state){
  if (state.loading) { el.innerHTML = '<div class="skel" style="height:56px"></div>'.repeat(3); return; }
  if (state.error) { el.innerHTML = `<div class="state"><p>Couldn't load scores. Check your connection.</p><button class="pill" data-retry>Retry</button></div>`; return; }
  if (!state.items.length) { el.innerHTML = `<div class="state"><p>No scores yet today.</p><button class="pill" data-go="five">Play Five</button></div>`; return; }
  el.innerHTML = state.items.map(rowHtml).join('');
}
```
```css
.state{ display:grid; place-items:center; gap:10px; padding:32px 16px; text-align:center; color:var(--muted); }
```

## Forms and inputs

```html
<input id="code" inputmode="numeric" autocomplete="one-time-code" enterkeyhint="go" maxlength="4" aria-describedby="code-msg">
<input id="name" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done">
<input type="search" enterkeyhint="search">
<p id="code-msg" class="field-msg" aria-live="polite"></p>
```
```js
code.addEventListener('blur', () => {
  const ok = /^\d{4}$/.test(code.value);
  code.setAttribute('aria-invalid', !ok);
  document.getElementById('code-msg').textContent = ok ? '' : 'PIN is 4 numbers';
});
```
```css
.field-msg{ min-height:1.2em; font-size:14px; color:#c0392b; margin:4px 0 0; } /* reserve space so nothing jumps */
input[aria-invalid="true"]{ border-color:#c0392b; }
```

## Undo instead of confirm

```js
function removeWithUndo({ apply, revert, commit, label }){
  apply();                                   // update the UI now
  let undone = false;
  const t = setTimeout(() => { if (!undone) commit(); }, 5000);   // send to server after the window
  showToast(label, { action: 'Undo', ms: 5000, onAction(){ undone = true; clearTimeout(t); revert(); } });
}
// removeWithUndo({ label:'Removed from favorites', apply:()=>tile.remove(), revert:()=>grid.insertBefore(tile, next), commit:()=>saveFavs() })
```
The toast needs `pointer-events:auto` on its button and a 44px tap target, and should sit above the bottom safe area.

## Gestures

```js
// horizontal swipe on a card without breaking taps or vertical scroll
let sx, sy, axis = null;
card.style.touchAction = 'pan-y';
card.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; axis = null; });
card.addEventListener('pointermove', e => {
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (!axis && Math.hypot(dx, dy) > 8) axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  if (axis === 'x') card.style.transform = `translateX(${dx}px)`;
});
card.addEventListener('pointerup', e => {
  const dx = e.clientX - sx;
  card.style.transition = 'transform var(--dur-move) var(--ease-out)';
  if (axis === 'x' && Math.abs(dx) > 90) onSwipe(dx > 0 ? 'right' : 'left'); else card.style.transform = '';
});

// long-press with feedback while holding
function longPress(el, fn, ms = 450){
  let t, x, y;
  el.addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; el.classList.add('holding'); t = setTimeout(() => { el.classList.remove('holding'); fn(); }, ms); });
  const cancel = () => { clearTimeout(t); el.classList.remove('holding'); };
  el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 10) cancel(); });
  ['pointerup','pointercancel','pointerleave'].forEach(ev => el.addEventListener(ev, cancel));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
```
```css
.holding{ transform:scale(.95); transition:transform 450ms linear; }
```

## Game feel

```js
// screen shake (canvas): offset the draw by a decaying random amount
let shake = 0;
function hit(power = 6){ if (!reduced) shake = power; hitStop(60); }
function drawFrame(ctx){
  ctx.save();
  if (shake > .3){ ctx.translate((Math.random()-.5)*shake*2, (Math.random()-.5)*shake*2); shake *= .85; }
  drawWorld(ctx); ctx.restore();
}
// hit stop: skip updates (not draws) for a few ms
let frozenUntil = 0;
const hitStop = ms => frozenUntil = performance.now() + ms;
function loop(t){ if (t >= frozenUntil) update(); drawFrame(ctx); requestAnimationFrame(loop); }

// count-up score
function countUp(el, to, ms = 600){
  if (reduced) { el.textContent = to.toLocaleString(); return; }
  const from = +el.dataset.v || 0, t0 = performance.now();
  (function step(t){ const p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * e).toLocaleString();
    if (p < 1) requestAnimationFrame(step); else { el.dataset.v = to; pulse(el); } })(t0);
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
```

## Split-flap reveal

```html
<div class="flap" aria-label="TIGERS WIN"></div>
```
```css
.flap{ display:flex; gap:2px; font:700 1.6rem/1 ui-monospace, "SF Mono", monospace; }
.flap span{ display:inline-block; min-width:1ch; padding:.15em .1em; background:var(--surface-2);
  border-radius:4px; text-align:center; }
.flap span.tick{ animation: flip 80ms var(--ease-in); }
@keyframes flip{ 50%{ transform:scaleY(.2); opacity:.6; } }
```
```js
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function splitFlap(el, text, { tick = 40, gap = 40, flips = 5 } = {}){
  el.setAttribute('aria-label', text);
  el.innerHTML = '';
  const cells = [...text].map(ch => {
    const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true');
    s.textContent = ch === ' ' ? ' ' : ' '; el.append(s); return s;
  });
  if (reduced){ cells.forEach((s, i) => s.textContent = text[i] === ' ' ? ' ' : text[i]); return; }
  let done = 0;
  cells.forEach((s, i) => {
    const final = text[i];
    if (final === ' '){ s.textContent = ' '; if (++done === cells.length) pulse(el); return; }
    let n = flips;
    setTimeout(function step(){
      s.classList.remove('tick'); void s.offsetWidth; s.classList.add('tick');
      s.textContent = n-- > 0 ? CHARS[Math.random() * CHARS.length | 0] : final;
      if (n >= 0) setTimeout(step, tick); else if (++done === cells.length) pulse(el);
    }, i * gap);
  });
}
// keep total under ~600ms: i*gap + flips*tick for the last cell
```

## Before/after slider

```html
<div class="ba" style="--pos:50%">
  <img src="after.jpg" alt="After: kitchen with new cabinets">
  <img class="ba-before" src="before.jpg" alt="Before: original kitchen">
  <span class="ba-tag l">Before</span><span class="ba-tag r">After</span>
  <div class="ba-handle" aria-hidden="true"></div>
  <input class="ba-range" type="range" min="0" max="100" value="50" aria-label="Compare before and after">
</div>
```
```css
.ba{ position:relative; aspect-ratio:4/3; overflow:hidden; border-radius:12px; touch-action:pan-y; user-select:none; }
.ba img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; pointer-events:none; }
.ba-before{ clip-path: inset(0 calc(100% - var(--pos)) 0 0); }
.ba-handle{ position:absolute; top:0; bottom:0; left:var(--pos); width:2px; background:#fff; translate:-1px 0; }
.ba-handle::after{ content:""; position:absolute; top:50%; left:50%; width:44px; height:44px; translate:-50% -50%;
  border-radius:50%; background:#fff; box-shadow:0 2px 8px rgba(0,0,0,.3); }
.ba-tag{ position:absolute; top:10px; padding:2px 8px; border-radius:6px; background:rgba(0,0,0,.55); color:#fff; font-size:13px; }
.ba-tag.l{ left:10px; } .ba-tag.r{ right:10px; }
.ba-range{ position:absolute; inset:0; width:100%; height:100%; opacity:0; margin:0; cursor:ew-resize; }
.ba-range:focus-visible + .ba-handle, .ba:has(.ba-range:focus-visible) .ba-handle::after{ outline:3px solid #4c8dff; }
```
```js
// The invisible range input handles mouse, keyboard and screen readers.
// On touch, drive it ourselves so a vertical swipe still scrolls the page.
document.querySelectorAll('.ba').forEach(ba => {
  const range = ba.querySelector('.ba-range');
  const set = p => { p = Math.max(0, Math.min(100, p)); ba.style.setProperty('--pos', p + '%'); range.value = p; };
  range.addEventListener('input', () => set(+range.value));
  let x0, y0, dragging = false;
  const pct = e => (e.clientX - ba.getBoundingClientRect().left) / ba.clientWidth * 100;
  ba.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; x0 = e.clientX; y0 = e.clientY; dragging = null; });
  ba.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch' || dragging === false) return;
    if (dragging === null){                       // decide direction after ~8px
      const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0);
      if (dx < 8 && dy < 8) return;
      dragging = dx > dy; if (!dragging) return;
      ba.setPointerCapture(e.pointerId);
    }
    set(pct(e));
  });
  ba.addEventListener('pointerup', e => { if (e.pointerType === 'touch' && dragging === null) set(pct(e)); dragging = false; }); // tap = jump
});
```

## Dark mode feel

```css
:root{ --surface:#fff; --surface-2:#f4f4f5; --ink:#111; }
@media (prefers-color-scheme: dark){
  :root{ --surface:#121214; --surface-2:#1d1d21; --ink:#ececf0; }  /* near-black, not #000 */
  .card{ box-shadow:none; background:var(--surface-2); }              /* elevation = lighter surface */
  .backdrop.on{ background:rgba(0,0,0,.6); }                          /* dim harder on dark */
}
```

## Reduced motion

```css
@media (prefers-reduced-motion: reduce){
  :root{ --dur-move: 160ms; --dur-big: 160ms; }
  .pulse{ animation: none; outline: 2px solid currentColor; outline-offset: 2px; } /* still confirms */
  .stagger > *{ transform:none; transition-delay:0s !important; }
  .reveal, .circle{ clip-path:none !important; }
  .reveal:not(.in), .circle:not(.in){ opacity:0; }
  .reveal.in, .circle.in{ opacity:1; transition: opacity 160ms ease; }
  .swap .ic{ filter:none !important; transform:none !important; }
  .backdrop.on{ backdrop-filter:none; -webkit-backdrop-filter:none; }
  button:active, .tap:active{ transform:none; } /* keep the brightness change */
}
```
In JS, check `matchMedia('(prefers-reduced-motion: reduce)').matches` before Web Animations or View Transitions and skip straight to the end state.
