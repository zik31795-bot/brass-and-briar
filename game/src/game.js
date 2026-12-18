// Brass & Briar — Duel of the Clockwork Conservatory.
// A campaign card dueller: 3 AI gardeners, Sap energy, Bloom suit-combos,
// telegraphed enemy intent, shield / poison / thorns / weaken / reflect effects.
import { SUITS, CARDS, CARD_BY_ID, buildPlayerDeck, OPPONENTS, bigNumber } from './cards.js';
import { suitGlyph, cardMotif, portraitGlyph, backdropSVG } from './art.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

// Seeded RNG so staging shots and tests are deterministic when ?seed= is given.
let rngState = (parseInt(params.get('seed') || '0', 10) >>> 0) || (Math.random() * 2 ** 31) >>> 0;
function rand() { rngState = (rngState * 1664525 + 1013904223) >>> 0; return rngState / 2 ** 32; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const S = {
  screen: 'title',        // title | duel | intermission | victory | defeat | help
  duelIndex: 0, round: 1, turn: 'you', busy: false,
  score: 0, stats: null,
  you: null, foe: null,
  hand: [], deck: [], discard: [],
  foeHand: [], foeDeck: [], foeDiscard: [], intent: null,
  sap: 0, sapMax: 0, foeSap: 0,
  bloom: 0, lastSuit: null, discardUsed: false, discardMode: false,
  focusIdx: 0, banner: '', bannerSub: '',
};

function freshFighter(hp) {
  return { hp, maxHp: hp, shield: 0, poison: 0, thorns: 0, weaken: 0, reflect: 0 };
}
function freshStats() {
  return { damage: 0, shielded: 0, healed: 0, cardsPlayed: 0, bestBloom: 0, duelsWon: 0, poisonTicks: 0 };
}

/* ---------------- campaign flow ---------------- */
function startCampaign() {
  S.score = 0; S.stats = freshStats(); S.duelIndex = 0;
  S.you = freshFighter(52);
  startDuel(0, true);
}

function startDuel(idx, freshPlayer = false) {
  const opp = OPPONENTS[idx];
  S.duelIndex = idx; S.round = 1; S.turn = 'you'; S.busy = false;
  S.foe = freshFighter(opp.hp);
  if (!freshPlayer) { S.you.hp = Math.min(S.you.maxHp, S.you.hp + 14); }
  Object.assign(S.you, { shield: 0, poison: 0, thorns: 0, weaken: 0, reflect: 0 });
  S.deck = shuffle(buildPlayerDeck()); S.discard = []; S.hand = [];
  S.foeDeck = shuffle(opp.deck.map(id => CARD_BY_ID[id])); S.foeDiscard = []; S.foeHand = [];
  S.bloom = 0; S.lastSuit = null;
  drawCards(5); drawFoeCards(4);
  beginPlayerTurn(true);
  S.screen = 'duel';
  setBanner(`Duel ${idx + 1}: ${opp.name}`, opp.flavor);
  render();
}

function beginPlayerTurn(first = false) {
  S.turn = 'you'; S.discardUsed = false; S.discardMode = false;
  S.sapMax = Math.min(3 + Math.floor((S.round - 1) / 2), 7);
  S.sap = S.sapMax;
  if (!first) drawCards(2);
  tickStartOfTurn(S.you, 'you');
  planIntent();
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (S.hand.length >= 7) break;
    if (S.deck.length === 0) { S.deck = shuffle(S.discard); S.discard = []; }
    if (S.deck.length === 0) break;
    S.hand.push(S.deck.pop());
  }
}
function drawFoeCards(n) {
  for (let i = 0; i < n; i++) {
    if (S.foeHand.length >= 7) break;
    if (S.foeDeck.length === 0) { S.foeDeck = shuffle(S.foeDiscard); S.foeDiscard = []; }
    if (S.foeDeck.length === 0) break;
    S.foeHand.push(S.foeDeck.pop());
  }
}

/* ---------------- effects engine ---------------- */
function dealDamage(target, amount, source) {
  let dmg = Math.max(0, amount);
  const absorbed = Math.min(target.shield, dmg);
  target.shield -= absorbed; dmg -= absorbed;
  target.hp = Math.max(0, target.hp - dmg);
  return { absorbed, hpLost: dmg };
}

function applyCard(card, actorSide) {
  const me = actorSide === 'you' ? S.you : S.foe;
  const foe = actorSide === 'you' ? S.foe : S.you;
  const events = [];
  let dmg = card.dmg || 0;
  if (card.comboFinisher && actorSide === 'you') dmg += S.bloom * 3;
  if (actorSide === 'you' && dmg > 0 && S.bloom > 1) dmg += (S.bloom - 1) * 2;
  if (dmg > 0 && me.weaken > 0) { dmg = Math.max(0, dmg - me.weaken); events.push(`weakened −${me.weaken}`); me.weaken = 0; }
  if (dmg > 0) {
    const r = dealDamage(foe, dmg, actorSide);
    events.push(r.hpLost > 0 ? `−${r.hpLost} ♥` : `shield absorbed ${r.absorbed}`);
    floater(actorSide === 'you' ? 'foe' : 'you', r.hpLost > 0 ? `−${r.hpLost}` : '🛡 BLOCKED',
      r.hpLost > 0 ? '#ff8a5c' : '#aee6ff');
    if (actorSide === 'you') { S.stats.damage += r.hpLost; S.score += r.hpLost * 10; }
    sfx.hit(); shakePanel(actorSide === 'you' ? 'foe' : 'you');
    // thorns + reflect punish the attacker
    if (foe.thorns > 0) { dealDamage(me, foe.thorns); events.push(`thorns −${foe.thorns}`); floater(actorSide, `−${foe.thorns} 🌿`, '#c6f59a'); }
    if (foe.reflect > 0) { dealDamage(me, foe.reflect); events.push(`reflected −${foe.reflect}`); floater(actorSide, `−${foe.reflect} ⚙`, '#ffd27a'); foe.reflect = 0; }
  }
  if (card.shield) { me.shield += card.shield; events.push(`+${card.shield} shield`); floater(actorSide, `+${card.shield} 🛡`, '#aee6ff'); sfx.shield();
    if (actorSide === 'you') { S.stats.shielded += card.shield; S.score += card.shield * 3; } }
  if (card.heal) { const h = Math.min(card.heal, me.maxHp - me.hp); me.hp += h; events.push(`+${h} ♥`); floater(actorSide, `+${h} ♥`, '#9be15d'); sfx.heal();
    if (actorSide === 'you') { S.stats.healed += h; S.score += h * 4; } }
  if (card.poison) { foe.poison += card.poison; events.push(`poison ${foe.poison}`); floater(actorSide === 'you' ? 'foe' : 'you', `☠ ${foe.poison}`, '#c6f59a'); sfx.curse(); }
  if (card.weaken) { foe.weaken += card.weaken; events.push(`weaken ${foe.weaken}`); sfx.curse(); }
  if (card.thorns) { me.thorns = Math.max(me.thorns, card.thorns); events.push(`thorns ${card.thorns}`); }
  if (card.reflect) { me.reflect = Math.max(me.reflect, card.reflect); events.push(`reflect ${card.reflect}`); }
  if (card.sap && actorSide === 'you') { S.sap += card.sap; events.push(`+${card.sap} Sap`); sfx.sap(); }
  if (card.draw && actorSide === 'you') { drawCards(card.draw); events.push(`draw ${card.draw}`); sfx.draw(); }
  if (card.draw && actorSide === 'foe') drawFoeCards(card.draw);
  return events;
}

function tickStartOfTurn(fighter, side) {
  if (fighter.poison > 0) {
    const r = dealDamage(fighter, fighter.poison);
    floater(side, `☠ −${r.hpLost + r.absorbed}`, '#c6f59a'); sfx.curse();
    if (side === 'foe') { S.stats.poisonTicks++; S.score += (r.hpLost) * 10; }
    fighter.poison = Math.max(0, fighter.poison - 1);
  }
  // shield decays by half each round so turtling forever never works
  fighter.shield = Math.floor(fighter.shield / 2);
}

/* ---------------- player actions ---------------- */
async function playCard(idx) {
  if (S.screen !== 'duel' || S.turn !== 'you' || S.busy) return false;
  const card = S.hand[idx];
  if (!card) return false;
  if (S.discardMode) return discardForSap(idx);
  if (card.cost > S.sap) {
    sfx.blocked();
    setBanner(`Not enough Sap for ${card.name}`, `It costs ${card.cost} Sap — you have ${S.sap}. Discard a card (X) for +1 Sap.`);
    const el = document.querySelectorAll('#hand .card')[idx];
    if (el) { el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle'); }
    render();
    return false;
  }
  S.busy = true;
  S.sap -= card.cost;
  S.hand.splice(idx, 1); S.discard.push(card);
  // Bloom combo: same suit in a row builds charge; switching suit banks it as score.
  if (card.suit === S.lastSuit) S.bloom = Math.min(5, S.bloom + 1);
  else {
    if (S.bloom >= 2) { const bank = S.bloom * 25; S.score += bank; floater('you', `Bloom banked +${bank}`, '#c6f59a'); }
    S.bloom = 1;
  }
  S.lastSuit = card.suit;
  S.stats.bestBloom = Math.max(S.stats.bestBloom, S.bloom);
  S.stats.cardsPlayed++;
  if (S.bloom >= 2) sfx.combo(S.bloom);
  sfx.play();
  const el = document.querySelectorAll('#hand .card')[idx];
  if (el) el.classList.add('fly');
  await sleep(SHOT ? 0 : 260);
  const events = applyCard(card, 'you');
  setBanner(`${card.name}!`, events.join(' · ') + (S.bloom > 1 ? ` · Bloom ×${S.bloom} (+${(S.bloom - 1) * 2} dmg)` : ''));
  S.busy = false;
  render();
  checkEnd();
  return true;
}

function discardForSap(idx) {
  if (S.discardUsed || !S.hand[idx]) return false;
  const [card] = S.hand.splice(idx, 1);
  S.discard.push(card); S.sap += 1; S.discardUsed = true; S.discardMode = false;
  sfx.sap();
  setBanner(`Composted ${card.name}`, '+1 Sap. The conservatory wastes nothing.');
  render();
  return true;
}

async function endTurn() {
  if (S.screen !== 'duel' || S.turn !== 'you' || S.busy) return false;
  S.busy = true; S.turn = 'foe'; S.discardMode = false;
  setBanner(`${OPPONENTS[S.duelIndex].name} acts…`, 'Watch the telegraphed intent.');
  render();
  await sleep(SHOT ? 0 : 650);
  await aiTurn();
  if (checkEnd()) { S.busy = false; return true; }
  S.round++;
  beginPlayerTurn();
  S.busy = false;
  setBanner(`Round ${S.round} — your turn`, `Sap refilled to ${S.sap}. Bloom ×${S.bloom} still blooming.`);
  sfx.turn();
  render();
  checkEnd();
  return true;
}

/* ---------------- AI ---------------- */
function aiScore(card) {
  const opp = OPPONENTS[S.duelIndex];
  let v = (card.dmg || 0) * 1.2 + (card.shield || 0) + (card.heal || 0) * (S.foe.hp < S.foe.maxHp * 0.55 ? 1.6 : 0.3)
    + (card.poison || 0) * 2.2 + (card.weaken || 0) + (card.thorns || 0) + (card.reflect || 0)
    + (card.draw || 0) * 2 + (card.sap || 0);
  if (card.dmg && S.you.hp <= card.dmg) v += 60;                       // lethal: take it
  if (opp.smart >= 2 && S.you.shield >= 8 && card.poison) v += 6;      // poison pierces plans, not shields
  if (opp.smart >= 3 && S.foe.hp < 18 && (card.shield || card.heal)) v += 10;
  if (opp.smart === 1) v += rand() * 7;                                // Pippa is erratic
  return v - card.cost * 0.4;
}
function planIntent() {
  const affordable = S.foeHand.filter(c => c.cost <= Math.min(3 + Math.floor((S.round - 1) / 2), 7));
  S.intent = affordable.length ? [...affordable].sort((a, b) => aiScore(b) - aiScore(a))[0] : (S.foeHand[0] || null);
}
async function aiTurn() {
  tickStartOfTurn(S.foe, 'foe');
  render();
  if (S.foe.hp <= 0) return;
  drawFoeCards(2);
  let energy = Math.min(3 + Math.floor((S.round - 1) / 2), 7);
  S.foeSap = energy;
  let plays = 0;
  while (plays < 3) {
    const options = S.foeHand.filter(c => c.cost <= energy);
    if (!options.length) break;
    const card = [...options].sort((a, b) => aiScore(b) - aiScore(a))[0];
    if (plays > 0 && aiScore(card) < 3) break;
    energy -= card.cost; S.foeSap = energy;
    S.foeHand.splice(S.foeHand.indexOf(card), 1); S.foeDiscard.push(card);
    S.intent = card;
    render(true);
    sfx.play();
    await sleep(SHOT ? 0 : 720);
    const events = applyCard(card, 'foe');
    setBanner(`${OPPONENTS[S.duelIndex].name}: ${card.name}!`, events.join(' · '));
    render();
    plays++;
    if (S.you.hp <= 0 || S.foe.hp <= 0) break;
    await sleep(SHOT ? 0 : 520);
  }
  planIntent();
}

/* ---------------- win / loss ---------------- */
function checkEnd() {
  if (S.screen !== 'duel') return false;
  if (S.foe.hp <= 0) {
    S.stats.duelsWon++;
    const bonus = 300 + S.you.hp * 5 + Math.max(0, 12 - S.round) * 20;
    S.score += bonus;
    if (S.duelIndex >= OPPONENTS.length - 1) { S.screen = 'victory'; sfx.win(); petals(); }
    else { S.screen = 'intermission'; sfx.win(); }
    S.lastBonus = bonus;
    render();
    return true;
  }
  if (S.you.hp <= 0) { S.screen = 'defeat'; sfx.lose(); render(); return true; }
  return false;
}

/* ---------------- rendering ---------------- */
function setBanner(main, sub = '') { S.banner = main; S.bannerSub = sub; }
function shakePanel(side) {
  const el = $(side === 'you' ? 'you-panel' : 'foe-panel');
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}
function floater(side, text, color) {
  const layer = $('floaters');
  const el = document.createElement('div');
  el.className = 'floater'; el.textContent = text; el.style.color = color;
  const anchor = $(side === 'you' ? 'you-panel' : 'foe-panel').getBoundingClientRect();
  const stage = $('stage').getBoundingClientRect();
  el.style.left = (anchor.left - stage.left + anchor.width - 118 + rand() * 36) + 'px';
  el.style.top = (anchor.top - stage.top + 34) + 'px';
  if (SHOT) { el.style.animation = 'none'; el.style.opacity = '1'; } // staging renders hold the floater
  layer.appendChild(el);
  setTimeout(() => el.remove(), SHOT ? 60000 : 1300);
}
function petals() {
  const layer = $('floaters');
  const colors = ['#ffd23d', '#7ec850', '#ff9ecb', '#aee6ff', '#ffd27a'];
  for (let i = 0; i < 46; i++) {
    const p = document.createElement('div');
    p.className = 'petal';
    p.style.left = (rand() * 1260) + 'px'; p.style.top = (-30 - rand() * 160) + 'px';
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = (2.4 + rand() * 2.2) + 's';
    layer.appendChild(p);
    setTimeout(() => p.remove(), 5200);
  }
}

function cardHTML(card, opts = {}) {
  const suit = SUITS[card.suit];
  const big = bigNumber(card);
  return `<div class="card ${opts.mini ? 'mini' : ''} ${opts.cls || ''}" data-id="${card.id}"
    style="--suit:${suit.color};--suit-dark:${suit.dark};--suit-glow:${suit.glow}" ${opts.attrs || ''}>
    <div class="cost"><b>${card.cost}</b></div>
    <div class="suit-tag">${suitGlyph(card.suit, 20)}${suit.name}</div>
    <div class="card-name">${card.name}</div>
    <div class="motif">${cardMotif(card.suit)}</div>
    <div class="big-row"><span class="big-num">${big.n}</span><span class="big-label">${big.label}</span></div>
    <div class="card-text">${card.text}</div>
    ${opts.key ? `<div class="key-hint">${opts.key}</div>` : ''}
  </div>`;
}

function statusChips(f) {
  const chips = [];
  if (f.shield > 0) chips.push(`<span class="chip shield">🛡 Shield ${f.shield}</span>`);
  if (f.poison > 0) chips.push(`<span class="chip poison">☠ Poison ${f.poison}</span>`);
  if (f.weaken > 0) chips.push(`<span class="chip weaken">↓ Weakened ${f.weaken}</span>`);
  if (f.thorns > 0) chips.push(`<span class="chip thorns">🌿 Thorns ${f.thorns}</span>`);
  if (f.reflect > 0) chips.push(`<span class="chip thorns">⚙ Reflect ${f.reflect}</span>`);
  return chips.join('') || '<span class="chip shield" style="opacity:.45">no effects</span>';
}

function render(foePlaying = false) {
  const opp = OPPONENTS[S.duelIndex];
  $('hud-duel').textContent = `Duel ${S.duelIndex + 1} / 3`;
  $('hud-round').textContent = `Round ${S.round}`;
  $('hud-score').textContent = `Score ${S.score}`;
  const bloomEl = $('hud-bloom');
  bloomEl.textContent = S.bloom > 0 ? `✿ Bloom ×${S.bloom}${S.lastSuit ? ' · ' + SUITS[S.lastSuit].name : ''}` : '✿ Bloom ×0';
  bloomEl.classList.toggle('hot', S.bloom >= 3);
  $('btn-mute').textContent = isMuted() ? '✕ Muted' : '♪ Sound';

  $('foe-portrait').innerHTML = portraitGlyph(opp.glyph, 62);
  $('you-portrait').innerHTML = portraitGlyph('you', 62);
  $('foe-name').textContent = opp.name;
  $('foe-title').textContent = opp.title;
  $('foe-hpfill').style.width = (100 * S.foe.hp / S.foe.maxHp) + '%';
  $('foe-hptext').textContent = `♥ ${S.foe.hp} / ${S.foe.maxHp}`;
  $('you-hpfill').style.width = (100 * S.you.hp / S.you.maxHp) + '%';
  $('you-hptext').textContent = `♥ ${S.you.hp} / ${S.you.maxHp}`;
  $('foe-status').innerHTML = statusChips(S.foe);
  $('you-status').innerHTML = statusChips(S.you);

  const pips = Array.from({ length: Math.max(S.sapMax, S.sap) }, (_, i) =>
    `<span class="sap-pip ${i < S.sap ? '' : 'empty'}"></span>`).join('');
  $('sap-row').innerHTML = `Sap ${S.sap}/${S.sapMax} ${pips}`;

  $('foe-hand').innerHTML = S.foeHand.map(() => '<div class="card-back">⚙</div>').join('')
    || '<div style="font-size:17px;font-style:italic;color:#bcd8c8">hand empty</div>';
  $('intent-card').innerHTML = S.intent
    ? cardHTML(S.intent, { mini: true, cls: foePlaying ? 'foe-play' : '' })
    : '<div class="card-back" style="margin:0 auto">?</div>';

  $('deck-label').textContent = `Deck ${S.deck.length}`;
  $('discard-label').textContent = `Discard ${S.discard.length}`;
  $('banner').innerHTML = `${S.banner}${S.bannerSub ? `<span class="sub">${S.bannerSub}</span>` : ''}`;

  $('hand').innerHTML = S.hand.map((card, i) => cardHTML(card, {
    key: i + 1,
    cls: [card.cost > S.sap && S.turn === 'you' ? 'unaffordable' : '',
          S.discardMode ? 'discard-target' : '',
          i === S.focusIdx ? 'focused' : ''].join(' '),
    attrs: `data-idx="${i}" role="button" tabindex="0" aria-label="${card.name}, cost ${card.cost}"`,
  })).join('');
  document.querySelectorAll('#hand .card').forEach(el => {
    el.addEventListener('click', () => playCard(parseInt(el.dataset.idx, 10)));
    el.addEventListener('mouseenter', () => { S.focusIdx = parseInt(el.dataset.idx, 10); });
  });

  const myTurn = S.screen === 'duel' && S.turn === 'you' && !S.busy;
  $('btn-end').disabled = !myTurn;
  $('btn-discard').disabled = !myTurn || S.discardUsed;
  $('btn-discard').classList.toggle('armed', S.discardMode);
  $('btn-discard').innerHTML = S.discardMode ? '✂ Pick a card…<br><small>click / 1–6 · X cancels</small>'
    : '✂ Discard<br><small>+1 Sap · X</small>';

  renderOverlay();
}

function scoreRows() {
  const st = S.stats;
  return `<div class="score-table">
    <div class="row"><span>Damage dealt</span><b>${st.damage}</b></div>
    <div class="row"><span>Shield raised · Healing</span><b>${st.shielded} · ${st.healed}</b></div>
    <div class="row"><span>Cards played · Best Bloom</span><b>${st.cardsPlayed} · ×${st.bestBloom}</b></div>
    <div class="row"><span>Duels won</span><b>${st.duelsWon} / 3</b></div>
    <div class="row total"><span>FINAL SCORE</span><b>${S.score}</b></div></div>`;
}

function renderOverlay() {
  const ov = $('overlay');
  if (S.screen === 'duel') { ov.classList.add('hidden'); ov.innerHTML = ''; return; }
  ov.classList.remove('hidden');
  if (S.screen === 'title') {
    ov.innerHTML = `<div class="panel">
      <h1>BRASS <span class="amp">&amp;</span> BRIAR</h1>
      <div class="subtitle">Duel of the Clockwork Conservatory — a card campaign in three duels</div>
      <div class="foe-cards">${OPPONENTS.map((o, i) => `<div class="foe-card">
        ${portraitGlyph(o.glyph, 58)}
        <div class="fc-name">${i + 1}. ${o.name}</div>
        <div class="fc-meta">♥ ${o.hp} life</div>
        <div class="fc-flavor">${o.flavor}</div></div>`).join('')}</div>
      <div class="howto">
        <div><b>💧 Spend Sap.</b> Energy refills &amp; grows each round. Discard a card (X) for +1 Sap, once per turn.</div>
        <div><b>✿ Chain the Bloom.</b> Same-suit cards in a row build Bloom: +2 damage per charge. Switch suit to bank bonus score.</div>
        <div><b>⚠ Read intent.</b> Your foe's next play is face-up. Shield, poison, thorns, weaken &amp; reflect to answer it.</div>
      </div>
      <p>Four suits — ⚙ Gear · 🌿 Briar · 💧 Rain · ☀ Sun — 20 original cards. Beat all three gardeners.</p>
      <button class="big-btn" id="ov-start">▶ &nbsp;Enter the Conservatory</button>
      <p style="margin-top:10px;font-size:15px;color:#bcd8c8">Keys 1–6 play · Space ends turn · H help · M mute</p>
    </div>`;
    $('ov-start').addEventListener('click', () => { sfx.turn(); startCampaign(); });
  } else if (S.screen === 'intermission') {
    const next = OPPONENTS[S.duelIndex + 1];
    ov.innerHTML = `<div class="panel">
      <h2>✿ Duel Won! ✿</h2>
      <div class="subtitle">${OPPONENTS[S.duelIndex].name} yields the glasshouse path. Duel bonus +${S.lastBonus}.</div>
      <p>You rest among the rain barrels and mend <b style="color:#9be15d">+14 ♥</b> (now ${Math.min(S.you.maxHp, S.you.hp + 14)} / ${S.you.maxHp}).</p>
      <div class="foe-cards"><div class="foe-card">${portraitGlyph(next.glyph, 58)}
        <div class="fc-name">Next: ${next.name}</div><div class="fc-meta">♥ ${next.hp} life</div>
        <div class="fc-flavor">${next.flavor}</div></div></div>
      ${scoreRows()}
      <button class="big-btn" id="ov-next">▶ &nbsp;Duel ${S.duelIndex + 2}: ${next.name}</button>
    </div>`;
    $('ov-next').addEventListener('click', () => { sfx.turn(); startDuel(S.duelIndex + 1); });
  } else if (S.screen === 'victory') {
    ov.innerHTML = `<div class="panel">
      <h2>🏆 MASTER OF THE CONSERVATORY 🏆</h2>
      <div class="subtitle">All three gardeners yield. The great gear-window turns for you now.</div>
      ${scoreRows()}
      <button class="big-btn" id="ov-again">↻ &nbsp;Play Again</button>
      <p style="margin-top:10px;font-size:15px;color:#bcd8c8">Press R to restart any time</p>
    </div>`;
    $('ov-again').addEventListener('click', startCampaign);
  } else if (S.screen === 'defeat') {
    ov.innerHTML = `<div class="panel">
      <h2>🥀 PRUNED…</h2>
      <div class="subtitle">${OPPONENTS[S.duelIndex].name} composts your ambitions in Duel ${S.duelIndex + 1}.</div>
      <p>Tip: watch the face-up intent card, keep Shield up before big hits,
      and chain same-suit cards to grow your Bloom before switching suits to bank it.</p>
      ${scoreRows()}
      <button class="big-btn" id="ov-retry">↻ &nbsp;Retry the Campaign</button>
      <p style="margin-top:10px;font-size:15px;color:#bcd8c8">Press R to restart</p>
    </div>`;
    $('ov-retry').addEventListener('click', startCampaign);
  } else if (S.screen === 'help') {
    ov.innerHTML = `<div class="panel">
      <h2>How to Duel</h2>
      <div class="subtitle">Beat Pippa, Baron Cogvine and the Mother Conservator in order. Heal +14 ♥ between duels.</div>
      <div class="keys-table">
        <div class="row"><span>Play a card</span><b>Click · 1–6 · ←→ + Enter</b></div>
        <div class="row"><span>Discard for +1 Sap (once/turn)</span><b>X, then click / number</b></div>
        <div class="row"><span>End turn</span><b>Space</b></div>
        <div class="row"><span>Help · Mute · Restart</span><b>H · M · R</b></div>
      </div>
      <p style="text-align:left">💧 <b>Sap</b> refills each round and grows 3 → 7. Unaffordable cards grey out.<br>
      ✿ <b>Bloom:</b> consecutive same-suit plays add +2 damage per charge (max ×5);
      <b>Briar Bloom</b> cashes charges for +3 each. Switching suit banks Bloom × 25 score.<br>
      🛡 Shield absorbs damage, then halves each round. ☠ Poison ticks at turn start, then fades by 1.
      🌿 Thorns and ⚙ Reflect punish attackers. ↓ Weaken cuts the foe's next damage card.
      ⚠ The intent card shows exactly what your foe plans to play first.</p>
      <button class="big-btn" id="ov-close">✓ &nbsp;Back to the Duel</button>
    </div>`;
    $('ov-close').addEventListener('click', () => { S.screen = S.prevScreen || 'duel'; render(); });
  }
}

/* ---------------- input ---------------- */
document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); render(); return; }
  if (k === 'r') { startCampaign(); return; }
  if (k === 'h') {
    if (S.screen === 'help') { S.screen = S.prevScreen || 'duel'; }
    else { S.prevScreen = S.screen; S.screen = 'help'; }
    render(); return;
  }
  if (S.screen === 'title' && (k === 'enter' || k === ' ')) { e.preventDefault(); startCampaign(); return; }
  if ((S.screen === 'victory' || S.screen === 'defeat') && k === 'enter') { startCampaign(); return; }
  if (S.screen === 'intermission' && k === 'enter') { startDuel(S.duelIndex + 1); return; }
  if (S.screen !== 'duel') return;
  if (k >= '1' && k <= '7') { playCard(parseInt(k, 10) - 1); }
  else if (k === ' ') { e.preventDefault(); endTurn(); }
  else if (k === 'x') { toggleDiscard(); }
  else if (k === 'arrowleft') { S.focusIdx = Math.max(0, Math.min(S.focusIdx, S.hand.length - 1) - 1); render(); }
  else if (k === 'arrowright') { S.focusIdx = Math.max(0, Math.min(S.hand.length - 1, S.focusIdx + 1)); render(); }
  else if (k === 'enter') { playCard(S.focusIdx); }
});
function toggleDiscard() {
  if (S.screen !== 'duel' || S.turn !== 'you' || S.busy || S.discardUsed) return;
  S.discardMode = !S.discardMode;
  setBanner(S.discardMode ? 'Choose a card to compost' : 'Your turn',
    S.discardMode ? 'It becomes +1 Sap. X again to cancel.' : '');
  render();
}
$('btn-end').addEventListener('click', endTurn);
$('btn-discard').addEventListener('click', toggleDiscard);
$('btn-restart').addEventListener('click', startCampaign);
$('btn-mute').addEventListener('click', () => { setMuted(!isMuted()); render(); });
$('btn-help').addEventListener('click', () => {
  if (S.screen === 'help') S.screen = S.prevScreen || 'duel';
  else { S.prevScreen = S.screen; S.screen = 'help'; }
  render();
});

/* ---------------- staging for screenshots (real renders of this same code) ---------------- */
function stageShot(kind) {
  S.stats = freshStats(); S.you = freshFighter(52);
  if (kind === 'cover') {
    startDuel(1, true);
    S.round = 6; S.score = 1240; S.stats = { damage: 71, shielded: 34, healed: 16, cardsPlayed: 19, bestBloom: 4, duelsWon: 1, poisonTicks: 3 };
    S.you.hp = 38; S.you.shield = 9; S.you.thorns = 3;
    S.foe.hp = 29; S.foe.shield = 6; S.foe.poison = 3; S.foe.weaken = 2;
    S.hand = ['sunflare', 'briar-bloom', 'brass-guard', 'rain-mend', 'cog-strike'].map(id => CARD_BY_ID[id]);
    S.foeHand = ['cog-strike', 'curse-vine', 'bramble-wall', 'sun-lance'].map(id => CARD_BY_ID[id]);
    S.intent = CARD_BY_ID['sunflare'];
    S.deck = buildPlayerDeck().slice(0, 11); S.discard = buildPlayerDeck().slice(0, 8);
    S.sapMax = 5; S.sap = 4; S.bloom = 3; S.lastSuit = 'briar'; S.focusIdx = 1;
    setBanner('Thorn Jab! −5 ♥ · poison 3 · Bloom ×3', 'Baron Cogvine plans Sunflare — shield up, or finish him first?');
    render();
    floater('foe', '−12', '#ff8a5c');
    floater('you', '+9 🛡', '#aee6ff');
  } else if (kind === 'victory') {
    S.duelIndex = 2; S.round = 9; S.score = 3985;
    S.stats = { damage: 148, shielded: 86, healed: 44, cardsPlayed: 47, bestBloom: 5, duelsWon: 3, poisonTicks: 6 };
    S.foe = freshFighter(OPPONENTS[2].hp); S.foe.hp = 0; S.you.hp = 31;
    S.hand = []; S.foeHand = []; S.intent = null; S.deck = []; S.discard = [];
    S.screen = 'victory'; setBanner('Victory!', '');
    render(); petals();
  } else if (kind === 'defeat') {
    S.duelIndex = 1; S.round = 8; S.score = 1610;
    S.stats = { damage: 63, shielded: 41, healed: 20, cardsPlayed: 26, bestBloom: 4, duelsWon: 1, poisonTicks: 2 };
    S.foe = freshFighter(OPPONENTS[1].hp); S.foe.hp = 17; S.you.hp = 0;
    S.hand = []; S.foeHand = []; S.intent = null; S.deck = []; S.discard = [];
    S.screen = 'defeat'; setBanner('Defeat', '');
    render();
  }
}

/* ---------------- boot + test hooks ---------------- */
$('backdrop').innerHTML = backdropSVG();
// scale the fixed stage to fit smaller windows while keeping 1280x720 layout
function fitStage() {
  const s = Math.min(1, innerWidth / 1280, innerHeight / 720);
  $('stage').style.transform = s < 1 ? `scale(${s})` : '';
  $('stage').style.transformOrigin = 'top center';
}
addEventListener('resize', fitStage); fitStage();

S.stats = freshStats(); S.you = freshFighter(52); S.foe = freshFighter(OPPONENTS[0].hp);
S.screen = 'title';
setBanner('Welcome to the Conservatory', '');
render();
if (SHOT === 'cover' || SHOT === 'victory' || SHOT === 'defeat') stageShot(SHOT);

window.__BB = { S, startCampaign, startDuel, playCard, endTurn, discardForSap, toggleDiscard,
  CARDS, OPPONENTS, render, checkEnd };
