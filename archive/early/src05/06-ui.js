// ==================== Setup UI ====================
function renderPlayerRows(){
  ensureDefs();
  const container = document.getElementById('playerRows');
  container.innerHTML = playerConfig.map((p,i) => {
    const swatches = PALETTE.map(c => {
      const isSel = c === p.color;
      const isTaken = playerConfig.some((q,j) => j !== i && q.color === c);
      const cls = 'color-swatch' + (isSel ? ' selected' : '') + (isTaken && !isSel ? ' taken' : '');
      return `<div class="${cls}" style="background:${c}" onclick="setColor(${i},'${c}')"></div>`;
    }).join('');
    const removeBtn = p.isBot || humanCount() > 1
      ? `<button class="remove-btn" onclick="removePlayer(${i})" title="حذف">✕</button>` : '';
    return `
      <div class="player-row">
        <input type="text" value="${esc(p.name)}" oninput="setName(${i}, this.value)" placeholder="نام بازیکن" maxlength="20">
        <button class="bot-toggle${p.isBot ? ' on' : ''}" onclick="toggleBot(${i})">${p.isBot ? '🤖 ربات' : '🧑 انسان'}</button>
        <button class="shape-btn" onclick="cycleShape(${i})" title="مهره: ${SHAPE_NAMES[p.shape] || ''}">${tokenSVG(p, false)}</button>
        <div class="color-picker">${swatches}</div>
        ${removeBtn}${playerTools(p,i)}
      </div>`;
  }).join('');
  const count = document.getElementById('playerCount');
  const humans = humanCount(), bots = playerConfig.length - humans;
  document.getElementById('humanCounts').innerHTML = PALETTE.map((_,i) =>
    `<button aria-pressed="${i+1===humans}" onclick="chooseHumans(${i+1})">${fmt(i+1)}</button>`).join('');
  document.getElementById('botCount').textContent = fmt(bots)+' ربات';
  document.getElementById('minusBot').disabled = !bots;
  for (const id of ['addBot','addHuman']) document.getElementById(id).disabled = playerConfig.length >= PALETTE.length;
  count.textContent = fmt(humans)+' انسان + '+fmt(bots)+' ربات · مجموع '+fmt(playerConfig.length)+' از ۸ نفر';
  document.getElementById('setupError').textContent = '';
  if(playerConfig.length===1) showError('برای بازی تک‌نفره یک ربات اضافه کنید.');
}
function humanCount(){return playerConfig.filter(p=>!p.isBot).length}
function removeBot(){
  const i=playerConfig.findLastIndex(p=>p.isBot);
  if(i>=0) removePlayer(i);
}
function chooseHumans(n){
  while(humanCount()>n) playerConfig.splice(playerConfig.findLastIndex(p=>!p.isBot),1);
  while(humanCount()<n){
    if(playerConfig.length===PALETTE.length) playerConfig[playerConfig.findIndex(p=>p.isBot)].isBot=false;
    else addPlayerRow(false,false);
  }
  renderPlayerRows();
}
function setName(i,v){ playerConfig[i].name = v; }
function setColor(i,c){
  if (playerConfig.some((q,j) => j !== i && q.color === c)) return;
  playerConfig[i].color = c;
  renderPlayerRows();
}
function cycleShape(i){
  const used = new Set(playerConfig.filter((_,j) => j !== i).map(p => p.shape));
  const cur = SHAPES.indexOf(playerConfig[i].shape);
  for (let k=1;k<=SHAPES.length;k++){
    const s = SHAPES[(cur + k) % SHAPES.length];
    if (!used.has(s)){ playerConfig[i].shape = s; break; }
  }
  renderPlayerRows();
}
function toggleBot(i){
  if(!playerConfig[i].isBot && humanCount()===1) return showError('حداقل یک بازیکن انسانی لازم است.');
  playerConfig[i].isBot = !playerConfig[i].isBot; renderPlayerRows(); }
function addPlayerRow(isBot=true, refresh=true){
  if (playerConfig.length >= PALETTE.length){ showError('حداکثر ۸ بازیکن'); return; }
  const usedColors = playerConfig.map(p => p.color);
  const availColor = PALETTE.find(c => !usedColors.includes(c));
  if (!availColor) return;
  const usedShapes = playerConfig.map(p => p.shape);
  const availShape = SHAPES.find(s => !usedShapes.includes(s)) || SHAPES[0];
  const used = new Set(playerConfig.map(p=>p.name.trim()));
  const name = DEFAULT_NAMES.find(n=>!used.has(n));
  playerConfig.push({ name, color:availColor, shape:availShape, isBot });
  if(refresh) renderPlayerRows();
}
function removePlayer(i){
  if(!playerConfig[i].isBot && humanCount()===1) return;
  playerConfig.splice(i,1);
  renderPlayerRows();
}
function usePreset(type){
  if (type === 'solo'){
    playerConfig = [
      { name:'شما', color:'#e74c3c', shape:'car', isBot:false },
      { name:'پریسا', color:'#3498db', shape:'hat', isBot:true },
      { name:'کاوه', color:'#2ecc71', shape:'ship', isBot:true },
    ];
  } else if (type === 'solo4'){
    playerConfig = [
      { name:'شما', color:'#e74c3c', shape:'car', isBot:false },
      { name:'پریسا', color:'#3498db', shape:'hat', isBot:true },
      { name:'کاوه', color:'#2ecc71', shape:'ship', isBot:true },
      { name:'نیلوفر', color:'#f39c12', shape:'dog', isBot:true },
    ];
  } else if (type === 'all-humans'){
    playerConfig = [
      { name:'آرش', color:'#e74c3c', shape:'car', isBot:false },
      { name:'پریسا', color:'#3498db', shape:'hat', isBot:false },
    ];
  }
  renderPlayerRows();
}
function showError(msg){
  const el = document.getElementById('setupError');
  el.textContent = msg;
  setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 2500);
}
function startGame(){
  if(playerConfig.length<2) return showError('یک ربات یا یک بازیکن دیگر اضافه کنید.');
  for (let i=0;i<playerConfig.length;i++){
    if (!playerConfig[i].name.trim()){ showError('نام بازیکن خالی است'); return; }
  }
  const names = playerConfig.map(p => p.name.trim());
  if (new Set(names).size !== names.length){ showError('نام‌ها باید یکتا باشند'); return; }
  ensureAudio();
  const profiles=playerConfig.filter(p=>!p.isBot&&p.profile).map(p=>p.profile);
  if(new Set(profiles).size!==profiles.length)return showError('هر پروفایل فقط یک بار قابل انتخاب است.');
  document.getElementById('setup').classList.add('hidden');
  initGame(playerConfig.map(p => ({
    ...p,name:p.name.trim()
  })));
}

// ==================== Cell / Center rendering ====================
function cellHTML(cell, pos){
  const tokens = G.players.filter(p => p.pos === pos && !p.bankrupt);
  const n = tokens.length;
  const owner = cell.owner !== undefined ? G.players[cell.owner] : null;
  const { r, c } = cellRC(pos);

  let cls = 'cell';
  let inner = '';
  let style = `grid-row:${r+1};grid-column:${c+1};`;

  if (cell.t === 'prop'){
    cls += ' prop';
    if (cell.mortgaged) cls += ' mortgaged';
    inner += `<div class="strip" style="background:${GROUPS[cell.group].color}"></div>`;
    if (cell.houses > 0){
      const hs = cell.houses === 5
        ? '<span class="h h-hotel"></span>'
        : Array(cell.houses).fill('<span class="h"></span>').join('');
      inner += `<div class="houses">${hs}</div>`;
    }
    inner += `<div class="cell-body">
      <div class="name">${esc(cell.name)}</div>
      <div class="price">${fmt(cell.price)}</div>
    </div>`;
  } else {
    const icons = { go:'🏁', jail:'🔒', parking:'🌳', gotojail:'🚔', chance:'❓', cc:'🎁', tax:'💰', rr:'🚂', utility:'💡' };
    inner += `<div class="cell-body">
      <div class="icon">${icons[cell.t] || ''}</div>
      <div class="name">${esc(cell.name.replace("ایستگاه راه‌آهن تهران","راه‌آهن تهران").replace("فرودگاه امام خمینی","فرودگاه امام"))}</div>`;
    if (cell.price !== undefined) inner += `<div class="price">${fmt(cell.price)}</div>`;
    if (cell.amount !== undefined) inner += `<div class="price">${fmt(cell.amount)}</div>`;
    inner += `</div>`;
  }

  if (owner){
    cls += ' owned';
    const base = cssVar('--cell-bg', '#2b2b44');
    if (cell.mortgaged){
      style += ` background:linear-gradient(180deg,${base} 0%,${base} 58%,rgba(100,100,120,.5) 100%);`;
      style += ` box-shadow:inset 0 -3px 0 0 #6a6a80;`;
    } else {
      style += ` background:linear-gradient(180deg,${base} 0%,${base} 58%,${blend(owner.color,base,0.34)} 100%);`;
      style += ` box-shadow:inset 0 -3px 0 0 ${owner.color};`;
    }
    inner += `<div class="owner-dot" style="background:${owner.color}"></div>`;
  }

  if (n){
    cls += ' has-tokens';
    const k = n <= 4 ? 0.25 : n <= 6 ? 0.22 : 0.18;
    const tokensHTML = tokens.map(p => tokenSVG(p, p.id === G.current && !G.over)).join('');
    inner += `<div class="shelf" style="--ts:calc(var(--cell) * ${k})">${tokensHTML}</div>`;
  }

  return `<div class="${cls}" title="${esc(cell.name)}" style="${style}" onclick="onCellClick(${pos})">${inner}</div>`;
}

function statusText(p){
  if (G.over) return 'پایان بازی';
  if (G.auction) return '🔨 مزایده در جریان…';
  if (p.bankrupt) return 'ورشکسته';
  if (G.animating) return '⏳ در حال حرکت…';
  if (p.jail) return '🔒 در زندان';
  if (G.pending) return p.isBot ? 'در حال تصمیم…' : 'خرید ملک؟';
  if (p.isBot) return 'در حال بازی…';
  return G.phase === 'idle' ? 'تاس بریز' : 'پایان نوبت';
}

function actionsHTML(btnCls){
  if (G.over) return `<button class="${btnCls} go" onclick="newGame()">🔄 بازی جدید</button>`;
  if (G.auction) return `<div class="thinking">🔨 مزایده در جریان…</div>`;
  const p = G.players[G.current];
  if (!p) return '';
  if (p.bankrupt) return '';
  if (G.animating) return `<div class="thinking">⏳ در حال حرکت…</div>`;
  if (p.isBot) return `<div class="thinking">🤖 ${esc(p.name)} در حال بازی…</div>`;

  let html = '';
  if (G.pending && G.pending.type === 'buy'){
    const c = BOARD[G.pending.pos];
    html += `<button class="${btnCls} buy" onclick="resolveBuy(false)">خرید ${esc(c.name)} — ${fmt(c.price)}</button>
             <button class="${btnCls} sec" onclick="resolveBuy(true)">رد کردن</button>`;
    return html;
  }
  if (p.jail && G.phase === 'idle'){
    if (p.jailFreeCards.length){
      html += `<button class="${btnCls} buy" onclick="useJailFreeCard()">🎟️ استفاده از کارت آزادی</button>`;
    }
    if (p.money >= G.rules.fee){
      html += `<button class="${btnCls} sec" onclick="payToLeaveJail()">پرداخت ${fmt(G.rules.fee)} و خروج</button>`;
    }
  }
  if (G.phase === 'idle') html += `<button class="${btnCls} go" onclick="doRoll()">🎲 پرتاب تاس</button>`;
  else if (G.phase === 'rolled') html += `<button class="${btnCls} sec" onclick="endTurn()">پایان نوبت</button>`;
  if (canTradeNow()) html += `<button class="${btnCls} sec" onclick="openTrade()">🤝 ترید</button>`;
  return html;
}

function hubHTML(){
  const p = G.players[G.current] || G.players.find(x => !x.bankrupt);
  if (!p) return '';
  const dice = G.dice
    ? `<div class="hub-dice">${G.dice.map(cube5).join("")}</div>`
    : `<div class="hub-dice"><div class="hub-die empty">${dieSVG(0)}</div><div class="hub-die empty">${dieSVG(0)}</div></div>`;

  const chips = G.players.map(q => `
    <div class="pchip${q.id === G.current ? ' active' : ''}${q.bankrupt ? ' dead' : ''}" style="--pc:${q.color}">
      ${tokenSVG(q, false)}
      <span style="color:${q.color}">${esc(q.name)}${q.isBot ? ' 🤖' : ''}${q.jailFreeCards.length ? ' 🎟️' : ''}</span>
      <span class="pmoney">${fmt(q.money)}</span>
    </div>`).join('');

  const lastLog = G.log[G.log.length-1] || '';

  return `
    <div class="hub">
      <div class="hub-logo">مونوپولی ایرانی<small>ارقام به هزار تومان${G.fastEnd ? ' · سناریو سریع' : ''}${G.auctionEnabled ? '' : ' · مزایده خاموش'}</small></div>
      <div class="hub-turn" style="--pc:${p.color}">
        ${tokenSVG(p, true)}
        <div class="hub-tinfo">
          <div class="hub-name">${esc(p.name)}${p.isBot ? ' 🤖' : ''}</div>
          <div class="hub-money">${fmt(p.money)} هزار تومان</div>
        </div>
        <div class="hub-status">${statusText(p)}</div>
      </div>
      ${dice}
      <div class="hub-actions">${actionsHTML('hbtn')}</div>
      <div class="hub-players">${chips}</div>
      <div class="hub-log">${esc(lastLog)}</div>
    </div>`;
}

function endHTML(){return podium()}
function cardHTML(card){
  const cell = BOARD[card.pos];
  const owner = cell.owner !== undefined ? G.players[cell.owner] : null;
  const p = G.players[G.current];
  const isProp = cell.t === 'prop';
  const color = propColor(cell);

  let rows = '';
  if (isProp){
    const labels = ['اجاره پایه','۱ خانه','۲ خانه','۳ خانه','۴ خانه','هتل'];
    const mult = G.rentMult;
    rows = cell.rent.map((r,i) =>
      `<tr class="${cell.houses === i ? 'cur' : ''}"><td>${labels[i]}</td><td>${fmt(Math.round(r*mult))}</td></tr>`
    ).join('');
    rows += `<tr><td>هزینه خانه</td><td>${fmt(GROUPS[cell.group].houseCost)}</td></tr>`;
  } else if (cell.t === 'rr'){
    rows = [25,50,100,200].map((r,i) =>
      `<tr><td>${fmt(i+1)} ایستگاه</td><td>${fmt(Math.round(r*G.rentMult))}</td></tr>`
    ).join('');
  } else if (cell.t === 'utility'){
    rows = `<tr><td>۱ شرکت</td><td>${fmt(4*G.rentMult)}× تاس</td></tr><tr><td>۲ شرکت</td><td>${fmt(10*G.rentMult)}× تاس</td></tr>`;
  }

  let actions = '';
  const isBuy = card.mode === 'buy' && G.pending;
  const isBot = p && p.isBot;

  if (isBuy && isBot){
    actions = `<div class="thinking" style="font-size:max(10px,.65em)">🤖 ${esc(p.name)} در حال تصمیم…</div>`;
  } else if (isBuy){
    actions = `<button class="hbtn buy" onclick="resolveBuy(false)">خرید — ${fmt(cell.price)}</button>
               <button class="hbtn sec" onclick="resolveBuy(true)">رد کردن</button>`;
  } else {
    actions = `<button class="hbtn sec" onclick="closeCard()">بستن</button>`;
    if (p && !p.isBot && !p.bankrupt && owner && owner.id === p.id && !G.animating && !G.auction && !G.over){
      if (isProp && canBuildOn(p, cell)){
        actions += `<button class="hbtn buy" onclick="buildHouse(${card.pos})">ساخت — ${fmt(GROUPS[cell.group].houseCost)}</button>`;
      }
      if (!cell.mortgaged && (cell.t !== 'prop' || cell.houses === 0)){
        actions += `<button class="hbtn sec" onclick="mortgageProp(${card.pos})">رهن — ${fmt(Math.floor(cell.price/2))}</button>`;
      }
      if (cell.mortgaged && p.money >= redeemCost(cell)){
        actions += `<button class="hbtn sec" onclick="unmortgageProp(${card.pos})">خروج از رهن — ${fmt(redeemCost(cell))}</button>`;
      }
    }
  }

  const showClose = !isBuy;

  return `<div class="pcard" style="--pc:${color}">
    <div class="pcard-strip"></div>
    <div class="pcard-head">
      <div class="pcard-title">${esc(cell.name)}</div>
      ${showClose ? `<button class="pcard-x" onclick="closeCard()">✕</button>` : ''}
    </div>
    ${cell.price !== undefined ? `<div class="pcard-price">قیمت: ${fmt(cell.price)} هزار تومان</div>` : ''}
    ${owner ? `<div class="pcard-sub">مالک: <span style="color:${owner.color}">${esc(owner.name)}</span></div>` : (cell.t === 'prop' || cell.t === 'rr' || cell.t === 'utility' ? `<div class="pcard-sub">بدون مالک</div>` : '')}
    ${owner&&!cell.mortgaged?`<div class="pcard-sub">اجاره فعلی ${fmt(calcRent(cell,card.pos,G.dice))}</div>`:''}
    ${cell.mortgaged ? `<div class="pcard-mortgaged">🔒 رهن</div>` : ''}
    ${isProp && cell.houses > 0 ? `<div class="pcard-houses">${cell.houses === 5 ? '🏨 هتل' : fmt(cell.houses) + ' خانه'}</div>` : ''}
    ${rows ? `<table class="pcard-rent">${rows}</table>` : ''}
    ${!isProp && !['rr','utility'].includes(cell.t) ? `<div class="pcard-hint">${esc(DESCS[cell.t] || '')}</div>` : ''}
    <div class="pcard-actions">${actions}</div>
  </div>`;
}

function closeCard(){
  resetFocus();
  if (G.pending && G.card && G.card.mode === 'buy') return;
  G.card = null;
  G.cardClosed = true;
  renderBoard();
}

function onCellClick(pos){
  if(G.animating||G.over)return;
  if(G.auction||G.pending){inspect5(pos);return}
  resetFocus();
  if (G.card && G.card.pos === pos && G.card.mode === 'info'){
    closeCard();
    return;
  }
  G.card = { pos, mode:'info' };
  G.cardClosed = false;
  renderBoard();
}

// ==================== Main render ====================
function render(){
  refreshClock();
  renderBoard();
  renderPanel();
  if (!G.over && !G.paused) scheduleBot();
  saveGame();
}

function fitBoard(){
  const wrap = document.getElementById('boardWrap');
  const board = document.getElementById('board');
  const available = Math.min(wrap.offsetWidth, wrap.offsetHeight) - 12;
  if (available <= 0) return;
  const size = Math.round(available * (view3D ? 1 : Settings.boardSize));
  wrap.classList.toggle('zoomed', size > available);
  board.style.setProperty('--board-px', size + 'px');
  if (view3D && gl){
    if(gl.scale!==Settings.boardSize){gl.scale=Settings.boardSize;gl.camera.zoom=gl.scale;gl.panX=gl.panY=0;}
    fitGL();
    return;
  }
  // Measure after font loading and resize. Reserve space for player pieces.
  let cells = [...board.querySelectorAll('.cell-body')];
  for (const el of cells) el.style.fontSize = '';
  for (let pc = 95; pc >= 55 && cells.length; pc -= 5){
    cells = cells.filter(el => {
      const name = el.querySelector('.name');
      const shelf = el.parentNode.querySelector('.shelf');
      const limit = shelf ? shelf.offsetTop - 1 : el.clientHeight;
      const bottom = el.lastElementChild.offsetHeight ? el.lastElementChild : name;
      return el.scrollHeight > el.clientHeight + 1 || name.scrollWidth > name.clientWidth + 1 || bottom.offsetTop + bottom.offsetHeight > limit ||
        el.firstElementChild.offsetTop < 0;
    });
    for (const el of cells) el.style.fontSize = pc + '%';
  }
}

function renderBoard(){
  const boardEl = document.getElementById('board');
  if (!boardEl) return;
  let html = '';
  for (let pos = 0; pos < BOARD.length; pos++){
    html += cellHTML(BOARD[pos], pos);
  }
  let centerContent;
  if (G.over){
    centerContent = endHTML();
  } else if (G.card && !G.cardClosed){
    centerContent = cardHTML(G.card);
  } else {
    centerContent = hubHTML();
  }
  html += `<div class="center"><div class="center-inner">${centerContent}</div></div>`;
  boardEl.innerHTML = html;
  fitBoard();
  if (view3D){ sync3D(); updateCard3D(); }
}

function renderPanel(){
  const panel = document.getElementById('panel');
  if (!panel) return;
  const p = G.players[G.current] || G.players.find(x => !x.bankrupt);

  let html = `<div class="panel-head">
    <button class="icon-btn" onclick="togglePanel(true)" title="مخفی کردن پنل" aria-label="مخفی کردن پنل">◀</button>
    <h1 class="title">مونوپولی ایرانی<small>v0.5.0</small></h1>
    <button class="icon-btn settings-btn" onclick="openSettings()" title="تنظیمات" aria-label="تنظیمات">⚙️</button>
    <button class="icon-btn" onclick="toggleSound()" title="صدا" aria-label="صدا">${soundOn ? '🔊' : '🔇'}</button>
  </div>`;

  html += `<div class="bar5"><span id="clock5">${G.rules?clockText():""}</span><button onclick="pause5()">مکث</button><button onclick="newGame()">خانه</button></div><button class="view-toggle" onclick="toggle3D()">${view3D?'نمای دوبعدی':'نمای سه‌بعدی'}</button>`;
  if (G.over){
    html+=podium();
    panel.innerHTML = html+newsHTML();
    refreshNews();
    return;
  }

  if (!p){
    panel.innerHTML = html + `<div class="pcard-hint" style="text-align:center;padding:20px 0">در انتظار شروع بازی…</div>`;
    return;
  }

  html += `<div class="turn-card" style="--pc:${p.color}">
    ${tokenSVG(p, true)}
    <div class="turn-info">
      <div class="turn-name">${esc(p.name)}${p.isBot ? ' 🤖' : ''}</div>
      <div class="turn-money">${fmt(p.money)} هزار تومان</div>
    </div>
    <div class="turn-status">${statusText(p)}</div>
  </div>`;

  if (G.dice){
    html += `<div class="dice-row">
      <div class="die">${dieSVG(G.dice[0])}</div>
      <div class="die">${dieSVG(G.dice[1])}</div>
    </div>`;
  }

  html += `<div class="buttons">${actionsHTML('pbtn')}</div>`;

  html += `<div class="players-list">`;
  G.players.forEach(q => {
    const props = BOARD.map((c,i) => ({c,i})).filter(o => o.c.owner === q.id);
    html += `<div class="player-card${q.id === G.current ? ' active' : ''}${q.bankrupt ? ' dead' : ''}" style="--pc:${q.color}">
      <div class="pc-top">
        ${tokenSVG(q, false)}
        <div class="pc-info">
          <div class="pc-name">${esc(db.profiles[q.profile]?.icon||"")} ${esc(q.name)}${q.isBot ? ' 🤖' : ''}${q.jailFreeCards.length ? ' 🎟️' : ''}</div>
          ${q.isBot?`<small>${personalities[q.style]} · ${skills[q.level]}</small>`:""}<div class="pc-money">${fmt(q.money)}${q.jail ? ' · 🔒' : ''}</div>
        </div>
        <div class="pc-count">${fmt(props.length)} ملک</div>
      </div>`;
    if (props.length){
      html += `<div class="pprops">`;
      props.forEach(o => {
        const c = o.c;
        const houseStr = c.t === 'prop' && c.houses > 0
          ? `<span class="houses">${c.houses === 5 ? '🏨' : '🏠'.repeat(c.houses)}</span>` : '';
        html += `<span class="prop-chip${c.mortgaged ? ' mortgaged' : ''}">${esc(c.name)}${houseStr}</span>`;
      });
      html += `</div>`;
    }
    html += `</div>`;
  });
  html += `</div>`;

  const news=panel.querySelector('.news');
  const list=news?.querySelector('.log');
  const newsTop=list?.scrollTop||0,follow=list && atLatest(list);
  const playersTop=panel.querySelector('.players-list')?.scrollTop||0;
  panel.innerHTML = html + (news?'':newsHTML());
  panel.querySelector('.players-list').scrollTop=playersTop;
  if(news){
    panel.append(news);
    list.scrollTop=follow?(newestFirst?0:list.scrollHeight):newsTop;
    newsScroll();
  }
  else refreshNews();
}

// ==================== Panel / Fullscreen ====================
function togglePanel(shouldHide){
  const app = document.getElementById('app');
  if (typeof shouldHide === 'boolean'){
    app.classList.toggle('panel-hidden', shouldHide);
  } else {
    app.classList.toggle('panel-hidden');
  }
  const hidden = app.classList.contains('panel-hidden');
  const fb = document.getElementById('floatBtns');
  if (fb) fb.style.display = hidden ? 'flex' : 'none';
}

function toggleFullscreen(){
  if (!document.fullscreenElement){
    document.documentElement.requestFullscreen().catch(()=>{});
  } else {
    document.exitFullscreen().catch(()=>{});
  }
}

// ==================== Themes & Settings ====================
const THEMES = [
  { id:'night',   name:'شبانه',   desc:'تیره و آرام',   colors:['#12122a','#f0a500','#2b2b44'] },
  { id:'light',   name:'روشن',    desc:'تمیز و خوانا',   colors:['#f2efe8','#d97706','#ffffff'] },
  { id:'classic', name:'کلاسیک',  desc:'سبز مونوپولی',  colors:['#0d4a2f','#f5d76e','#ffffff'] },
  { id:'neon',    name:'نئون',    desc:'درخشان و مدرن', colors:['#0a0a18','#00e5ff','#1a1a3a'] },
  { id:'ocean',   name:'اقیانوس', desc:'آبی عمیق',       colors:['#0a1a2a','#00b4d8','#163049'] },
];

const Settings = {
  theme:'night', sound:true, speed:3, boardSize:1,

  load(){
    try {
      const raw = localStorage.getItem('mono_settings');
      if (raw){
        const obj = JSON.parse(raw);
        if (obj.theme && THEMES.some(t => t.id === obj.theme)) this.theme = obj.theme;
        if (typeof obj.sound === 'boolean') this.sound = obj.sound;
        if (typeof obj.speed === 'number' && obj.speed >= 0.5 && obj.speed <= 10) this.speed = obj.speed;
        if (typeof obj.boardSize === 'number' && obj.boardSize >= 0.6 && obj.boardSize <= 2) this.boardSize = obj.boardSize;
      } else {
        const s = localStorage.getItem('mono_sound');
        if (s !== null) this.sound = s !== '0';
      }
    } catch(e){}
    this.apply(false);
  },

  save(){
    try {
      localStorage.setItem('mono_settings', JSON.stringify({
        theme:this.theme, sound:this.sound, speed:this.speed, boardSize:this.boardSize
      }));
    } catch(e){}
  },

  apply(rerender = true){
    document.documentElement.setAttribute('data-theme', this.theme);
    soundOn  = this.sound;
    SPEED_MULT = this.speed;
    botSpeed = 500 * SPEED_MULT;
    this.refreshUI();
    if (rerender && G.players && G.players.length){
      if (typeof renderBoard === 'function') renderBoard();
      if (typeof renderPanel === 'function') renderPanel();
    }
  },

  refreshUI(){
    const percent = Math.round(this.boardSize * 100);
    document.getElementById('boardScale').value = percent;
    document.getElementById('scaleText').textContent = fmt(percent) + '٪';
    document.querySelectorAll('.theme-swatch').forEach(el => {
      el.classList.toggle('selected', el.dataset.theme === this.theme);
    });
    const sb = document.getElementById('setSound');
    if (sb) sb.checked = this.sound;
    const st = document.getElementById('setSoundText');
    if (st) st.textContent = this.sound ? 'روشن' : 'خاموش';
    document.querySelectorAll('#speedSeg button').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.speed) === this.speed);
    });
  },

  setTheme(id){
    if (!THEMES.some(t => t.id === id)) return;
    this.theme = id;
    this.apply();
    this.save();
  },

  setSound(v){
    this.sound = !!v;
    soundOn = this.sound;
    if (soundOn) ensureAudio();
    this.refreshUI();
    this.save();
  },

  setBoardSize(percent){
    this.boardSize = Math.max(.6, Math.min(2, Number(percent)/100));
    this.refreshUI();
    fitBoard();
    this.save();
  },

  setSpeed(v){
    const n = Number(v);
    if (!isFinite(n)) return;
    this.speed = Math.max(0.5, Math.min(10, n));
    SPEED_MULT = this.speed;
    botSpeed = 500 * SPEED_MULT;
    this.refreshUI();
    this.save();
  },
};

function renderThemeGrid(){
  const grid = document.getElementById('themeGrid');
  if (!grid) return;
  grid.innerHTML = THEMES.map(t => `
    <button class="theme-swatch${t.id === Settings.theme ? ' selected' : ''}" data-theme="${t.id}"
      onclick="Settings.setTheme('${t.id}')" title="${esc(t.name)}">
      <span class="theme-preview">
        <span class="tp-bg" style="background:${t.colors[0]}"></span>
        <span class="tp-accent" style="background:${t.colors[1]}"></span>
        <span class="tp-cell" style="background:${t.colors[2]}"></span>
      </span>
      <span class="theme-name">${esc(t.name)}</span>
      <span class="theme-desc">${esc(t.desc)}</span>
    </button>`).join('');
}

function openSettings(){
  tick();G.paused = true;
  renderThemeGrid();
  Settings.refreshUI();
  document.getElementById('settingsModal').classList.remove('hidden');
}
function closeSettings(){
  const el = document.getElementById('settingsModal');
  if (el) el.classList.add('hidden');
  lastTick=performance.now();G.paused = false;
  if(running&&!G.over)scheduleBot();
}
function togglePanelSmart(){
  const app = document.getElementById('app');
  const hidden = app.classList.contains('panel-hidden');
  if (typeof togglePanel === 'function') togglePanel(!hidden);
}

function toast(msg, type){
  let el = document.getElementById('toast');
  if (!el){
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = 'show' + (type ? ' ' + type : '');
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = ''; }, 2600);
}

// Close modals with Escape
document.addEventListener('keydown', e => {
  if(el("break5").open||el("sheet5").open)return;
  if (e.key !== 'Escape') return;
  const sm = document.getElementById('settingsModal');
  if (sm && !sm.classList.contains('hidden')){ closeSettings(); return; }
  const tm = document.getElementById('tradeModal');
  if (tm && !tm.classList.contains('hidden') && typeof closeTrade === 'function'){ closeTrade(); return; }
  const mm = document.getElementById('msgModal');
  if (mm && !mm.classList.contains('hidden') && typeof closeMsgModal === 'function'){ closeMsgModal(); return; }
  const st = document.getElementById('statsModal');
  if (st && !st.classList.contains('hidden')){ st.classList.add('hidden'); }
});

