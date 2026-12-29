// ==================== Board logic ====================
function cellRC(pos){
  if (pos <= 10) return { r:10, c:10-pos };
  if (pos <= 20) return { r:20-pos, c:0 };
  if (pos <= 30) return { r:0, c:pos-20 };
  return { r:pos-30, c:10 };
}

function calcRent(cell, pos, dice, extra=1){
  if (cell.mortgaged) return 0;
  let base = 0;
  if (cell.t === 'prop'){
    if (cell.houses > 0) base = cell.rent[cell.houses];
    else {
      const group = BOARD.filter(c => c.t === 'prop' && c.group === cell.group);
      const owned = group.filter(c => c.owner === cell.owner).length;
      base = owned === group.length ? cell.rent[0]*2 : cell.rent[0];
    }
  } else if (cell.t === 'rr'){
    const owned = BOARD.filter(c => c.t === 'rr' && c.owner === cell.owner).length;
    base = [0,25,50,100,200][owned];
  } else if (cell.t === 'utility'){
    const owned = BOARD.filter(c => c.t === 'utility' && c.owner === cell.owner).length;
    const sum = dice ? dice[0]+dice[1] : 7;
    base = (owned === 2 ? 10 : 4) * sum;
  }
  return Math.round(base * G.rentMult * extra);
}

function movePlayer(p, steps){
  const old = p.pos;
  p.pos = (p.pos + steps) % 40;
  if (p.pos < old && steps > 0){
    p.money += G.rules.bonus;
    log(`${p.name} از شروع گذشت و ${fmt(G.rules.bonus)} هزار تومان گرفت`);
  }
}

function nearestRRAhead(pos){
  for (let i=1;i<=40;i++){
    const p = (pos + i) % 40;
    if (BOARD[p].t === 'rr') return { pos:p, steps:i };
  }
  return null;
}
function nearestUtilityAhead(pos){
  for (let i=1;i<=40;i++){
    const p = (pos + i) % 40;
    if (BOARD[p].t === 'utility') return { pos:p, steps:i };
  }
  return null;
}

function sendToJail(p){
  playJailSound();
  p.pos = 10;
  p.jail = true;
  p.jailTurns = 0;
  G.doubles = 0;
}

function pay(from, to, amount){
  if (from.money < amount){
    for (const c of BOARD.filter(c => c.owner === from.id && c.houses > 0)){
      while (c.houses > 0 && from.money < amount){
        c.houses--;
        from.money += Math.floor(GROUPS[c.group].houseCost / 2);
      }
    }
    for (const c of BOARD.filter(c => c.owner === from.id)){
      if (from.money >= amount) break;
      if (c.t === 'prop' && c.houses > 0) continue;
      if (c.mortgaged){
        c.owner = undefined;
        c.mortgaged = false;
        log(`${from.name} ${c.name} (مرهونه) را به بانک واگذار کرد`);
      } else {
        c.mortgaged = true;
        from.money += Math.floor(c.price / 2);
        log(`${from.name} ${c.name} را رهن گذاشت`);
        if (from.money >= amount) break;
      }
    }
  }
  if (from.money >= amount){
    from.money -= amount;
    if (to) to.money += amount;
    return true;
  }
  G.lastPaid=from.money;if (to) to.money += from.money;
  from.money = 0;
  for (const c of BOARD.filter(c => c.owner === from.id)){
    c.owner = to ? to.id : undefined;
    c.houses = 0;
  }
  from.bankrupt = true;
  log(`💀 ${from.name} ورشکست شد!`);
  playBankruptSound();
  return false;
}

function landOn(p, noChain = false, rentMult = 1, fixedRent = null){
  const cell = BOARD[p.pos];
  if (cell.t === 'prop' || cell.t === 'rr' || cell.t === 'utility'){
    if (cell.owner === undefined){
      if (p.money >= cell.price){
        G.pending = { type:'buy', pos:p.pos };
        G.card = { pos:p.pos, mode:'buy' };
        G.cardClosed = false;
        log(`می‌خواهید ${cell.name} را به قیمت ${fmt(cell.price)} هزار تومان بخرید؟`);
      } else {
        log(`${p.name} پول کافی برای خرید ${cell.name} ندارد`);
      }
    } else if (cell.owner !== p.id){
      const owner = G.players[cell.owner];
      if (owner && !owner.bankrupt){
        if (cell.mortgaged){
          log(`${p.name} به ${cell.name} (مرهونه) رسید — اجاره‌ای پرداخت نشد`);
        } else {
          const rent = fixedRent !== null
            ? fixedRent
            : calcRent(cell, p.pos, G.dice,rentMult);
          log(`${p.name} اجاره ${cell.name} (${fmt(rent)}) را به ${owner.name} پرداخت`);
          playRentSound();
          const paid=pay(p,owner,rent)?rent:G.lastPaid;
          owner.stats.income=(owner.stats.income||0)+paid;
        }
      }
    } else {
      log(`${p.name} به ملک خودش ${cell.name} رسید`);
    }
  } else if (cell.t === 'tax'){
    log(`${p.name} ${cell.name}: ${fmt(cell.amount)} پرداخت`);
    playTaxSound();
    const ok=pay(p,null,cell.amount);if(G.rules.pot)G.pot+=ok?cell.amount:G.lastPaid;
  } else if (cell.t === 'gotojail'){
    log(`${p.name} به زندان رفت!`);
    sendToJail(p);
  } else if (cell.t === 'chance'){
    if (noChain) log(`${p.name} روی شانس فرود آمد (کارت جدید کشیده نمی‌شود)`);
    else drawCard(p, 'chance');
  } else if (cell.t === 'cc'){
    if (noChain) log(`${p.name} روی صندوق همیاری فرود آمد (کارت جدید کشیده نمی‌شود)`);
    else drawCard(p, 'cc');
  } else if (cell.t === 'go'){
    log(`${p.name} روی شروع ایستاد`);
  } else if (cell.t === 'jail'){
    log(`${p.name} به بازدید زندان آمد`);
  } else if (cell.t === 'parking'){
    if(G.rules.pot){p.money+=G.pot;log(`${p.name} از پارک ${fmt(G.pot)} گرفت`);G.pot=0}
    else log(`${p.name} در پارک استراحت کرد`);
  }
}

function drawCard(p, deckName){
  playCardSound();
  const src = deckName === 'chance' ? CHANCE : CC;
  let deck = G.decks[deckName];
  if (!deck || !deck.length){
    const heldJailFree = G.jailFreeHeld[deckName];
    deck = src.filter(c => !(c.jailFree && heldJailFree !== null));
    shuffleWith(deck, rngGame);
    G.decks[deckName] = deck;
  }
  const card = deck.pop();
  p.stats.cards++;
  log(`${p.name} کارت ${deckName === 'chance' ? 'شانس' : 'همیاری'} کشید: «${card.goToStart?DESCS.go:card.text}»`);
  resolveCard(p, card, deckName);
}

function resolveCard(p, card, deckName){
  if (card.jail){ sendToJail(p); return; }
  if (card.jailFree){
    p.jailFreeCards.push(deckName);
    G.jailFreeHeld[deckName] = p.id;
    log(`${p.name} کارت آزادی از زندان را نگه داشت`);
    return;
  }
  if (card.money){
    if (card.money > 0) p.money += card.money;
    else pay(p, null, -card.money);
    return;
  }
  if (card.goToStart){
    p.pos = 0; p.money += G.rules.bonus;
    log(`${p.name} به شروع رفت و ${fmt(G.rules.bonus)} هزار تومان گرفت`);
    landOn(p, true);
    return;
  }
  if (card.moveTo !== undefined){
    const steps = (card.moveTo - p.pos + 40) % 40;
    if (steps > 0) movePlayer(p, steps);
    log(`${p.name} به ${BOARD[p.pos].name} رفت`);
    if (card.thenMoney){
      if (card.thenMoney > 0) p.money += card.thenMoney;
      else pay(p, null, -card.thenMoney);
    }
    landOn(p, true);
    return;
  }
  if (card.nearestRRDouble){
    const target = nearestRRAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین فرودگاه (${BOARD[p.pos].name}) رفت — دو برابر اجاره`);
      landOn(p, true, 2);
    }
    return;
  }
  if (card.nearestUtility10x){
    const target = nearestUtilityAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین شرکت خدماتی (${BOARD[p.pos].name}) رفت — ۱۰ برابر تاس`);
      const diceSum = G.dice ? G.dice[0] + G.dice[1] : 7;
      const fixed = Math.round(10 * diceSum * G.rentMult);
      landOn(p, true, 1, fixed);
    }
    return;
  }
  if (card.nearestRR){
    const target = nearestRRAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین فرودگاه (${BOARD[p.pos].name}) رفت`);
      landOn(p, true);
    }
    return;
  }
  if (card.nearestUtility){
    const target = nearestUtilityAhead(p.pos);
    if (target){
      movePlayer(p, target.steps);
      log(`${p.name} به نزدیک‌ترین شرکت خدماتی (${BOARD[p.pos].name}) رفت`);
      landOn(p, true);
    }
    return;
  }
  if (card.back){
    p.pos = (p.pos - card.back + 40) % 40;
    log(`${p.name} ${fmt(card.back)} خانه به عقب برگشت و به ${BOARD[p.pos].name} رسید`);
    landOn(p, true);
    return;
  }
  if (card.payEach){
    const others = G.players.filter(q => q.id !== p.id && !q.bankrupt);
    log(`${p.name} به هر بازیکن ${fmt(card.payEach)} هزار تومان پرداخت`);
    for (const q of others){
      if (p.bankrupt) break;
      pay(p, q, card.payEach);
    }
    return;
  }
  if (card.collectEach){
    const others = G.players.filter(q => q.id !== p.id && !q.bankrupt);
    log(`${p.name} از هر بازیکن ${fmt(card.collectEach)} هزار تومان گرفت`);
    for (const q of others){
      if (q.bankrupt) continue;
      pay(q, p, card.collectEach);
    }
    return;
  }
  if (card.repairs){
    let total = 0;
    for (const c of BOARD.filter(c => c.owner === p.id)){
      if (c.t !== 'prop') continue;
      if (c.houses === 5) total += card.repairs.hotel;
      else total += c.houses * card.repairs.house;
    }
    if (total > 0){
      log(`${p.name} بابت تعمیرات ${fmt(total)} هزار تومان پرداخت`);
      pay(p, null, total);
    } else {
      log(`${p.name} تعمیراتی ندارد`);
    }
    return;
  }
}

function canBuildOn(p, prop){
  if (prop.t !== 'prop') return false;
  if (prop.mortgaged) return false;
  if (prop.houses >= 5) return false;
  const group = BOARD.filter(c => c.t === 'prop' && c.group === prop.group);
  if (!group.every(c => c.owner === p.id)) return false;
  const minH = Math.min(...group.map(c => c.houses));
  if (prop.houses > minH) return false;
  if (p.money < GROUPS[prop.group].houseCost) return false;
  return true;
}

// ==================== Animated movement ====================
async function animateMove(p, steps, dir, gen){
  const n = Math.abs(steps);
  const baseDelay = p.isBot ? Math.max(45, Math.min(110, botSpeed/6)) : 120;
  const delay = baseDelay * SPEED_MULT;
  for (let i=0;i<n;i++){
    await sleep(delay);
    while(paused5()&&gen===animGen)await sleep(100);
    if (gen !== animGen) return false;
    p.pos = (p.pos + dir + 40) % 40;
    if (dir > 0 && p.pos === 0){
      p.money += G.rules.bonus;
      log(`${p.name} از شروع گذشت و ${fmt(G.rules.bonus)} هزار تومان گرفت`);
    }
    renderBoard();
  }
  return gen === animGen;
}

async function doRoll(replay=false){
  if(!replay)resetFocus();
  if (G.over || G.phase !== 'idle' || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (p.bankrupt){ endTurn(); return; }

  G.animating = true;
  const gen = ++animGen;

  const [d1,d2] = replay ? G.dice : rollDiceFor(p);
  G.dice = [d1,d2];
  const sum = d1 + d2;
  G.rolling=true;
  playDiceSound();
  if(!replay)log(`${p.name} تاس ${fmt(d1)} و ${fmt(d2)} (جمع ${fmt(sum)}) ریخت`);
  rollBase=copy(G);render();
  await sleep((p.isBot ? 160 : 260) * SPEED_MULT);
  if (gen !== animGen) return;

  while(paused5()&&gen===animGen)await sleep(100);
  if(gen!==animGen)return;
  let justFreed = false;
  if (p.jail){
    if (d1 === d2){
      p.jail = false; p.jailTurns = 0; justFreed = true;
      log(`${p.name} با دوبل از زندان آزاد شد`);
    } else {
      p.jailTurns++;
      if (p.jailTurns >= G.rules.jail){
        log(`${p.name} پس از ${fmt(G.rules.jail)} نوبت از زندان آزاد شد و ${fmt(G.rules.fee)} هزار تومان پرداخت`);
        pay(p,null,G.rules.fee);
        if (p.bankrupt){ G.animating = false;G.rolling=false;rollBase=null; endTurn(); return; }
        p.jail = false; p.jailTurns = 0; justFreed = true;
      } else {
        log(`${p.name} در زندان ماند`);
        G.doubles = 0;
        G.phase = 'rolled';
        G.animating = false;G.rolling=false;rollBase=null;
        render();
        return;
      }
    }
  }

  if (d1 === d2){
    if (!justFreed) G.doubles++;
    if (G.doubles >= 3){
      log(`${p.name} ۳ بار پشت سر هم دوبل آورد و به زندان رفت!`);
      sendToJail(p);
      G.phase = 'rolled';
      G.animating = false;G.rolling=false;rollBase=null;
      render();
      return;
    }
  } else {
    G.doubles = 0;
  }

  const moved = await animateMove(p, sum, +1, gen);
  if (!moved || gen !== animGen) return;

  log(`${p.name} به ${BOARD[p.pos].name} رسید`);
  landOn(p);
  G.animating=false;G.rolling=false;rollBase=null;
  checkWin();
  if(G.over){render();return}
  if (p.bankrupt){ G.animating = false;G.rolling=false;rollBase=null; endTurn(); return; }

  if (G.pending) G.phase = 'rolled';
  else if (d1 === d2 && !justFreed) G.phase = 'idle';
  else G.phase = 'rolled';

  G.animating = false;G.rolling=false;rollBase=null;
  render();focusLanding(p);
}

function resolveBuy(skip){
  if (!G.pending || G.animating) return;
  const p = G.players[G.current];
  resetFocus();
  const cell = BOARD[G.pending.pos];
  const pos = G.pending.pos;
  if (!skip){
    if (p.money < cell.price){ log('پول کافی نیست'); return; }
    p.money -= cell.price;
    cell.owner = p.id;p.stats.purchases=(p.stats.purchases||0)+1;
    log(`${p.name} ${cell.name} را خرید`);
    playBuySound();
    G.pending = null;
    if (G.card && G.card.mode === 'buy') G.card = null;
    G.cardClosed = false;
    if (G.doubles > 0 && !p.jail) G.phase = 'idle';
    else G.phase = 'rolled';
    render();
    return;
  }
  log(`${p.name} ${cell.name} را نخرید`);
  G.pending = null;
  if (G.card && G.card.mode === 'buy') G.card = null;
  G.cardClosed = false;
  if (G.auctionEnabled){
    G.phase = 'auction';
    startAuction(pos);
  } else {
    if (G.doubles > 0 && !p.jail) G.phase = 'idle';
    else G.phase = 'rolled';
    render();
  }
}

function canInteract(){
  return !G.over && !G.animating && !G.auction;
}

// ==================== Auction ====================
function startAuction(pos) {
  const activePlayers = G.players.filter(p => !p.bankrupt);
  if (activePlayers.length < 2) {
    log(`کسی برای مزایده ${BOARD[pos].name} نیست`);
    finalizeAfterBuy();
    return;
  }
  const order = activePlayers.map(p => p.id);
  const curId = G.players[G.current].id;
  let startIdx = order.indexOf(curId);
  if (startIdx < 0) startIdx = 0;

  const botMaxBids = {};
  for (const id of order) {
    const p = G.players[id];
    if (p.isBot) botMaxBids[id] = botMaxBid(p, BOARD[pos]);
  }

  G.auction = {
    pos,
    currentBid: 0,
    highestBidder: null,
    active: new Set(order),
    order,
    turnIdx: startIdx,
    minIncrement: 10,
    botMaxBids,
    history: [],
  };
  log(`🔨 مزایده ${BOARD[pos].name} آغاز شد (پیشنهاد پایه: ۱۰ هزار تومان)`);
  const fromIdx = (startIdx - 1 + order.length) % order.length;
  advanceAuctionTurn(fromIdx);if(G.auction)focus5(pos,true);
}

function advanceAuctionTurn(fromIdx) {
  const A = G.auction;
  if (!A) return;
  clearTimeout(auctionBotTimer);
  auctionBotTimer = null;

  if (A.active.size === 1 && A.highestBidder !== null && A.active.has(A.highestBidder)) {
    endAuction(A.highestBidder, A.currentBid);
    return;
  }
  if (A.active.size === 0) {
    endAuction(null, 0);
    return;
  }

  let nextIdx = -1;
  for (let i = 1; i <= A.order.length; i++) {
    const idx = (fromIdx + i) % A.order.length;
    if (A.active.has(A.order[idx]) && A.order[idx]!==A.highestBidder) { nextIdx = idx; break; }
  }
  if (nextIdx < 0) { endAuction(null, 0); return; }

  A.turnIdx = nextIdx;
  continueAuction();
}
function continueAuction(){
  const A=G.auction;if(!A||G.over)return;
  const nextIdx=A.turnIdx;clearTimeout(auctionBotTimer);
  saveGame();renderAuctionModal();refreshClock();

  const p = G.players[A.order[nextIdx]];
  if (p.isBot) {
    const delay = Math.min(600, Math.max(200, botSpeed / 3));
    auctionBotTimer = setTimeout(() => {
      if (G.auction !== A||G.over) return;
      if(paused5()){auctionBotTimer=setTimeout(continueAuction,250);return}
      auctionBotTimer = null;
      botAuctionAct(p);
    }, delay);
  }
}

function renderAuctionModal() {
  const A = G.auction;
  const modal = document.getElementById('auctionModal');
  if (!modal) return;
  if (!A) { modal.classList.add('hidden'); return; }
  const cell = BOARD[A.pos];
  const player = G.players[A.order[A.turnIdx]];

  const participants = A.order.map(id => {
    const p = G.players[id];
    const isActive = A.active.has(id);
    const isHighest = A.highestBidder === id;
    return `<span class="pchip${isActive ? '' : ' dead'}${isHighest ? ' active' : ''}" style="--pc:${p.color}">
      ${tokenSVG(p, false)}
      <span style="color:${p.color}">${esc(p.name)}${p.isBot ? ' 🤖' : ''}</span>
      <span class="pmoney">${fmt(p.money)}</span>
    </span>`;
  }).join('');

  let actionHTML = '';
  if (player.isBot) {
    actionHTML = `<div class="thinking">🤖 ${esc(player.name)} در حال تصمیم…</div>`;
  } else {
    const minBid = A.currentBid + A.minIncrement;
    const maxBid = player.money;
    const canBid = minBid <= maxBid;
    actionHTML = `
      <div class="modal-row">
        <label>پیشنهاد شما (حداقل ${fmt(minBid)}، حداکثر ${fmt(maxBid)}):</label>
        <input type="number" id="auctionBid" min="${minBid}" max="${maxBid}" step="10" value="${Math.min(minBid, maxBid)}" ${canBid ? '' : 'disabled'}>
      </div>
      <div id="auctionError" class="error"></div>
      <div class="modal-actions">
        <button class="pbtn buy" onclick="submitBid()" ${canBid ? '' : 'disabled'}>پیشنهاد</button>
        <button class="pbtn sec" onclick="passBid()">انصراف</button>
      </div>`;
  }

  const highestInfo = A.highestBidder !== null
    ? `<span style="color:${G.players[A.highestBidder].color}">${esc(G.players[A.highestBidder].name)}</span> — ${fmt(A.currentBid)} هزار تومان`
    : 'هنوز پیشنهادی داده نشده';

  const historyHTML = A.history && A.history.length
    ? `<div class="pcard-hint" style="text-align:center;margin-top:6px">${esc(A.history.slice(-6).join(' · '))}</div>`
    : '';

  modal.innerHTML = `<div class="modal-card">
    <h2>🔨 مزایده</h2><button class="pbtn sec" onclick="pause5()">مکث و ذخیره</button>
    <div class="pcard" style="--pc:${propColor(cell)};margin-bottom:10px;position:relative">
      <div class="pcard-strip"></div>
      <div class="pcard-head">
        <div class="pcard-title">${esc(cell.name)}</div>
      </div>
      <div class="pcard-price">قیمت اصلی: ${fmt(cell.price)} هزار تومان</div>
    </div>
    <div class="modal-row">
      <b>بالاترین پیشنهاد:</b> ${highestInfo}
    </div>
    <div class="modal-row">
      <b>نوبت:</b> <span style="color:${player.color}">${esc(player.name)}${player.isBot ? ' 🤖' : ''}</span>
    </div>
    <div style="margin:8px 0 4px;text-align:center"><b>شرکت‌کنندگان:</b></div>
    <div class="hub-players">${participants}</div>
    <button class="pbtn sec" onclick="inspect5(${A.pos})">اطلاعات ملک</button>
    ${historyHTML}
    ${actionHTML}
  </div>`;
  modal.classList.remove('hidden');
}

function hideAuctionModal() {
  const modal = document.getElementById('auctionModal');
  if (modal) modal.classList.add('hidden');
}

function submitBid() {
  const A = G.auction;
  if (!A) return;
  const player = G.players[A.order[A.turnIdx]];
  if (player.isBot) return;
  const input = document.getElementById('auctionBid');
  const errEl = document.getElementById('auctionError');
  if (!input) return;
  let amount = parseInt(input.value, 10);
  if (!isFinite(amount)) amount = 0;
  const minBid = A.currentBid + A.minIncrement;
  const maxBid = player.money;
  if (amount < minBid) { if (errEl) errEl.textContent = `حداقل پیشنهاد ${fmt(minBid)} است`; return; }
  if (amount > maxBid) { if (errEl) errEl.textContent = 'پول کافی نیست'; return; }
  amount = Math.ceil(amount / 10) * 10;
  if (amount > maxBid) { if (errEl) errEl.textContent = 'پول کافی نیست'; return; }

  A.currentBid = amount;
  A.highestBidder = player.id;
  A.history.push(`${player.name}: ${fmt(amount)}`);
  log(`${player.name} در مزایده پیشنهاد ${fmt(amount)} داد`);
  playCoinSound();
  advanceAuctionTurn(A.turnIdx);
}

function passBid() {
  const A = G.auction;
  if (!A) return;
  const player = G.players[A.order[A.turnIdx]];
  if (player.isBot) return;
  A.active.delete(player.id);
  A.history.push(`${player.name}: انصراف`);
  log(`${player.name} در مزایده انصراف داد`);
  advanceAuctionTurn(A.turnIdx);
}

function endAuction(winnerId, amount) {
  const A = G.auction;
  if (!A) return;
  clearTimeout(auctionBotTimer);
  auctionBotTimer = null;
  const cell = BOARD[A.pos];
  if (winnerId !== null && amount > 0) {
    const winner = G.players[winnerId];
    if (winner && winner.money >= amount) {
      winner.money -= amount;winner.stats.purchases=(winner.stats.purchases||0)+1;
      cell.owner = winnerId;
      log(`🏆 ${winner.name} ${cell.name} را در مزایده به ${fmt(amount)} هزار تومان برد`);
      playAuctionSound();
    } else {
      log(`⚠️ برنده مزایده پول کافی نداشت — ${cell.name} فروخته نشد`);
    }
  } else {
    log(`مزایده ${cell.name} بدون فروش پایان یافت`);
  }
  G.auction = null;
  resetFocus();hideAuctionModal();
  finalizeAfterBuy();
}

function finalizeAfterBuy() {
  if (G.animating) return;
  if (G.over) { render(); return; }
  const p = G.players[G.current];
  if (!p || p.bankrupt) { endTurn(); return; }
  if (G.doubles > 0 && !p.jail) G.phase = 'idle';
  else G.phase = 'rolled';
  render();
}

function botAuctionAct(player) {
  const A = G.auction;
  if (!A) return;
  const cell = BOARD[A.pos];
  const maxBid = A.botMaxBids[player.id] || 0;
  const minNext = A.currentBid + A.minIncrement;
  const inc = Math.max(A.minIncrement, Math.floor((cell.price || 100) * 0.1 / 10) * 10);
  let bid = Math.min(maxBid, A.currentBid + inc);
  bid = Math.floor(bid / 10) * 10;
  if (bid < minNext) bid = minNext;
  bid = Math.min(bid, Math.floor(maxBid / 10) * 10);

  if (bid >= minNext && bid <= maxBid && bid <= player.money) {
    A.currentBid = bid;
    A.highestBidder = player.id;
    A.history.push(`${player.name}: ${fmt(bid)}`);
    log(`🤖 ${player.name} در مزایده پیشنهاد ${fmt(bid)} داد`);
    advanceAuctionTurn(A.turnIdx);
  } else {
    A.active.delete(player.id);
    A.history.push(`${player.name}: انصراف`);
    log(`🤖 ${player.name} در مزایده انصراف داد`);
    advanceAuctionTurn(A.turnIdx);
  }
}

function botMaxBid(bot, cell) {
  const base = cell.price || 100;
  const totalMoney = G.players.filter(q => !q.bankrupt).reduce((s,q) => s+q.money, 0);
  const globalReserve = Math.min(200, Math.max(60, Math.floor(totalMoney * 0.02)));

  let mult;
  if (cell.group) {
    const group = BOARD.filter(c => c.group === cell.group);
    const owned = group.filter(c => c.owner === bot.id).length;
    if (owned >= group.length - 1) mult = 1.5 + rngBot() * 0.5;
    else if (owned >= 1) mult = 1.15 + rngBot() * 0.35;
    else mult = 0.75 + rngBot() * 0.35;
  } else if (cell.t === 'rr') {
    const owned = BOARD.filter(c => c.t === 'rr' && c.owner === bot.id).length;
    mult = 0.85 + owned * 0.15 + rngBot() * 0.3;
  } else {
    const owned = BOARD.filter(c => c.t === 'utility' && c.owner === bot.id).length;
    mult = 0.8 + owned * 0.2 + rngBot() * 0.3;
  }

  let maxBid = Math.round(budget5(bot,cell)*Math.min(1.35,mult));
  maxBid = Math.min(maxBid, bot.money - Math.min(globalReserve,reserve5(bot)));
  maxBid = Math.floor(maxBid / 10) * 10;
  return Math.max(0, maxBid);
}

function buildHouse(pos){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  const prop = BOARD[pos];
  if (!canBuildOn(p, prop)) return;
  p.money -= GROUPS[prop.group].houseCost;
  prop.houses++;if(prop.houses===5)p.stats.hotel=true;
  log(`${p.name} در ${prop.name} ${prop.houses === 5 ? 'هتل' : 'خانه'} ساخت`);
  playBuildSound();
  render();
}

function mortgageProp(pos){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  const prop = BOARD[pos];
  if (prop.owner !== p.id) return;
  if (prop.mortgaged) return;
  if (prop.t === 'prop' && prop.houses > 0) return;
  prop.mortgaged = true;
  const amount = Math.floor(prop.price / 2);
  p.money += amount;
  log(`${p.name} ${prop.name} را رهن گذاشت و ${fmt(amount)} هزار تومان گرفت`);
  playCoinSound();
  render();
}

function unmortgageProp(pos){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  const prop = BOARD[pos];
  if (prop.owner !== p.id) return;
  if (!prop.mortgaged) return;
  const cost = redeemCost(prop);
  if (p.money < cost) return;
  prop.mortgaged = false;
  p.money -= cost;
  log(`${p.name} ${prop.name} را از رهن خارج کرد (${fmt(cost)} هزار تومان)`);
  playCoinSound();
  render();
}

function useJailFreeCard(){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  if (!p.jail) return;
  if (!p.jailFreeCards.length) return;
  const deckName = p.jailFreeCards.shift();
  G.jailFreeHeld[deckName] = null;
  p.jail = false;
  p.jailTurns = 0;
  log(`${p.name} از کارت آزادی از زندان استفاده کرد`);
  render();
}

function payToLeaveJail(){
  if (G.over || G.animating || G.auction) return;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return;
  if (!p.jail) return;
  if (p.money < G.rules.fee) return;
  pay(p,null,G.rules.fee);
  if (p.bankrupt){ endTurn(); return; }
  p.jail = false;
  p.jailTurns = 0;
  log(`${p.name} ${fmt(G.rules.fee)} هزار تومان پرداخت و از زندان آزاد شد`);
  render();
}

function endTurn(){
  if(G.over||G.animating||G.auction||G.pending||G.pendingOffer)return;
  resetFocus();tick();
  G.doubles = 0;
  G.pending = null;
  G.dice = null;
  G.card = null;
  G.cardClosed = false;
  let next = (G.current + 1) % G.players.length;
  let tries = 0;
  while (G.players[next].bankrupt && tries < G.players.length){
    next = (next + 1) % G.players.length;
    tries++;
  }
  checkWin();
  if(G.over){render();return}
  if(next<=G.current){
    if(G.expired||(G.rules.end==='rounds'&&G.round>=G.rules.limit)){
      finishMatch(G.expired?'پایان زمان':'پایان دورها');render();return
    }
    G.round++;
  }
  G.turn++;G.current = next;
  if(G.players[next].style===5)G.players[next].mood=rngBot();
  G.phase = 'idle';
  if (G.botTradeCooldown > 0) G.botTradeCooldown--;
  checkWin();
  if (!G.over && shouldShowGate(G.current)) showHotseatGate(G.current);
  else render();
}

function initGame(playerDefs){
  animGen++;
  botGen++;
  clearTimeout(botTimer); botTimer = null;
  clearTimeout(auctionBotTimer); auctionBotTimer = null;
  G.animating = false;G.rolling=false;rollBase=null;
  G.pendingOffer = null;
  G.auction = null;

  const seed = readSeed();
  setSeed(seed);
  const fairEl = document.getElementById('fairDiceChk');
  const fastEl = document.getElementById('fastEndChk');
  const auctionEl = document.getElementById('auctionChk');
  const hotseatEl = document.getElementById('hotseatChk');
  G.fairDice = fairEl ? fairEl.checked : true;
  G.fastEnd = fastEl ? fastEl.checked : false;
  G.auctionEnabled = auctionEl ? auctionEl.checked : true;
  G.hotseat = hotseatEl ? hotseatEl.checked : true;
  G.startMoney = G.fastEnd ? 1000 : 1500;
  G.rentMult = G.fastEnd ? 1.5 : 1;

  initMatch();
  BOARD.forEach(c => { c.owner = undefined; c.houses = 0; c.mortgaged = false; });
  G.players = playerDefs.map((def,i) => ({
    id:i, name:def.name, color:def.color,
    shape: def.shape || SHAPES[i % SHAPES.length],
    isBot: !!def.isBot,profile:def.isBot?null:def.profile||null,
    style:def.style===7?Math.floor(rngBot()*7):def.style??1,level:def.level??1,mood:def.isBot?rngBot():0,
    money:G.startMoney, pos:0, jail:false, jailTurns:0, bankrupt:false,
    stats:{ rolls:0, sum:0, doubles:0, cards:0 },
    diceBag:null,
    jailFreeCards:[],
  }));
  G.decks = {
    chance: shuffleWith(CHANCE.slice(), rngGame),
    cc: shuffleWith(CC.slice(), rngGame),
  };
  G.jailFreeHeld = { chance:null, cc:null };
  G.current = 0;
  G.phase = 'idle';
  G.doubles = 0;
  G.dice = null;
  G.pending = null;
  G.card = null;
  G.cardClosed = false;
  document.querySelector('#panel .news')?.remove();
  G.log = [`🎲 بازی شروع شد!${G.fastEnd ? ' (سناریو پایان سریع — پول اولیه ۱۰۰۰)' : ''}${G.auctionEnabled ? '' : ' (مزایده خاموش)'}`];
  G.over = false;

  ['hotseatGate','tradeModal','offerModal','msgModal','statsModal','auctionModal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });

  ensureDefs();
  playStartSound();
  if (shouldShowGate(G.current)) showHotseatGate(G.current);
  else render();
}

function newGame(){
  if(running&&!G.over&&!saveGame()&&!confirm("ذخیره نشد. بدون ذخیره خارج شوید؟"))return;running=false;G.paused=false;
  el('break5').close();el('stop5').hidden=true;resetFocus();stopActivity();
  if(view3D) toggle3D();
  animGen++;
  botGen++;
  clearTimeout(botTimer); botTimer = null;
  clearTimeout(auctionBotTimer); auctionBotTimer = null;
  G.animating = false;G.rolling=false;rollBase=null;
  G.auction = null;
  tradeState = null;
  G.pendingOffer = null;
  ['hotseatGate','tradeModal','offerModal','msgModal','statsModal','auctionModal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  document.getElementById('setup').classList.remove('hidden');
  ensureDefs();
  renderPlayerRows();
  refreshResumeRow();
}

