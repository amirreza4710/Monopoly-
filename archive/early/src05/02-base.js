// ==================== Hot-seat gate (v0.5.0) ====================
function humansAliveCount(){ return G.players.filter(p => !p.isBot && !p.bankrupt).length; }
function shouldShowGate(idx){
  const p = G.players[idx];
  return !!(G.hotseat && p && !p.isBot && !p.bankrupt && !G.over && humansAliveCount() >= 2);
}
function showHotseatGate(idx){
  const p = G.players[idx];
  if (!p){ render(); return; }
  G.paused = true;
  saveGame();
  const gate = document.getElementById('hotseatGate');
  gate.innerHTML = `<div class="gate-card" style="--pc:${p.color}">
    <div class="gate-token">${tokenSVG(p, true)}</div>
    <div class="gate-title">نوبت <span style="color:${p.color}">${esc(p.name)}</span> است</div>
    <div class="gate-sub">گوشی / صفحه را به ${esc(p.name)} برسانید 🤫</div>
    <button class="pbtn go gate-btn" onclick="confirmHotseat()">من ${esc(p.name)} هستم — شروع نوبت</button>
  </div>`;
  gate.classList.remove('hidden');
}
function confirmHotseat(){
  const gate = document.getElementById('hotseatGate');
  gate.classList.add('hidden');
  gate.innerHTML = '';
  G.paused = false;lastTick=performance.now();
  ensureAudio();
  render();
}

// ==================== Sound ====================
let soundOn = true;
try { soundOn = localStorage.getItem('mono_sound') !== '0'; } catch(e){}
let audioCtx = null;

function ensureAudio(){
  if (!audioCtx){
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch(e){ audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended'){ audioCtx.resume().catch(()=>{}); }
  return audioCtx;
}
function toggleSound(){
  if (typeof Settings !== 'undefined' && Settings.setSound) Settings.setSound(!soundOn);
  else { soundOn = !soundOn; try { localStorage.setItem('mono_sound', soundOn ? '1' : '0'); } catch(e){} }
  if (soundOn) ensureAudio();
  renderPanel();
}
function playDiceSound(){
  if (!soundOn) return;
  const ctx = ensureAudio(); if (!ctx) return;
  const now = ctx.currentTime + 0.02;
  const clicks = 6 + Math.floor(Math.random()*3);
  for (let i=0;i<clicks;i++){
    const t = now + i*0.055 + Math.random()*0.02;
    const dur = 0.03 + Math.random()*0.015;
    const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate*dur)), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let j=0;j<d.length;j++) d[j] = (Math.random()*2-1) * Math.pow(1 - j/d.length, 2);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 1200 + Math.random()*1800; bp.Q.value = 1.1;
    const g = ctx.createGain(); g.gain.value = 0.10 + Math.random()*0.07;
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start(t);
  }
  const t2 = now + clicks*0.055 + 0.02;
  const osc = ctx.createOscillator(); osc.type = 'triangle';
  osc.frequency.setValueAtTime(180, t2);
  osc.frequency.exponentialRampToValueAtTime(90, t2 + 0.08);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.14, t2);
  g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.1);
  osc.connect(g2); g2.connect(ctx.destination);
  osc.start(t2); osc.stop(t2 + 0.12);
}
function playCoinSound(){
  if (!soundOn) return;
  const ctx = ensureAudio(); if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  [880, 1320].forEach((f,i)=>{
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = f;
    const g = ctx.createGain();
    const tt = t + i*0.07;
    g.gain.setValueAtTime(0.0001, tt);
    g.gain.exponentialRampToValueAtTime(0.12, tt + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.12);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(tt); osc.stop(tt + 0.14);
  });
}

// ---- Sound engine helpers (v0.5.0) ----
function tone(freq, dur, opts){
  if (!soundOn) return;
  const ctx = ensureAudio(); if (!ctx) return;
  const o = opts || {};
  const t = ctx.currentTime + 0.01 + (o.delay || 0);
  const osc = ctx.createOscillator();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(Math.max(30, freq), t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.slide), t + dur);
  const g = ctx.createGain();
  const vol = o.vol || 0.12;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noiseBurst(dur, opts){
  if (!soundOn) return;
  const ctx = ensureAudio(); if (!ctx) return;
  const o = opts || {};
  const t = ctx.currentTime + 0.01 + (o.delay || 0);
  const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate*dur)), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let j=0;j<d.length;j++) d[j] = (Math.random()*2-1) * Math.pow(1 - j/d.length, 2);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
  bp.frequency.value = o.freq || 1000; bp.Q.value = o.q || 1;
  const g = ctx.createGain(); g.gain.value = o.vol || 0.12;
  src.connect(bp); bp.connect(g); g.connect(ctx.destination);
  src.start(t);
}
function playBuySound(){ tone(880,.1); tone(1320,.12,{delay:.07}); tone(1760,.16,{delay:.14,vol:.1}); }
function playBuildSound(){
  noiseBurst(.05,{freq:900,vol:.16,q:2}); tone(220,.07,{type:'square',vol:.08});
  noiseBurst(.05,{freq:800,vol:.16,q:2,delay:.15}); tone(196,.09,{type:'square',vol:.08,delay:.15});
}
function playRentSound(){ tone(660,.09); tone(494,.13,{delay:.08}); }
function playTaxSound(){ tone(392,.1,{type:'triangle'}); tone(330,.15,{type:'triangle',delay:.09}); }
function playJailSound(){ tone(140,.28,{type:'sawtooth',vol:.1,slide:70}); noiseBurst(.08,{freq:2500,vol:.1,delay:.22,q:3}); }
function playCardSound(){ noiseBurst(.16,{freq:2000,vol:.07,q:.7}); tone(520,.12,{delay:.05,vol:.06,slide:900}); }
function playBankruptSound(){
  tone(330,.18,{type:'triangle'}); tone(262,.2,{type:'triangle',delay:.16});
  tone(196,.3,{type:'triangle',delay:.32}); tone(131,.45,{type:'triangle',delay:.48});
}
function playWinSound(){ [523,659,784,1047,1319].forEach((f,i)=>tone(f,.22,{type:'triangle',delay:i*.11,vol:.12})); }
function playStartSound(){ tone(523,.1); tone(784,.15,{delay:.09}); }
function playTradeSound(){ tone(784,.09); tone(988,.1,{delay:.07}); tone(784,.12,{delay:.15,vol:.09}); }
function playRejectSound(){ tone(196,.16,{type:'square',vol:.07}); }
function playAuctionSound(){ noiseBurst(.06,{freq:700,vol:.18,q:2}); tone(160,.1,{type:'square',vol:.1}); }

// ==================== RNG ====================
let rngGame = null, rngBot = null;

function mulberry32(a){
  function next(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  next.state=()=>a|0;return next;
}
function genSeed(){ const s = (Math.floor(Math.random() * 0xFFFFFFFF) >>> 0); return s || 1; }
function setSeed(seed){
  G.seed = seed >>> 0;
  rngGame = mulberry32(G.seed);
  rngBot = mulberry32((G.seed ^ 0x9e3779b9) >>> 0);
}
function readSeed(){
  const el = document.getElementById('seedInput');
  const raw = el ? el.value.trim() : '';
  if (raw){
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0) return (Math.floor(n) >>> 0);
    const h = parseInt(raw, 16);
    if (Number.isFinite(h)) return (h >>> 0);
  }
  return genSeed();
}
function shuffleWith(arr, rng){
  for (let i=arr.length-1;i>0;i--){
    const j = Math.floor(rng()*(i+1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}

// ==================== Utilities ====================
function fmt(n){ return n.toLocaleString('fa-IR'); }
function esc(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function parseHex(h){
  const n = parseInt(h.slice(1),16);
  return { r:(n>>16)&255, g:(n>>8)&255, b:n&255 };
}
function shade(hex, amt){
  const c = parseHex(hex);
  const cl = v => Math.max(0,Math.min(255,v));
  return '#' + ((1<<24) + (cl(c.r+amt)<<16) + (cl(c.g+amt)<<8) + cl(c.b+amt)).toString(16).slice(1);
}
function blend(h1, h2, t){
  const a = parseHex(h1), b = parseHex(h2);
  const r = Math.round(a.r*t + b.r*(1-t));
  const g = Math.round(a.g*t + b.g*(1-t));
  const bl = Math.round(a.b*t + b.b*(1-t));
  return `rgb(${r},${g},${bl})`;
}
let newestFirst=true;
function log(msg){
  G.log.push(msg);
  if(G.log.length>120) G.log.shift();
  const list=document.getElementById('newsList');
  if(list){
    const follow=atLatest(list);
    const previousTop=list.scrollTop;
    list.querySelector('.latest')?.classList.remove('latest');
    const item=document.createElement('div');
    item.textContent=msg;item.className='latest';
    if(newestFirst)list.prepend(item);else list.append(item);
    let delta=newestFirst?item.offsetHeight:0;
    if(list.childElementCount>120){
      const oldest=newestFirst?list.lastElementChild:list.firstElementChild;
      if(!newestFirst)delta-=oldest.offsetHeight;
      oldest.remove();
    }
    list.scrollTop=follow?(newestFirst?0:list.scrollHeight):previousTop+delta;
    newsScroll();
  }
  document.querySelectorAll('.hub-log').forEach(el=>el.textContent=msg);
}
function atLatest(list){
  return newestFirst?list.scrollTop<3:list.scrollHeight-list.clientHeight-list.scrollTop<3;
}
function refreshNews(){
  const list=document.getElementById('newsList');
  if(!list)return;
  const items=G.log.map((msg,i)=>`<div class="${i===G.log.length-1?'latest':''}">${esc(msg)}</div>`);
  list.innerHTML=(newestFirst?items.reverse():items).join('');
  list.scrollTop=newestFirst?0:list.scrollHeight;
  newsScroll();
}
function newsScroll(){
  const list=document.getElementById('newsList');
  if(!list)return;
  const away=!atLatest(list);
  document.getElementById('newsJump').hidden=!away;
}
function changeNewsOrder(btn){
  newestFirst=!newestFirst;
  btn.textContent=newestFirst?'جدیدترین بالا':'جدیدترین پایین';
  refreshNews();
}
function newsHTML(){
  return `<section class="news"><div class="news-head"><b>اعلان‌ها</b>
    <button hidden id="newsJump" onclick="refreshNews()">آخرین خبر</button>
    <button onclick="changeNewsOrder(this)" title="تغییر ترتیب اعلان‌ها">${newestFirst?'جدیدترین بالا':'جدیدترین پایین'}</button>
    </div><div class="log" id="newsList" tabindex="0" onscroll="newsScroll()" aria-label="رویدادهای بازی"></div></section>`;
}
function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }
function propColor(c){
  if (c.t === 'prop') return GROUPS[c.group].color;
  if (c.t === 'rr') return '#8a8aa8';
  if (c.t === 'utility') return '#4aa8d8';
  return '#55557a';
}
function cssVar(name, fallback){
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  } catch(e){ return fallback; }
}

// ==================== SVG defs & tokens ====================
function ensureDefs(){
  const colors = new Set(PALETTE);
  playerConfig.forEach(p => colors.add(p.color));
  G.players.forEach(p => colors.add(p.color));
  let html = `<defs>
    <linearGradient id="dieGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset=".55" stop-color="#f2f2f7"/>
      <stop offset="1" stop-color="#cfcfd8"/>
    </linearGradient>`;
  colors.forEach(c => {
    if (!c || c.length !== 7) return;
    const id = 'tg-c-' + c.slice(1);
    html += `<linearGradient id="${id}" x1="0" y1="0" x2=".8" y2="1">
      <stop offset="0" stop-color="${shade(c,75)}"/>
      <stop offset=".45" stop-color="${c}"/>
      <stop offset="1" stop-color="${shade(c,-60)}"/>
    </linearGradient>`;
  });
  html += `</defs>`;
  document.getElementById('defs').innerHTML = html;
}

function tokenShapeSVG(shape, g){
  switch(shape){
    case 'hat':
      return `
        <ellipse cx="20" cy="43" rx="15" ry="4.2" fill="${g}" stroke="#fff" stroke-width="1.4"/>
        <path d="M12 43 L12 17 Q12 12 17 12 L23 12 Q28 12 28 17 L28 43 Z" fill="${g}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M12 35.5 L28 35.5" stroke="rgba(255,255,255,.55)" stroke-width="1.8"/>`;
    case 'ship':
      return `
        <path d="M6.5 40 L33.5 40 Q36 45 31 47.5 L9 47.5 Q4 45 6.5 40 Z" fill="${g}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M20 40 L20 11" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M20 13 L32 36.5 L20 36.5 Z" fill="${g}" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M20 19 L11 36.5 L20 36.5 Z" fill="${g}" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" opacity=".9"/>`;
    case 'dog':
      return `
        <rect x="9" y="27" width="21" height="14" rx="6" fill="${g}" stroke="#fff" stroke-width="1.4"/>
        <circle cx="30" cy="21.5" r="7" fill="${g}" stroke="#fff" stroke-width="1.4"/>
        <path d="M24.5 16.5 L26.5 8.5 L31 15.5 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M9.5 31 Q4 31 5.5 37.5" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round"/>
        <rect x="12" y="39" width="4.2" height="8" rx="2" fill="${g}" stroke="#fff" stroke-width="1.2"/>
        <rect x="23" y="39" width="4.2" height="8" rx="2" fill="${g}" stroke="#fff" stroke-width="1.2"/>
        <circle cx="33" cy="20" r="1.2" fill="#1a1a2e"/>`;
    case 'cat':
      return `
        <rect x="10" y="28" width="20" height="14" rx="6" fill="${g}" stroke="#fff" stroke-width="1.4"/>
        <circle cx="29.5" cy="22" r="7" fill="${g}" stroke="#fff" stroke-width="1.4"/>
        <path d="M23.5 18.5 L24.5 10 L28.5 16.5 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M27.5 16.5 L31.5 10.5 L33.5 18.5 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M10.5 32 Q4.5 30 6.5 38" stroke="#fff" stroke-width="1.7" fill="none" stroke-linecap="round"/>
        <rect x="13" y="40" width="4" height="7.5" rx="2" fill="${g}" stroke="#fff" stroke-width="1.2"/>
        <rect x="23" y="40" width="4" height="7.5" rx="2" fill="${g}" stroke="#fff" stroke-width="1.2"/>
        <circle cx="32.5" cy="20.5" r="1.1" fill="#1a1a2e"/>`;
    case 'shoe':
      return `
        <path d="M13 45 L13 17 Q13 13 17 13 L21 13 Q25 13 25 17 L25 31 L32 34 Q36 35.5 36 40.5 L36 45 Z" fill="${g}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M13 42.5 L36 42.5" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/>
        <path d="M16 20 L16 33" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;
    case 'plane':
      return `
        <ellipse cx="20" cy="25" rx="5.2" ry="15" fill="${g}" stroke="#fff" stroke-width="1.4"/>
        <path d="M20 23 L5 33 L5 36.5 L20 31 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M20 23 L35 33 L35 36.5 L20 31 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M20 38 L12 45 L12 47.5 L20 44 Z" fill="${g}" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M20 38 L28 45 L28 47.5 L20 44 Z" fill="${g}" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/>
        <circle cx="20" cy="17.5" r="2.4" fill="rgba(255,255,255,.6)"/>`;
    case 'rocket':
      return `
        <path d="M20 5.5 Q28 15 28 29 L28 37 L12 37 L12 29 Q12 15 20 5.5 Z" fill="${g}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M12 37 L5.5 45.5 L12 43.5 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M28 37 L34.5 45.5 L28 43.5 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M14.5 37 L14.5 44 L25.5 44 L25.5 37 Z" fill="${g}" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="20" cy="20.5" r="4" fill="rgba(255,255,255,.55)" stroke="#fff" stroke-width="1"/>
        <path d="M20 44 Q17 49.5 20 53 Q23 49.5 20 44 Z" fill="#f39c12"/>`;
    case 'car':
    default:
      return `
        <path d="M8 39 Q8 34 13 33 L16.5 25.5 Q18 22.5 21 22.5 L25 22.5 Q28 22.5 29.5 25.5 L32 33 Q35 34 35 39 L35 44 Q35 46 33 46 L10 46 Q8 46 8 44 Z" fill="${g}" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M19 25.5 L24 25.5 L27 33 L18 33 Z" fill="rgba(255,255,255,.4)"/>
        <circle cx="14" cy="46" r="3.2" fill="#1a1a2e" stroke="#fff" stroke-width="1.2"/>
        <circle cx="29" cy="46" r="3.2" fill="#1a1a2e" stroke="#fff" stroke-width="1.2"/>
        <path d="M11 39.5 L32 39.5" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;
  }
}

function tokenSVG(p, active){
  const color = (p && p.color) ? p.color : '#888888';
  const gid = 'tg-c-' + color.slice(1);
  const g = `url(#${gid})`;
  const shape = (p && p.shape) || 'car';
  return `<svg class="token${active ? ' active-token' : ''}" viewBox="0 0 40 56" aria-hidden="true">
    <ellipse cx="20" cy="52.5" rx="14" ry="3.6" fill="rgba(0,0,0,.5)"/>
    ${tokenShapeSVG(shape, g)}
  </svg>`;
}

function dieSVG(n){
  if (!n){
    return `<svg viewBox="0 0 60 60" aria-hidden="true">
      <rect x="3" y="3" width="54" height="54" rx="12" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.25)" stroke-width="2" stroke-dasharray="7 6"/>
      <text x="30" y="41" text-anchor="middle" font-size="28" fill="rgba(255,255,255,.4)" font-family="Vazirmatn,Tahoma,Arial">?</text>
    </svg>`;
  }
  const dots = {
    1:[[30,30]], 2:[[18,18],[42,42]], 3:[[18,18],[30,30],[42,42]],
    4:[[18,18],[42,18],[18,42],[42,42]],
    5:[[18,18],[42,18],[30,30],[18,42],[42,42]],
    6:[[18,16],[42,16],[18,30],[42,30],[18,44],[42,44]],
  }[n] || [];
  return `<svg viewBox="0 0 60 60" aria-hidden="true">
    <rect x="3" y="3" width="54" height="54" rx="12" fill="url(#dieGrad)" stroke="#a9a9c4" stroke-width="2"/>
    <rect x="7.5" y="7.5" width="45" height="45" rx="8" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1"/>
    ${dots.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="5.4" fill="#20203a"/>`).join('')}
  </svg>`;
}

// ==================== Dice ====================
function refillBag(p){
  const bag = [];
  for (let a=1;a<=6;a++) for (let b=1;b<=6;b++) bag.push([a,b]);
  shuffleWith(bag, rngGame);
  p.diceBag = bag;
}
function rollDiceFor(p){
  let d1, d2;
  if (G.fairDice){
    if (!p.diceBag || !p.diceBag.length) refillBag(p);
    const pair = p.diceBag.pop();
    d1 = pair[0]; d2 = pair[1];
  } else {
    d1 = Math.floor(rngGame()*6) + 1;
    d2 = Math.floor(rngGame()*6) + 1;
  }
  p.stats.rolls++;
  p.stats.sum += d1 + d2;
  if (d1 === d2) p.stats.doubles++;
  return [d1, d2];
}

