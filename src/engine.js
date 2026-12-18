// 순수 시뮬레이션 (17 §2): 화면·실제 시계를 직접 보지 않는다. 입력은 command(), 시간은 step()/sync().
import { HW, ROLES, PREP, NODES, TEMPLATES, STORY, EFF, OFFLINE_CAP, SELL_RATE, BOARD_SIZE, CONTENT_VERSION, paceFor, addData, storyDone, PKG } from './content.js?v=0.10.0';

const EPS = 1e-9;
const ok = { ok: true };
const no = reason => ({ ok: false, reason });

export function newGame(now = 0, seed = 1, first = true) {
  const s = {
    v: 2, content: CONTENT_VERSION, rev: 0, t: 0, wall: now, frac: 0, lab: 'ACTIVE', cash: 1000, name: '', fastSim: false, seed, gen: 0, delivered: 0,
    devices: [{ id: 'd1', type: 'H00', no: 1, ready: true }], staff: [{ id: 'p1', role: 'founder' }], uid: 2,   // d1·p1은 이미 씀: 첫 구매가 d1과 겹치지 않게
    jobs: [], nodes: {}, c: {}, models: [], data: [], paid: [], log: [], logK: 0, ev: [], slotFix: true,
    stats: { rev: 0, cost: 0, served: 0, expired: 0 },
  };
  if (first) { addContract(s, 'CT01', STORY.CT01); log(s, '연구소를 열었습니다. 첫 고객의 의뢰가 도착했습니다.'); }
  return s;
}

// ── 의뢰 인스턴스 (상태에 저장, 단계·판정은 TEMPLATES에서) ──
const round50 = v => Math.max(50, Math.round(v / 50) * 50);
export function addContract(s, id, { tpl, client, reward, demand }) {
  const T = TEMPLATES[tpl], cl = T.clients[client], pace = paceFor(s.delivered);
  const c = { id, tpl, v: cl.v, client: cl.name, icon: cl.icon, ask: cl.ask, pace, story: id.startsWith('CT'),
    reward: reward ?? round50(T.base * (0.5 + pace)), demand: demand ?? T.demand, price: T.price || 0, supr: T.supr || 0, mem: T.mem || 0,
    term: T.term, reqDeadline: T.reqDeadline || 30, deadline: Math.max(15, Math.round(T.deadline * pace)), needsGpu: !!T.needsGpu,
    state: 'offer', i: 0, ch: {}, made: {}, notes: {}, attempt: 1, fail: null, svc: null, born: s.t };
  c.quality = T.quality(c);
  s.c[id] = c;
  return c;
}
// 결정론적 난수 (mulberry32): 같은 저장·같은 순번이면 같은 의뢰
function rand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 이야기 의뢰는 해금 조건을 채우면 게시판에 더하고, 나머지는 해금된 의뢰 틀에서 생성해 제안 3개를 유지
function refill(s) {
  for (const [id, st] of Object.entries(STORY)) if (!s.c[id] && !storyDone(s, id) && st.after(s)) { addContract(s, id, st); log(s, `새 의뢰: ${s.c[id].client} · ${TEMPLATES[st.tpl].kind}`); }
  if (!storyDone(s, 'CT01')) return;
  const open = Object.keys(TEMPLATES).filter(k => !TEMPLATES[k].internal && (!TEMPLATES[k].unlock || TEMPLATES[k].unlock(s)));
  while (offers(s).length < BOARD_SIZE) {
    const r = rand(s.seed * 7919 + ++s.gen), tpl = open[Math.floor(r() * open.length)], T = TEMPLATES[tpl];
    const c = addContract(s, `J${String(s.gen).padStart(2, '0')}`, { tpl, client: Math.floor(r() * T.clients.length) });
    log(s, `새 의뢰: ${c.client} · ${T.kind} (일회금 ${c.reward.toLocaleString()}C)`);
  }
}

// ── 조회 helper (UI도 사용) ──
export const tplOf = c => TEMPLATES[c.tpl];
export const varOf = c => TEMPLATES[c.tpl].variants[c.v];
export const dev = (s, id) => s.devices.find(d => d.id === id);
export const stepOf = (c, i = c.i) => TEMPLATES[c.tpl].steps[i];
const fn = (v, c, s) => (typeof v === 'function' ? v(c, s) : v);
export const groupsOf = (ch, c, s) => fn(ch.groups, c, s);
export const optsOf = (g, c, s) => fn(g.options, c, s);
export const qOf = (ch, c, s) => fn(ch.q, c, s);
export const duOf = (st, c, s) => fn(st.wu ?? st.du, c, s);          // 실행 작업량: 언어 모델 학습은 WU, 나머지는 DU
export const memOfStep = (st, c, s) => fn(st.mem, c, s) || 0;           // 학습 피크 GB (GPU 한 장, 여유 1.1 포함)
export const metricsOf = c => fn(TEMPLATES[c.tpl].metrics, c);
export const skipped = (s, st) => !!(st.research && s.nodes[st.research]);
export const svcShare = (s, id) => Object.values(s.c).reduce((a, c) => a + (c.svc && c.svc.dev === id ? c.svc.share : 0), 0);
export const devName = (d, short = false) => `${short ? HW[d.type].short : HW[d.type].name} #${d.no}`;
// 실행 작업의 분당 진행률: 가속 가능한 학습(accel)은 GPU 장비 + '학습 가속기 운용' 연구가 있으면 GPU 처리율, 아니면 CPU DU
export const gpuOn = (s, d, j) => !!(j && j.accel && HW[d.type].gpu && s.nodes['R-H01']);
export const devRate = (s, d, j) => (j && j.unit === 'wu' ? HW[d.type].wu || 0 : gpuOn(s, d, j) ? HW[d.type].gpu.train : HW[d.type].du) * Math.max(0, 1 - svcShare(s, d.id));
// 메모리 (09 §6): GPU 서비스는 VRAM(장 수 × 장당), 나머지 서비스는 RAM. 학습 피크는 GPU 한 장에 들어가야 하고 같은 장비의 GPU 서비스 몫을 뺀 만큼만 쓸 수 있다.
export const svcMemOn = (s, id, gpu) => Object.values(s.c).reduce((a, c) => a + (c.svc && c.svc.dev === id && !!c.needsGpu === gpu ? c.mem || 0 : 0), 0);
export function memOk(s, c, d) {
  const hw = HW[d.type], m = c.mem || 0;
  if (!c.needsGpu) return svcMemOn(s, d.id, false) + m <= hw.ram + EPS;
  return !!hw.gpu && m <= hw.gpu.vram + EPS && svcMemOn(s, d.id, true) + m <= hw.gpu.n * hw.gpu.vram + EPS;
}
export const fits = (s, d, j) => !j || !j.gpu || (!!HW[d.type].gpu && j.mem <= HW[d.type].gpu.vram + EPS && j.mem <= HW[d.type].gpu.n * HW[d.type].gpu.vram - svcMemOn(s, d.id, true) + EPS);

// 서비스 예약률 (v0.4.1): 장비별 기본 몫(HW.slot: SBC 25%·미니PC 20%·GPU PC 15%·워크스테이션 10%·GPU 서버 5%), 수요를 못 채우면 필요한 만큼.
export const needOn = (c, d) => Math.ceil(((c.demand * c.supr) / (HW[d.type].su * EFF)) * 20 - EPS) / 20;
export const shareFor = (s, c, d) => Math.min(1, Math.max(HW[d.type].slot, needOn(c, d)));
// 옮길 때: 같은 일을 하므로 기본 몫의 비율로 환산(SBC 25% → 미니PC 20% → GPU 서버 5%), 5% 단위, 수요를 채우는 몫 이상
export function moveShare(s, c, d) {
  const from = dev(s, c.svc.dev), scaled = Math.round(((c.svc.share * HW[d.type].slot) / HW[from.type].slot) * 20 + EPS) / 20;
  return Math.min(1, Math.max(0.05, scaled, needOn(c, d)));
}
// 서비스 자동 배치 (mvp): 장비별 기본 몫(shareFor). 남은 처리 용량(명목 SU × 남은 비율)이 가장 큰 장비.
// 메모리가 맞는 장비만 후보이고, GPU가 필요 없는 서비스는 CPU 장비를 먼저 쓴다(v0.4).
// 예: SBC 50%·미니PC 50%가 비어 있으면 미니PC에 25%. 넣을 자리가 없으면 null.
export function autoPlace(s, c) {
  const step = v => Math.floor(v * 20 + EPS) / 20;
  const opts = s.devices.filter(d => d.ready && memOk(s, c, d)).map(d => {
    const free = step(1 - svcShare(s, d.id)), want = shareFor(s, c, d);
    return { d, free, want, fits: free >= want - EPS, room: HW[d.type].su * free };
  }).filter(o => o.free >= 0.05);
  const fit = opts.filter(o => o.fits), cpuFit = c.needsGpu ? [] : fit.filter(o => !HW[o.d.type].gpu);
  // v0.4: GPU가 필요 없는 서비스는 자리가 맞는 CPU 장비부터 (GPU는 학습·GPU 서비스용으로 남김). 다 들어갈 곳이 없으면 남은 만큼만
  const pool = cpuFit.length ? cpuFit : fit.length ? fit : opts;
  const best = pool.sort((a, b) => b.room - a.room || b.free - a.free)[0];   // 용량이 같으면 남은 비율이 큰 쪽
  return best ? { dev: best.d.id, share: best.fits ? best.want : best.free } : null;
}
export const offers = s => Object.values(s.c).filter(c => c.state === 'offer');
export const active = s => Object.values(s.c).filter(c => c.state === 'active');
export const needsChoice = c => { const st = stepOf(c); return c.state === 'active' && !c.fail && !!st && !!st.choice && !c.made[st.id]; };

// 분당 운영비. max=true면 모든 장비 최대 부하(정지 판단용, 17 §6.1)
export function burn(s, max = false) {
  let c = 0;
  for (const d of s.devices) c += HW[d.type].idle + HW[d.type].slope * (max ? 1 : Math.min(1, svcShare(s, d.id)));
  for (const p of s.staff) c += ROLES[p.role].salary;
  return c;
}
export const reserve = (s, extra = 0) => Math.max(300, 60 * (burn(s) + extra));   // 10 §9.1

export function rateOf(s, j) {
  if (j.kind !== 'run') return 60;
  const ds = j.dev ? [dev(s, j.dev)] : s.devices.filter(d => d.ready && fits(s, d, j));
  return Math.max(0, ...ds.map(d => devRate(s, d, j)));
}
export const etaOf = (s, j) => { const r = rateOf(s, j); return r > 0 ? Math.ceil((j.left / r) * 60 - EPS) : Infinity; };

// 남은 자동 작업 시간 추정(초): 준비는 창업자 기준, 실행은 지금 가장 빠른 장비 기준. 결정·대기 시간은 제외.
export function estimate(s, c) {
  const ready = s.devices.filter(d => d.ready);
  let sec = 0;
  for (const st of TEMPLATES[c.tpl].steps.slice(c.i)) {
    if (skipped(s, st) || (st.when && !safe(() => st.when(c, s), true))) continue;
    // 선택 전 WU 단계는 0.1B 기준(예비 실행 + 본학습 = 1.2WU)으로 추정
    const j = { accel: safe(() => fn(st.accel, c), false), unit: st.wu ? 'wu' : 'du', gpu: !!(st.wu || st.mem), mem: safe(() => memOfStep(st, c, s), 0) };
    const rate = Math.max(st.wu ? 1e-4 : 0.1, ...ready.filter(d => fits(s, d, j)).map(d => devRate(s, d, j)));
    if (st.prep) sec += PREP[st.prep] * 60 * c.pace * (s.recipe || 1);
    else if (st.du || st.wu) { const w = safe(() => duOf(st, c, s), NaN), dflt = st.wu ? 0.6 : 2; sec += (((Number.isFinite(w) ? w : dflt) * c.pace) / rate) * 60; }
  }
  return Math.ceil(sec);
}

// ── 기록 ──
function bump(s) { s.rev++; }
function log(s, text) { s.log.unshift({ k: ++s.logK, t: s.t, text }); s.log.length = Math.min(s.log.length, 60); }
export function ev(s, type, data = {}) { s.ev.push({ t: s.t, type, ...data }); if (s.ev.length > 2000) s.ev.shift(); }

// ── 의뢰 진행 ──
const safe = (f, dflt) => { try { return f(); } catch { return dflt; } };
function addJob(s, c, st) {
  const j = { id: 'j' + s.uid++, cid: c.id, sid: st.id, name: st.name, who: null, dev: null, block: null };
  // 준비 시간 = 기본 × 의뢰 속도 × 계승 레시피 계수(하한 0.75, 09 §14)
  if (st.prep) { const base = PREP[st.prep] * c.pace * (s.recipe || 1); Object.assign(j, { kind: 'prep', area: st.area, base, left: Math.ceil(base * 60), total: Math.ceil(base * 60) }); }
  else { const w = duOf(st, c, s) * c.pace; Object.assign(j, { kind: 'run', unit: st.wu ? 'wu' : 'du', gpu: !!(st.wu || st.mem), mem: memOfStep(st, c, s), accel: !!fn(st.accel, c, s), left: w, total: w }); }
  s.jobs.push(j);
}

function progress(s, c) {
  const steps = TEMPLATES[c.tpl].steps;
  while (c.state === 'active' && !c.fail && c.i < steps.length) {
    const st = steps[c.i];
    if (st.when && !st.when(c, s)) { c.notes[st.id] = '이번 경로에서는 필요 없음'; c.i++; continue; }
    if (skipped(s, st)) { c.notes[st.id] = '이미 확보한 연구 · 재청구 없음'; c.i++; continue; }
    if (st.choice && !c.made[st.id]) return;          // 결정 대기
    if (!st.prep && !st.du && !st.wu) { complete(s, c, st); continue; }
    if (!s.jobs.some(j => j.cid === c.id)) addJob(s, c, st);
    return;
  }
}

function complete(s, c, st) {
  const r = st.result && st.result(c, s);
  if (r) c.notes[st.id] = r;
  if (st.gate) {
    const g = st.gate(c);
    c.notes[st.id] = g.text;
    ev(s, 'evaluation', { cid: c.id, sid: st.id, pass: g.pass });
    if (!g.pass) { c.fail = { sid: st.id, text: g.text }; log(s, `${c.client}: 검사 미달 · 납품 보상 없음. 모델·자료는 남아 있습니다.`); return; }
  }
  if (st.node && !s.nodes[st.node]) { s.nodes[st.node] = s.t; log(s, `연구 완료: ${NODES[st.node].name}`); }
  if (st.deliver) deliver(s, c);
  c.i++;
}

function deliver(s, c) {
  const key = `gen${s.generation || 1}/${c.id}/delivery`, inner = TEMPLATES[c.tpl].internal;   // 보상 키: 세대·의뢰 ID (모델 이름·버전은 넣지 않음, 26 §8·17 §12)
  if (!inner && !s.paid.includes(key)) { s.paid.push(key); s.cash += c.reward; s.delivered++; }
  c.state = 'done'; c.doneAt = s.t;
  if (c.demand) c.svc = { dev: c.ch.dev, share: c.ch.share, q: 0, acc: 0, cap: 0, served: 0, rev: 0, exp: 0, start: s.t };
  log(s, inner ? `${TEMPLATES[c.tpl].kind} 완료` : `${c.client} 납품 완료 · 일회금 ${c.reward.toLocaleString()}C${c.demand ? ', 서비스 시작' : ''}`);
  ev(s, 'contract_release', { cid: c.id, tpl: c.tpl, v: c.v, attempt: c.attempt, ch: c.ch });
  refill(s);
}

function finish(s, j) {
  s.jobs.splice(s.jobs.indexOf(j), 1);
  if (j.kind === 'install') { dev(s, j.target).ready = true; log(s, `${devName(dev(s, j.target))} 설치·검증 완료`); refill(s); return; }
  const c = s.c[j.cid];
  complete(s, c, stepOf(c));
  ev(s, 'job_complete', { cid: c.id, sid: j.sid });
  progress(s, c);
}

// ── 1초 전이 (17 §6) ──
export function step(s) {
  if (s.lab !== 'ACTIVE') return;
  // 1초가 아니라 1분치 최대 비용에서 멈춘다: 직원 정리 후 재개할 여유를 남기려는 것 (17 §6.1보다 보수적)
  if (s.cash < burn(s, true)) { s.lab = 'SUSPENDED'; log(s, '운영비 부족으로 전체 정지했습니다. 직원 정리·장비 매각 후 재개할 수 있습니다.'); ev(s, 'financial_suspend', { cash: s.cash }); bump(s); return; }
  const low = s.cash < reserve(s);
  const use = Object.fromEntries(s.devices.map(d => [d.id, 0]));
  const busyP = new Set(s.jobs.map(j => j.who).filter(Boolean));
  const busyD = new Set(s.jobs.map(j => j.dev).filter(Boolean));

  for (const j of s.jobs) {
    const was = j.block;
    if (low && j.kind !== 'install') j.block = 'reserve';
    else if (j.kind === 'run') {
      if (!j.dev) {
        const free = s.devices.filter(d => d.ready && !busyD.has(d.id) && svcShare(s, d.id) < 1 - EPS && fits(s, d, j));
        const d = free.sort((a, b) => devRate(s, b, j) - devRate(s, a, j))[0];
        if (d) { j.dev = d.id; busyD.add(d.id); bump(s); }
      }
      const share = j.dev ? 1 - svcShare(s, j.dev) : 0;
      const okD = s.devices.filter(d => d.ready && fits(s, d, j));
      if (!j.dev) j.block = !okD.length ? 'memory' : okD.some(d => !busyD.has(d.id)) ? 'share' : 'device';
      else if (share <= EPS) j.block = 'share';
      else { j.left -= devRate(s, dev(s, j.dev), j) / 60; use[j.dev] += share; j.block = null; }
    } else {
      if (!j.who) {
        const cand = s.staff.filter(p => !busyP.has(p.id) && (!ROLES[p.role].areas || ROLES[p.role].areas.includes(j.area)));
        const p = cand.sort((a, b) => ROLES[a.role].factor - ROLES[b.role].factor)[0];   // 전문 인력 우선
        if (p) { j.who = p.id; busyP.add(p.id); if (j.kind === 'prep' && j.left === j.total) j.left = j.total = Math.ceil(j.base * 60 * ROLES[p.role].factor); bump(s); }
      }
      if (!j.who) j.block = 'staff';
      else { j.left -= 1; j.block = null; }
    }
    if (was !== j.block) bump(s);
  }

  let rev = 0;
  for (const c of Object.values(s.c)) {
    const v = c.svc; if (!v) continue;
    const hw = HW[dev(s, v.dev).type];
    v.acc += c.demand / 60;
    const n = Math.floor(v.acc + EPS); v.acc -= n; v.q += n;               // 분수 도착 누적 (26 §2)
    const per = (hw.su * EFF * v.share) / 60 / c.supr;                      // 처리 가능 요청/초
    v.cap = Math.min(v.cap + per, Math.max(1, per));
    const served = Math.min(v.q, Math.floor(v.cap + EPS));
    v.cap -= served; v.q -= served;
    const lim = Math.max(1, Math.floor(per * c.reqDeadline));               // mvp: 기한을 넘길 대기 요청은 만료
    if (v.q > lim) { v.exp += v.q - lim; s.stats.expired += v.q - lim; v.q = lim; }
    v.served += served; v.rev += served * c.price; rev += served * c.price; s.stats.served += served;
    use[v.dev] += (served * c.supr) / ((hw.su * EFF) / 60);
  }

  let cost = 0;
  for (const d of s.devices) cost += (HW[d.type].idle + HW[d.type].slope * Math.min(1, use[d.id])) / 60;   // 26 §4
  for (const p of s.staff) cost += ROLES[p.role].salary / 60;
  s.cash += rev - cost; s.stats.rev += rev; s.stats.cost += cost;
  s.t++;

  for (const j of s.jobs.filter(j => j.left <= EPS)) { finish(s, j); bump(s); }
  for (const c of active(s)) {
    if (s.t > c.due) {              // 완료 시각 = 기한이면 기한 내 (17 §6.2)
      s.jobs = s.jobs.filter(j => j.cid !== c.id);
      c.state = 'offer'; c.expired = true; c.fail = null;
      log(s, `${c.client}: 납기를 넘겨 의뢰가 게시판으로 돌아갔습니다. 만든 자료·모델은 남아 있습니다.`);
      ev(s, 'contract_expired', { cid: c.id }); bump(s);
    }
  }
}

export function advance(s, n) { let i = 0; for (; i < n && s.lab === 'ACTIVE'; i++) step(s); return i; }

// 온라인·오프라인 단일 경로 (17 §10). 5초 넘게 비었으면 오프라인으로 보고 1배속·24시간 상한.
export function sync(s, now, speed = 1) {
  const dt = (now - s.wall) / 1000;
  if (!(dt > 0)) return null;                   // 역행·동일 시각: 기준 시각을 뒤로 옮기지 않음
  s.wall = now;
  const away = dt > 5;
  s.frac += away ? Math.min(dt, OFFLINE_CAP) : dt * speed;
  const n = Math.floor(s.frac); s.frac -= n;
  if (!away) { advance(s, n); return null; }
  const b = { cash: s.cash, rev: s.stats.rev, cost: s.stats.cost, k: s.logK };
  const applied = advance(s, n);
  s.frac = 0;
  ev(s, 'offline_resume', { away: Math.round(dt), applied, lab: s.lab });
  return { away: dt, applied, skipped: Math.max(0, dt - OFFLINE_CAP), cash: s.cash - b.cash, rev: s.stats.rev - b.rev, cost: s.stats.cost - b.cost,
    lines: s.log.filter(l => l.k > b.k).map(l => l.text).reverse(), lab: s.lab };
}

// 장비 목록은 종류(SBC → 미니PC → GPU PC → 워크스테이션 → GPU 서버)별로 모으고, 종류 안에서는 1부터 빈틈없이 번호를 매긴다.
// 매각하면 뒤 번호가 당겨진다(GPU PC 1~5에서 4를 팔면 5가 4). 화면의 목록·그림·선택 상자가 모두 이 순서를 따른다 (v0.5.2).
const TYPES = Object.keys(HW);
export function tidyDevices(s) {
  s.devices.sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || (a.no || 0) - (b.no || 0));
  const n = {};
  for (const d of s.devices) d.no = n[d.type] = (n[d.type] || 0) + 1;
}

// ── 세대 계승 (14 §12~13, 17 §12): 새 세대 상태를 끝까지 만든 뒤 한 번에 바꿔 끼운다(반쪽 전환 없음) ──
// 남는 것: 연구 지식, 이미 한 이야기 의뢰(기초를 다시 강제하지 않음), 계보, 연구소 이름, 레시피 계수. 현금·장비·직원·고객은 새로 시작.
// 패키지 A: 학생을 SBC에서 바로 서비스, B: 준비 시간 ×0.75(한 번 얻으면 유지, 더 곱하지 않음), C: 기반 모델 보관(GPU 장비가 있으면 사용).
export function nextGen(s) {
  const g = (s.generation || 1) + 1, pkg = s.legacy.pkg;
  const f = newGame(s.wall, (s.seed * 31 + g) >>> 0, false);
  const known = Object.keys(STORY).filter(id => !TEMPLATES[STORY[id].tpl].internal && storyDone(s, id));
  Object.assign(f, {
    generation: g, t: s.t, rev: s.rev + 1, name: s.name, nodes: { ...s.nodes }, known, ev: s.ev, recipe: pkg === 'B' ? 0.75 : s.recipe || 1,
    base: pkg === 'C' && s.base ? { ...s.base, archived: true } : null, student: pkg === 'A' ? s.student : null,
    lineage: [...(s.lineage || []), { gen: s.generation || 1, name: s.name || 'LLM 타이쿤', t: s.t, delivered: s.delivered, cash: Math.round(s.cash),
      devices: s.devices.length, nodes: Object.keys(s.nodes).length, student: s.student ? s.student.name : null, base: s.base ? s.base.name : null, pkg }],
  });
  if (pkg === 'A') {
    const c = addContract(f, 'S1', { tpl: 'student', client: 0 });
    Object.assign(c, { state: 'done', doneAt: f.t });
    c.svc = { dev: 'd1', share: shareFor(f, c, f.devices[0]), q: 0, acc: 0, cap: 0, served: 0, rev: 0, exp: 0, start: f.t };
  }
  log(f, `${g}세대 연구소를 열었습니다 (패키지: ${PKG[pkg]}). 연구 지식 ${Object.keys(f.nodes).length}개와 계보를 이어받았고, 현금·장비·고객은 새로 시작합니다.`);
  ev(f, 'generation_start', { gen: g, pkg });
  refill(f);
  return f;
}

// ── 명령 (UI는 상태를 직접 고치지 않는다) ──
const CMD = {
  accept(s, { cid }) {
    const c = s.c[cid];
    if (!c || c.state !== 'offer') return no('수락할 수 없는 의뢰입니다.');
    Object.assign(c, { state: 'active', acceptedAt: s.t, due: s.t + c.deadline * 60, expired: false });
    addData(s, `${c.id}·원본@1`, `${c.client} 제공 자료 · 원본(덮어쓰지 않음)`);
    log(s, `${c.client} 의뢰를 수락했습니다. 납기 ${c.deadline}분.`);
    ev(s, 'contract_accept', { cid, tpl: c.tpl, v: c.v });
    progress(s, c);
    refill(s);
  },
  choose(s, { cid, sid, pick }) {
    const c = s.c[cid], st = c && stepOf(c);
    if (!c || c.state !== 'active' || !st || st.id !== sid || !st.choice || c.made[sid] || c.fail) return no('지금 결정할 단계가 아닙니다.');
    if (st.choice.service) {
      const d = dev(s, pick && pick.dev), share = Number(pick && pick.share);
      if (!d || !d.ready) return no('설치가 끝난 장비를 골라 주세요.');
      if (c.needsGpu && !HW[d.type].gpu) return no('이 서비스는 GPU 메모리가 필요합니다. GPU 장비를 골라 주세요.');
      if (!memOk(s, c, d)) return no(`${devName(d)}의 ${c.needsGpu ? 'GPU ' : ''}메모리가 부족합니다: 이 서비스 승인 피크 ${c.mem}GB. 다른 장비를 고르거나 다른 서비스를 옮기세요.`);
      if (!(share >= 0.05 && share <= 1)) return no('예약률은 5%~100% 사이여야 합니다.');
      if (svcShare(s, d.id) + share > 1 + EPS) return no('이 장비에 이미 예약된 서비스와 합쳐 100%를 넘습니다.');
      Object.assign(c.ch, { dev: d.id, share });
    } else {
      const next = {};
      for (const g of groupsOf(st.choice, c, s)) {
        const vals = [].concat((pick && pick[g.key]) || []), opts = optsOf(g, c, s);
        if (!vals.length || (!st.choice.multi && vals.length > 1)) return no('선택하지 않은 항목이 있습니다.');
        for (const id of vals) {
          const o = opts.find(o => o.id === id);
          if (!o) return no('없는 선택지입니다.');
          if (o.blocked) { ev(s, 'preflight_block', { cid, sid, option: id }); return no(o.blocked); }
        }
        next[g.key] = st.choice.multi ? vals : vals[0];
      }
      const block = st.choice.check && st.choice.check({ ...c, ch: { ...c.ch, ...next } }, s);   // 실행 전 메모리 검사 (09 §6.4)
      if (block) { ev(s, 'preflight_block', { cid, sid, pick }); return no(block); }
      Object.assign(c.ch, next);
    }
    c.made[sid] = true;
    ev(s, 'project_plan', { cid, sid, pick });
    progress(s, c);
  },
  retry(s, { cid }) {
    const c = s.c[cid];
    if (!c || !c.fail) return no('다시 시도할 실패가 없습니다.');
    const steps = TEMPLATES[c.tpl].steps, from = steps.findIndex(x => x.id === TEMPLATES[c.tpl].retryFrom);
    for (const st of steps.slice(from)) { delete c.made[st.id]; delete c.notes[st.id]; }
    Object.assign(c, { i: from, fail: null, attempt: c.attempt + 1 });
    log(s, `${c.client}: 새 실험 #${c.attempt}을 준비합니다. 독립 시험은 새 버전(@${c.attempt})으로 봅니다.`);
    ev(s, 'recovery_action', { cid, attempt: c.attempt });
    progress(s, c);
  },
  buy(s, { hw: type }) {
    const hw = HW[type];
    if (!hw) return no('없는 장비입니다.');
    if (s.lab === 'SUSPENDED') return no('재정 정지 중에는 구매할 수 없습니다.');
    const need = hw.price + reserve(s, hw.idle);
    if (s.cash < need) return no(`구매 후 예비금을 남기려면 ${Math.ceil(need).toLocaleString()}C가 필요합니다.`);
    const id = 'd' + s.uid++, d = { id, type, no: Math.max(0, ...s.devices.filter(x => x.type === type).map(x => x.no || 0)) + 1, ready: false };
    s.cash -= hw.price;
    s.devices.push(d); tidyDevices(s);
    s.jobs.push({ id: 'j' + s.uid++, kind: 'install', area: 'ops', name: `${devName(d)} 설치·검증`, target: id, base: 1, left: 60, total: 60, who: null, block: null });
    log(s, `${devName(d)} 구매 (${hw.price.toLocaleString()}C). 설치·검증 1분이 필요합니다.`);
    ev(s, 'buy', { type });
  },
  sell(s, { id }) {
    const d = dev(s, id);
    if (!d) return no('없는 장비입니다.');
    if (s.devices.length === 1) return no('마지막 장비는 매각할 수 없습니다.');
    if (svcShare(s, id) > 0) return no('서비스가 이 장비를 쓰고 있습니다. 서비스를 옮기거나 끝낸 뒤 매각하세요.');
    if (s.jobs.some(j => j.dev === id)) return no('실행 중인 작업이 이 장비를 쓰고 있습니다.');
    s.jobs = s.jobs.filter(j => j.target !== id);
    const name = devName(d), later = s.devices.some(x => x.type === d.type && x.no > d.no);
    s.devices.splice(s.devices.indexOf(d), 1); tidyDevices(s);
    const gain = HW[d.type].price * SELL_RATE;
    s.cash += gain;
    log(s, `${name} 매각 (+${gain.toLocaleString()}C)${later ? ` · 뒤 번호를 하나씩 당겼습니다` : ''}`);
    ev(s, 'recovery_action', { sell: d.type });
  },
  hire(s, { role }) {
    const r = ROLES[role];
    if (!r || !r.salary) return no('고용할 수 없는 역할입니다.');
    if (s.cash < reserve(s, r.salary)) return no(`급여를 포함한 예비금 ${Math.ceil(reserve(s, r.salary)).toLocaleString()}C보다 현금이 적습니다.`);
    s.staff.push({ id: 'p' + s.uid++, role });
    log(s, `${r.name} 고용 (급여 ${r.salary}C/분)`);
    ev(s, 'hire', { role });
  },
  fire(s, { id }) {
    const p = s.staff.find(p => p.id === id);
    if (!p || p.role === 'founder') return no('해고할 수 없습니다.');
    for (const j of s.jobs) if (j.who === id) j.who = null;   // 준비 진행분은 남는다
    s.staff.splice(s.staff.indexOf(p), 1);
    log(s, `${ROLES[p.role].name} 계약 종료`);
    ev(s, 'recovery_action', { fire: p.role });
  },
  share(s, { cid, share }) {
    const v = s.c[cid] && s.c[cid].svc; share = Number(share);
    if (!v) return no('운영 중인 서비스가 아닙니다.');
    if (!(share >= 0.05 && share <= 1) || svcShare(s, v.dev) - v.share + share > 1 + EPS) return no('장비 예약 합이 100%를 넘을 수 없습니다.');
    v.share = share;
    ev(s, 'service_share', { cid, share });
  },
  move(s, { cid, to }) {
    const v = s.c[cid] && s.c[cid].svc, d = dev(s, to);
    if (!v || !d || !d.ready) return no('옮길 수 없습니다.');
    if (s.c[cid].needsGpu && !HW[d.type].gpu) return no('이 서비스는 GPU 장비에만 옮길 수 있습니다.');
    if (!memOk(s, s.c[cid], d)) return no(`${devName(d)}의 메모리가 부족합니다: 이 서비스 승인 피크 ${s.c[cid].mem}GB.`);
    const want = moveShare(s, s.c[cid], d), free = Math.max(0, 1 - svcShare(s, to));
    if (want > free + EPS) return no(`${devName(d)}에서는 예약 ${Math.round(want * 100)}%가 필요한데 남은 자리가 ${Math.round(free * 100)}%입니다.`);
    const was = v.share;
    Object.assign(v, { dev: to, share: want });
    log(s, `${s.c[cid].client} 서비스를 ${devName(d)}(으)로 옮겼습니다. 예약 ${Math.round(was * 100)}% → ${Math.round(want * 100)}%`);
  },
  endService(s, { cid }) {
    const c = s.c[cid];
    if (!c || !c.svc) return no('운영 중인 서비스가 아닙니다.');
    c.svc = null;
    log(s, `${c.client} 서비스를 끝냈습니다. 장비 시간이 연구에 돌아갑니다.`);
    ev(s, 'service_end', { cid });
  },
  // auto: 테스트 속도의 '결정 대기 자동 정지'(25 §2.2). 저장에 남겨 새로고침 뒤에도 자동 재개되게 한다.
  pause(s, { auto }) { if (s.lab !== 'ACTIVE') return no('이미 멈춰 있습니다.'); s.lab = 'PAUSED'; s.autoPaused = !!auto; if (!auto) log(s, '연구소 전체 일시정지'); },
  resume(s, { auto }) {
    if (s.lab === 'ACTIVE') return no('이미 운영 중입니다.');
    if (s.cash < burn(s, true)) return no(`1분 운영비 ${burn(s, true).toFixed(2)}C보다 현금이 적습니다. 직원 정리나 장비 매각이 필요합니다.`);
    s.lab = 'ACTIVE'; s.autoPaused = false; if (!auto) log(s, '운영 재개');
  },
  name(s, { name }) { s.name = String(name || '').trim().slice(0, 20); },
  fast(s) { s.fastSim = true; },
  // 저장을 불러온 뒤: 새로 해금된 이야기 의뢰를 게시판에 반영하고, v0.4.1 전 기본값(25%)으로 올라간 서비스를 장비별 기본 몫으로 한 번 보정
  succeed(s) {
    if (!s.legacy) return no('계승 패키지를 먼저 준비하세요.');
    const f = nextGen(s);                       // 실패하면 여기서 예외가 나고 지금 세대는 그대로
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, f);
  },
  refresh(s) {
    tidyDevices(s);   // 이전 저장: 구매 순서·번호 빈틈을 종류별 순서·연속 번호로
    if (!s.slotFix) {
      s.slotFix = true; let n = 0;
      for (const c of Object.values(s.c)) { const v = c.svc, d = v && dev(s, v.dev); if (d && Math.abs(v.share - 0.25) < EPS && shareFor(s, c, d) < v.share) { v.share = shareFor(s, c, d); n++; } }
      if (n) log(s, `장비 성능에 맞춰 기본 예약 25%였던 서비스 ${n}개의 예약을 줄였습니다. 성능이 높은 장비일수록 같은 서비스가 작은 몫을 씁니다.`);
    }
    refill(s);
  },
};

export function command(s, cmd) {
  const f = CMD[cmd && cmd.type];
  if (!f) return no('알 수 없는 명령');
  const r = f(s, cmd) || ok;
  bump(s);
  return r;
}
