// ==================== Trade ====================
function canTradeNow(){
  if(!G.rules?.trade)return false;
  if (G.over || G.animating) return false;
  if (G.auction) return false;
  const p = G.players[G.current];
  if (!p || p.isBot || p.bankrupt) return false;
  if (G.pending) return false;
  if (G.players.filter(q => !q.bankrupt).length < 2) return false;
  return G.phase === 'idle' || G.phase === 'rolled';
}

function openTrade(){
  if (!canTradeNow()) return;
  const me = G.players[G.current];
  const others = G.players.filter(q => q.id !== me.id && !q.bankrupt);
  if (!others.length) return;
  tradeState = {
    targetId: others[0].id,
    give: new Set(), get: new Set(),
    giveMoney: 0, getMoney: 0,
    giveCard: false, getCard: false,
  };
  renderTradeModal();
  document.getElementById('tradeModal').classList.remove('hidden');
}
function closeTrade(){
  const el = document.getElementById('tradeModal');
  if (el) el.classList.add('hidden');
  tradeState = null;
}
function setTradeTarget(id){
  if (!tradeState) return;
  tradeState.targetId = parseInt(id,10);
  tradeState.get = new Set();
  tradeState.getMoney = 0;
  tradeState.getCard = false;
  renderTradeModal();
}
function setTradeCard(side, checked){
  if (!tradeState) return;
  if (side === 'give') tradeState.giveCard = !!checked;
  else tradeState.getCard = !!checked;
}
function toggleTradeProp(side, pos, checked){
  if (!tradeState) return;
  const set = side === 'give' ? tradeState.give : tradeState.get;
  if (checked) set.add(pos); else set.delete(pos);
}
function setTradeMoney(side, val){
  if (!tradeState) return;
  const me = G.players[G.current];
  const target = G.players[tradeState.targetId];
  const max = side === 'give' ? me.money : target.money;
  let n = parseInt(val,10);
  if (!isFinite(n) || n < 0) n = 0;
  if (n > max) n = max;
  if (side === 'give') tradeState.giveMoney = n;
  else tradeState.getMoney = n;
}
function tradePropOptions(list, set, side){
  if (!list.length) return `<div class="pcard-hint">ملکی ندارد</div>`;
  return `<div class="prop-options">` + list.map(({c,i}) => {
    const blocked = c.t === 'prop' && c.houses > 0;
    return `<label class="prop-option${blocked ? ' disabled' : ''}">
      <input type="checkbox" ${set.has(i) ? 'checked' : ''} ${blocked ? 'disabled' : ''}
        onchange="toggleTradeProp('${side}',${i},this.checked)">
      <span class="prop-dot" style="background:${propColor(c)}"></span>
      <span>${esc(c.name)}${c.mortgaged ? ' (رهن)' : ''}</span>
      ${blocked ? '<span class="pcard-hint">(خانه دارد)</span>' : ''}
    </label>`;
  }).join('') + `</div>`;
}
function renderTradeModal(){
  if (!tradeState) return;
  const modal = document.getElementById('tradeModal');
  const me = G.players[G.current];
  const others = G.players.filter(q => q.id !== me.id && !q.bankrupt);
  let target = others.find(q => q.id === tradeState.targetId) || others[0];
  if (!target){ closeTrade(); return; }
  tradeState.targetId = target.id;

  const myProps = BOARD.map((c,i) => ({c,i})).filter(o => o.c.owner === me.id);
  const theirProps = BOARD.map((c,i) => ({c,i})).filter(o => o.c.owner === target.id);

  const targetOptions = others.map(q =>
    `<option value="${q.id}" ${q.id === target.id ? 'selected' : ''}>${esc(q.name)}${q.isBot ? ' 🤖' : ''}</option>`
  ).join('');

  modal.innerHTML = `<div class="modal-card">
    <h2>🤝 ترید</h2>
    <div class="modal-row">
      <label>طرف مقابل:</label>
      <select onchange="setTradeTarget(this.value)">${targetOptions}</select>
    </div>
    <div class="trade-cols">
      <div class="trade-col">
        <h3 style="color:${me.color}">${esc(me.name)} می‌دهد (${fmt(me.money)} هزار)</h3>
        ${tradePropOptions(myProps, tradeState.give, 'give')}
        <div class="modal-row" style="margin-top:6px">
          <label>پول (هزار تومان):</label>
          <input type="number" min="0" max="${me.money}" value="${tradeState.giveMoney}"
            oninput="setTradeMoney('give', this.value)">
        </div>
        ${me.jailFreeCards.length ? `<label class="prop-option">
          <input type="checkbox" ${tradeState.giveCard ? 'checked' : ''} onchange="setTradeCard('give', this.checked)">
          <span>🎟️ کارت آزادی از زندان (${fmt(me.jailFreeCards.length)})</span>
        </label>` : ''}
      </div>
      <div class="trade-col">
        <h3 style="color:${target.color}">${esc(target.name)} می‌دهد (${fmt(target.money)} هزار)</h3>
        ${tradePropOptions(theirProps, tradeState.get, 'get')}
        <div class="modal-row" style="margin-top:6px">
          <label>پول (هزار تومان):</label>
          <input type="number" min="0" max="${target.money}" value="${tradeState.getMoney}"
            oninput="setTradeMoney('get', this.value)">
        </div>
        ${target.jailFreeCards.length ? `<label class="prop-option">
          <input type="checkbox" ${tradeState.getCard ? 'checked' : ''} onchange="setTradeCard('get', this.checked)">
          <span>🎟️ کارت آزادی از زندان (${fmt(target.jailFreeCards.length)})</span>
        </label>` : ''}
      </div>
    </div>
    <div id="tradeError" class="error"></div>
    <div class="modal-actions">
      <button class="pbtn buy" onclick="proposeTrade()">ارسال پیشنهاد</button>
      <button class="pbtn sec" onclick="closeTrade()">لغو</button>
    </div>
  </div>`;
}
function validateTradeNow(offer){
  const from = G.players[offer.fromId];
  const to = G.players[offer.toId];
  if (!from || !to || from.bankrupt || to.bankrupt) return false;
  if (offer.giveMoney > from.money || offer.getMoney > to.money) return false;
  if (offer.giveCard && !from.jailFreeCards.length) return false;
  if (offer.getCard && !to.jailFreeCards.length) return false;
  for (const pos of offer.give){
    if (BOARD[pos].owner !== from.id) return false;
    if (BOARD[pos].t === 'prop' && BOARD[pos].houses > 0) return false;
  }
  for (const pos of offer.get){
    if (BOARD[pos].owner !== to.id) return false;
    if (BOARD[pos].t === 'prop' && BOARD[pos].houses > 0) return false;
  }
  return true;
}
function tradeDetailsHTML(offer){
  const from = G.players[offer.fromId];
  const to = G.players[offer.toId];
  const list = props => props.length ? props.map(i => esc(BOARD[i].name) + (BOARD[i].mortgaged ? ' (رهن)' : '')).join('، ') : '—';
  return `<div class="trade-cols">
    <div class="trade-col">
      <h3 style="color:${from.color}">${esc(from.name)} می‌دهد</h3>
      <div>املاک: ${list(offer.give)}</div>
      <div>پول: ${fmt(offer.giveMoney || 0)} هزار تومان</div>
      ${offer.giveCard ? '<div>🎟️ کارت آزادی از زندان</div>' : ''}
    </div>
    <div class="trade-col">
      <h3 style="color:${to.color}">${esc(to.name)} می‌دهد</h3>
      <div>املاک: ${list(offer.get)}</div>
      <div>پول: ${fmt(offer.getMoney || 0)} هزار تومان</div>
      ${offer.getCard ? '<div>🎟️ کارت آزادی از زندان</div>' : ''}
    </div>
  </div>`;
}
function proposeTrade(){
  if (!tradeState) return;
  const me = G.players[G.current];
  const target = G.players[tradeState.targetId];
  const give = [...tradeState.give];
  const get = [...tradeState.get];
  const giveMoney = tradeState.giveMoney || 0;
  const getMoney = tradeState.getMoney || 0;
  const giveCard = !!tradeState.giveCard;
  const getCard = !!tradeState.getCard;
  const errEl = document.getElementById('tradeError');
  const fail = m => { if (errEl) errEl.textContent = m; };

  if (!give.length && !get.length && !giveMoney && !getMoney && !giveCard && !getCard)
    return fail('حداقل یک ملک، پول یا کارت از یک طرف لازم است');
  if (giveMoney > me.money) return fail('پول پیشنهادی از موجودی شما بیشتر است');
  if (getMoney > target.money) return fail('طرف مقابل این مقدار پول ندارد');
  if (giveCard && !me.jailFreeCards.length) return fail('کارت آزادی ندارید');
  if (getCard && !target.jailFreeCards.length) return fail('طرف مقابل کارت آزادی ندارد');

  const offer = { fromId: me.id, toId: target.id, give, get, giveMoney, getMoney, giveCard, getCard };
  if (!validateTradeNow(offer)) return fail('معامله نامعتبر است');

  closeTrade();

  if (target.isBot){
    const res = botEvalTrade(target, me, get, give, getMoney, giveMoney, getCard, giveCard);
    if (res.accept){
      applyTrade(offer);
      log(`✅ ${target.name} (ربات) پیشنهاد ${me.name} را پذیرفت`);
      showMsgModal('🤝 ترید پذیرفته شد',
        `<div class="pcard-hint">${esc(res.reason || '')}</div>${tradeDetailsHTML(offer)}`);
    } else {
      if(counter5(offer,res))return;
      log(`❌ ${target.name} (ربات) پیشنهاد ${me.name} را رد کرد`);
      playRejectSound();
      showMsgModal('❌ ترید رد شد',
        `<div class="pcard-hint">${esc(res.reason || '')}</div>${tradeDetailsHTML(offer)}`);
      render();
    }
  } else {
    showOfferModal(offer);
  }
}
function showOfferModal(offer){
  const from = G.players[offer.fromId];
  const to = G.players[offer.toId];
  const modal = document.getElementById('offerModal');
  modal.innerHTML = `<div class="modal-card">
    <h2>🤝 ${offer.counter?'پیشنهاد متقابل':'پیشنهاد معامله'}</h2>
    <p class="sub">${esc(from.name)} به ${esc(to.name)} پیشنهاد می‌دهد:</p>
    ${tradeDetailsHTML(offer)}
    <div class="modal-actions">
      <button class="pbtn buy" onclick="respondOffer(true)">پذیرفتن</button>
      <button class="pbtn sec" onclick="respondOffer(false)">رد کردن</button>
    </div>
  </div>`;
  modal.classList.remove('hidden');
  G.pendingOffer = offer;saveGame();
}
function respondOffer(accept){
  const offer = G.pendingOffer;
  const modal = document.getElementById('offerModal');
  if (modal) modal.classList.add('hidden');
  G.pendingOffer = null;
  if (!offer) return;
  const from = G.players[offer.fromId];
  const to = G.players[offer.toId];
  if (accept){
    if (!validateTradeNow(offer)){ log('ترید نامعتبر شد'); render(); return; }
    applyTrade(offer);
    log(`✅ ${to.name} پیشنهاد ترید ${from.name} را پذیرفت`);
  } else {
    log(`❌ ${to.name} پیشنهاد ترید ${from.name} را رد کرد`);
    render();
  }
}
function applyTrade(offer){
  const from = G.players[offer.fromId];
  const to = G.players[offer.toId];
  if (!from || !to) return;
  for(const p of [from,to])p.stats.trades=(p.stats.trades||0)+1;
  from.money -= offer.giveMoney || 0;
  to.money += offer.giveMoney || 0;
  to.money -= offer.getMoney || 0;
  from.money += offer.getMoney || 0;
  offer.give.forEach(pos => { if (BOARD[pos].owner === from.id) BOARD[pos].owner = to.id; });
  offer.get.forEach(pos => { if (BOARD[pos].owner === to.id) BOARD[pos].owner = from.id; });
  if (offer.giveCard && from.jailFreeCards.length){
    const deckName = from.jailFreeCards.shift();
    to.jailFreeCards.push(deckName);
    G.jailFreeHeld[deckName] = to.id;
  }
  if (offer.getCard && to.jailFreeCards.length){
    const deckName = to.jailFreeCards.shift();
    from.jailFreeCards.push(deckName);
    G.jailFreeHeld[deckName] = from.id;
  }
  log(`🤝 ترید انجام شد`);
  playTradeSound();
  render();
}

function showMsgModal(title, html){
  const modal = document.getElementById('msgModal');
  modal.innerHTML = `<div class="modal-card">
    <h2>${title}</h2>
    <div class="msg-body">${html}</div>
    <div class="modal-actions"><button class="pbtn sec" onclick="closeMsgModal()">باشه</button></div>
  </div>`;
  modal.classList.remove('hidden');
}
function closeMsgModal(){
  const el = document.getElementById('msgModal');
  if (el) el.classList.add('hidden');
}

// ==================== Stats ====================
function openStats(){
  const modal = document.getElementById('statsModal');
  const rows = G.players.map(p => {
    const avg = p.stats.rolls ? p.stats.sum / p.stats.rolls : 0;
    const jf = p.jailFreeCards.length ? ' 🎟️' : '';
    return `<tr>
      <td style="color:${p.color};font-weight:700">${esc(p.name)}${jf}</td>
      <td>${p.isBot ? '🤖 ربات' : '🧑 انسان'}</td>
      <td>${fmt(p.stats.rolls)}</td>
      <td>${fmt(p.stats.sum)}</td>
      <td>${avg.toLocaleString('fa-IR',{maximumFractionDigits:2})}</td>
      <td>${fmt(p.stats.doubles)}</td>
      <td>${fmt(p.stats.cards)}</td>
    </tr>`;
  }).join('');
  modal.innerHTML = `<div class="modal-card">
    <h2>📊 آمار شانس</h2>
    <p class="sub">دانه: ${G.seed} · تاس متوازن: ${G.fairDice ? 'روشن' : 'خاموش'} · ${G.fastEnd ? 'سناریو سریع (اجاره ×۱.۵)' : 'بازی استاندارد'} · مزایده: ${G.auctionEnabled ? 'روشن' : 'خاموش'} · سرعت اجرا ×${SPEED_MULT}</p>
    <table class="stats-table">
      <thead><tr><th>بازیکن</th><th>نوع</th><th>تاس</th><th>مجموع</th><th>میانگین</th><th>دوبل</th><th>کارت</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="modal-actions">
      <button class="pbtn sec" onclick="document.getElementById('statsModal').classList.add('hidden')">بستن</button>
    </div>
  </div>`;
  modal.classList.remove('hidden');
}

