// Original procedural art: inline SVG suit glyphs, card motifs, portraits, backdrop.
// No images, no fonts, no external assets — everything drawn in code.

export function suitGlyph(suit, size = 26) {
  const paths = {
    gear: '<circle cx="20" cy="20" r="6.5" fill="none" stroke="currentColor" stroke-width="4"/>' +
      Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;const x1=20+Math.cos(a)*9,y1=20+Math.sin(a)*9,x2=20+Math.cos(a)*15,y2=20+Math.sin(a)*15;return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`}).join(''),
    briar: '<path d="M20 36 C20 24 14 20 10 12 M20 36 C20 24 26 20 30 12 M20 36 L20 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M13 18 l-5-2 M27 18 l5-2 M20 14 l0-6" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="20" cy="30" r="3.4" fill="currentColor"/>',
    rain: '<path d="M20 4 C20 4 9 18 9 26 a11 11 0 0 0 22 0 C31 18 20 4 20 4Z" fill="none" stroke="currentColor" stroke-width="4"/>' +
      '<path d="M15 27 a5 5 0 0 0 5 5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>',
    sun: '<circle cx="20" cy="20" r="8" fill="currentColor"/>' +
      Array.from({length:8},(_,i)=>{const a=i*Math.PI/4+0.39;const x1=20+Math.cos(a)*12,y1=20+Math.sin(a)*12,x2=20+Math.cos(a)*17,y2=20+Math.sin(a)*17;return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`}).join(''),
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${paths[suit] || ''}</svg>`;
}

// Per-suit card motif strip (a little scene drawn with shapes, tinted by suit colour).
export function cardMotif(suit) {
  const m = {
    gear: '<circle cx="60" cy="34" r="17" fill="none" stroke="currentColor" stroke-width="6" opacity=".85"/><circle cx="60" cy="34" r="5" fill="currentColor"/>' +
      '<circle cx="26" cy="48" r="10" fill="none" stroke="currentColor" stroke-width="5" opacity=".55"/><circle cx="96" cy="50" r="8" fill="none" stroke="currentColor" stroke-width="5" opacity=".55"/>' +
      '<path d="M6 64 Q60 50 114 64" fill="none" stroke="currentColor" stroke-width="3" opacity=".4"/>',
    briar: '<path d="M14 66 C30 40 22 26 38 8 M60 68 C58 44 66 30 60 6 M106 66 C92 42 100 24 84 8" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M30 34 l-11-5 M70 30 l11-6 M52 48 l-11-3" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="60" cy="14" r="6" fill="currentColor"/><circle cx="38" cy="12" r="4" fill="currentColor" opacity=".7"/><circle cx="84" cy="12" r="4" fill="currentColor" opacity=".7"/>',
    rain: '<path d="M20 8 q6 12 0 18 q-6-6 0-18 M60 4 q7 14 0 21 q-7-7 0-21 M100 8 q6 12 0 18 q-6-6 0-18" fill="currentColor" opacity=".8"/>' +
      '<path d="M4 52 Q24 42 44 52 T84 52 T124 52 M4 64 Q24 54 44 64 T84 64 T124 64" fill="none" stroke="currentColor" stroke-width="4" opacity=".65"/>',
    sun: '<circle cx="60" cy="40" r="17" fill="currentColor" opacity=".9"/>' +
      Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;const x1=60+Math.cos(a)*23,y1=40+Math.sin(a)*23,x2=60+Math.cos(a)*31,y2=40+Math.sin(a)*31;return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`}).join('') +
      '<path d="M6 70 Q60 58 114 70" fill="none" stroke="currentColor" stroke-width="3" opacity=".45"/>',
  };
  return `<svg viewBox="0 0 120 74" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${m[suit] || ''}</svg>`;
}

export function portraitGlyph(kind, size = 54) {
  const p = {
    pruner: '<circle cx="30" cy="24" r="13" fill="#f2c894"/><path d="M14 60 Q16 40 30 38 Q44 40 46 60Z" fill="#7ec850"/>' +
      '<path d="M17 20 Q30 4 43 20 L40 12 Q30 2 20 12Z" fill="#2e5c1e"/><circle cx="25" cy="24" r="2.2" fill="#26331c"/><circle cx="35" cy="24" r="2.2" fill="#26331c"/>' +
      '<path d="M25 31 Q30 34 35 31" fill="none" stroke="#8a4a2b" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M46 44 l10-12 M56 32 l-3 8 M56 32 l-8 2" stroke="#c9d4dc" stroke-width="3" fill="none" stroke-linecap="round"/>',
    baron: '<circle cx="30" cy="26" r="13" fill="#d9b48a"/><path d="M12 62 Q15 42 30 40 Q45 42 48 62Z" fill="#5a3a6e"/>' +
      '<rect x="19" y="2" width="22" height="15" rx="2" fill="#2c2138"/><rect x="13" y="15" width="34" height="4" rx="2" fill="#2c2138"/>' +
      '<circle cx="25" cy="26" r="2.4" fill="#1d1426"/><circle cx="35" cy="26" r="2.4" fill="#1d1426"/>' +
      '<path d="M22 35 Q30 31 38 35 L36 41 Q30 44 24 41Z" fill="#3a2c1c"/>' +
      '<circle cx="30" cy="50" r="5" fill="none" stroke="#e8a33d" stroke-width="3"/>',
    mother: '<circle cx="30" cy="25" r="13" fill="#e8c39a"/><path d="M10 62 Q14 40 30 38 Q46 40 50 62Z" fill="#175a7d"/>' +
      '<path d="M16 22 Q18 4 30 4 Q42 4 44 22 Q38 12 30 12 Q22 12 16 22Z" fill="#7ec850"/>' +
      '<circle cx="25" cy="25" r="2.4" fill="#12303a"/><circle cx="35" cy="25" r="2.4" fill="#12303a"/>' +
      '<path d="M25 32 Q30 35 35 32" fill="none" stroke="#8a4a2b" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="30" cy="50" r="6" fill="#ffd23d"/><path d="M30 40 v-4 M30 64 v-4 M20 50 h-4 M44 50 h-4" stroke="#ffd23d" stroke-width="3" stroke-linecap="round"/>',
    you: '<circle cx="30" cy="24" r="13" fill="#f2c894"/><path d="M13 62 Q16 40 30 38 Q44 40 47 62Z" fill="#b4552d"/>' +
      '<path d="M16 21 Q30 6 44 21 L44 16 Q30 4 16 16Z" fill="#7a4a12"/>' +
      '<circle cx="25" cy="24" r="2.2" fill="#26331c"/><circle cx="35" cy="24" r="2.2" fill="#26331c"/>' +
      '<path d="M25 31 Q30 34 35 31" fill="none" stroke="#8a4a2b" stroke-width="2.4" stroke-linecap="round"/>',
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 60 64" aria-hidden="true">${p[kind] || p.you}</svg>`;
}

// Conservatory backdrop: glass arches, a great gear-window, vines. Pure SVG, fixed layer.
export function backdropSVG() {
  const arches = [90, 330, 570, 810, 1050].map(x =>
    `<path d="M${x} 720 L${x} 250 Q${x} 90 ${x + 110} 90 Q${x + 220} 90 ${x + 220} 250 L${x + 220} 720" fill="rgba(160,220,235,.07)" stroke="rgba(232,163,61,.35)" stroke-width="5"/>` +
    `<path d="M${x + 110} 90 L${x + 110} 720 M${x} 330 L${x + 220} 330" stroke="rgba(160,220,235,.14)" stroke-width="3"/>`).join('');
  const gear = (cx, cy, r, o) =>
    `<g opacity="${o}" stroke="#e8a33d" fill="none"><circle cx="${cx}" cy="${cy}" r="${r}" stroke-width="10"/>` +
    Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return `<line x1="${(cx+Math.cos(a)*(r+2)).toFixed(0)}" y1="${(cy+Math.sin(a)*(r+2)).toFixed(0)}" x2="${(cx+Math.cos(a)*(r+22)).toFixed(0)}" y2="${(cy+Math.sin(a)*(r+22)).toFixed(0)}" stroke-width="13" stroke-linecap="round"/>`}).join('') +
    `<circle cx="${cx}" cy="${cy}" r="${r * 0.35}" stroke-width="7"/></g>`;
  const vines = '<path d="M-10 120 Q180 60 300 150 T640 120 T980 160 T1300 110" fill="none" stroke="rgba(126,200,80,.4)" stroke-width="6"/>' +
    '<path d="M-10 660 Q260 600 520 665 T1050 650 T1300 670" fill="none" stroke="rgba(126,200,80,.3)" stroke-width="6"/>' +
    Array.from({length:26},(_,i)=>{const x=40+i*50,y=118+Math.sin(i*1.7)*34;return `<ellipse cx="${x}" cy="${y.toFixed(0)}" rx="13" ry="7" fill="rgba(126,200,80,.45)" transform="rotate(${(i*37)%70-35} ${x} ${y.toFixed(0)})"/>`}).join('');
  return `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${arches}${gear(640, 300, 150, 0.16)}${gear(150, 560, 70, 0.12)}${gear(1140, 540, 84, 0.12)}${vines}</svg>`;
}
