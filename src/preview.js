// 그래픽 시안 V1 (임시 화면, 설정 → "그래픽 시안 V1"): 아트 방향을 정하기 위한 시안 3장 + 아트 규칙.
// 게임 상태는 읽기만 한다. 방향이 정해지면 본 작업(V2~V3)으로 옮기고 이 파일과 preview.css는 지운다.
// three.js와 Pretendard 글꼴은 시안에서만 CDN에서 불러온다. 본 작업에서는 파일로 넣어 오프라인에서도 동작하게 한다.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
const FONT_URL = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888888';
const won = n => `${Math.round(n).toLocaleString('ko-KR')}C`;
const mins = sec => (sec >= 3600 ? `${Math.floor(sec / 3600)}시간 ${Math.round((sec % 3600) / 60)}분` : sec >= 60 ? `${Math.round(sec / 60)}분` : `${Math.ceil(sec)}초`);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const icon = n => `<svg class="pv-i" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
let G, dlg, cleanup = null;

export function openPreview(game) {
  G = game;
  for (const [href, k] of [['preview.css?v=0.5.3', 'css'], [FONT_URL, 'font']]) if (!document.querySelector(`link[data-pvk="${k}"]`)) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset.pvk = k; document.head.append(l);
  }
  dlg = document.createElement('dialog'); dlg.className = 'pv'; dlg.setAttribute('aria-label', '그래픽 시안 V1');
  // vsf-ignore: 고정 문자열만 넣음 (사용자 입력 없음)
  dlg.innerHTML = `<div class="pv-wrap"><header class="pv-head"><div class="pv-title"><b>그래픽 시안 V1</b><span class="pv-tag">임시 화면 · 방향 확인용</span></div>
    <div class="pv-tabs" role="tablist">${[['scene', '1 연구소 장면'], ['cards', '2 의뢰 카드'], ['board', '3 결과 보드'], ['rules', '아트 규칙']].map(([k, t]) => `<button role="tab" data-pv="tab" data-k="${k}">${t}</button>`).join('')}</div>
    <button class="pv-x" data-pv="close" aria-label="닫기">${icon('x')}</button></header><main class="pv-body" id="pv-body"></main></div>`;
  document.body.append(dlg);
  // 닫기 버튼·Esc에서 바로 정리한다 (close 이벤트가 늦거나 오지 않는 환경이 있어 대비책으로만 둠)
  dlg.addEventListener('cancel', e => { e.preventDefault(); closePv(); });
  dlg.addEventListener('close', closePv);
  dlg.addEventListener('click', e => {
    const t = e.target.closest('[data-pv]'); if (!t) return;
    if (t.dataset.pv === 'close') closePv(); else if (t.dataset.pv === 'tab') show(t.dataset.k); else if (t.dataset.pv === 'lab') sceneApi?.setMode(t.dataset.k);
  });
  dlg.showModal();
  show('scene');
}
function closePv() {
  try { cleanup?.(); } finally { cleanup = null; sceneApi = null; if (dlg && dlg.isConnected) { if (dlg.open) dlg.close(); dlg.remove(); } }
}
let sceneApi = null;   // 시안 1의 단계 전환 버튼이 부르는 함수
function show(k) {
  cleanup?.(); cleanup = null; sceneApi = null;
  for (const b of dlg.querySelectorAll('[data-pv=tab]')) b.setAttribute('aria-selected', String(b.dataset.k === k));
  const body = dlg.querySelector('#pv-body'); body.scrollTop = 0;
  // vsf-ignore: 콘텐츠 상수로 만든 화면, 문자열 값은 모두 esc()를 거침
  body.innerHTML = { scene: sceneHtml, cards: cardsHtml, board: boardHtml, rules: rulesHtml }[k]();
  if (k === 'scene') mountScene(body.querySelector('#pv-stage'));
}

// ── 공통: 2D 아이소메트릭 그림 (3D 장면과 같은 각도: 등각 30°, 빛은 왼쪽 위) ──
const hex = c => { const m = /^#?([0-9a-f]{6})$/i.exec(c.trim()); return m ? m[1] : '888888'; };
function shade(c, k) {   // k > 0 밝게, k < 0 어둡게 (흰색·검정과 섞기)
  const n = parseInt(hex(c), 16), to = k > 0 ? 255 : 0, a = Math.abs(k);
  return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - a) + to * a).toString(16).padStart(2, '0')).join('');
}
// 그림(3D 방·2D 그림) 색은 테마와 상관없이 고정: 어두운 화면 위에서도 불 켜진 미니어처처럼 보이게
export const ART = { floor: '#d6cbb8', wall: '#ece6dc', wood: '#b98f5f', metal: '#8e939b', dark: '#30343b', screen: '#1b2534', pcb: '#2f6b4f', paper: '#f6f2ea',
  accent: '#4a7fd1', ok: '#3f9a5c', warn: '#d29a2c', bad: '#c0473b', idle: '#8a8f98', rug: '#b9c6da' };
const pal = () => ({ floor: cssVar('--floor'), wall: cssVar('--wall'), wood: cssVar('--wood'), metal: cssVar('--metal'), screen: cssVar('--screen'), accent: cssVar('--accent'),
  ok: cssVar('--ok'), warn: cssVar('--warn'), bad: cssVar('--bad'), surface: cssVar('--surface'), text: cssVar('--text'), muted: cssVar('--muted'), dark: shade(cssVar('--metal'), -0.55), pcb: '#2f6b4f', paper: '#f3efe6' });
const faces = c => [shade(c, 0.18), c, shade(c, -0.22)];   // 위·왼쪽(빛 받는 면)·오른쪽(그늘)
function isoArt(w, h, s, ox, oy) {
  const P = (X, Y, Z) => [ox + (X - Y) * 0.866 * s, oy + (X + Y) * 0.5 * s - Z * s];
  const pt = (x, y, z) => P(x, y, z).map(v => v.toFixed(1)).join(',');
  const parts = [];
  const api = {
    box(X, Y, Z, bw, bd, bh, color, extra = '') {
      const [t, l, r] = faces(color);
      parts.push({ k: X + Y + Z * 0.01, svg: `<g ${extra}><polygon points="${[pt(X, Y, Z + bh), pt(X + bw, Y, Z + bh), pt(X + bw, Y + bd, Z + bh), pt(X, Y + bd, Z + bh)].join(' ')}" fill="${t}"/>`
        + `<polygon points="${[pt(X, Y + bd, Z), pt(X + bw, Y + bd, Z), pt(X + bw, Y + bd, Z + bh), pt(X, Y + bd, Z + bh)].join(' ')}" fill="${l}"/>`
        + `<polygon points="${[pt(X + bw, Y, Z), pt(X + bw, Y + bd, Z), pt(X + bw, Y + bd, Z + bh), pt(X + bw, Y, Z + bh)].join(' ')}" fill="${r}"/></g>` });
      return api;
    },
    // 앞 왼쪽 면(y = Y) 위의 평면 도형: u는 X 방향, v는 위쪽
    onLeft(X, Y, Z, svg, k = 0) { const [x0, y0] = P(X, Y, Z); parts.push({ k: X + Y + Z * 0.01 + 0.001 + k, svg: `<g transform="matrix(${(0.866 * s).toFixed(2)} ${(0.5 * s).toFixed(2)} 0 ${(-s).toFixed(2)} ${x0.toFixed(1)} ${y0.toFixed(1)})">${svg}</g>` }); return api; },
    onRight(X, Y, Z, svg, k = 0) { const [x0, y0] = P(X, Y, Z); parts.push({ k: X + Y + Z * 0.01 + 0.001 + k, svg: `<g transform="matrix(${(-0.866 * s).toFixed(2)} ${(0.5 * s).toFixed(2)} 0 ${(-s).toFixed(2)} ${x0.toFixed(1)} ${y0.toFixed(1)})">${svg}</g>` }); return api; },
    flat(svg, k = 99) { parts.push({ k, svg }); return api; },
    P,
    svg: (label, cls = '') => `<svg class="pv-iso ${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${parts.sort((a, b) => a.k - b.k).map(p => p.svg).join('')}</svg>`,
  };
  return api;
}
// 장비 5종 2D 그림: 3D 장면의 모델과 같은 형태
function deviceArt(type, c = ART) {
  const a = isoArt(120, 100, 34, 60, 30), led = (x, y, z, col = c.ok) => a.onLeft(x, y, z, `<circle r=".045" cx="0" cy="0" fill="${col}"/>`, 0.01);
  a.box(-0.8, -0.8, -0.05, 1.6, 1.6, 0.05, shade(c.floor, -0.04));   // 받침
  if (type === 'H00') { a.box(-0.45, -0.3, 0, 0.9, 0.6, 0.06, c.pcb); for (const [x, y] of [[-0.3, -0.15], [0.05, -0.2], [0.15, 0.05]]) a.box(x, y, 0.06, 0.2, 0.2, 0.08, c.dark); led(-0.4, 0.3, 0.12); }
  else if (type === 'H01') { a.box(-0.45, -0.45, 0, 0.9, 0.9, 0.32, shade(c.metal, 0.35)); a.onLeft(-0.35, 0.45, 0.12, `<rect x="0" y="0" width=".5" height=".04" fill="${c.dark}"/>`); led(0.3, 0.45, 0.16); }
  else if (type === 'H02') { a.box(-0.3, -0.55, 0, 0.6, 1.1, 1.25, c.dark); a.onRight(0.3, -0.4, 0.25, `<rect x="0" y="0" width=".8" height=".8" fill="${shade(c.accent, -0.35)}" opacity=".85"/>`); for (const z of [0.35, 0.85]) a.onLeft(0, 0.55, z, `<circle r=".2" fill="${shade(c.metal, -0.1)}"/><circle r=".07" fill="${c.dark}"/>`); led(-0.2, 0.55, 1.12, c.accent); }
  else if (type === 'H03') { a.box(-0.4, -0.6, 0, 0.8, 1.2, 1.4, shade(c.metal, 0.25)); for (let i = 0; i < 6; i++) a.onLeft(-0.3, 0.6, 0.2 + i * 0.15, `<rect width=".6" height=".05" fill="${c.dark}"/>`); a.box(-0.3, -0.4, 1.4, 0.1, 0.8, 0.06, c.metal); a.box(0.2, -0.4, 1.4, 0.1, 0.8, 0.06, c.metal); led(-0.3, 0.6, 1.28, c.ok); }
  else { a.box(-0.55, -0.6, 0, 1.1, 1.2, 1.7, c.dark); for (let i = 0; i < 4; i++) { a.box(-0.48, -0.5, 0.12 + i * 0.38, 0.96, 1.08, 0.3, shade(c.dark, 0.12)); a.onLeft(-0.4, 0.58, 0.3 + i * 0.38, `<rect width=".7" height=".035" fill="${i % 2 ? c.accent : c.ok}"/>`, 0.02); } }
  return a.svg(G.HW[type].name);
}

// ── 시안 1: 3D 연구소 장면 ──
const PRESET = {
  garage: { dev: ['H00', 'H01'], staff: ['founder'], demand: 6 },
  office: { dev: ['H00', 'H01', 'H01', 'H02', 'H02', 'H03'], staff: ['founder', 'data', 'ml'], demand: 36 },
  server: { dev: ['H01', 'H01', 'H02', 'H02', 'H02', 'H03', 'H03', 'H04', 'H04', 'H04', 'H04'], staff: ['founder', 'data', 'ml'], demand: 140 },
};
function labFromGame() {
  const s = G.s(), E = G.E;
  return { devices: s.devices.map(d => ({ type: d.type, name: E.devName(d), ready: d.ready, share: E.svcShare(s, d.id), svcs: Object.values(s.c).filter(c => c.svc && c.svc.dev === d.id).length, run: s.jobs.some(j => j.dev === d.id && !j.block) })),
    staff: s.staff.map(p => { const j = s.jobs.find(x => x.who === p.id); return { role: p.role, task: j ? j.name : '', pct: j ? 1 - j.left / j.total : 0 }; }),
    demand: Object.values(s.c).reduce((a, c) => a + (c.svc ? c.demand : 0), 0) };
}
function labFromPreset(p) {
  const n = {};
  return { devices: p.dev.map((t, i) => ({ type: t, name: `${G.HW[t].name} #${(n[t] = (n[t] || 0) + 1)}`, ready: i !== p.dev.length - 1 || p.dev.length < 3, share: [0.25, 0.2, 0.45, 0.15, 0.6, 0][i % 6], svcs: [1, 1, 3, 1, 4, 0][i % 6], run: i % 4 === 2 })),
    staff: p.staff.map((r, i) => ({ role: r, task: ['자료 정제', 'CNN 학습', '독립 시험'][i], pct: [0.35, 0.7, 0.15][i] })), demand: p.demand };
}
function sceneHtml() {
  return `<div class="pv-scene"><div class="pv-stage" id="pv-stage"><p class="pv-load">3D 장면을 불러오는 중</p><div class="pv-tip" hidden></div></div>
    <aside class="pv-side"><div class="pv-seg" role="group" aria-label="연구소 단계">${[['mine', '내 연구소'], ['garage', '차고'], ['office', '사무실'], ['server', '서버룸']].map(([k, t]) => `<button data-pv="lab" data-k="${k}" aria-pressed="${k === 'mine'}">${t}</button>`).join('')}</div>
      <ul class="pv-legend"><li><i style="background:${ART.accent}"></i>작업 실행</li><li><i style="background:${ART.ok}"></i>서비스</li><li><i style="background:${ART.warn}"></i>설치 중</li><li><i style="background:${ART.idle}"></i>쉬는 중</li></ul>
      <p class="pv-cap">끌어서 돌려 보기 · 휠·두 손가락으로 확대 · 장비를 누르면 상태</p>
      <p class="pv-note">장비가 늘면 방이 넓어지고, GPU 서버는 랙에 들어갑니다. 불빛·모니터·고객 요청 흐름은 실제 상태입니다.</p></aside></div>`;
}
async function mountScene(stage) {
  let T;
  try { T = await import(THREE_URL); } catch { stage.querySelector('.pv-load').textContent = '3D 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인하세요.'; return; }
  if (!stage.isConnected) return;
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { stage.querySelector('.pv-load').textContent = '이 기기에서는 3D를 쓸 수 없습니다. 본 작업에서는 2D 장면으로 바꿔 보여 줍니다.'; return; }
  stage.querySelector('.pv-load').remove();
  const c = ART, col = v => new T.Color(v);
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color: col(color), roughness: 0.82, metalness: 0.04, ...o });
  const M = { floor: mat(c.floor), wall: mat(c.wall), base: mat(shade(c.wall, -0.12)), wood: mat(c.wood), metal: mat(c.metal, { roughness: 0.45, metalness: 0.35 }),
    dark: mat(c.dark, { roughness: 0.55, metalness: 0.25 }), light: mat(shade(c.metal, 0.4), { roughness: 0.5, metalness: 0.2 }), pcb: mat(c.pcb), chip: mat('#1d2126'),
    glass: mat(shade(c.accent, -0.45), { roughness: 0.15, metalness: 0.1 }), seat: mat(shade(c.metal, -0.3)), skin: mat('#d8c4ad'), paper: mat(c.paper) };
  const ROLE = { founder: c.accent, data: c.ok, ml: c.warn }, LED = { run: col(c.accent), svc: col(c.ok), wait: col(c.warn), idle: col(c.idle) };
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement; stage.prepend(canvas);
  const scene = new T.Scene(), world = new T.Group(); scene.add(world);
  scene.add(new T.HemisphereLight(0xfff8ee, col(shade(c.floor, -0.3)), 1.05));
  const sun = new T.DirectionalLight(0xfff4e6, 1.65); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);

  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; return o; };
  function device(type) {   // 바닥 가운데가 원점, 앞면은 +z
    const g = new T.Group(), L = new T.MeshStandardMaterial({ color: 0x0b0d10, emissive: LED.idle, emissiveIntensity: 2.4 }), add = (...o) => g.add(...o);
    let size;
    if (type === 'H00') { add(box(0.34, 0.03, 0.24, M.pcb)); for (const [x, z] of [[-0.08, -0.04], [0.06, 0.03], [0.1, -0.06]]) add(box(0.07, 0.025, 0.07, M.chip, x, 0.03, z)); add(box(0.14, 0.03, 0.02, L, -0.07, 0.03, 0.11)); size = [0.4, 0.06, 0.3]; }
    else if (type === 'H01') { add(box(0.42, 0.13, 0.42, M.light), box(0.34, 0.035, 0.012, L, 0, 0.05, 0.215)); size = [0.46, 0.14, 0.46]; }
    else if (type === 'H02') {
      add(box(0.42, 0.9, 0.82, M.dark), box(0.01, 0.5, 0.56, M.glass, 0.215, 0.25, 0), box(0.36, 0.04, 0.012, L, 0, 0.8, 0.415));
      for (const y of [0.25, 0.6]) { const f = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.02, 24), M.metal); f.rotation.x = Math.PI / 2; f.position.set(0, y, 0.415); add(f); }
      size = [0.46, 0.9, 0.86];
    } else if (type === 'H03') {
      add(box(0.56, 1.05, 0.94, M.light), box(0.46, 0.04, 0.012, L, 0, 0.93, 0.475), box(0.06, 0.04, 0.5, M.metal, -0.18, 1.05, 0), box(0.06, 0.04, 0.5, M.metal, 0.18, 1.05, 0));
      for (let i = 0; i < 6; i++) add(box(0.44, 0.025, 0.01, M.dark, 0, 0.2 + i * 0.11, 0.475));
      size = [0.6, 1.1, 1];
    } else { add(box(0.78, 0.26, 0.92, M.dark), box(0.68, 0.035, 0.012, L, 0, 0.2, 0.465)); for (let i = 0; i < 6; i++) add(box(0.1, 0.13, 0.01, M.chip, -0.3 + i * 0.12, 0.04, 0.465)); size = [0.8, 0.27, 0.96]; }
    return { g, L, size };
  }
  function shelf(items) {
    const g = new T.Group(), W = 1.1, D = 0.5;
    g.add(box(0.04, 1.3, D, M.wood, -W / 2, 0, 0), box(0.04, 1.3, D, M.wood, W / 2, 0, 0));
    for (const y of [0.05, 0.5, 0.95]) g.add(box(W, 0.03, D, M.wood, 0, y, 0));
    items.forEach((it, i) => { it.g.position.set(i % 2 ? 0.26 : -0.26, [0.08, 0.53, 0.98][Math.floor(i / 2)], 0); g.add(it.g); });
    return { g, size: [W + 0.04, 1.3, D] };
  }
  function rack(items) {
    const g = new T.Group(), W = 0.9, D = 1, H = 2.1;
    for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]) g.add(box(0.05, H, 0.05, M.dark, x, 0, z));
    g.add(box(W + 0.05, 0.05, D + 0.05, M.dark, 0, H - 0.05, 0), box(W + 0.05, 0.08, D + 0.05, M.dark, 0, 0, 0));
    items.forEach((it, i) => { it.g.position.set(0, 0.12 + i * 0.31, 0); g.add(it.g); });
    return { g, size: [W + 0.05, H, D + 0.05] };
  }
  function paint(cv, tex, p) {
    const x = cv.getContext('2d');
    x.fillStyle = '#0f1620'; x.fillRect(0, 0, 256, 152);
    x.fillStyle = '#c9d6ea'; x.font = '600 24px sans-serif'; x.fillText(p.task || '대기', 18, 46);
    x.fillStyle = '#26354a'; x.fillRect(18, 74, 220, 16); x.fillStyle = '#5f9fe8'; x.fillRect(18, 74, 220 * clamp(p.pct, 0, 1), 16);
    x.fillStyle = '#1f2c3d'; for (let i = 0; i < 3; i++) x.fillRect(18, 104 + i * 14, [180, 140, 200][i], 6);
    tex.needsUpdate = true;
  }
  function desk(p) {   // 앞(사람 쪽)이 +z
    const g = new T.Group();
    g.add(box(1.4, 0.05, 0.7, M.wood, 0, 0.72, 0)); for (const [x, z] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) g.add(box(0.04, 0.72, 0.04, M.metal, x, 0, z));
    g.add(box(0.08, 0.18, 0.08, M.dark, 0, 0.77, -0.22), box(0.66, 0.4, 0.04, M.dark, 0, 0.95, -0.22), box(0.42, 0.015, 0.14, M.dark, 0, 0.77, 0.1), box(0.2, 0.01, 0.28, M.paper, 0.45, 0.77, 0.05));
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 152; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const scr = new T.Mesh(new T.PlaneGeometry(0.6, 0.34), new T.MeshBasicMaterial({ map: tex })); scr.position.set(0, 1.15, -0.197); g.add(scr);
    g.add(box(0.46, 0.06, 0.46, M.seat, 0, 0.44, 0.62), box(0.46, 0.5, 0.05, M.seat, 0, 0.5, 0.86), box(0.05, 0.44, 0.05, M.metal, 0, 0, 0.62));
    const body = new T.Mesh(new T.CapsuleGeometry(0.17, 0.32, 6, 16), mat(ROLE[p.role] || c.accent)); body.position.set(0, 0.83, 0.66); body.castShadow = true;
    const head = new T.Mesh(new T.SphereGeometry(0.13, 24, 16), M.skin); head.position.set(0, 1.29, 0.64); head.castShadow = true;
    g.add(body, head); paint(cv, tex, p);
    return { g, cv, tex };
  }

  let W = 6, D = 5, yaw = Math.PI / 4, zoom = 1.08, units3 = [], devs = [], desks = [], mode = 'mine', sig = '';
  const parts = new T.InstancedMesh(new T.SphereGeometry(0.05, 10, 8), new T.MeshBasicMaterial({ color: LED.run }), 40); parts.count = 0; scene.add(parts);
  const dummy = new T.Object3D(), flows = [];
  function build(lab) {
    world.clear(); devs = []; desks = []; units3 = []; flows.length = 0;
    const order = Object.keys(G.HW), list = lab.devices.slice().sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    const mk = d => ({ d, ...device(d.type) }), units = [];
    const small = list.filter(d => d.type === 'H00' || d.type === 'H01'), tower = list.filter(d => d.type === 'H02' || d.type === 'H03'), srv = list.filter(d => d.type === 'H04');
    for (let i = 0; i < small.length; i += 6) { const items = small.slice(i, i + 6).map(mk); units.push({ ...shelf(items), items }); }
    for (const d of tower) { const it = mk(d); units.push({ g: it.g, size: it.size, items: [it] }); }
    for (let i = 0; i < srv.length; i += 6) { const items = srv.slice(i, i + 6).map(mk); units.push({ ...rack(items), items }); }
    // 장비는 오른쪽 벽(뒤)부터 줄지어, 책상은 왼쪽 벽을 따라
    const total = units.reduce((a, u) => a + u.size[0] + 0.35, 0), rowMax = Math.max(4.2, total / Math.ceil(total / 8));
    let x = 0, row = 0, widest = 0; const placed = [];
    for (const u of units) { if (x > 0 && x + u.size[0] > rowMax) { row++; x = 0; } placed.push({ u, x: x + u.size[0] / 2, row }); x += u.size[0] + 0.35; widest = Math.max(widest, x); }
    const staff = lab.staff.slice(0, 3);
    W = Math.max(6, 2.4 + widest + 0.4); D = Math.max(4.6, (row + 1) * 1.6 + 1.8, staff.length * 1.75 + 1.0);
    const g = new T.Group(), H = 2.6, t = 0.14;
    g.add(box(W, 0.18, D, M.floor, 0, -0.18, 0), box(t, H, D + t, M.wall, -W / 2 - t / 2, 0, -t / 2), box(W, H, t, M.wall, 0, 0, -D / 2 - t / 2));
    g.add(box(0.02, 0.12, D, M.base, -W / 2 + 0.01, 0, 0), box(W, 0.12, 0.02, M.base, 0, 0, -D / 2 + 0.01));
    const win = new T.Mesh(new T.BoxGeometry(0.03, 0.9, 1.4), new T.MeshStandardMaterial({ color: col(shade(c.accent, 0.7)), emissive: col(c.accent), emissiveIntensity: 0.06 })); win.position.set(-W / 2 + 0.015, 1.55, D / 2 - 1.4); g.add(win);
    const grid = new T.GridHelper(1, 1, col(c.wall), col(c.wall)); grid.material.transparent = true; grid.material.opacity = 0.22;
    for (let i = 1; i < Math.floor(W); i++) { const l = grid.clone(); l.scale.set(0.001, 1, D); l.position.set(-W / 2 + i, 0.003, 0); g.add(l); }
    for (let i = 1; i < Math.floor(D); i++) { const l = grid.clone(); l.scale.set(W, 1, 0.001); l.position.set(0, 0.003, -D / 2 + i); g.add(l); }
    if (staff.length) g.add(box(2.0, 0.012, staff.length * 1.75 + 0.2, mat(c.rug), -W / 2 + 1.05, 0, -D / 2 + 0.25 + staff.length * 0.875));
    for (const [dy, dz] of [[0, 0.72], [0, -0.72], [0.47, 0], [-0.47, 0]]) g.add(box(0.05, dy ? 0.05 : 0.95, dz ? 0.05 : 1.45, M.dark, -W / 2 + 0.03, 1.55 + dy - (dy ? 0 : 0.47), D / 2 - 1.4 + dz));
    world.add(g);
    for (const p of placed) {
      p.u.g.position.set(-W / 2 + 2.4 + p.x, 0, -D / 2 + 0.2 + p.u.size[2] / 2 + p.row * 1.6); world.add(p.u.g); units3.push(p.u.g);
      if (p.u.items.length > 1 || p.u.g !== p.u.items[0].g) p.u.g.userData.unit = p.u.items;
      for (const it of p.u.items) { it.g.userData.info = it.d; devs.push(it); if (!it.d.ready) { const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...it.size)), new T.LineBasicMaterial({ color: LED.wait })); e.position.y = it.size[1] / 2; it.g.add(e); } }
    }
    staff.forEach((p, i) => { const dk = desk(p); dk.g.rotation.y = Math.PI / 2; dk.g.position.set(-W / 2 + 0.5, 0, -D / 2 + 1.1 + i * 1.75); world.add(dk.g); desks.push({ ...dk, p }); });
    world.updateMatrixWorld(true);
    const door = new T.Vector3(W / 2 - 0.6, 0.35, D / 2 + 0.3), hosts = devs.filter(it => it.d.share > 0 && it.d.ready);
    const n = hosts.length ? Math.min(40, Math.max(4, Math.ceil(lab.demand / 4))) : 0;
    for (let i = 0; i < n; i++) { const h = hosts[i % hosts.length], to = new T.Vector3(0, h.size[1] + 0.12, h.size[2] / 2).applyMatrix4(h.g.matrixWorld); flows.push({ from: door, to, o: i / n, sp: 0.18 + (i % 5) * 0.03 }); }
    parts.count = n;
    status(lab);
    sun.position.set(-(W / 2 + 4), 11, D / 2 + 4); sun.target.position.set(0, 0, 0);
    const sc = sun.shadow.camera, e = Math.max(W, D) * 0.95; Object.assign(sc, { left: -e, right: e, top: e, bottom: -e, near: 0.5, far: 50 }); sc.updateProjectionMatrix();
    frame();
  }
  function status(lab) {
    const key = d => (!d.ready ? 'wait' : d.run ? 'run' : d.share > 0 ? 'svc' : 'idle');
    for (const it of devs) { const d = lab.devices.find(x => x.name === it.d.name) || it.d; it.d = d; it.g.userData.info = d; it.L.emissive.copy(LED[key(d)]); }
    desks.forEach((dk, i) => { const p = lab.staff[i]; if (p && (p.task !== dk.p.task || Math.abs(p.pct - dk.p.pct) > 0.02)) { dk.p = p; paint(dk.cv, dk.tex, p); } });
  }
  function frame() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1, a = w / h, v = Math.max(0.3 * (W + D) + 1.1, (0.39 * (W + D) + 0.3) / a) / zoom;
    Object.assign(cam, { left: -v * a, right: v * a, top: v, bottom: -v }); cam.updateProjectionMatrix();
    const el = 0.615, dist = 40; cam.position.set(Math.sin(yaw) * Math.cos(el) * dist, Math.sin(el) * dist + 0.8, Math.cos(yaw) * Math.cos(el) * dist); cam.lookAt(0, 0.8, 0);
    renderer.setSize(w, h, false);
  }
  const labNow = () => (mode === 'mine' ? labFromGame() : labFromPreset(PRESET[mode]));
  const signature = lab => lab.devices.map(d => d.type + (d.ready ? 1 : 0)).join() + '|' + lab.staff.length + '|' + Math.ceil(lab.demand / 4) + '|' + lab.devices.filter(d => d.share > 0).length;
  function refresh(force) { const lab = labNow(), k = signature(lab); if (force || k !== sig) { sig = k; build(lab); } else status(lab); }
  sceneApi = { setMode(k) { mode = k; for (const b of dlg.querySelectorAll('[data-pv=lab]')) b.setAttribute('aria-pressed', String(b.dataset.k === k)); refresh(true); } };

  // 조작: 끌기(돌리기), 휠·두 손가락(확대), 누르기(장비 상태)
  const pts = new Map(), tip = stage.querySelector('.pv-tip'); let down = [0, 0], pinch = 0, tipT = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 놓은 포인터 */ } pts.set(e.pointerId, [e.clientX, e.clientY]); down = [e.clientX, e.clientY]; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 1) { const dx = e.clientX - p[0]; yaw = clamp(yaw - dx * 0.008, Math.PI / 4 - 0.75, Math.PI / 4 + 0.75); }
    else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = clamp(zoom * (d / pinch), 0.7, 2.4); pinch = d; down = [-1e4, -1e4]; }
    pts.set(e.pointerId, [e.clientX, e.clientY]); frame();
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('click', e => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) pick(e); });   // 끌지 않고 누른 경우만
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * (e.deltaY < 0 ? 1.1 : 0.91), 0.7, 2.4); frame(); }, { passive: false });
  const ray = new T.Raycaster();
  function pick(e) {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    const hit = ray.intersectObjects(units3, true)[0]; let o = hit && hit.object; while (o && !o.userData.info && !o.userData.unit) o = o.parent;
    if (!o) { tip.hidden = true; return; }
    const st = d => (!d.ready ? '설치 중' : d.run ? '작업 실행 중' : d.share > 0 ? `서비스 ${d.svcs}개 · 예약 ${Math.round(d.share * 100)}%` : '쉬는 중');
    const list = o.userData.info ? [o.userData.info] : o.userData.unit.map(it => it.d);   // 선반·랙을 누르면 안에 든 장비 모두
    // vsf-ignore: 값은 esc()를 거침
    tip.innerHTML = list.map(d => `<b>${esc(d.name)}</b><span>${esc(st(d))}</span>`).join(''); tip.hidden = false;
    tip.style.left = `${clamp(e.clientX - r.left, 80, r.width - 80)}px`; tip.style.top = `${Math.max(40, e.clientY - r.top - 12)}px`;
    clearTimeout(tipT); tipT = setTimeout(() => { tip.hidden = true; }, 3500);
  }

  // 그리기: 화면이 보일 때만. 고객 요청이 있으면 흐름을 움직인다 (본 작업에서는 바뀔 때만 그리기로 줄임)
  let raf = 0; const t0 = performance.now();
  const loop = now => {
    raf = requestAnimationFrame(loop); if (document.hidden) return;
    const t = (now - t0) / 1000;
    flows.forEach((f, i) => { const k = (t * f.sp + f.o) % 1; dummy.position.lerpVectors(f.from, f.to, k); dummy.position.y += Math.sin(Math.PI * k) * 0.9; dummy.updateMatrix(); parts.setMatrixAt(i, dummy.matrix); });
    parts.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  };
  const ro = new ResizeObserver(frame); ro.observe(stage);
  const iv = setInterval(() => { if (mode === 'mine') refresh(false); }, 1000);
  refresh(true); raf = requestAnimationFrame(loop);
  cleanup = () => { cancelAnimationFrame(raf); clearInterval(iv); ro.disconnect(); clearTimeout(tipT); canvas.remove(); renderer.dispose(); try { renderer.forceContextLoss(); } catch { /* 확장 없음 */ } };
}

// ── 시안 2: 의뢰 카드 + 장비 그림 ──
function cardArt(kind) {
  const c = { ...ART, surface: cssVar('--surface'), text: cssVar('--text') }, a = isoArt(320, 150, 26, 160, 98);
  a.box(-1.8, -1.8, -0.08, 3.6, 3.6, 0.08, shade(c.floor, -0.03));
  if (kind === 'reg') {
    a.box(-1.6, 0.2, 0, 2.2, 0.8, 0.9, c.wood).box(-1.6, 0.2, 0.9, 2.2, 0.8, 0.06, shade(c.wood, 0.2));
    for (const [i, hh] of [[0, 0.5], [1, 0.8], [2, 0.65], [3, 1.1]]) a.box(-1.2 + i * 0.45, -0.9, 0, 0.3, 0.3, hh, i === 3 ? c.accent : shade(c.accent, 0.45));
    for (const [x, y, z] of [[0.75, -0.3, 0], [0.75, 0.4, 0], [1.25, 0.05, 0], [0.75, 0.05, 0.5]]) a.box(x, y, z, 0.5, 0.5, 0.5, shade(c.wood, 0.35));
  } else if (kind === 'vision') {
    a.box(-1.8, -0.6, 0, 2.6, 1.4, 0.7, c.wood);
    for (const [i, col] of [[0, c.paper], [1, shade(c.accent, 0.6)], [2, c.paper]]) a.box(-1.5 + i * 0.25, -0.4 + i * 0.12, 0.7 + i * 0.05, 0.9, 0.7, 0.04, col);
    a.box(0.2, -0.3, 0.7, 0.55, 0.45, 0.4, c.dark).onLeft(0.45, 0.15, 0.9, `<circle r=".14" fill="${shade(c.metal, 0.2)}"/><circle r=".07" fill="${c.dark}"/>`, 0.5);
    for (const [i, col] of [[0, c.ok], [1, c.warn], [2, c.ok]]) a.box(1.2, -1.2 + i * 0.6, 0, 0.35, 0.35, 0.18 + i * 0.1, col);
  } else {
    a.box(-1.6, -0.5, 0, 2.4, 1.2, 0.7, c.wood).box(-1.0, -0.3, 0.7, 1.2, 0.12, 0.85, c.dark);
    a.onLeft(-0.95, -0.18, 0.78, `<rect width="1.1" height=".7" fill="${c.screen}"/><rect x=".1" y=".45" width=".6" height=".08" fill="${c.accent}"/><rect x=".1" y=".3" width=".8" height=".06" fill="${shade(c.screen, 0.25)}"/>`, 0.5);
    for (let i = 0; i < 6; i++) a.box(1.0, -1.6 + i * 0.38, 0, 0.3, 0.3, 0.3, i === 5 ? c.accent : shade(c.metal, i % 2 ? 0.2 : 0.45));
    a.flat(`<g transform="translate(236 18)"><rect width="66" height="24" rx="12" fill="${c.surface}" stroke="${c.accent}"/><text x="33" y="16" text-anchor="middle" font-size="11" fill="${c.text}">다음 말?</text></g>`);
  }
  return a.svg(`${kind} 의뢰 그림`, 'pv-cardart');
}
function cardsHtml() {
  const s = G.s(), E = G.E, t = E.newGame(0); t.delivered = 17;
  const picks = [['reg', 1], ['vision', 0], ['lm', 0]].map(([tpl, cl], i) => { const c = E.addContract(t, `P${i + 1}`, { tpl, client: cl }); return c; });
  const card = c => {
    const T = E.tplOf(c), est = E.estimate(s, c), newRes = new Set(T.steps.filter(st => st.research && !st.when && !s.nodes[st.research]).map(st => st.research)).size;
    return `<article class="pv-card">${cardArt(c.tpl)}
      <div class="pv-card-b"><div class="pv-who"><span class="pv-badge">${icon(c.icon)}</span><div><h3>${esc(c.client)}</h3><p>${esc(T.kind)}</p></div>${c.needsGpu ? '<span class="pv-flag">GPU 필요</span>' : ''}</div>
      <dl class="pv-facts"><div><dt>일회금</dt><dd>${won(c.reward)}</dd></div><div><dt>서비스</dt><dd>${c.demand ? `${+(c.demand * c.price).toFixed(2)}C/분` : '없음'}</dd></div><div><dt>작업</dt><dd>${mins(est)}</dd></div><div><dt>납기</dt><dd>${c.deadline}분</dd></div></dl>
      <p class="pv-ask">${esc(c.ask)}</p>
      <div class="pv-row"><details class="pv-crit"><summary>기준${newRes ? ` · 새 연구 ${newRes}` : ''}</summary><p>${esc(c.quality)}</p></details><button class="pv-btn" type="button">수락</button></div></div></article>`;
  };
  const dev = k => { const hw = G.HW[k]; return `<li class="pv-dev">${deviceArt(k)}<b>${esc(hw.name)}</b><span>${won(hw.price)}</span>
    <span class="pv-specs"><i>CPU <b>${hw.du}</b></i><i>서비스 <b>${hw.su}</b></i>${hw.gpu ? `<i>GPU <b>${hw.gpu.n}×${hw.gpu.vram}</b></i><i>학습 <b>${hw.wu}</b></i>` : ''}</span></li>`; };
  return `<section><h2 class="pv-h">의뢰 카드</h2><p class="pv-sub">맨 위 그림으로 의뢰 종류를 먼저 알아보고, 숫자 네 개로 고르게 합니다. 고객 설명과 기준은 아래로 내립니다.</p>
    <div class="pv-cards">${picks.map(card).join('')}</div></section>
    <section><h2 class="pv-h">장비 그림 (2D)</h2><p class="pv-sub">3D 장면의 모델과 같은 모양·각도·빛 방향입니다. 구매 목록·장비 카드·의뢰 조건에 씁니다.</p>
    <ul class="pv-devs">${Object.keys(G.HW).map(dev).join('')}</ul></section>`;
}

// ── 시안 3: 결과 보드 (표 대신 기준선이 있는 막대) ──
function gauge({ lo, hi, limit, low }, val, test, sealed) {
  const x = v => 8 + ((clamp(v, lo, hi) - lo) / (hi - lo)) * 184, c = pal(), okv = v => (limit == null ? null : low ? v <= limit : v >= limit);
  const zone = limit == null ? '' : low ? `<rect x="8" y="9" width="${x(limit) - 8}" height="10" rx="5" fill="${c.ok}" opacity=".18"/>` : `<rect x="${x(limit)}" y="9" width="${192 - x(limit)}" height="10" rx="5" fill="${c.ok}" opacity=".18"/>`;
  const tcol = test == null ? null : okv(test) === false ? c.bad : okv(test) ? c.ok : c.accent;
  return `<svg class="pv-gauge" viewBox="0 0 200 28" aria-hidden="true"><rect x="8" y="9" width="184" height="10" rx="5" fill="${c.muted}" opacity=".15"/>${zone}
    ${limit == null ? '' : `<line x1="${x(limit)}" x2="${x(limit)}" y1="4" y2="24" stroke="${c.text}" stroke-width="1.5"/>`}
    <circle cx="${x(val)}" cy="14" r="5" fill="${c.surface}" stroke="${c.text}" stroke-width="1.6"/>
    ${sealed ? `<g transform="translate(184 8)"><rect width="12" height="10" y="3" rx="2" fill="${c.muted}"/><path d="M3 3V1.5a3 3 0 0 1 6 0V3" fill="none" stroke="${c.muted}" stroke-width="1.6"/></g>` : test == null ? '' : `<circle cx="${x(test)}" cy="14" r="6" fill="${tcol}"/>`}</svg>`;
}
function boardHtml() {
  const M = [{ k: 'nll', label: '언어 손실', lo: 2.2, hi: 2.9, limit: 2.52, low: true, on: 'val', fmt: v => v.toFixed(2) }, { k: 'lim', label: '제한 구절', lo: 0.4, hi: 0.95, limit: 0.7, fmt: v => v.toFixed(2) }, { k: 'rare', label: '희귀 구절', lo: 0.3, hi: 0.9, limit: null, fmt: v => v.toFixed(2) }];
  const C = [{ n: 'A · 받은 자료 그대로', val: { nll: 2.47, lim: 0.7, rare: 0.55 } }, { n: 'B · 분야 범위 보완', val: { nll: 2.32, lim: 0.78, rare: 0.68 }, test: { nll: 2.4, lim: 0.75, rare: 0.65 }, pick: true }, { n: 'C · 좁은 자료 반복', val: { nll: 2.35, lim: 0.73, rare: 0.46 } }];
  const row = r => `<div class="pv-cand ${r.pick ? 'pick' : ''}"><div class="pv-cand-h"><b>${esc(r.n)}</b>${r.pick ? '<span class="pv-pill ok">독립 시험 통과</span>' : '<span class="pv-pill">시험 봉인</span>'}</div>
    ${M.map(m => `<div class="pv-met"><span>${m.label}${m.limit == null ? ' <em>참고</em>' : ''}</span>${gauge(m, r.val[m.k], r.test && r.test[m.k], !r.test)}<b>${m.fmt(r.val[m.k])}${r.test ? ` → ${m.fmt(r.test[m.k])}` : ''}</b></div>`).join('')}</div>`;
  const c = pal(), lt = z => 0.1 + 0.9 * Math.exp(-0.7 * z), lv = z => 0.25 + 0.75 * Math.exp(-0.65 * z) + 0.06 * Math.max(0, z - 3) ** 2;
  const X = z => 10 + (z / 6) * 260, Y = v => 10 + (1 - v / 1.1) * 110, path = f => Array.from({ length: 61 }, (_, i) => i / 10).map((z, i) => `${i ? 'L' : 'M'}${X(z).toFixed(1)},${Y(f(z)).toFixed(1)}`).join('');
  const curve = `<svg class="pv-curve" viewBox="0 0 280 140" role="img" aria-label="학습 곡선: 검증 손실은 3 지점 뒤 다시 오름"><line x1="${X(0)}" x2="${X(6)}" y1="${Y(0)}" y2="${Y(0)}" stroke="${c.muted}" opacity=".35"/>
    <path d="${path(lt)}" fill="none" stroke="${c.accent}" stroke-width="2.5"/><path d="${path(lv)}" fill="none" stroke="${c.warn}" stroke-width="2.5" stroke-dasharray="6 4"/>
    ${[1, 3, 5].map(z => `<circle cx="${X(z)}" cy="${Y(lv(z))}" r="${z === 3 ? 6 : 4}" fill="${z === 3 ? c.ok : c.surface}" stroke="${z === 3 ? c.ok : c.muted}" stroke-width="2"/><text x="${X(z)}" y="134" text-anchor="middle" font-size="10" fill="${c.muted}">지점 ${z}</text>`).join('')}</svg>`;
  const R = [['짧은 문장 완성', 0.92, 0.85], ['양식 변환', 0.88, 0.82], ['제품 안내', 0.84, 0.8]];
  const ret = R.map(([n, t, s]) => `<div class="pv-ret"><span>${n}</span><div class="pv-bars"><i style="width:${t * 100}%" class="tch"></i><i style="width:${s * 100}%" class="stu"></i></div><b class="${s / t >= 0.9 ? 'ok' : 'bad'}">${Math.round((s / t) * 1000) / 10}%</b></div>`).join('');
  return `<section><h2 class="pv-h">결과 보드</h2><p class="pv-sub">숫자 표 대신 기준선이 있는 막대로 바꿉니다. 초록 구역에 들어오면 통과, 빈 원은 검증, 채운 원은 독립 시험, 자물쇠는 아직 봉인된 시험입니다.</p>
    <div class="pv-board"><div class="pv-panel"><div class="pv-panel-h">${icon('model')}<b>사내 메신저 자동 완성 · 후보 3개</b></div>
      <div class="pv-legend2"><span><i class="o"></i>검증</span><span><i class="f"></i>시험</span><span><i class="z"></i>통과 구역</span><span><i class="l"></i>기준</span></div>${C.map(row).join('')}</div>
    <div class="pv-col"><div class="pv-panel"><div class="pv-panel-h">${icon('alert')}<b>학습 곡선 · 이상 감지</b></div>${curve}<p class="pv-cap">실선 훈련 · 점선 검증 · 초록 점이 고른 체크포인트</p></div>
      <div class="pv-panel"><div class="pv-panel-h">${icon('chip')}<b>학생 유지율</b></div>${ret}<p class="pv-cap">회색 교사 · 파랑 학생 · 같은 봉인 시험</p></div></div></div></section>`;
}

// ── 아트 규칙: 색·빛·각도·아이콘·글꼴·움직임 ──
function rulesHtml() {
  const sw = [['--bg', '바탕'], ['--surface', '면'], ['--surface-2', '보조 면'], ['--text', '글자'], ['--muted', '보조 글자'], ['--accent', '강조'], ['--ok', '통과·서비스'], ['--warn', '주의·설치'], ['--bad', '미달']];
  const aw = [['floor', '바닥'], ['wall', '벽'], ['wood', '나무'], ['metal', '금속'], ['dark', '어두운 장비'], ['screen', '모니터'], ['pcb', '기판'], ['accent', '작업 불빛'], ['ok', '서비스 불빛'], ['warn', '설치 불빛']];
  const cube = isoArt(140, 120, 40, 70, 40); cube.box(-0.6, -0.6, 0, 1.2, 1.2, 1.2, ART.accent);
  return `<section><h2 class="pv-h">아트 규칙</h2><p class="pv-sub">지금 테마(${matchMedia('(prefers-color-scheme: dark)').matches ? '어두운' : '밝은'} 화면)의 값입니다. 밝은·어두운 테마가 같은 이름의 색을 씁니다.</p>
    <div class="pv-rules"><div class="pv-panel"><div class="pv-panel-h"><b>화면 색 (테마를 따름)</b></div><ul class="pv-sw">${sw.map(([v, n]) => `<li><i style="background:var(${v})"></i><span>${n}<small>${esc(cssVar(v))}</small></span></li>`).join('')}</ul>
      <p class="pv-cap">강조색은 하나(파랑). 초록·노랑·빨강은 상태에만 씁니다. 그라데이션·네온·유리 효과는 쓰지 않습니다.</p></div>
    <div class="pv-panel"><div class="pv-panel-h"><b>그림 색 (고정)</b></div><ul class="pv-sw">${aw.map(([k, n]) => `<li><i style="background:${ART[k]}"></i><span>${n}<small>${ART[k]}</small></span></li>`).join('')}</ul>
      <p class="pv-cap">3D 방과 2D 그림은 밝은·어두운 테마 모두 같은 색입니다. 어두운 화면 위에서는 불 켜진 미니어처처럼 보입니다.</p></div>
    <div class="pv-panel"><div class="pv-panel-h"><b>빛과 각도</b></div><div class="pv-light">${cube.svg('빛 방향 예시: 왼쪽 위에서 빛, 오른쪽 면이 그늘')}<ul><li>등각 30° (3D 장면·2D 그림 같은 각도)</li><li>빛은 왼쪽 위: 윗면 밝게, 왼쪽 면 기본, 오른쪽 면 그늘</li><li>그림자는 부드럽게 한 방향</li><li>재질은 무광, 금속만 약한 반사</li></ul></div></div>
    <div class="pv-panel"><div class="pv-panel-h"><b>아이콘</b></div><p class="pv-icons">${['chip', 'box', 'gpu', 'server', 'data', 'model', 'eval', 'flask', 'store', 'truck'].map(icon).join('')}</p>
      <ul><li>24px 격자, 선 1.75px, 끝 둥글게</li><li>V2에서 두 톤(선 + 옅은 면)으로 다시 그림</li><li>글자 없이도 구별: 장비 5종·의뢰 10종·고객 업종 12종</li></ul></div>
    <div class="pv-panel"><div class="pv-panel-h"><b>글꼴 (Pretendard, 시안에만 적용)</b></div><div class="pv-type"><p style="font-size:24px;font-weight:700">연구소 24 · 굵게</p><p style="font-size:18px;font-weight:600">패널 제목 18</p><p style="font-size:15px">본문 15 · 고객 설명과 단계 안내</p><p style="font-size:13px;color:var(--muted)">보조 13 · 기준과 꼬리표</p><p style="font-size:20px;font-weight:600;font-variant-numeric:tabular-nums">383,950.94C · 46.4C/분</p></div></div>
    <div class="pv-panel"><div class="pv-panel-h"><b>움직임</b></div><ul><li>상태가 바뀔 때만 짧게 (0.15~0.25초)</li><li>납품·연구 완료는 한 번만 표시하고 계속 반복하지 않음</li><li>"움직임 줄이기" 설정이면 모두 끔</li><li>3D 장면은 만지거나 상태가 바뀔 때만 다시 그림 (본 작업)</li></ul></div></div></section>`;
}
