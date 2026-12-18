// 2D 그림 (그래픽 V2): 3D 장면과 같은 각도(등각 30°)·빛(왼쪽 위)·고정 색.
// 화면 색(테마)과 달리 그림 색은 밝은·어두운 테마에서 같다. 결과는 SVG 문자열 (내부 상수로만 만듦, 이름표는 esc).
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const ART = { floor: '#d6cbb8', wall: '#ece6dc', wood: '#b98f5f', metal: '#8e939b', dark: '#30343b', screen: '#1b2534', pcb: '#2f6b4f', paper: '#f6f2ea',
  accent: '#4a7fd1', ok: '#3f9a5c', warn: '#d29a2c', bad: '#c0473b', idle: '#8a8f98', rug: '#b9c6da', skin: '#d8c4ad' };
// 고객 업종 배지 색: 같은 업종은 늘 같은 색 (글자 없이 구별). 화면에서는 옅게 섞어 씀
export const TINT = { store: '#c9822e', cup: '#8a5a3c', gift: '#c0567a', flower: '#5f9a4e', bowl: '#d0603a', cart: '#3d8fb0', phone: '#5b6ee1',
  shield: '#2f8f7f', truck: '#7a6bb3', building: '#6f7f91', factory: '#8c7a4a', book: '#a0523d', wrench: '#5c8a99' };

const hex = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim()); return m ? m[1] : '888888'; };
export function shade(c, k) {   // k > 0 밝게, k < 0 어둡게
  const n = parseInt(hex(c), 16), to = k > 0 ? 255 : 0, a = Math.abs(k);
  return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - a) + to * a).toString(16).padStart(2, '0')).join('');
}
const faces = c => [shade(c, 0.18), c, shade(c, -0.22)];   // 위(가장 밝게)·왼쪽(빛 받는 면)·오른쪽(그늘)

// 아이소메트릭 그리기: X는 오른쪽 아래, Y는 왼쪽 아래, Z는 위. 뒤에서 앞으로(X+Y 작은 것부터) 그린다
export function isoArt(w, h, s, ox, oy) {
  const P = (X, Y, Z) => [ox + (X - Y) * 0.866 * s, oy + (X + Y) * 0.5 * s - Z * s];
  const pt = (x, y, z) => P(x, y, z).map(v => v.toFixed(1)).join(',');
  const parts = [], mtx = (a, b, c, d, X, Y, Z) => { const [x0, y0] = P(X, Y, Z); return `matrix(${a.toFixed(2)} ${b.toFixed(2)} ${c.toFixed(2)} ${d.toFixed(2)} ${x0.toFixed(1)} ${y0.toFixed(1)})`; };
  const api = {
    box(X, Y, Z, bw, bd, bh, color) {
      const [t, l, r] = faces(color);
      parts.push({ k: X + Y + Z * 0.01, svg: `<polygon points="${[pt(X, Y, Z + bh), pt(X + bw, Y, Z + bh), pt(X + bw, Y + bd, Z + bh), pt(X, Y + bd, Z + bh)].join(' ')}" fill="${t}"/>`
        + `<polygon points="${[pt(X, Y + bd, Z), pt(X + bw, Y + bd, Z), pt(X + bw, Y + bd, Z + bh), pt(X, Y + bd, Z + bh)].join(' ')}" fill="${l}"/>`
        + `<polygon points="${[pt(X + bw, Y, Z), pt(X + bw, Y + bd, Z), pt(X + bw, Y + bd, Z + bh), pt(X + bw, Y, Z + bh)].join(' ')}" fill="${r}"/>` });
      return api;
    },
    // 면 위의 평면 도형: (X,Y,Z)가 원점. onLeft는 y = Y 면(u = X 방향, v = 위), onRight는 x = X 면(u = Y 방향), onTop은 윗면(u = X, v = Y)
    onLeft(X, Y, Z, svg, k = 0) { parts.push({ k: X + Y + Z * 0.01 + 0.002 + k, svg: `<g transform="${mtx(0.866 * s, 0.5 * s, 0, -s, X, Y, Z)}">${svg}</g>` }); return api; },
    onRight(X, Y, Z, svg, k = 0) { parts.push({ k: X + Y + Z * 0.01 + 0.002 + k, svg: `<g transform="${mtx(-0.866 * s, 0.5 * s, 0, -s, X, Y, Z)}">${svg}</g>` }); return api; },
    onTop(X, Y, Z, svg, k = 0) { parts.push({ k: X + Y + Z * 0.01 + 0.002 + k, svg: `<g transform="${mtx(0.866 * s, 0.5 * s, -0.866 * s, 0.5 * s, X, Y, Z)}">${svg}</g>` }); return api; },
    flat(svg, k = 99) { parts.push({ k, svg }); return api; },
    P,
    svg: (label, cls = '') => `<svg class="art ${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${parts.sort((a, b) => a.k - b.k).map(p => p.svg).join('')}</svg>`,
  };
  return api;
}
const c = ART;
const dot = (col, r = 0.05) => `<circle r="${r}" fill="${col}"/>`;

// ── 장비 5종 (3D 모델과 같은 형태). viewBox 120×100 ──
export function deviceArt(type, label = '') {
  const a = isoArt(120, 100, 28, 60, 66), led = (x, y, z, col) => a.onLeft(x, y, z, dot(col, 0.045), 0.01);
  a.box(-0.8, -0.8, -0.05, 1.6, 1.6, 0.05, shade(c.floor, -0.04));
  if (type === 'H00') { a.box(-0.45, -0.3, 0, 0.9, 0.6, 0.06, c.pcb); for (const [x, y] of [[-0.3, -0.15], [0.05, -0.2], [0.15, 0.05]]) a.box(x, y, 0.06, 0.2, 0.2, 0.08, c.dark); led(-0.4, 0.3, 0.12, c.ok); }
  else if (type === 'H01') { a.box(-0.45, -0.45, 0, 0.9, 0.9, 0.32, shade(c.metal, 0.35)); a.onLeft(-0.35, 0.45, 0.12, `<rect width=".5" height=".05" fill="${c.dark}"/>`); led(0.3, 0.45, 0.16, c.ok); }
  else if (type === 'H02') { a.box(-0.3, -0.55, 0, 0.6, 1.1, 1.25, c.dark); a.onRight(0.3, -0.4, 0.25, `<rect width=".8" height=".8" fill="${shade(c.accent, -0.35)}" opacity=".85"/>`); for (const z of [0.35, 0.85]) a.onLeft(0, 0.55, z, `<circle r=".2" fill="${shade(c.metal, -0.1)}"/><circle r=".07" fill="${c.dark}"/>`); led(-0.2, 0.55, 1.12, c.accent); }
  else if (type === 'H03') { a.box(-0.4, -0.6, 0, 0.8, 1.2, 1.4, shade(c.metal, 0.25)); for (let i = 0; i < 6; i++) a.onLeft(-0.3, 0.6, 0.2 + i * 0.15, `<rect width=".6" height=".05" fill="${c.dark}"/>`); a.box(-0.3, -0.4, 1.4, 0.1, 0.8, 0.06, c.metal); a.box(0.2, -0.4, 1.4, 0.1, 0.8, 0.06, c.metal); led(-0.3, 0.6, 1.28, c.ok); }
  else { a.box(-0.55, -0.6, 0, 1.1, 1.2, 1.7, c.dark); for (let i = 0; i < 4; i++) { a.box(-0.48, -0.5, 0.12 + i * 0.38, 0.96, 1.08, 0.3, shade(c.dark, 0.12)); a.onLeft(-0.4, 0.58, 0.3 + i * 0.38, `<rect width=".7" height=".04" fill="${i % 2 ? c.accent : c.ok}"/>`, 0.02); } }
  return a.svg(label || type, 'art-dev');
}

// ── 의뢰 종류 17개: 작은 크기(약 80px)에서도 모양·색으로 구별되게. viewBox 160×104 ──
const bubble = (x, y, w, col = c.accent) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="16" rx="8" fill="${c.paper}" stroke="${col}" stroke-width="1.5"/><circle cx="${w / 2 - 6}" cy="8" r="1.8" fill="${col}"/><circle cx="${w / 2}" cy="8" r="1.8" fill="${col}"/><circle cx="${w / 2 + 6}" cy="8" r="1.8" fill="${col}"/></g>`;
const KINDS = {
  reg: a => { a.box(-1.5, 0.2, 0, 1.8, 0.7, 0.65, c.wood).box(-1.5, 0.2, 0.65, 1.8, 0.7, 0.05, shade(c.wood, 0.2)); [[0.45, 0.4], [0.85, 0.7], [1.25, 1.15]].forEach(([x, h], i) => a.box(-1.45 + i * 0.45, -1.2, 0, 0.32, 0.32, h, i === 2 ? c.accent : shade(c.accent, 0.5))); a.box(0.6, -0.1, 0, 0.55, 0.55, 0.55, shade(c.wood, 0.35)).box(0.6, 0.6, 0, 0.55, 0.55, 0.4, shade(c.wood, 0.25)); },
  cls: a => { a.box(-1.6, -0.35, 0, 1.9, 0.6, 0.32, c.dark); [-1.4, -0.85, -0.3].forEach(x => a.box(x, -0.25, 0.32, 0.35, 0.35, 0.3, shade(c.wood, 0.3))); a.box(0.55, -1.25, 0, 0.8, 0.8, 0.55, c.ok).onTop(0.62, -1.18, 0.55, `<rect width=".66" height=".66" fill="${shade(c.ok, -0.35)}"/>`); a.box(0.55, 0.35, 0, 0.8, 0.8, 0.55, c.bad).onTop(0.62, 0.42, 0.55, `<rect width=".66" height=".66" fill="${shade(c.bad, -0.35)}"/>`); },
  clean: a => { [[-1.5, -0.9, 0.3, c.warn], [-1.1, -1.3, 0.5, c.accent], [-1.4, -0.3, 0.2, c.bad], [-0.9, -0.7, 0.35, c.metal], [-0.7, -1.4, 0.25, c.ok]].forEach(([x, y, h, col]) => a.box(x, y, 0, 0.36, 0.36, h, shade(col, 0.15))); for (let i = 0; i < 3; i++) a.box(0.45, 0.1, i * 0.27, 0.95, 0.95, 0.24, shade(c.accent, 0.55 - i * 0.12)); a.onTop(-0.6, 0.2, 0, `<path d="M0 .1h.6M.45 0l.15 .1-.15 .1" stroke="${c.dark}" stroke-width=".07" fill="none"/>`, -1); },
  region: a => { const shop = (x, y, col) => a.box(x, y, 0, 0.85, 0.85, 0.65, c.wall).box(x - 0.05, y - 0.05, 0.65, 0.95, 0.95, 0.12, col); shop(-1.5, -1.3, c.accent); shop(0.55, 0.35, c.ok); a.onTop(-0.6, -0.4, 0, `<path d="M0 0L1.1 .75" stroke="${c.dark}" stroke-width=".06" stroke-dasharray=".14 .1"/>`, -1); const [x, y] = a.P(1.0, 0.8, 1.35); a.flat(`<path d="M${x} ${y + 12}c-5-6-8-9-8-13a8 8 0 0 1 16 0c0 4-3 7-8 13z" fill="${c.bad}"/><circle cx="${x}" cy="${y - 1}" r="3" fill="${c.paper}"/>`); },
  mlp: a => { a.box(-1.2, -0.9, 0, 1.5, 1.3, 1.0, shade(c.metal, 0.15)); [0.2, 0.6, 1.0].forEach(x => a.onLeft(-1.2 + x, 0.4, 0.55, `<circle r=".14" fill="${c.paper}"/><path d="M0 0l.09-.08" stroke="${c.dark}" stroke-width=".04"/>`)); a.box(-0.65, -0.45, 1.0, 0.35, 0.35, 0.35, c.warn); a.onRight(0.3, -0.7, 0.2, `<path d="M0 .4l.15-.15.15.25.15-.4.15.3.15-.1" stroke="${c.bad}" stroke-width=".06" fill="none"/>`); a.box(0.7, 0.4, 0, 0.6, 0.6, 0.12, c.dark); },
  vision: a => { a.box(-1.5, -0.6, 0, 2.2, 1.3, 0.5, c.wood); [c.paper, shade(c.accent, 0.6), c.paper].forEach((col, i) => a.box(-1.3 + i * 0.22, -0.4 + i * 0.12, 0.5 + i * 0.05, 0.85, 0.65, 0.04, col)); a.box(0.15, -0.35, 0.5, 0.5, 0.42, 0.38, c.dark).onLeft(0.4, 0.07, 0.69, `<circle r=".13" fill="${shade(c.metal, 0.2)}"/><circle r=".06" fill="${c.dark}"/>`, 0.5); [c.ok, c.warn, c.ok].forEach((col, i) => a.box(1.0, -1.3 + i * 0.55, 0, 0.32, 0.32, 0.18 + i * 0.08, col)); },
  lm: a => { a.box(-1.5, -0.5, 0, 1.9, 1.1, 0.5, c.wood).box(-1.0, -0.3, 0.5, 1.0, 0.12, 0.8, c.dark); a.onLeft(-0.95, -0.18, 0.56, `<rect width=".9" height=".66" fill="${c.screen}"/><rect x=".1" y=".42" width=".5" height=".08" fill="${c.accent}"/><rect x=".1" y=".26" width=".7" height=".06" fill="${shade(c.screen, 0.3)}"/>`, 0.5); for (let i = 0; i < 5; i++) a.box(0.75, -1.5 + i * 0.36, 0, 0.28, 0.28, 0.28, i === 4 ? c.accent : shade(c.metal, i % 2 ? 0.2 : 0.45)); a.flat(bubble(104, 6, 40)); },
  sft: a => { [0, 1, 2].forEach(i => a.box(-1.55 + i * 0.06, -1.1 + i * 0.05, i * 0.06, 0.85, 1.05, 0.05, c.paper)); a.onTop(-0.55, -0.55, 0, `<path d="M0 .1h.55M.42 0l.13 .1-.13 .1" stroke="${c.dark}" stroke-width=".06" fill="none"/>`, -1); a.box(0.25, -0.35, 0, 1.15, 1.35, 0.08, c.paper); a.onTop(0.25, -0.35, 0.08, `<path d="M.12 .2h.9M.12 .45h.9M.12 .7h.9M.12 .95h.9M.4 .1v1.15" stroke="${c.metal}" stroke-width=".035"/><rect x=".75" y=".22" width=".2" height=".16" fill="${c.ok}"/>`); },
  rag: a => { a.box(-1.5, -1.1, 0, 0.55, 1.7, 1.35, c.wood); [c.accent, c.ok, c.warn, c.bad, c.accent].forEach((col, i) => a.onRight(-0.95, -1.0 + i * 0.3, 0.1, `<rect width=".22" height=".5" fill="${col}"/>`, 0.1)); [0, 1].forEach(i => a.onRight(-0.95, -1.0 + i * 0.5, 0.72, `<rect width=".35" height=".48" fill="${i ? c.metal : c.paper}"/>`, 0.1)); a.box(0.2, 0.1, 0, 0.9, 0.7, 0.18, c.paper).box(0.25, 0.15, 0.18, 0.8, 0.6, 0.12, shade(c.paper, -0.05)); const [x, y] = a.P(0.6, 0.4, 0.75); a.flat(`<circle cx="${x}" cy="${y}" r="9" fill="${c.paper}" fill-opacity=".6" stroke="${c.dark}" stroke-width="2.5"/><path d="M${x + 6} ${y + 6}l7 7" stroke="${c.dark}" stroke-width="3" stroke-linecap="round"/>` + bubble(112, 8, 36, c.ok)); },
  distill: a => { a.box(-1.5, -1.2, 0, 1.1, 1.1, 1.55, c.dark).onLeft(-1.4, -0.1, 1.2, `<rect width=".9" height=".08" fill="${c.accent}"/>`); a.box(0.75, 0.35, 0, 0.6, 0.6, 0.55, c.accent).onLeft(0.85, 0.95, 0.4, `<rect width=".4" height=".06" fill="${c.paper}"/>`); a.onTop(-0.3, -0.3, 0, `<path d="M0 0L.85 .5M.66 .52l.19-.02-.08-.17" stroke="${c.dark}" stroke-width=".06" fill="none" stroke-dasharray=".12 .08"/>`, -1); },
  code: a => { a.box(-1.5, -0.5, 0, 1.9, 1.1, 0.5, c.wood).box(-1.0, -0.3, 0.5, 1.0, 0.12, 0.8, c.dark); a.onLeft(-0.95, -0.18, 0.56, `<rect width=".9" height=".66" fill="${shade(c.dark, 0.15)}"/><rect x=".08" y=".1" width=".3" height=".06" fill="${c.ok}"/><rect x=".18" y=".24" width=".45" height=".06" fill="${c.accent}"/><rect x=".18" y=".38" width=".28" height=".06" fill="${c.warn}"/><rect x=".08" y=".52" width=".16" height=".06" fill="${c.ok}"/>`, 0.5); [c.ok, c.ok, c.bad, c.ok].forEach((col, i) => a.box(0.75, -1.5 + i * 0.42, 0, 0.3, 0.3, 0.2, col)); },
  patch: a => { a.box(-1.5, -1.2, 0, 1.3, 1.6, 0.08, c.paper).onTop(-1.5, -1.2, 0.08, `<path d="M.15 .25h.9M.15 .45h.7M.15 1.15h.8M.15 1.35h.55" stroke="${c.metal}" stroke-width=".05"/><rect x=".1" y=".66" width="1.1" height=".16" fill="${shade(c.bad, 0.45)}"/><rect x=".1" y=".86" width="1.1" height=".16" fill="${shade(c.ok, 0.45)}"/>`); a.box(0.4, 0.2, 0, 0.9, 0.9, 0.45, c.metal).box(0.35, 0.15, 0.45, 1.0, 1.0, 0.1, c.accent).box(0.7, 0.55, 0.55, 0.3, 0.3, 0.12, c.dark); },
  defect: a => { a.box(-1.7, -0.35, 0, 3.2, 0.7, 0.3, c.dark); [-1.5, -0.8, -0.1, 0.6].forEach((x, i) => { a.box(x, -0.2, 0.3, 0.4, 0.4, 0.3, i === 2 ? shade(c.paper, -0.06) : c.paper); if (i === 2) a.onTop(x, -0.2, 0.6, `<path d="M.08 .1l.24 .2M.14 .3l.1-.12" stroke="${c.bad}" stroke-width=".06"/>`); }); a.box(-0.05, -1.25, 0, 0.12, 0.12, 1.5, c.metal).box(-0.25, -1.2, 1.5, 0.5, 0.55, 0.32, c.dark).onLeft(-0.1, -0.65, 1.66, `<circle r=".12" fill="${shade(c.metal, 0.2)}"/><circle r=".05" fill="${c.dark}"/>`, 0.5); },
  gen: a => { a.box(-1.4, -0.2, 0, 1.5, 0.12, 1.25, c.wood).onLeft(-1.33, -0.08, 0.07, `<rect width="1.36" height="1.1" fill="${shade(c.accent, 0.65)}"/><path d="M0 1.1L.42 .55.72 .82 1 .6 1.36 .95V1.1z" fill="${shade(c.ok, 0.2)}"/><circle cx="1.02" cy=".3" r=".13" fill="${c.warn}"/>`, 0.5); [c.warn, c.bad, c.ok].forEach((col, i) => a.box(0.6, -1.4 + i * 0.6, 0, 0.45, 0.07, 0.55, shade(col, 0.3))); },
  long: a => { for (let i = 0; i < 8; i++) a.box(-1.4, -1.0, i * 0.13, 1.2, 1.5, 0.12, i % 2 ? c.paper : shade(c.paper, -0.05)); [[0.06, c.ok], [0.5, c.warn], [0.94, c.ok]].forEach(([z, col]) => a.box(-0.24, -0.55, z, 0.22, 0.3, 0.07, col)); a.box(0.55, 0.35, 0, 0.8, 0.65, 0.06, c.paper).onTop(0.55, 0.35, 0.06, `<path d="M.12 .15h.55M.12 .32h.45M.12 .49h.5" stroke="${c.metal}" stroke-width=".05"/>`); },
  legacy: a => { a.box(-0.7, -0.7, 0, 1.3, 1.3, 0.85, shade(c.wood, 0.15)).onTop(-0.7, -0.7, 0.85, `<path d="M.65 0v1.3M0 .65h1.3" stroke="${c.accent}" stroke-width=".14"/>`); a.onLeft(-0.55, 0.6, 0.3, `<rect width=".45" height=".28" rx=".04" fill="${c.paper}"/>`); const [x, y] = a.P(-0.05, -0.05, 1.6); a.flat(`<path d="M${x} ${y - 10}l-8 9h5v9h6v-9h5z" fill="${c.ok}"/>`); },
  student: a => { a.box(-0.6, -0.45, 0, 1.2, 0.9, 0.08, c.pcb); [[-0.4, -0.2], [0.05, -0.3], [0.2, 0.1]].forEach(([x, y]) => a.box(x, y, 0.08, 0.26, 0.26, 0.1, c.dark)); a.onLeft(-0.5, 0.45, 0.04, dot(c.ok, 0.05), 0.1); a.flat(bubble(96, 14, 40, c.ok)); },
};
export function kindArt(tpl, label = '') {
  const a = isoArt(160, 104, 20, 80, 62);
  a.box(-1.75, -1.75, -0.07, 3.5, 3.5, 0.07, shade(c.floor, 0.12));
  (KINDS[tpl] || KINDS.reg)(a);
  return a.svg(label || tpl, 'art-kind');
}

// ── 직원 3종 얼굴 (48×48): 역할 색 + 소품 (창업자 넥타이, 데이터 헤드셋, ML 안경) ──
export function avatar(role, label = '') {
  const col = { founder: c.accent, data: c.ok, ml: c.warn }[role] || c.accent, dk = shade(col, -0.5), ink = '#2a2d33';
  const acc = role === 'founder' ? `<path d="M20 35l4 5 4-5" fill="${c.paper}"/><path d="M23 37.5h2l1 7-2 2-2-2z" fill="${dk}"/>`
    : role === 'data' ? `<path d="M14.5 20a9.5 9.5 0 0 1 19 0" fill="none" stroke="${ink}" stroke-width="2"/><rect x="12.5" y="18" width="4.5" height="7" rx="2.2" fill="${ink}"/><rect x="31" y="18" width="4.5" height="7" rx="2.2" fill="${ink}"/><path d="M14.5 25q0 5 6 5" fill="none" stroke="${ink}" stroke-width="1.5"/>`
    : `<circle cx="20" cy="21" r="3.2" fill="none" stroke="${ink}" stroke-width="1.6"/><circle cx="28" cy="21" r="3.2" fill="none" stroke="${ink}" stroke-width="1.6"/><path d="M23.2 21h1.6" stroke="${ink}" stroke-width="1.6"/>`;
  return `<svg class="art art-av" viewBox="0 0 48 48" role="img" aria-label="${esc(label || role)}"><circle cx="24" cy="24" r="24" fill="${shade(col, 0.75)}"/>`
    + `<path d="M7 48c2-9 8.5-13.5 17-13.5S39 39 41 48z" fill="${col}"/><circle cx="24" cy="21" r="8.5" fill="${c.skin}"/>`
    + `<path d="M15.5 19.5c.5-6.5 4.5-10 8.5-10s8 3.5 8.5 10c-2.5-2.5-5.5-3.5-8.5-3.5s-6 1-8.5 3.5z" fill="${dk}"/>${acc}</svg>`;
}
