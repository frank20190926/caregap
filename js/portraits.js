'use strict';
// Original inline illustrations. The shared scene contains only geometric paths.
function portrait(p) {
  const cat=p.Type===2, k=p.index%5;
  const coat=['#ce7749','#ebaa58','#473047','#ac7360','#766083'][k];
  const patch=['#863f34','#b45434','#332035','#70443b','#4b3359'][k];
  const paper=['#f7d7bc','#fce6be','#e4d9f1','#f5d9dc','#d9e0f5'][k];
  const line='#311b32', milk='#fff5dd';
  const pet=(x,y,size,flip)=>`<g transform="translate(${x} ${y}) scale(${flip*size} ${size})">
    <path fill="${coat}" d="M-64 104Q-62 28 0 29Q62 28 64 104"/>
    <path fill="${milk}" d="M-33 99Q-23 49 0 50Q32 56 35 100"/>
    <path fill="#8b3253" d="M-50 40Q0 53 50 40L45 57Q0 69 -45 57Z"/>
    <circle cy="67" r="9" fill="#ffca65"/>
    ${cat?`<path fill="${coat}" d="M-61 0L-57 -66Q-55 -75 -22 -43L22 -43Q57 -77 58 -64L62 0Z"/><path fill="#ec9981" d="M-52 -20L-50 -54L-30 -32M52 -20L50 -54L30 -32"/>`:''}
    <path fill="${coat}" d="M-63 7C-63 -71 63 -71 63 7C67 75 -67 75 -63 7Z"/>
    ${cat?`<path d="M-19 -39L-12 -25M0 -42V-24M19 -39L12 -25" fill="none" stroke="${patch}" stroke-width="6" stroke-linecap="round"/>`:`<path fill="${patch}" d="M-34 -39Q-68 -45 -81 13Q-83 40 -57 27Q-47 19 -34 -39M33 -38Q70 -46 81 13Q80 39 57 27Q47 16 33 -38"/><path fill="${milk}" d="M-5 -48Q0 -49 6 -48L18 20H-18Z"/>`}
    <ellipse cy="28" rx="31" ry="24" fill="${milk}"/>
    ${[-1,1].map(f=>`<g transform="scale(${f} 1)"><ellipse cx="28" cy="3" rx="6" ry="8" fill="${line}"/><circle cx="26" cy="0" r="2.1" fill="white"/><ellipse cx="40" cy="17" rx="8" ry="4" fill="#f28f77"/>${cat?`<path d="M36 24L74 20M36 30L71 36" stroke="${line}" stroke-width="2.3"/>`:''}</g>`).join('')}
    <path d="M-12 15Q0 10 12 15Q12 22 0 25Q-12 21 -12 15" fill="${line}"/>
    <path d="M0 22V29Q-6 38 -13 30M0 29Q6 38 13 30" fill="none" stroke="${line}" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  return `<svg class="portrait" viewBox="0 0 400 185" role="img" aria-label="Illustration of ${p.id}" style="background:${paper}">
    <circle cx="195" cy="122" r="105" fill="#fff9eb" opacity=".6"/>
    <path fill="${patch}" opacity=".14" d="M0 120Q58 87 189 150Q336 93 400 126V185H0Z"/>
    <path fill="${patch}" opacity=".55" d="M60 32q0 14 12 14q-12 0 -12 14q0 -14 -12 -14q12 0 12 -14M328 66q0 10 10 10q-10 0 -10 10q0 -10 -10 -10q10 0 10 -10"/>
    <path d="M289 45C263 28 286 17 289 29C299 15 312 31 289 45" fill="#ba4a53"/>
    ${pet(200,96,1,1)}${p.Quantity>1?pet(100,129,.68,-1):''}${p.Quantity>2?pet(301,127,.7,1):''}</svg>`;
}
