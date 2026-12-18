// 화면·입력·저장 어댑터. 상태는 engine.command()로만 바꾼다 (17 §2).
import * as E from './engine.js?v=0.10.0';
import { kindArt, deviceArt, avatar, TINT, ART } from './art.js?v=0.10.0';
import { HW, ROLES, NODES, GLOSSARY, TH, AREA, PREP, EFF, CONTENT_VERSION, PKG, CARDS, hasGpu, storyDone, TIERS } from './content.js?v=0.10.0';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const KEY = 'llmt.save', PREV = 'llmt.save.prev', SPEED = 'llmt.speed';
const ui = { pane: 'bench', view: 'work', cid: null, sel: {}, draft: {}, msg: {}, rev: -1, n: 0, hold: false, popFrom: null, open: {} };
let s, speed = 1;

// ── 이스케이프되는 템플릿: 모든 보간값은 기본 이스케이프, h``/raw()만 그대로 ──
class Safe { constructor(v) { this.v = v; } toString() { return this.v; } }
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const out = v => (v instanceof Safe ? v.v : Array.isArray(v) ? v.map(out).join('') : v == null || v === false ? '' : esc(v));
const h = (str, ...vals) => new Safe(str.reduce((a, x, i) => a + x + (i < vals.length ? out(vals[i]) : ''), ''));
const raw = v => new Safe(v);
// 그래픽 V2: 그림(art.js)은 내부 상수로 만든 SVG 문자열. 고객 배지는 업종마다 같은 색
const art = svg => raw(svg);
const cb = (icon, cls = '') => h`<span class="badge-ic cb ${cls}" style="--tint:${TINT[icon] || '#4a7fd1'}">${ic(icon)}</span>`;
const ic = (name, cls = '') => h`<svg class="i ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

// ── 표시 형식 (판정값과 분리된 표시용 반올림, 15 §9.2) ──
const C = n => `${(Math.round(n * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}C`;
const pctf = v => `${Math.round(v * 100)}%`;
const dur = sec => { sec = Math.max(0, Math.ceil(sec)); const H = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return H ? `${H}시간 ${m}분` : m ? `${m}분 ${x}초` : `${x}초`; };
const clock = t => [t / 3600, (t % 3600) / 60, t % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');

const LAB = { ACTIVE: ['운영 중', 'ok'], PAUSED: ['일시정지', 'warn'], SUSPENDED: ['운영비 부족 정지', 'bad'] };
const BLOCK = { staff: '인력 대기: 맞는 담당이 다른 준비 중', device: '장비 대기: 다른 작업이 장비 사용 중', share: '장비 시간이 모두 서비스에 예약됨', reserve: '예비금 보호로 정지: 현금이 예비금보다 적음', memory: 'GPU 메모리 대기: 학습 피크가 들어갈 GPU가 없거나 서비스가 메모리를 차지함' };
const pct = j => 1 - j.left / j.total;
const jobText = j => (j.block ? BLOCK[j.block] : !j.who && !j.dev ? '시작 대기' : `${Math.floor(pct(j) * 100)}% · 남은 ${dur(j.kind === 'run' ? E.etaOf(s, j) : j.left)}`);
const who = j => (j.kind === 'run' ? (j.dev ? `${E.devName(E.dev(s, j.dev))}${j.unit === 'wu' ? ' · GPU 언어 모델 작업' : E.gpuOn(s, E.dev(s, j.dev), j) ? ' · GPU 가속' : ''}` : '장비 배정 대기') : j.who ? ROLES[s.staff.find(p => p.id === j.who).role].name : `${AREA[j.area]} 담당 필요`);
const income = () => Object.values(s.c).reduce((a, c) => { if (!c.svc) return a; const hw = HW[E.dev(s, c.svc.dev).type]; return a + Math.min(c.demand, (hw.su * EFF * c.svc.share) / c.supr) * c.price; }, 0);
const todoCount = () => E.active(s).filter(c => c.fail || E.needsChoice(c)).length;

// ── 1초마다 바뀌는 숫자만 직접 갱신 (구조 변화가 없으면 다시 그리지 않음) ──
const LIVE = {
  name: () => `${s.name || 'LLM 타이쿤'}${(s.generation || 1) > 1 ? ` · ${s.generation}세대` : ''}`,
  state: () => LAB[s.lab][0],
  cash: () => C(s.cash),
  margin: () => C(s.cash - E.reserve(s)),
  income: () => `${C(income())}/분`,
  clock: () => clock(s.t),
  toggle: () => (s.lab === 'ACTIVE' ? '일시정지' : '재개'),
  toggleicon: () => (s.lab === 'ACTIVE' ? '#i-pause' : '#i-play'),
  speed: () => `${speed}×`,
  pend: () => String(todoCount() || ''),
  offers: () => String(E.offers(s).length || ''),
  job: id => { const j = s.jobs.find(j => j.id === id); return j ? jobText(j) : '완료'; },
  pct: id => { const j = s.jobs.find(j => j.id === id); return j ? pct(j) : 1; },
  due: cid => { const c = s.c[cid]; return c.state === 'active' ? `납기 ${dur(c.due - s.t)}` : ''; },
  svc: cid => { const v = s.c[cid].svc; return v ? `처리 ${v.served.toLocaleString()}건 · 매출 ${C(v.rev)}${v.exp ? ` · 만료 ${v.exp}건` : ''}` : ''; },
};
function live() {
  for (const el of $$('[data-live]')) {
    const k = el.dataset.live, i = k.indexOf(':'), v = i < 0 ? LIVE[k]() : LIVE[k.slice(0, i)](k.slice(i + 1));
    if (el.tagName === 'PROGRESS') el.value = v; else if (el.textContent !== v) el.textContent = v;
  }
  for (const el of $$('[data-live-href]')) el.setAttribute('href', LIVE[el.dataset.liveHref]());
  $('.top .pill').className = `pill ${LAB[s.lab][1]}`;
}

function pending() {
  const p = [];
  if (s.lab === 'SUSPENDED') p.push({ text: '운영비 부족으로 전체 정지. 연구소에서 직원 정리·장비 매각 후 재개', pane: 'lab', btn: '연구소' });
  for (const c of E.active(s)) {
    if (c.fail) p.push({ text: `${c.client}: 검사 미달. 원인을 보고 다시 시도`, cid: c.id, btn: '확인', icon: c.icon, cls: 'bad' });
    else if (E.needsChoice(c)) p.push({ text: `${c.client}: ${E.stepOf(c).name}`, cid: c.id, btn: '결정', icon: c.icon, cls: 'warn' });
  }
  return p;
}

// ── 그래픽 V4: 움직임 (DEC-067). 상태가 바뀐 순간에만 짧게 한 번. 움직임 줄이기(설정·기기)면 모두 끔 ──
const OPTCALM = 'llmt.calm', FX_MS = 1200, fx = new Map();
try { document.documentElement.dataset.calm = localStorage.getItem(OPTCALM) === '1' ? '1' : ''; } catch { /* 기본 꺼짐 */ }
const calm = () => document.documentElement.dataset.calm === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
function mark(key) { const now = performance.now(); for (const [k, t] of fx) if (now - t > FX_MS) fx.delete(k); if (!calm()) fx.set(key, now); }
// 움직이는 중에 다시 그려져도 처음부터 다시 재생하지 않게, 지난 시간만큼 음수 지연을 준다
const fxa = (key, kind) => { const t = fx.get(key), e = t == null ? FX_MS : performance.now() - t; return e < FX_MS ? raw(`data-fx="${kind}" style="--fx:-${Math.round(e)}ms"`) : ''; };
// 직전 화면의 상태와 비교해 납품·연구 완료·단계 진행·장비 변화를 찾는다 (엔진은 그대로). 자리를 비운 뒤에는 연출 없이 기준만 다시 잡음
let fxSeen = null;
function watch() {
  const now = { s, done: Object.values(s.c).filter(c => c.state === 'done').map(c => c.id), nodes: Object.keys(s.nodes), step: Object.fromEntries(E.active(s).map(c => [c.id, c.i])), dev: Object.fromEntries(s.devices.map(d => [d.id, d.ready])) };
  const was = fxSeen && fxSeen.s === s ? fxSeen : null, msg = [];
  fxSeen = now;
  if (!was) return;
  for (const id of now.done) if (!was.done.includes(id)) {
    const c = s.c[id], T = E.tplOf(c); mark(`done:${id}`);
    msg.push(T.internal ? `${T.kind} 완료` : `${c.client} 납품 완료 · +${c.reward.toLocaleString()}C`); if (!T.internal) gain(c.reward);
  }
  for (const id of now.nodes) if (!was.nodes.includes(id)) { mark(`node:${id}`); msg.push(`연구 완료: ${NODES[id].name}`); }
  for (const [cid, i] of Object.entries(now.step)) for (let k = was.step[cid] ?? i; k < i; k++) { mark(`step:${cid}:${k}`); mark(`card:${cid}:${i}`); }
  for (const [id, ready] of Object.entries(now.dev)) if (!(id in was.dev) || (ready && !was.dev[id])) mark(`dev:${id}`);
  if (msg.length) toast(msg.join(' · '));
}
// 납품금: 현금 옆에 잠깐 떠올랐다 사라지는 금액 (숫자를 세어 올리지 않음)
function gain(n) {
  if (calm() || !n) return;
  const g = document.createElement('span'); g.className = 'gain'; g.textContent = `+${C(n)}`;
  $('[data-live=cash]').parentElement.append(g);
  g.addEventListener('animationend', () => g.remove()); setTimeout(() => g.remove(), 2000);
}

// ── 화면 ──
function render() {
  watch();
  const f = document.activeElement && document.activeElement.id;
  if (!ui.cid || !s.c[ui.cid] || s.c[ui.cid].state !== 'active') ui.cid = (E.active(s).find(c => c.fail || E.needsChoice(c)) || E.active(s)[0] || {}).id || null;
  $('#lab-body').innerHTML = String(viewLab());
  drawStage();
  $('#pane-bench').innerHTML = String(viewBench());
  $('#pane-board').innerHTML = String(viewBoard());
  $('#app').dataset.pane = ui.pane;
  for (const b of $$('.tabs [data-pane]')) b.setAttribute('aria-current', String(b.dataset.pane === ui.pane));
  if (!$('#scene-dlg').open) dock(); else if (!lab3d) $('#scene-big').innerHTML = String(scene());
  ui.rev = s.rev;
  live();
  if (f) { const el = document.getElementById(f); if (el) el.focus({ preventScroll: true }); }
}

const sceneLabel = () => { const svcs = Object.values(s.c).filter(c => c.svc), demand = svcs.reduce((a, c) => a + c.demand, 0);
  return `연구소 장면: 장비 ${s.devices.length}대, 직원 ${s.staff.length}명, 서비스 ${svcs.length}개${demand ? `, 고객 요청 분당 ${demand}건` : ''}`; };

// ── 그래픽 V3: 연구소 3D 장면 (src/lab3d.js). 불러오기 전·WebGL 없음·설정에서 끄면 아래 2D 그림 ──
// 장면 단계(V5 저사양 모드): full 3D · lite 3D 가볍게 · off 2D. 고른 적 없으면 터치 기기 중 메모리 4GB·코어 4개 이하는 가볍게로 시작
const OPT3D = 'llmt.3d';
let lab3d = null, pref3d = null;
try { pref3d = localStorage.getItem(OPT3D); } catch { /* 기본값 */ }
const weak = () => matchMedia('(pointer: coarse)').matches && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
const mode3d = () => (pref3d === '0' ? 'off' : pref3d === 'lite' || pref3d === 'full' ? pref3d : weak() ? 'lite' : 'full');
const labState = () => ({
  devices: s.devices.map(d => ({ id: d.id, type: d.type, name: E.devName(d), ready: d.ready, share: E.svcShare(s, d.id), svcs: Object.values(s.c).filter(c => c.svc && c.svc.dev === d.id).length, run: s.jobs.some(j => j.dev === d.id && !j.block) })),
  staff: s.staff.map(p => { const j = s.jobs.find(x => x.who === p.id); return { role: p.role, task: j ? j.name : '', pct: j ? pct(j) : 0 }; }),
  demand: Object.values(s.c).reduce((a, c) => a + (c.svc ? c.demand : 0), 0), label: sceneLabel(),
});
const LEGEND = [['accent', '작업'], ['ok', '서비스'], ['warn', '설치 중'], ['idle', '쉬는 중']];
function drawStage() {
  if (lab3d) return lab3d.update(labState());
  $('#lab-stage').innerHTML = String(h`<button class="scene-btn" data-act="bigscene" aria-label="연구소 그림 크게 보기">${scene()}</button>`);
}
async function start3d() {
  if (lab3d || mode3d() === 'off') return;
  try {
    const { mountLab } = await import('./lab3d.js?v=0.10.0');
    if (lab3d || mode3d() === 'off') return;
    const st = $('#lab-stage');
    st.innerHTML = String(h`<div class="stage-tip" hidden></div><button class="icon-btn stage-big" data-act="bigscene" aria-label="연구소 크게 보기">${ic('expand')}</button>
      <ul class="stage-legend">${LEGEND.map(([k, t]) => h`<li><i style="background:${ART[k]}"></i>${t}</li>`)}<li class="muted">끌어 돌리기 · 눌러 상태</li></ul>`);
    lab3d = mountLab(st, calm, mode3d() === 'lite');
    st.classList.add('is3d');
  } catch { lab3d = null; }
  drawStage();
}
function stop3d() { dock(); lab3d?.destroy(); lab3d = null; $('#lab-stage').classList.remove('is3d'); drawStage(); }
// 크게 보기: 3D는 같은 장면을 창으로 옮겼다가 닫으면 되돌린다 (WebGL 문맥 하나만 씀)
function dock() { const st = $('#lab-stage'); if (st.parentElement.id !== 'pane-lab') { $('#pane-lab').prepend(st); lab3d?.big(false); } }

// 연구소 장면: 상태에 따라 장비 불빛·직원·모니터·요청 흐름이 바뀐다 (장식이 아니라 상태 표시)
// 선반은 2열 × 4행 = 8칸: 장비(번호 포함) → 빈 자리 → 마지막 칸 서버 랙(예정). 8대가 넘으면 마지막 장비 칸이 "+N대".
function scene() {
  const svcs = Object.values(s.c).filter(c => c.svc), demand = svcs.reduce((a, c) => a + c.demand, 0), MAX = 7;
  const led = d => { const j = s.jobs.find(j => j.dev === d.id); return !d.ready ? 'led-wait' : (j && !j.block) || E.svcShare(s, d.id) ? 'led-run' : j ? 'led-wait' : 'led-idle'; };
  const cell = (i, body) => h`<g transform="translate(${154 + (i % 2) * 51} ${12 + Math.floor(i / 2) * 26})">${body}</g>`;
  const shown = s.devices.slice(0, s.devices.length > MAX ? MAX - 1 : MAX);
  const tiles = shown.map((d, i) => cell(i, h`<rect class="dev" width="48" height="22" rx="3" ${d.ready ? '' : raw('stroke-dasharray="3 3"')}></rect>
    <svg x="3" y="4" width="14" height="14" viewBox="0 0 24 24" class="ic"><use href="#i-${HW[d.type].icon}"></use></svg>
    <text x="19" y="10" class="tile-t">${HW[d.type].tile}</text><text x="19" y="19" class="tile-n">#${d.no}</text><circle cx="43" cy="16" r="2.6" class="${led(d)}"></circle>`));
  if (s.devices.length > MAX) tiles.push(cell(MAX - 1, h`<rect class="slot" width="48" height="22" rx="3"></rect><text x="24" y="15" text-anchor="middle" class="lbl-b">+${s.devices.length - MAX + 1}대</text>`));
  else if (s.devices.length < MAX) tiles.push(cell(s.devices.length, h`<rect class="slot" width="48" height="22" rx="3"></rect><text x="24" y="15" text-anchor="middle" class="lbl">빈 자리</text>`));
  tiles.push(cell(7, h`<rect class="slot" width="48" height="22" rx="3"></rect><svg x="4" y="4" width="13" height="13" viewBox="0 0 24 24" class="ic"><use href="#i-lock"></use></svg><text x="19" y="15" class="lbl">랙</text>`));
  const desks = [0, 1, 2].map(i => {
    const p = s.staff[i], j = p && s.jobs.find(j => j.who === p.id), w = j ? Math.max(1, 18 * pct(j)) : 0;
    return h`<g transform="translate(${4 + i * 48} 0)"><rect class="wood" x="0" y="96" width="44" height="5" rx="1"></rect><rect class="wood" x="3" y="101" width="3" height="17"></rect><rect class="wood" x="38" y="101" width="3" height="17"></rect>
      <rect class="screen" x="16" y="74" width="24" height="17" rx="2"></rect><rect class="metal" x="26" y="91" width="4" height="5"></rect>${w ? h`<rect class="bar" x="19" y="84" width="${w}" height="3"></rect>` : ''}
      ${p ? h`<circle class="person ${p.role}" cx="8" cy="76" r="5"></circle><rect class="person ${p.role}" x="2" y="83" width="12" height="13" rx="5"></rect>` : ''}
      <text x="22" y="132" text-anchor="middle" class="${p ? 'lbl-b' : 'lbl'}">${p ? { founder: '창업자', data: '데이터', ml: 'ML' }[p.role] : '빈 책상'}</text>
      <text x="22" y="145" text-anchor="middle" class="lbl">${p ? (j ? (j.block ? '대기' : '작업 중') : '쉬는 중') : '채용 가능'}</text></g>`;
  });
  return h`<svg class="scene" viewBox="0 0 260 158" role="img" aria-label="${sceneLabel()}">
    <rect class="wall" width="260" height="118"></rect><rect class="floor" y="118" width="260" height="40"></rect>
    <rect class="metal" x="150" y="6" width="106" height="110" rx="3" opacity=".35"></rect>
    ${svcs.length ? h`<circle cx="14" cy="16" r="10" class="dev"></circle><svg x="7" y="9" width="14" height="14" viewBox="0 0 24 24" class="ic"><use href="#i-store"></use></svg>
      <text x="28" y="14" class="lbl-b">고객 요청</text><text x="28" y="25" class="lbl">분당 ${demand}건 → 서비스 ${svcs.length}개</text>
      <line x1="8" y1="46" x2="150" y2="46" class="flow"></line>${[0, 0.8, 1.6].map(d => h`<circle cx="8" cy="46" r="2.2" class="req" style="--d:140px;animation-delay:${d}s"></circle>`)}`
      : h`<text x="8" y="18" class="lbl">아직 운영 중인 서비스가 없습니다</text>`}
    ${tiles}${desks}${s.staff.length > 3 ? h`<text x="146" y="70" text-anchor="end" class="lbl-b">+${s.staff.length - 3}명</text>` : ''}</svg>`;
}

const SPEC = { CPU: 'CPU 처리량 DU/분', 서비스: '서비스 처리량 SU/분(명목)', GPU: 'GPU 장 수 × 장당 메모리', 가속: '신경망·CNN 가속 학습 DU/분 (연구 "학습 가속기 운용" 뒤)',
  학습: '언어 모델 학습 WU/분', 유휴: '켜 두기만 해도 드는 비용 C/분', 메모리: '서비스 메모리 사용 / 장비 RAM', VRAM: 'GPU 서비스 메모리 사용 / 전체 GPU 메모리' };
const spec = (k, v) => h`<span class="spec" title="${SPEC[k]}"><span>${k}</span>${v}</span>`;
function specs(hw, d) {
  const g = hw.gpu;
  return h`<span class="specs">${spec('CPU', hw.du)}${spec('서비스', hw.su)}${g ? h`${spec('GPU', `${g.n}×${g.vram}GB`)}${spec('가속', s.nodes['R-H01'] ? g.train : `${g.train} (연구 전)`)}${spec('학습', `${hw.wu}WU`)}` : ''}${d
    ? h`${spec('메모리', `${E.svcMemOn(s, d.id, false).toFixed(1)}/${hw.ram}GB`)}${g ? spec('VRAM', `${E.svcMemOn(s, d.id, true).toFixed(1)}/${g.n * g.vram}GB`) : ''}` : spec('유휴', `${hw.idle}C`)}</span>`;
}
const openAttr = (k, dflt = false) => ((ui.open[k] ?? dflt) ? raw('open') : '');

// 장비 한 줄: 누르면 그 장비의 서비스 조정과 매각이 열린다 (매각은 구매 버튼과 떨어진 곳에만 둔다)
function devItem(d) {
  const hw = HW[d.type], sv = E.svcShare(s, d.id), job = s.jobs.find(j => j.dev === d.id && !j.block), jb = job ? 1 - sv : 0;
  const svcs = Object.values(s.c).filter(c => c.svc && c.svc.dev === d.id), busy = svcs.length > 0 || s.jobs.some(j => j.dev === d.id);
  const exp = svcs.reduce((a, c) => a + c.svc.exp, 0), shares = Array.from({ length: 20 }, (_, i) => (i + 1) / 20);
  const others = s.devices.filter(x => x.ready && x.id !== d.id);
  return h`<details class="dev-item" data-k="dev-${d.id}" ${openAttr(`dev-${d.id}`)} ${fxa(`dev:${d.id}`, 'flash')}><summary>
      <span class="dthumb ${d.ready ? '' : 'wait'}">${art(deviceArt(d.type, hw.name))}</span>
      <span class="grow"><span class="dev-title"><b>${E.devName(d)}</b><span class="small muted">${d.ready ? `서비스 ${svcs.length}개` : '설치 중'}</span>${exp ? h`<span class="pill warn">만료 ${exp}</span>` : ''}</span>
        <span class="alloc" aria-hidden="true"><span class="svc" style="width:${sv * 100}%"></span><span class="run" style="width:${jb * 100}%"></span></span>
        <span class="small muted">예약 ${pctf(sv)} · 실행 ${pctf(jb)}${job ? ` (${job.name})` : ''} · 남음 ${pctf(Math.max(0, 1 - sv - jb))}</span></span>
      ${ic('chevron', 'chev')}</summary>
    <div class="dev-body">
      ${specs(hw, d)}
      ${svcs.length ? h`<ul class="svc-list">${svcs.map(c => h`<li><p class="small"><b>${c.client}</b> · ${c.demand}건/분 × ${c.price}C ${c.svc.exp ? h`<span class="pill warn">만료 ${c.svc.exp}건</span>` : ''}<br><span class="muted" data-live="svc:${c.id}"></span></p>
          <div class="row"><label class="field inline small">예약 <select data-share="${c.id}" id="sh-${c.id}">${shares.map(v => h`<option value="${v}" ${Math.abs(v - c.svc.share) < 1e-9 ? raw('selected') : ''}>${pctf(v)}</option>`)}</select></label>
          ${(fit => fit.length ? h`<label class="field inline small">옮기기 <select data-move="${c.id}" id="mv-${c.id}"><option value="">그대로</option>${fit.map(x => h`<option value="${x.id}">${E.devName(x, true)} · 남은 ${pctf(Math.max(0, 1 - E.svcShare(s, x.id)))} → 예약 ${pctf(E.moveShare(s, c, x))}</option>`)}</select></label>` : h`<span class="small muted">옮길 자리가 있는 장비 없음</span>`)(others.filter(x => 1 - E.svcShare(s, x.id) >= E.moveShare(s, c, x) - 1e-9 && E.memOk(s, c, x)))}
          <button class="btn sm" data-act="end" data-cid="${c.id}">끝내기</button></div></li>`)}</ul>`
        : h`<p class="small muted">서비스 없음</p>`}
      <div class="danger-zone"><button class="btn sm danger" data-act="sell" data-id="${d.id}" ${busy || s.devices.length === 1 ? raw('disabled') : ''}>${E.devName(d)} 매각 (+${(hw.price / 2).toLocaleString()}C)</button>
        ${s.devices.length === 1 ? h`<span class="small muted">마지막 장비는 매각할 수 없습니다.</span>` : busy ? h`<span class="small muted">서비스와 실행 작업이 없어야 매각</span>` : ''}</div>
    </div></details>`;
}

function viewLab() {
  const svcs = Object.values(s.c).filter(c => c.svc), demand = svcs.reduce((a, c) => a + c.demand, 0), short = svcs.filter(c => c.svc.exp > 0);
  return h`${s.lab !== 'ACTIVE' ? h`<div class="note ${LAB[s.lab][1]}"><b>${LAB[s.lab][0]}</b>: ${s.lab === 'SUSPENDED' ? '작업·매출·비용·납기가 모두 멈췄습니다. 직원을 정리하거나 장비를 매각한 뒤 재개하세요.' : s.autoPaused ? '테스트 속도에서 결정이 필요해 멈췄습니다. 결정하면 다시 진행합니다.' : '모든 시계가 멈춰 있습니다.'}
    <div class="row"><button class="btn primary sm" data-act="resume">${ic('play')}재개</button></div></div>` : ''}
  <div class="sec"><div class="sec-head"><h2>${ic('chip')}장비 ${s.devices.length}대</h2><span class="small muted">운영비 ${C(E.burn(s))}/분</span></div>
    <div class="dev-list">${s.devices.map(devItem)}</div></div>
  <div class="sec"><div class="sec-head"><h2>${ic('server')}서비스 ${svcs.length}개</h2><span class="small muted" data-live="income"></span></div>
    ${svcs.length ? h`<p class="small">분당 요청 ${demand}건</p>${short.length ? h`<p class="note warn small">요청이 만료되는 서비스: ${short.map(c => `${c.client}(${E.devName(E.dev(s, c.svc.dev), true)})`).join(', ')}. 예약을 늘리거나 옮기세요.</p>` : ''}`
      : h`<p class="small muted">납품하면 서비스가 시작됩니다.</p>`}</div>
  <div class="sec"><div class="sec-head"><h2>${ic('person')}인력</h2><span class="small muted">한 사람이 준비 하나씩</span></div>
    <ul class="list">${s.staff.map(p => { const j = s.jobs.find(j => j.who === p.id);
      return h`<li><span class="avatar">${art(avatar(p.role, ROLES[p.role].name))}</span><div class="grow"><p class="small"><b>${ROLES[p.role].name}</b> · 급여 ${ROLES[p.role].salary}C/분</p><p class="small muted">${j ? `작업 중: ${j.name}` : '대기'}</p></div>
        ${p.role === 'founder' ? '' : h`<button class="btn sm" data-act="fire" data-id="${p.id}">내보내기</button>`}</li>`; })}
    ${['data', 'ml'].map(r => { const need = E.reserve(s, ROLES[r].salary);
      return h`<li><span class="avatar muted">${art(avatar(r, ROLES[r].name))}</span><div class="grow"><p class="small"><b>${ROLES[r].name}</b> · ${ROLES[r].salary}C/분</p><p class="small muted">${ROLES[r].desc}</p></div>
        <button class="btn sm" data-act="hire" data-role="${r}" ${s.cash < need ? raw('disabled') : ''}>고용</button></li>`; })}</ul></div>
  <div class="sec shop"><div class="sec-head"><h2>${ic('cart')}장비 구매</h2><span class="small muted">수치는 분당 처리량</span></div>
    <ul class="list">${Object.entries(HW).map(([k, hw]) => { const need = hw.price + E.reserve(s, hw.idle);
      return h`<li><span class="dthumb">${art(deviceArt(k, hw.name))}</span><div class="grow"><p class="small"><b>${hw.name}</b></p>${specs(hw)}
        ${s.cash < need ? h`<p class="small muted">예비금 포함 ${C(need)} 필요</p>` : ''}</div>
        <button class="btn primary sm" data-act="buy" data-hw="${k}" ${s.cash < need || s.lab === 'SUSPENDED' ? raw('disabled') : ''}>${hw.price.toLocaleString()}C</button></li>`; })}</ul></div>
  <p class="small muted">예비금 ${C(E.reserve(s))} · 현금이 이보다 적으면 연구 작업이 멈춥니다.</p>`;
}

function viewBench() {
  const seg = h`<div class="seg" role="group" aria-label="작업대 보기">${[['work', '진행 중 의뢰'], ['models', '모델·자료'], ['research', '연구 노트']].map(([k, t]) =>
    h`<button data-act="view" data-view="${k}" aria-pressed="${ui.view === k}">${t}</button>`)}</div>`;
  if (ui.view === 'models') return h`${seg}${viewModels()}`;
  if (ui.view === 'research') return h`${seg}${viewResearch()}`;
  const list = E.active(s), c = s.c[ui.cid];
  if (!c) return h`${seg}<div class="empty">${ic('bench')}<p>진행 중인 의뢰가 없습니다.</p><p class="small">의뢰 게시판에서 의뢰를 수락하면 여기서 단계별로 진행합니다. 결정이 없는 단계는 자동으로 돌아갑니다.</p>
    <button class="btn primary mobile-only" data-act="pane" data-pane="board">${ic('board')}의뢰 게시판 보기</button></div>`;
  const dot = x => (x.fail ? 'bad' : E.needsChoice(x) ? 'warn' : s.jobs.some(j => j.cid === x.id && !j.block) ? 'run' : '');
  return h`${seg}
  ${list.length > 1 ? h`<div class="ctabs" role="group" aria-label="진행 중 의뢰">${list.map(x => h`<button class="ctab" data-act="open" data-cid="${x.id}" aria-pressed="${x.id === c.id}"><span class="dot ${dot(x)}"></span>${cb(x.icon, 'xs')}${x.client}</button>`)}</div>` : ''}
  ${contract(c)}`;
}

function status(c, i) {
  if (i < c.i) return /^(이미 확보|이번 경로)/.test(c.notes[E.tplOf(c).steps[i].id] || '') ? 'skip' : 'done';
  if (i > c.i) return 'todo';
  return c.fail ? 'fail' : E.needsChoice(c) ? 'need' : 'cur';
}
const ST = { done: ['완료', 'ok'], skip: ['건너뜀', 'muted'], fail: ['미달', 'bad'], need: ['결정 필요', 'warn'], cur: ['진행', 'accent'], todo: ['예정', 'muted'] };

function contract(c) {
  const T = E.tplOf(c), steps = T.steps, sel = Math.min(ui.sel[c.id] ?? c.i, steps.length - 1);
  return h`<article>
    <div class="c-head"><span class="kthumb lg">${art(kindArt(c.tpl, T.kind))}</span><div class="grow"><p class="small muted">${c.id} · ${T.kind}</p><h2 class="who">${cb(c.icon, 'xs')}<span>${c.client}</span></h2></div></div>
    <p class="ask">${c.ask}</p>
    <div class="chips"><span class="chip">${ic('coin')}${E.tplOf(c).internal ? '보수 없음 · 선택 프로젝트' : `일회금 ${c.reward.toLocaleString()}C`}</span>${c.demand ? h`<span class="chip">${ic('server')}서비스 ${c.demand}건/분 × ${c.price}C</span>` : ''}
      <span class="chip due">${ic('clock')}<span data-live="due:${c.id}"></span></span><span class="chip">${ic('eval')}${c.quality}</span></div>
    <ol class="stepper" aria-label="단계 ${steps.length}개">${steps.map((st, i) => { const k = status(c, i);
      return h`<li><button class="${k}" ${fxa(`step:${c.id}:${i}`, 'pop')} data-act="sel" data-cid="${c.id}" data-i="${i}" title="${i + 1}. ${st.name}" aria-label="${i + 1}단계 ${st.name}: ${ST[k][0]}" ${i === sel ? raw('aria-current="step"') : ''}>${k === 'done' ? ic('check') : i + 1}</button></li>`; })}</ol>
    ${stepCard(c, steps[sel], sel)}
    ${results(c)}
  </article>`;
}

function stepCard(c, st, i) {
  const k = status(c, i), cur = i === c.i, job = cur && s.jobs.find(j => j.cid === c.id), note = c.notes[st.id], n = st.research && NODES[st.research];
  const cost = st.prep ? `준비 ${dur(PREP[st.prep] * 60 * c.pace * (s.recipe || 1))} · ${AREA[st.area]} 담당` : st.du || st.wu ? (() => { let v; try { v = E.duOf(st, c, s); } catch { v = null; } const acc = (() => { try { return typeof st.accel === 'function' ? st.accel(c) : st.accel; } catch { return false; } })(); return !Number.isFinite(v) ? '실행량은 선택에 따라' : st.wu ? `학습 ${+(v * c.pace).toFixed(4)}WU · GPU 피크 ${E.memOfStep(st, c, s)}GB` : `실행 ${+(v * c.pace).toFixed(3)}DU · ${acc ? 'GPU 가속 가능' : '장비 CPU'}`; })() : '결정';
  return h`<section class="step-card ${cur ? 'now' : ''}" ${fxa(`card:${c.id}:${i}`, 'in')} aria-live="polite">
    <div class="st-title"><span class="badge-ic ${ST[k][1] === 'accent' ? '' : ST[k][1]}">${ic(st.icon || 'flask')}</span><div class="grow"><p class="small muted">${i + 1}/${E.tplOf(c).steps.length}단계 · ${cost}</p><h3>${st.name}</h3></div><span class="pill ${ST[k][1]}">${ST[k][0]}</span></div>
    ${n && k !== 'skip' ? h`<p class="small"><b>해결할 문제</b> ${n.problem} <span class="muted">→ 새로 할 수 있는 것: ${n.unlock}</span></p>` : ''}
    ${note ? h`<p class="small">${note}</p>` : ''}
    ${job ? h`<progress max="1" value="${pct(job)}" data-live="pct:${job.id}" aria-label="${st.name} 진행률"></progress><p class="small"><span data-live="job:${job.id}"></span> <span class="muted">· ${who(job)}</span></p>` : ''}
    ${k === 'todo' ? h`<p class="small muted">${st.choice ? '이 단계에서 결정이 필요합니다.' : '앞 단계가 끝나면 자동으로 시작합니다.'}</p>` : ''}
    ${k === 'need' ? decide(c, st) : ''}
    ${k === 'fail' ? h`<div class="note bad"><p><b>${c.fail.text}</b></p><p class="small">납품 보상은 지급되지 않았습니다. 학습한 모델·보고서·체크포인트는 남아 있습니다. 자료나 설정을 바꾼 새 실험으로 다시 시도할 수 있습니다.</p>
      <button class="btn primary sm" data-act="retry" data-cid="${c.id}">“${E.tplOf(c).steps.find(x => x.id === E.tplOf(c).retryFrom).name}”부터 새 실험</button></div>` : ''}
    ${st.terms ? h`<div class="terms-row">${st.terms.map(id => { const g = GLOSSARY.find(g => g[0] === id); return h`<button type="button" class="term" data-act="term" data-id="${id}" aria-label="용어 설명: ${g[1]}">${g[1]}?</button>`; })}</div>` : ''}
  </section>`;
}

function decide(c, st) {
  const k = `${c.id}:${st.id}`, dr = ui.draft[k] || {}, ch = st.choice, fid = k.replace(':', '-'), groups = ch.service ? [] : E.groupsOf(ch, c, s);
  return h`<form class="decide" data-cid="${c.id}" data-sid="${st.id}">
    ${ch.service || groups.some(g => g.label) ? h`<p class="small"><b>${E.qOf(ch, c, s)}</b></p>` : ''}
    ${ch.service ? serviceFields(c, dr) : groups.map(g => h`<fieldset><legend>${g.label || E.qOf(ch, c, s)}</legend><div class="opts">
      ${E.optsOf(g, c, s).map(o => { const id = `o-${fid}-${g.key}-${o.id}`, on = [].concat(dr[g.key] || []).includes(o.id);
        return h`<label class="opt" for="${id}"><input id="${id}" type="${ch.multi ? 'checkbox' : 'radio'}" name="${g.key}" value="${o.id}" ${on ? raw('checked') : ''}><span><b>${o.label}</b><br><span class="small muted">${o.desc}</span></span></label>`; })}</div></fieldset>`)}
    ${ui.msg[k] ? h`<p class="note bad" role="alert"><b>실행 전 검사에서 막혔습니다.</b> ${ui.msg[k]}</p>` : ''}
    <div class="row">${ch.hint ? h`<details class="hint"><summary>${ic('bulb')}힌트</summary><p class="small">${ch.hint}</p></details>` : ''}
      <button class="btn primary" type="submit" id="go-${fid}" style="margin-left:auto">${st.deliver ? '승인' : '이 계획으로 진행'}</button></div>
  </form>`;
}

function serviceFields(c, dr) {
  const devs = s.devices.filter(x => x.ready && E.memOk(s, c, x)), auto = E.autoPlace(s, c);
  const devId = dr.dev || (auto ? auto.dev : devs[0]?.id), share = Number(dr.share || (devId ? E.shareFor(s, c, E.dev(s, devId)) : 0.25));
  return h`<p class="small muted">${auto ? `자동 배치: ${E.devName(E.dev(s, auto.dev))}에 ${pctf(auto.share)}. ${!c.needsGpu && !HW[E.dev(s, auto.dev).type].gpu && s.devices.some(x => x.ready && HW[x.type].gpu) ? 'GPU 장비는 학습과 GPU 서비스용으로 남기고, 자리가 있는 CPU 장비 중 남은 처리 용량이 가장 큰 곳입니다.' : `남은 처리 용량이 가장 큰 ${c.needsGpu ? 'GPU ' : ''}장비입니다.`} 바꾸지 않고 승인하면 이대로 올라갑니다.` : '예약 자리와 메모리가 남은 장비가 없습니다. 서비스를 끝내거나 옮기거나 장비를 사야 합니다.'}</p>
    <label class="field">장비 <select name="dev" id="dev-${c.id}">${devs.map(x => h`<option value="${x.id}" ${x.id === devId ? raw('selected') : ''}>${E.devName(x)} (남은 ${pctf(Math.max(0, 1 - E.svcShare(s, x.id)))} · 이 서비스 기본 ${pctf(E.shareFor(s, c, x))})</option>`)}</select></label>
    <label class="field">서비스 예약 <output data-out="share">${pctf(share)}</output><input type="range" name="share" id="share-${c.id}" min="0.05" max="1" step="0.05" value="${share}"></label>
    <p class="small" data-out="calc">${devId ? svcCalc(c, devId, share) : ''}</p>`;
}
function svcCalc(c, devId, share) {
  const hw = HW[E.dev(s, devId).type], cap = (hw.su * EFF * share) / c.supr, left = 1 - E.svcShare(s, devId) - share;
  return `처리 가능 ${cap.toFixed(1)}건/분 · 수요 ${c.demand}건/분${cap < c.demand ? ' (부족: 남는 요청은 매출 없이 만료)' : ''} · 예상 매출 ${C(Math.min(cap, c.demand) * c.price)}/분 · 이 장비에 연구용으로 남는 시간 ${left < 0 ? '없음(100% 초과)' : pctf(left)}`;
}

// ── 결과 보드 ──
function results(c) {
  const ms = s.models.filter(m => m.c === c.id), V = E.varOf(c);
  if (c.tpl === 'reg') return h`<div class="results"><h3>${ic('chart')}자료와 후보</h3>${chart(c)}<p class="small muted">${V.note}</p>${ms.length ? compare(ms) : ''}
    <details data-k="tbl-${c.id}" ${openAttr(`tbl-${c.id}`)}><summary class="small">자료 표로 보기</summary>${datatable(V.rows)}</details></div>`;
  if (E.tplOf(c).metrics) return metricResults(c, ms, V);
  if (c.tpl === 'cls') return ms.length ? h`<div class="results"><h3>${ic('filter')}혼동행렬</h3>${confTable(ms, V.crit)}</div>` : h`<p class="small muted results">${V.note}</p>`;
  const ds = s.data.filter(d => d.id.startsWith(`${c.id}·`));
  return h`<div class="results"><h3>${ic('data')}자료 버전</h3><ul class="list">${ds.map(d => h`<li><span class="badge-ic muted">${ic('data')}</span><div class="grow"><p class="small"><b>${d.id}</b></p><p class="small muted">${d.desc}</p></div></li>`)}</ul></div>`;
}
function chart(c) {
  const rows = E.varOf(c).rows, max = Math.max(...rows.map(r => r[4] || 0)) * 1.1, W = 340, H = 150, L = 28, B = 22, T = 10, R = 8;
  const x = i => L + (i * (W - L - R)) / 11, y = v => T + (1 - v / max) * (H - T - B), mean = rows.slice(0, 8).reduce((a, r) => a + r[4], 0) / 8;
  return h`<figure class="chart" style="margin:0"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 10일 판매량과 훈련 구간 평균 ${mean.toFixed(1)}개. 마지막 2일은 납품 시험으로 봉인.">
    <line x1="${L}" x2="${W - R}" y1="${y(mean)}" y2="${y(mean)}" class="mean"></line><text x="${L + 4}" y="${y(mean) + 14}" class="lbl">평균 예측 ${mean.toFixed(1)}</text>
    ${[0, 50, 100, 150].filter(v => v < max).map(v => h`<text x="${L - 5}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`)}
    ${rows.map((p, i) => h`${p[4] == null ? h`<rect x="${x(i) - 5}" y="${y(mean) - 5}" width="10" height="10" class="sealed"></rect>` : h`<circle cx="${x(i)}" cy="${y(p[4])}" r="3.5" class="pt"></circle>`}<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ax">${p[1]}</text>`)}
  </svg><figcaption class="small muted">점: 판매량 · 선: 훈련 구간 평균 · 네모: 봉인된 납품 시험 날 (창작 자료)</figcaption></figure>`;
}
const datatable = rows => h`<div class="scroll"><table class="tbl"><thead><tr><th>날짜</th><th>요일</th><th class="n">영업</th><th class="n">이전 3일 평균</th><th class="n">판매량</th><th>구간</th></tr></thead>
  <tbody>${rows.map(r => h`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td><td class="n">${r[4] == null ? '봉인' : r[4]}</td><td>${r[5]}</td></tr>`)}</tbody></table></div>`;
function compare(ms) {
  const f = v => (v == null ? '-' : v.toFixed(1));
  return h`<div class="scroll"><table class="tbl"><thead><tr><th>후보 (MAE, 작을수록 좋음)</th><th class="n">훈련</th><th class="n">검증</th><th class="n">납품 시험</th></tr></thead>
    <tbody>${ms.map(m => h`<tr><td>${m.name} <span class="small muted">${m.id.split('-').slice(1).join('-')}</span></td><td class="n">${f(m.m.train)}</td><td class="n">${f(m.m.val)}</td>
      <td class="n ${m.m.test != null && !m.base ? (m.m.test <= 13 ? 'pass' : 'miss') : ''}">${m.base ? `${f(m.m.test)} (고정)` : m.m.test != null ? f(m.m.test) : '봉인'}</td></tr>`)}</tbody></table></div>`;
}
// 지표형 의뢰(v0.3): 지표별 검증·시험 값을 한 표에, 신경망 경로는 학습 곡선(17 §8.2 식)
function metricTable(mts, ms) {
  const f = (mt, v) => (v == null ? '-' : v.toFixed(mt.d)), ok = (mt, v) => (mt.low ? v <= mt.limit : v >= mt.limit);
  const cls = (mt, m, col) => (mt.limit == null || (mt.on || 'test') !== col || !m.m[col] || m.m[col][mt.k] == null ? '' : ok(mt, m.m[col][mt.k]) ? 'pass' : 'miss');
  const ref = mts.filter(mt => mt.limit == null);
  return h`<div class="scroll"><table class="tbl cards"><thead><tr><th>후보</th>${mts.map(mt => h`<th class="n">${mt.label} 검증</th><th class="n">시험</th>`)}</tr></thead>
    <tbody>${ms.map(m => h`<tr><td>${m.name} <span class="small muted">@${m.id.split('@')[1]}</span></td>${mts.map(mt => h`<td class="n ${cls(mt, m, 'val')}" data-l="${mt.label} 검증">${f(mt, m.m.val && m.m.val[mt.k])}</td><td class="n ${cls(mt, m, 'test')}" data-l="시험">${m.m.test ? f(mt, m.m.test[mt.k]) : '봉인'}</td>`)}</tr>`)}</tbody></table></div>
    <p class="small muted">기준: ${mts.filter(mt => mt.limit != null).map(mt => `${mt.label}${mt.on === 'val' ? '(검증)' : ''} ${mt.low ? '≤' : '≥'} ${mt.limit}`).join(', ')}${ref.length ? ` · 참고 지표: ${ref.map(mt => mt.label).join(', ')}` : ''}</p>`;
}
// 토큰 미니 보기 (02 §8): 같은 문장이 어떤 조각으로 나뉘는지, 앞부분을 보고 다음 토큰 후보가 어떻게 매겨지는지
function tokenView(V) {
  return h`<div class="tokens"><p class="small"><b>토큰으로 나눈 문장</b> <span class="muted">(토크나이저 tok-b1, ▁는 띄어쓰기)</span></p>
    <p class="tok-row" aria-label="토큰 ${V.tok.length}개: ${V.tok.join(' ')}">${V.tok.map(t => h`<span class="tok">${t}</span>`)}<span class="tok next">?</span></p>
    <p class="small"><b>다음 토큰 후보</b> ${V.next.map(([t, p]) => h`<span class="cand">${t} <span class="muted">${Math.round(p * 100)}%</span></span>`)}</p>
    <p class="small muted">모델은 앞 토큰들을 보고 다음 토큰에 확률을 매깁니다. 게임 내 예시이며 실제 모델 출력이 아닙니다.</p></div>`;
}
function lossCurve(c) {
  const k = E.varOf(c).overfit ?? 0.06, W = 340, H = 140, L = 12, B = 22, T = 22, R = 10, zmax = 6;
  const lt = z => 0.10 + 0.90 * Math.exp(-0.7 * z), lv = z => 0.25 + 0.75 * Math.exp(-0.65 * z) + k * Math.max(0, z - 3) ** 2, top = Math.max(1, lv(zmax));
  const x = z => L + (z / zmax) * (W - L - R), y = v => T + (1 - v / top) * (H - T - B);
  const path = f => Array.from({ length: 61 }, (_, i) => i / 10).map((z, i) => `${i ? 'L' : 'M'}${x(z).toFixed(1)},${y(f(z)).toFixed(1)}`).join('');
  return h`<figure class="chart" style="margin:0"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="학습 곡선: 훈련 손실은 계속 내려가고 검증 손실은 3 지점 뒤 다시 오릅니다. 체크포인트 1, 3, 5 표시.">
    ${[1, 3, 5].map(z => h`<line x1="${x(z)}" x2="${x(z)}" y1="${T}" y2="${H - B}" class="ck"></line><text x="${x(z)}" y="${H - 8}" text-anchor="middle" class="ax">지점 ${z}</text>`)}
    <path d="${path(lt)}" class="curve-t"></path><path d="${path(lv)}" class="curve-v"></path>
    <text x="${W - R}" y="${y(lt(zmax)) - 5}" text-anchor="end" class="lbl">훈련 손실</text><text x="${W - R - 2}" y="${y(lv(zmax)) - 7}" text-anchor="end" class="lbl">검증 손실</text>
  </svg><figcaption class="small muted">가로: 학습 진행 · 세로: 손실(낮을수록 좋음) · 실선: 훈련, 점선: 검증 · 게임 내 곡선 예시</figcaption></figure>`;
}
function metricResults(c, ms, V) {
  const T = E.tplOf(c);
  return h`<div class="results"><h3>${ic(T.icon)}후보 비교</h3><p class="small muted">${V.note}</p>${T.tokens ? tokenView(V) : ''}${T.teacher ? distillView(c, ms) : ''}${T.curve && c.ch.fam === 'mlp' && ms.length ? lossCurve(c) : ''}${ms.length ? metricTable(E.metricsOf(c), ms) : ''}</div>`;
}
// 증류 결과 (14 §9·§17): 같은 봉인 시험의 학생 ÷ 교사 유지율, 교사 출력 검수 카드
function distillView(c, ms) {
  const tch = ms.find(m => m.base && m.m.test), stu = ms.find(m => !m.base && m.m.test), names = E.metricsOf(c).map(mt => mt.label);
  const ret = tch && stu ? ['t1', 't2', 't3'].map(k => stu.m.test[k] / tch.m.test[k]) : null;
  const cards = c.notes.D9 ? h`<details class="hint" data-k="cards-${c.id}" ${openAttr(`cards-${c.id}`, true)}><summary class="small">교사 출력 검수 카드 (예시 6장)</summary>
    <ul class="list">${CARDS.map(([id, task, what, okk]) => h`<li><span class="pill ${okk ? 'ok' : 'bad'}">${okk ? '승인' : '거절'}</span><div class="grow"><p class="small"><b>${id}</b> · ${task}</p><p class="small muted">${what}</p></div></li>`)}</ul>
    <p class="small muted">교사가 만든 답이라고 정답은 아닙니다. 틀린 출력은 거르고, 어려운 유형은 버리지 않습니다.</p></details>`
    : c.ch.check === 'skip' && c.notes.D7 ? h`<p class="note warn small">검수를 생략해 교사가 틀린 출력도 학생 자료에 섞였습니다.</p>` : '';
  return h`${ret ? h`<p class="small"><b>유지율</b> (학생 ÷ 교사, 같은 봉인 시험): ${ret.map((r, i) => h`<span class="ret">${names[i]} <span class="${r >= 0.9 ? 'pass' : 'miss'}">${r.toFixed(3)}</span></span>`)}</p>` : ''}
    ${cards}<p class="small muted">학생은 교사의 파라미터 일부를 잘라 받은 것이 아닙니다. 교사의 예제와 검증된 정답으로 따로 학습했습니다.</p>`;
}
function confTable(ms, k) {
  const rows = ms.flatMap(m => Object.entries(m.m).map(([key, r]) => { const [kind, th] = key.split('_'), okR = r.recall >= k.recall, okP = r.precision >= k.precision;
    return h`<tr><td>${m.name} <span class="small muted">@${m.id.split('@')[1]}</span></td><td>${kind === 'val' ? '검증' : '독립 시험'} · ${TH[th]}</td><td class="n" data-l="recall">${r.recall.toFixed(2)}</td><td class="n" data-l="precision">${r.precision.toFixed(3)}</td><td class="n" data-l="놓침">${r.fn}</td><td class="n" data-l="오탐">${r.fp}</td>
      <td class="${okR && okP ? 'pass' : 'miss'}">${okR && okP ? '기준 충족' : `미달: ${[!okR && 'recall', !okP && 'precision'].filter(Boolean).join('·')}`}</td></tr>`; }));
  return h`<div class="scroll"><table class="tbl cards"><thead><tr><th>후보</th><th>평가</th><th class="n">recall</th><th class="n">precision</th><th class="n">놓침</th><th class="n">오탐</th><th>판정</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="small muted">찾을 사례 100 · 정상 900건 · 기준 recall ≥ ${k.recall}, precision ≥ ${k.precision}</p>`;
}

// 모델·자료: 의뢰별로 묶어 접는다. 진행 중 의뢰가 위, 지금 보는 의뢰만 펼침.
function viewModels() {
  const cs = Object.values(s.c).filter(c => s.data.some(d => d.id.startsWith(`${c.id}·`)));
  if (!cs.length) return h`<p class="small muted">의뢰를 수락하면 고객 자료가 원본 버전으로 등록됩니다.</p>`;
  const when = c => c.doneAt ?? c.acceptedAt ?? 0, newest = list => list.sort((a, b) => when(b) - when(a));
  const outcome = c => (c.state === 'done' ? `납품 · ${c.reward.toLocaleString()}C` : c.fail ? '미달 · 재시도 필요' : c.state === 'active' ? `${c.i + 1}/${E.tplOf(c).steps.length}단계` : '게시판으로 돌아감');
  const item = c => { const ds = s.data.filter(d => d.id.startsWith(`${c.id}·`)), ms = s.models.filter(m => m.c === c.id), k = `md-${c.id}`;
    return h`<details class="group" data-k="${k}" ${openAttr(k, c.id === ui.cid)}><summary>${cb(c.icon)}
      <span class="grow"><b>${c.client}</b> <span class="small muted">${c.id}</span><br><span class="small muted">자료 ${ds.length} · 후보 ${ms.filter(m => !m.base).length} · ${outcome(c)}</span></span>${ic('chevron', 'chev')}</summary>
      <div class="group-body"><ul class="list">${ds.map(d => h`<li><span class="badge-ic muted">${ic('data')}</span><div class="grow"><p class="small"><b>${d.id.split('·')[1]}</b></p><p class="small muted">${d.desc}</p></div></li>`)}</ul>
        ${ms.length && E.tplOf(c).teacher ? distillView(c, ms) : ''}${ms.length ? (E.tplOf(c).metrics ? metricTable(E.metricsOf(c), ms) : c.tpl === 'reg' ? compare(ms) : confTable(ms, E.varOf(c).crit)) : ''}</div></details>`; };
  const act = newest(cs.filter(c => c.state === 'active')), rest = cs.filter(c => c.state !== 'active');
  const kind = (k, list) => { const T = E.tplOf(list[0]), ok = list.filter(c => c.state === 'done').length, key = `kind-${k}`;
    return h`<details class="kind" data-k="${key}" ${openAttr(key)}><summary><span class="kthumb sm">${art(kindArt(k, T.kind))}</span><b>${T.kind}</b><span class="small muted">${list.length}건 · 납품 ${ok}</span>${ic('chevron', 'chev')}</summary>
      <div class="kind-body">${newest(list).map(item)}</div></details>`; };
  return h`<p class="small muted">의뢰 ${cs.length}건 · 자료 ${s.data.length} · 후보 ${s.models.filter(m => !m.base).length}</p>
  ${act.length ? h`<h3 class="tier-h">진행 중</h3><div class="acc">${act.map(item)}</div>` : ''}
  ${TIERS.map(t => { const ks = t.tpls.map(k => [k, rest.filter(c => c.tpl === k)]).filter(([, l]) => l.length);
    return ks.length ? h`<h3 class="tier-h">${t.name}</h3>${ks.map(([k, l]) => kind(k, l))}` : ''; })}
  <p class="small muted">점수는 같은 의뢰·같은 시험끼리만 비교합니다. 모든 결과는 게임 속 예시입니다.</p>`;
}

function lineageView() {
  const L = s.lineage || [], g = s.generation || 1;
  return h`<div class="sec"><div class="sec-head"><h2>${ic('book')}계보 · ${g}세대</h2>${s.recipe && s.recipe < 1 ? h`<span class="small muted">준비 시간 ×${s.recipe}</span>` : ''}</div>
    ${s.legacy ? h`<div class="note ok small"><p>계승 패키지 준비됨: <b>${PKG[s.legacy.pkg]}</b>. 새 세대를 시작해도 되고, 지금 연구소를 계속해도 됩니다.</p><div class="row"><button class="btn primary sm" data-act="gen">${ic('play')}새 세대 비교·시작</button></div></div>`
      : h`<p class="small muted">${s.student && s.student.gen === g ? '학생을 납품했습니다. 의뢰 게시판의 "세대 계승 준비"로 패키지를 만들 수 있습니다.' : '경량 학생을 납품하면 세대 계승 준비 프로젝트가 열립니다. 계승은 선택이며, 하지 않아도 계속 성장할 수 있습니다.'}</p>`}
    ${s.base && s.base.archived ? h`<p class="small">보관 모델: ${s.base.name} ${hasGpu(s) ? '(GPU 장비에서 사용 가능)' : '· GPU 장비를 갖추면 사용'}</p>` : ''}
    ${s.c.S1 ? h`<p class="small">이전 세대 학생: ${s.student ? s.student.name : '학생 모델'} · SBC 현장 서비스</p>` : ''}
    ${L.length ? h`<ul class="list">${L.map(x => h`<li><span class="badge-ic muted">${ic('book')}</span><div class="grow"><p class="small"><b>${x.gen}세대 · ${x.name}</b> → 넘긴 패키지 ${PKG[x.pkg]}</p>
      <p class="small muted">납품 ${x.delivered}건 · 연구 ${x.nodes}개 · 장비 ${x.devices}대 · 마지막 현금 ${x.cash.toLocaleString()}C${x.student ? ` · 학생 ${x.student}` : ''}${x.base ? ` · 기반 ${x.base}` : ''}</p></div></li>`)}</ul>` : ''}</div>`;
}
// 세대 전환 비교 (14 §12): 지금 연구소와 새 연구소를 나란히. 되돌릴 수 없으니 저장 내보내기를 먼저 권함
function genCompare() {
  const p = s.legacy.pkg, svcs = Object.values(s.c).filter(c => c.svc), g = s.generation || 1;
  const rows = [
    ['장비', `${s.devices.length}대 (${[...new Set(s.devices.map(d => HW[d.type].short))].join('·')})`, 'SBC 1대'],
    ['현금', C(s.cash), '1,000C'],
    ['운영 중 서비스', `${svcs.length}개 · ${C(income())}/분`, p === 'A' ? '학생 현장 서비스 1개 (분당 3건 × 0.4C)' : '없음'],
    ['직원', `${s.staff.length}명`, '창업자 1명'],
    ['연구 지식', `${Object.keys(s.nodes).length}개`, `${Object.keys(s.nodes).length}개 그대로 (이미 한 연구는 다시 하지 않음)`],
    ['준비 시간', `×${s.recipe || 1}`, `×${p === 'B' ? 0.75 : s.recipe || 1}`],
    ['모델', [s.base && `기반 ${s.base.name}`, s.student && `학생 ${s.student.name}`].filter(Boolean).join(', ') || '-', p === 'A' ? `학생 ${s.student.name} (SBC에서 바로 실행)` : p === 'C' ? `기반 ${s.base.name} 보관 (GPU 장비를 사면 사용)` : '없음 (새로 학습)'],
    ['의뢰', '지금 고객과 게시판', '기초 이야기 의뢰는 건너뛰고 게시판 의뢰부터'],
  ];
  return h`<table class="tbl"><thead><tr><th>항목</th><th>지금 (${g}세대)</th><th>새 연구소 (${g + 1}세대)</th></tr></thead><tbody>${rows.map(r => h`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`)}</tbody></table>
    <p class="small">지금 연구소는 계보 기록으로 남고, 새 연구소로 돈·장비를 보내지 않습니다. 지금 고객의 매출도 새 연구소에서는 생기지 않습니다.</p>
    <p class="note warn small">되돌릴 수 없습니다. 지금 상태를 남기려면 먼저 저장 파일을 내보내세요.</p>
    <div class="row"><button class="btn sm" data-act="export-save">저장 파일 내보내기</button><button class="btn primary sm" data-act="gen-go" style="margin-left:auto">${g + 1}세대 시작</button></div>`;
}

function viewResearch() {
  const node = ([id, n]) => { const pre = n.pre.filter(p => !s.nodes[p]), [l, k] = s.nodes[id] ? ['완료', 'ok'] : pre.length ? ['선행 필요', 'muted'] : ['가능', 'info'];
    return h`<li ${fxa(`node:${id}`, 'flash')}><details class="gl" style="border:0;width:100%" data-k="rn-${id}" ${openAttr(`rn-${id}`)}><summary><span class="pill ${k}">${l}</span><b>${n.name}</b><span class="small muted">${id}</span></summary><div>
      <p>${n.problem} <span class="muted">→ ${n.unlock}</span></p>
      <p class="small muted">대가: ${n.cost} · 증거: ${n.evidence} · 준비 ${PREP[n.prep]}분 · 선행 ${n.pre.map(p => NODES[p].name).join(', ') || '없음'}</p></div></details></li>`; };
  const all = Object.entries(NODES), done = all.filter(([id]) => s.nodes[id]), wait = all.filter(([id, n]) => !s.nodes[id] && n.pre.some(p => !s.nodes[p])), open = all.filter(([id, n]) => !s.nodes[id] && n.pre.every(p => s.nodes[p]));
  const fold = (k, t, list) => (list.length ? h`<details class="kind" data-k="${k}" ${openAttr(k)}><summary><b>${t}</b><span class="small muted">${list.length}개</span>${ic('chevron', 'chev')}</summary><ul class="list kind-body">${list.map(node)}</ul></details>` : '');
  return h`${lineageView()}<p class="small muted">연구 완료는 그 방법을 쓸 권한입니다. 좋은 모델은 의뢰에서 따로 만듭니다.</p>
  ${open.length ? h`<h3 class="tier-h">지금 가능 ${open.length}개</h3><ul class="list">${open.map(node)}</ul>` : ''}
  ${fold('rs-wait', '선행 연구가 필요', wait)}${fold('rs-done', '완료', done)}`;
}

function offerCard(c) {
  const T = E.tplOf(c), newRes = new Set(T.steps.filter(st => st.research && !st.when && !s.nodes[st.research]).map(st => st.research)).size;
  return h`<article class="offer"><div class="top-row"><span class="kthumb">${art(kindArt(c.tpl, T.kind))}</span><div class="grow"><h3 class="who">${cb(c.icon, 'xs')}<span>${c.client}</span></h3><p class="small muted">${T.kind} · ${c.id}</p>
    <div class="facts">${T.internal ? h`<span><b>보수 없음</b> · 선택 프로젝트</span>` : h`<span>일회금 <b>${c.reward.toLocaleString()}C</b></span>${c.demand ? h`<span>서비스 <b>${C(c.demand * c.price)}/분</b></span>` : h`<span>반복 서비스 없음</span>`}`}<span>예상 작업 <b>${dur(E.estimate(s, c))}</b></span><span>납기 <b>${c.deadline}분</b></span>${newRes ? h`<span>새 연구 <b>${newRes}개</b></span>` : ''}${c.needsGpu ? h`<span class="pill warn">GPU 장비 필요</span>` : ''}</div></div></div>
    <p class="small" style="margin-top:6px">${c.ask}</p>
    ${c.expired ? h`<p class="note warn small">지난 수락은 납기를 넘겼습니다. 만든 자료·모델은 남아 있어 이어서 진행합니다.</p>` : ''}
    <div class="row"><span class="small muted">기준: ${c.quality}</span><button class="btn primary sm" data-act="accept" data-cid="${c.id}" style="margin-left:auto">수락</button></div></article>`;
}

function viewBoard() {
  const todo = pending(), done = Object.values(s.c).filter(c => c.state === 'done');
  return h`<div class="sec"><div class="sec-head"><h2>${ic('alert')}지금 할 일</h2></div>
    ${todo.length ? h`<ul class="list todo">${todo.map(d => h`<li><span class="badge-ic ${d.cls || 'bad'}">${ic(d.icon || 'alert')}</span><span class="grow">${d.text}</span>
      <button class="btn sm" data-act="${d.cid ? 'open' : 'pane'}" data-cid="${d.cid || ''}" data-pane="${d.pane || ''}">${d.btn}</button></li>`)}</ul>`
      : h`<p class="small muted">결정할 일이 없습니다. ${E.active(s).length ? '승인한 작업이 자동으로 진행 중입니다.' : '아래 의뢰를 수락해 보세요.'}</p>`}</div>
  <div class="sec"><div class="sec-head"><h2>${ic('board')}의뢰 게시판</h2><span class="small muted">납품 ${s.delivered}건</span></div>
    ${E.offers(s).map(c => offerCard(c))}
    ${!storyDone(s, 'CT01') ? h`<p class="small muted">첫 의뢰를 납품하면 새 의뢰가 계속 들어옵니다.</p>` : ''}</div>
  ${done.length ? h`<details class="sec" data-k="done" ${openAttr('done')}><summary class="small">완료한 의뢰 ${done.length}건</summary><ul class="list">${done.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 8).map(c => h`<li ${fxa(`done:${c.id}`, 'flash')}>${cb(c.icon)}<div class="grow"><p class="small"><b>${c.client}</b> · ${E.tplOf(c).kind}</p><p class="small muted">${c.reward.toLocaleString()}C${c.svc ? ' · 서비스 운영 중' : ''}</p></div></li>`)}</ul>${done.length > 8 ? h`<button class="btn sm" data-act="models">모델·자료에서 모두 보기</button>` : ''}</details>` : ''}
  <div class="sec"><div class="sec-head"><h2>${ic('clock')}최근 기록</h2></div><ol class="log">${s.log.slice(0, 6).map(l => h`<li><time>${clock(l.t)}</time><span>${l.text}</span></li>`)}</ol></div>`;
}

// ── 용어: 칩 옆 말풍선(휴대폰은 아래 시트) - 그 용어 하나만 ──
function openTerm(id, anchor) {
  const g = GLOSSARY.find(g => g[0] === id); if (!g) return;
  $('#pop-t').textContent = `${g[1]} · ${g[2]}`;
  $('#pop-body').innerHTML = String(h`<p>${g[3]}</p><p class="small muted">${g[4]} ${g[5]}</p>`);
  const p = $('#pop'); p.hidden = false; ui.popFrom = anchor;
  if (innerWidth >= 760 && anchor) {
    const r = anchor.getBoundingClientRect(), w = p.offsetWidth, ph = p.offsetHeight;
    p.style.top = `${r.bottom + ph + 8 > innerHeight ? Math.max(8, r.top - ph - 6) : r.bottom + 6}px`;
    p.style.left = `${Math.min(Math.max(8, r.left), innerWidth - w - 8)}px`;
  }
  $('#pop .icon-btn').focus({ preventScroll: true });
}
function closePop() { const p = $('#pop'); if (p.hidden) return; p.hidden = true; if (ui.popFrom && ui.popFrom.isConnected) ui.popFrom.focus({ preventScroll: true }); ui.popFrom = null; }
function renderGloss(q = '') {
  const k = q.trim().toLowerCase(), list = GLOSSARY.filter(g => !k || g.slice(0, 3).join(' ').toLowerCase().includes(k));
  if (!list.some(g => g[0] === ui.gsel)) ui.gsel = list.length ? list[0][0] : null;
  $('#g-list').innerHTML = list.length ? String(h`${list.map(g => h`<button type="button" class="gterm" data-act="gsel" data-id="${g[0]}" aria-pressed="${g[0] === ui.gsel}">${g[1]}</button>`)}`) : '<p class="muted">찾는 용어가 없습니다.</p>';
  const g = GLOSSARY.find(x => x[0] === ui.gsel);
  $('#g-detail').innerHTML = g ? String(h`<h3>${g[1]} <span class="small muted">${g[2]}</span></h3><p>${g[3]}</p><p class="small muted">${g[4]} ${g[5]}</p>`) : '';
}
function showAway(r) {
  fxSeen = null;
  $('#a-body').innerHTML = String(h`<p>승인한 작업이 진행되었습니다. 완료 결과와 멈춘 이유를 확인해 주세요.</p>
    <ul class="list"><li><span class="grow">반영한 시간</span><b>${dur(r.applied)}</b></li>
    ${r.skipped ? h`<li><span class="grow">반영하지 않은 시간 (24시간 상한 초과)</span><b>${dur(r.skipped)}</b></li>` : ''}
    <li><span class="grow">서비스 매출</span><b>${C(r.rev)}</b></li><li><span class="grow">운영비</span><b>${C(r.cost)}</b></li><li><span class="grow">현금 변화 (납품금 포함)</span><b>${C(r.cash)}</b></li><li><span class="grow">지금 상태</span><b>${LAB[r.lab][0]}</b></li></ul>
    ${r.lines.length ? h`<h3>그동안 생긴 일</h3><ol class="log">${r.lines.slice(-8).map(t => h`<li><span>${t}</span></li>`)}</ol>` : ''}`);
  if (!$('#away').open) $('#away').showModal();
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(ui.tt); ui.tt = setTimeout(() => t.classList.remove('show'), 4500); }

// ── 저장 (현재본 + 직전 정상본, 체크섬은 손상 감지용) ──
const fnv = str => { let x = 0x811c9dc5; for (let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 16777619); return (x >>> 0).toString(16); };
const valid = st => st && st.v === 2 && Number.isFinite(st.t) && st.t >= 0 && Number.isFinite(st.cash) && st.cash >= 0 && st.c && (st.c.CT01 || st.generation > 1) && Array.isArray(st.devices) && Array.isArray(st.jobs);
const envelope = () => { const body = JSON.stringify(s); return { kind: 'llm-tycoon-save', sum: fnv(body), body }; };
// 체크섬 확인 뒤, v0.2.0 저장에 남은 대시 문구(로그·단계 기록)를 새 표기로 바꿔 읽는다
function unwrap(env) { if (!env || fnv(env.body) !== env.sum) return null; const st = JSON.parse(env.body.replace(/ \u2014 /g, ' · ').replace(/[\u2014\u2013]/g, '-')); if (!valid(st)) return null; const n = {}; for (const d of st.devices) if (d.no == null) d.no = n[d.type] = (n[d.type] || 0) + 1; return st; }
function save() {
  try { const cur = localStorage.getItem(KEY); if (cur) localStorage.setItem(PREV, cur); localStorage.setItem(KEY, JSON.stringify(envelope())); }
  catch { toast('저장하지 못했습니다. 브라우저 저장 공간을 확인하세요. 마지막 정상 저장은 남아 있습니다.'); }
}
function load() {
  for (const [i, k] of [KEY, PREV].entries()) {
    try { const st = unwrap(JSON.parse(localStorage.getItem(k))); if (st) return { st, recovered: i > 0 }; } catch { /* 다음 슬롯 */ }
  }
  return null;
}
function download(name, obj) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const betaLog = () => ({ kind: 'llm-tycoon-beta-log', content: CONTENT_VERSION, simTime: s.t, fastSim: s.fastSim, speed, viewport: `${innerWidth}x${innerHeight}`, coarsePointer: matchMedia('(pointer: coarse)').matches,
  delivered: s.delivered, contracts: Object.fromEntries(Object.values(s.c).map(c => [c.id, { tpl: c.tpl, v: c.v, state: c.state, attempt: c.attempt, step: c.i, pace: c.pace, choices: c.ch }])),
  nodes: Object.keys(s.nodes), cash: Math.round(s.cash), stats: s.stats, events: s.ev });

// ── 입력 ──
function cmd(c) { const r = E.command(s, c); if (!r.ok) toast(r.reason); save(); render(); return r; }
function open(cid) { ui.cid = cid; ui.view = 'work'; delete ui.sel[cid]; ui.pane = 'bench'; render(); $('#pane-bench').scrollTop = 0; }
function setSpeed(v) {
  speed = [1, 10, 60].includes(v) ? v : 1;
  if (speed > 1) E.command(s, { type: 'fast' });
  try { localStorage.setItem(SPEED, String(speed)); } catch { /* 선택 사항 */ }
  live();
}
const needDecision = () => E.active(s).some(c => c.fail || E.needsChoice(c));
function autoResume() { if (s.autoPaused && s.lab === 'PAUSED' && !needDecision()) E.command(s, { type: 'resume', auto: true }); }

const ACT = {
  pane: d => { if (d.pane) { ui.pane = d.pane; render(); } },
  bigscene: () => { if (lab3d) { $('#scene-big').replaceChildren($('#lab-stage')); lab3d.big(true); } else $('#scene-big').innerHTML = String(scene()); $('#scene-dlg').showModal(); },
  // 3D 장면에서 누른 장비를 아래 목록에서 펼쳐 보여 줌 (하나만 펼침)
  devopen: d => {
    if ($('#scene-dlg').open) $('#scene-dlg').close();
    dock(); for (const k of Object.keys(ui.open)) if (k.startsWith('dev-')) ui.open[k] = false;
    ui.open[`dev-${d.id}`] = true; mark(`dev:${d.id}`); render();
    $(`[data-k="dev-${d.id}"]`)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
  },
  view: d => { ui.view = d.view; render(); },
  models: () => { Object.assign(ui, { view: 'models', pane: 'bench' }); render(); },
  open: d => open(d.cid),
  sel: d => { ui.sel[d.cid] = Number(d.i); render(); },
  accept: d => { if (cmd({ type: 'accept', cid: d.cid }).ok) open(d.cid); },
  retry: d => { if (cmd({ type: 'retry', cid: d.cid }).ok) { delete ui.sel[d.cid]; autoResume(); render(); } },
  buy: d => confirm(`${HW[d.hw].name}를 ${HW[d.hw].price.toLocaleString()}C에 살까요?\n구매 후 현금 ${C(s.cash - HW[d.hw].price)} · 설치 1분`) && cmd({ type: 'buy', hw: d.hw }),
  sell: d => confirm(`${E.devName(E.dev(s, d.id))}를 매각할까요? 구매가의 50%만 돌려받고 되돌릴 수 없습니다.`) && cmd({ type: 'sell', id: d.id }),
  hire: d => cmd({ type: 'hire', role: d.role }), fire: d => cmd({ type: 'fire', id: d.id }),
  end: d => confirm('이 서비스를 끝낼까요? 이후 요청 매출이 없어집니다.') && cmd({ type: 'endService', cid: d.cid }),
  resume: () => cmd({ type: 'resume' }), toggle: () => cmd({ type: s.lab === 'ACTIVE' ? 'pause' : 'resume' }),
  speed: () => { setSpeed({ 1: 10, 10: 60, 60: 1 }[speed]); toast(speed > 1 ? `테스트 속도 ${speed}×: 결정이 필요하면 자동으로 멈춥니다.` : '1배속으로 돌아왔습니다.'); },
  term: (d, b) => openTerm(d.id, b), 'pop-close': closePop, gsel: d => { ui.gsel = d.id; renderGloss($('#g-q').value); },
  gloss: () => { closePop(); $('#g-q').value = ''; renderGloss(); $('#gloss').showModal(); },
  close: (d, b) => b.closest('dialog').close(),
  settings: () => { $('#lab-name').value = s.name; for (const r of $$('input[name=speed]')) r.checked = Number(r.value) === speed; for (const r of $$('input[name=scene3d]')) r.checked = r.value === mode3d(); $('#opt-calm').checked = document.documentElement.dataset.calm === '1'; $('#settings').showModal(); },
  gen: () => { $('#gen-body').innerHTML = String(genCompare()); $('#gen-dlg').showModal(); },
  'gen-go': () => { if (cmd({ type: 'succeed' }).ok) { Object.assign(ui, { draft: {}, msg: {}, sel: {}, cid: null, pane: 'board', view: 'work' }); $('#gen-dlg').close(); render(); toast(`${s.generation}세대 연구소를 열었습니다. 의뢰 게시판에서 시작하세요.`); } },
  'export-log': () => download(`llm-tycoon-beta-log-${s.t}.json`, betaLog()),
  'export-save': () => download(`llm-tycoon-save-${s.t}.json`, envelope()),
  import: () => $('#import-file').click(),
  reset: () => { if (confirm('지금 진행을 지우고 새 게임을 시작할까요? 먼저 저장 파일을 내보내 두면 되돌릴 수 있습니다.')) { s = E.newGame(Date.now()); Object.assign(ui, { draft: {}, msg: {}, sel: {}, cid: null, pane: 'bench', view: 'work' }); save(); render(); $('#settings').close(); } },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b.dataset, b); });
for (const d of $$('dialog')) d.addEventListener('click', e => { if (e.target === d) d.close(); });
document.addEventListener('toggle', e => {
  const t = e.target, k = t.dataset && t.dataset.k; if (k) ui.open[k] = t.open;
  if (t.open && t.matches('.dev-item, .group')) for (const o of t.parentElement.querySelectorAll(':scope > details[open]')) if (o !== t) o.open = false;   // 하나만 펼침
}, true);   // 다시 그려도 접힘 상태 유지   // 바깥(배경) 누르면 닫힘
addEventListener('pointerdown', e => { if (!$('#pop').hidden && !e.target.closest('#pop, [data-act=term]')) closePop(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });

document.addEventListener('submit', e => {
  const f = e.target.closest('form.decide'); if (!f) return;
  e.preventDefault();
  const { cid, sid } = f.dataset, c = s.c[cid], st = E.stepOf(c), k = `${cid}:${sid}`, el = f.elements, pick = {};
  if (st.choice.service) Object.assign(pick, { dev: el.dev.value, share: Number(el.share.value) });
  else for (const g of E.groupsOf(st.choice, c, s)) { const v = $$(`input[name="${g.key}"]:checked`, f).map(i => i.value); pick[g.key] = st.choice.multi ? v : v[0]; }
  const r = E.command(s, { type: 'choose', cid, sid, pick });
  ui.msg[k] = r.ok ? null : r.reason;
  if (r.ok) { delete ui.draft[k]; delete ui.sel[cid]; autoResume(); }
  save(); render();
  if (!r.ok) { const n = $(`form[data-sid="${sid}"] [role=alert]`); if (n) n.scrollIntoView({ block: 'center' }); }
});

function keepDraft(f, t) {
  const k = `${f.dataset.cid}:${f.dataset.sid}`, manual = (ui.draft[k] || {}).manual || (t && t.name === 'share'), d = (ui.draft[k] = { manual });
  // 장비만 바꿨으면(슬라이더를 직접 움직이지 않았으면) 그 장비에서의 기본 예약으로 맞춘다
  if (t && t.name === 'dev' && !manual && f.elements.share) f.elements.share.value = E.shareFor(s, s.c[f.dataset.cid], E.dev(s, t.value));
  for (const el of f.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') { if (el.checked) (d[el.name] ||= []).push(el.value); } else if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; } else d[el.name] = el.value;
  }
  if (f.elements.share) { $('[data-out=share]', f).textContent = pctf(Number(f.elements.share.value)); $('[data-out=calc]', f).textContent = svcCalc(s.c[f.dataset.cid], f.elements.dev.value, Number(f.elements.share.value)); }
}
document.addEventListener('input', e => { const f = e.target.closest('form.decide'); if (f) keepDraft(f, e.target); });
document.addEventListener('change', e => {
  const t = e.target, f = t.closest('form.decide');
  if (f) { keepDraft(f, t); ui.msg[`${f.dataset.cid}:${f.dataset.sid}`] = null; return; }
  if (t.dataset.share) cmd({ type: 'share', cid: t.dataset.share, share: Number(t.value) });
  else if (t.dataset.move && t.value) cmd({ type: 'move', cid: t.dataset.move, to: t.value });
  else if (t.name === 'speed') setSpeed(Number(t.value));
  else if (t.id === 'lab-name') cmd({ type: 'name', name: t.value });
  else if (t.id === 'opt-calm') { document.documentElement.dataset.calm = t.checked ? '1' : ''; try { localStorage.setItem(OPTCALM, t.checked ? '1' : '0'); } catch { /* 이번 실행만 */ } lab3d?.wake(); }
  else if (t.name === 'scene3d') { pref3d = t.value === 'off' ? '0' : t.value; try { localStorage.setItem(OPT3D, pref3d); } catch { /* 이번 실행만 */ } stop3d(); start3d(); }
  else if (t.id === 'import-file' && t.files[0]) t.files[0].text().then(txt => {
    let st = null; try { st = unwrap(JSON.parse(txt)); } catch { /* 형식 오류 */ }
    t.value = '';
    if (!st) return toast('저장 파일이 손상됐거나 이 버전과 형식이 다릅니다.');
    if (!confirm('지금 진행을 이 저장 파일로 바꿀까요?')) return;
    s = st; s.wall = Date.now();   // 가져온 파일로 오프라인 시간을 받지 않음
    save(); render(); $('#settings').close(); toast('저장 파일을 불러왔습니다.');
  });
});
$('#g-q').addEventListener('input', e => renderGloss(e.target.value));

// 누르는 도중 화면을 다시 그리면 버튼이 바뀌어 클릭을 잃는다 → 손을 뗄 때까지 미룸
addEventListener('pointerdown', () => { ui.hold = true; }, true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { ui.hold = false; }, true);

// ── 시간 루프 (온라인·오프라인 같은 sync 경로). 테스트 속도에서는 결정 대기 시 자동 정지 (25 §2.2) ──
function tick() {
  const r = E.sync(s, Date.now(), speed);
  if (r && (r.applied || r.skipped)) showAway(r);
  autoResume();
  if (speed > 1 && s.lab === 'ACTIVE' && needDecision()) { E.command(s, { type: 'pause', auto: true }); toast('테스트 속도: 결정이 필요해 멈췄습니다. 결정하면 다시 진행합니다.'); }
  const a = document.activeElement, typing = a && (a.tagName === 'SELECT' || (a.tagName === 'INPUT' && /^(text|search)$/.test(a.type)));
  if (s.rev !== ui.rev && !ui.hold && !typing) render(); else { live(); lab3d?.update(labState()); }
  if (++ui.n % 10 === 0) save();
}

const loaded = load();
try { speed = Number(localStorage.getItem(SPEED)) || 1; } catch { speed = 1; }
if (![1, 10, 60].includes(speed)) speed = 1;
s = loaded ? loaded.st : E.newGame(Date.now());
E.command(s, { type: 'refresh' });   // 새 버전에서 해금된 이야기 의뢰를 게시판에 반영
render();
if (loaded) { if (loaded.recovered) toast('최근 저장이 손상돼 직전 정상 저장으로 복구했습니다.'); const r = E.sync(s, Date.now(), 1); if (r && (r.applied || r.skipped)) showAway(r); render(); }
else if (localStorage.getItem(KEY)) toast('이전 버전 저장은 이 버전과 맞지 않아 새 게임으로 시작합니다.');
save();
setInterval(tick, 1000);
start3d();
$('#scene-dlg').addEventListener('close', dock);
// 시작 화면: 첫 그리기가 끝나면 걷는다. 너무 짧게 번쩍이지 않게 페이지를 연 뒤 최소 0.5초 (창이 이미 떠 있으면 바로: 창이 맨 위라 겹쳐 보임)
setTimeout(() => {
  const sp = $('#splash'); if (!sp) return;
  if (calm()) return sp.remove();
  sp.classList.add('out'); sp.addEventListener('transitionend', () => sp.remove()); setTimeout(() => sp.remove(), 600);
}, document.querySelector('dialog[open]') ? 0 : Math.max(0, 500 - performance.now()));
document.addEventListener('visibilitychange', () => (document.hidden ? save() : tick()));
addEventListener('pagehide', save);
