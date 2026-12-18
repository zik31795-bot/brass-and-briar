// Brass & Briar — original card catalogue. Four suits of the Clockwork Conservatory:
// Gear (brass machinery), Briar (thorn & curse), Rain (water & mending), Sun (light).
// Every card is an original design; numbers are tuned for a 3-duel campaign.

export const SUITS = {
  gear:  { name: 'Gear',  color: '#e8a33d', dark: '#7a4a12', glow: '#ffd27a' },
  briar: { name: 'Briar', color: '#7ec850', dark: '#2e5c1e', glow: '#c6f59a' },
  rain:  { name: 'Rain',  color: '#4db8e8', dark: '#175a7d', glow: '#aee6ff' },
  sun:   { name: 'Sun',   color: '#ffd23d', dark: '#8a6508', glow: '#fff3a6' },
};

// effect fields: dmg, shield, heal, draw, sap (gain energy), poison (per-turn curse),
// thorns (reflect while shielded stance), weaken (foe next damage reduced), reflect (one-shot riposte)
export const CARDS = [
  { id:'cog-strike',    suit:'gear',  cost:1, name:'Cog Strike',      dmg:6,  text:'Deal 6 damage.' },
  { id:'brass-guard',   suit:'gear',  cost:1, name:'Brass Guard',     shield:8, text:'Gain 8 Shield.' },
  { id:'overwind',      suit:'gear',  cost:0, name:'Overwind',        sap:2, text:'Gain 2 Sap.' },
  { id:'riposte-gear',  suit:'gear',  cost:2, name:'Riposte Gear',    shield:5, reflect:5, text:'5 Shield. Reflect next hit for 5.' },
  { id:'grand-mech',    suit:'gear',  cost:4, name:'Grand Mechanism', dmg:14, shield:6, text:'Deal 14. Gain 6 Shield.' },
  { id:'thorn-jab',     suit:'briar', cost:1, name:'Thorn Jab',       dmg:5, poison:2, text:'Deal 5. Curse: 2 poison.' },
  { id:'bramble-wall',  suit:'briar', cost:2, name:'Bramble Wall',    shield:10, thorns:3, text:'10 Shield. Thorns 3.' },
  { id:'curse-vine',    suit:'briar', cost:2, name:'Curse Vine',      poison:4, weaken:3, text:'4 poison. Weaken foe by 3.' },
  { id:'root-snare',    suit:'briar', cost:1, name:'Root Snare',      dmg:3, weaken:4, text:'Deal 3. Weaken foe by 4.' },
  { id:'briar-bloom',   suit:'briar', cost:3, name:'Briar Bloom',     dmg:8, comboFinisher:true, text:'Deal 8 + 3 per Bloom charge.' },
  { id:'rain-mend',     suit:'rain',  cost:2, name:'Rain Mend',       heal:10, text:'Heal 10 life.' },
  { id:'downpour',      suit:'rain',  cost:3, name:'Downpour',        dmg:10, draw:1, text:'Deal 10. Draw 1.' },
  { id:'mist-veil',     suit:'rain',  cost:1, name:'Mist Veil',       shield:6, draw:1, text:'6 Shield. Draw 1.' },
  { id:'surge-channel', suit:'rain',  cost:0, name:'Surge Channel',   sap:2, draw:1, text:'Gain 2 Sap. Draw 1.' },
  { id:'floodgate',     suit:'rain',  cost:4, name:'Floodgate',       dmg:16, heal:4, text:'Deal 16. Heal 4.' },
  { id:'sun-lance',     suit:'sun',   cost:2, name:'Sun Lance',       dmg:9, text:'Deal 9 damage.' },
  { id:'solar-blessing',suit:'sun',   cost:2, name:'Solar Blessing',  heal:6, shield:6, text:'Heal 6. Gain 6 Shield.' },
  { id:'dawn-draw',     suit:'sun',   cost:1, name:'Dawn Draw',       draw:2, text:'Draw 2 cards.' },
  { id:'sunflare',      suit:'sun',   cost:3, name:'Sunflare',        dmg:12, weaken:2, text:'Deal 12. Weaken foe by 2.' },
  { id:'photosynthesis',suit:'sun',   cost:1, name:'Photosynthesis',  heal:4, sap:1, text:'Heal 4. Gain 1 Sap.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

// Player starter deck: 24 cards, two copies of the workhorses, one of each finisher.
export function buildPlayerDeck() {
  const list = [
    'cog-strike','cog-strike','brass-guard','brass-guard','overwind','riposte-gear','grand-mech',
    'thorn-jab','thorn-jab','bramble-wall','curse-vine','root-snare','briar-bloom',
    'rain-mend','downpour','mist-veil','surge-channel','floodgate',
    'sun-lance','sun-lance','solar-blessing','dawn-draw','sunflare','photosynthesis',
  ];
  return list.map(id => CARD_BY_ID[id]);
}

export const OPPONENTS = [
  {
    name: 'Pippa the Pruner', title: 'Apprentice of the West Wing', hp: 34, glyph: 'pruner',
    flavor: 'She trims hedges — and challengers.',
    deck: ['thorn-jab','thorn-jab','cog-strike','brass-guard','root-snare','mist-veil','sun-lance','photosynthesis','bramble-wall','cog-strike','dawn-draw','thorn-jab','brass-guard','sun-lance','overwind','mist-veil'],
    smart: 1,
  },
  {
    name: 'Baron Cogvine', title: 'Warden of the Gear Garden', hp: 47, glyph: 'baron',
    flavor: 'Half baron, half trellis. All thorns.',
    deck: ['cog-strike','cog-strike','bramble-wall','curse-vine','riposte-gear','sunflare','rain-mend','thorn-jab','brass-guard','downpour','root-snare','solar-blessing','cog-strike','bramble-wall','surge-channel','sun-lance','curse-vine','mist-veil'],
    smart: 2,
  },
  {
    name: 'The Mother Conservator', title: 'Heart of the Glasshouse', hp: 62, glyph: 'mother',
    flavor: 'She planted the first gear. She intends to harvest you.',
    deck: ['grand-mech','floodgate','briar-bloom','sunflare','curse-vine','rain-mend','solar-blessing','bramble-wall','riposte-gear','downpour','thorn-jab','cog-strike','surge-channel','dawn-draw','sun-lance','brass-guard','curse-vine','mist-veil','root-snare','photosynthesis'],
    smart: 3,
  },
];

export function bigNumber(card) {
  if (card.dmg) return { n: card.dmg, label: 'DMG' };
  if (card.shield) return { n: card.shield, label: 'SHIELD' };
  if (card.heal) return { n: card.heal, label: 'HEAL' };
  if (card.poison) return { n: card.poison, label: 'POISON' };
  if (card.sap) return { n: '+' + card.sap, label: 'SAP' };
  if (card.draw) return { n: card.draw, label: 'DRAW' };
  return { n: '✦', label: '' };
}
