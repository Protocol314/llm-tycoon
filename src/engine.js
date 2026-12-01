// 순수 시뮬레이션 (17 §2): 화면·실제 시계를 직접 보지 않는다. 입력은 command(), 시간은 step()/sync().
import { HW, ROLES, PREP, NODES, CONTRACTS, EFF, OFFLINE_CAP, SELL_RATE, CONTENT_VERSION, addData } from './content.js';

const EPS = 1e-9;
const ok = { ok: true };
const no = reason => ({ ok: false, reason });

export function newGame(now = 0) {
  const s = {
    v: 1, content: CONTENT_VERSION, rev: 0, t: 0, wall: now, frac: 0, lab: 'ACTIVE', cash: 1000, name: '', fastSim: false,
    devices: [{ id: 'd1', type: 'H00', ready: true }], staff: [{ id: 'p1', role: 'founder' }], uid: 1,
    jobs: [], nodes: {}, c: {}, models: [], data: [], paid: [], log: [], logK: 0, ev: [],
    stats: { rev: 0, cost: 0, served: 0, expired: 0 },
  };
  for (const id in CONTRACTS) s.c[id] = { id, state: 'offer', i: 0, ch: {}, made: {}, notes: {}, attempt: 1, fail: null, svc: null };
  log(s, '연구소를 열었습니다. 첫 고객의 요청이 도착했습니다.');
  return s;
}

// ── 조회 helper (UI도 사용) ──
export const dev = (s, id) => s.devices.find(d => d.id === id);
export const stepOf = (c, i = c.i) => CONTRACTS[c.id].steps[i];
export const optsOf = (g, c) => (typeof g.options === 'function' ? g.options(c) : g.options);
export const duOf = (st, c) => (typeof st.du === 'function' ? st.du(c) : st.du);
export const svcShare = (s, id) => Object.values(s.c).reduce((a, c) => a + (c.svc && c.svc.dev === id ? c.svc.share : 0), 0);
export const offers = s => Object.values(s.c).filter(c => c.state === 'offer' && CONTRACTS[c.id].unlock(s));

// 분당 운영비. max=true면 모든 장비 최대 부하(다음 1초 지불 가능성 검사용, 17 §6.1)
export function burn(s, max = false) {
  let c = 0;
  for (const d of s.devices) c += HW[d.type].idle + HW[d.type].slope * (max ? 1 : Math.min(1, svcShare(s, d.id)));
  for (const p of s.staff) c += ROLES[p.role].salary;
  return c;
}
export const reserve = (s, extra = 0) => Math.max(300, 60 * (burn(s) + extra));   // 10 §9.1

// 실행 작업의 분당 진행률(장비 미배정이면 가장 빠른 장비 기준 추정)
export function rateOf(s, j) {
  if (j.kind !== 'run') return 60;
  const ds = j.dev ? [dev(s, j.dev)] : s.devices.filter(d => d.ready);
  return Math.max(0, ...ds.map(d => HW[d.type].du * (1 - svcShare(s, d.id))));
}
export const etaOf = (s, j) => { const r = rateOf(s, j); return r > 0 ? Math.ceil((j.left / r) * 60 - EPS) : Infinity; };

// ── 기록 ──
function bump(s) { s.rev++; }
function log(s, text) { s.log.unshift({ k: ++s.logK, t: s.t, text }); s.log.length = Math.min(s.log.length, 60); }
export function ev(s, type, data = {}) { s.ev.push({ t: s.t, type, ...data }); if (s.ev.length > 2000) s.ev.shift(); }

// ── 계약 진행 ──
function addJob(s, c, st) {
  const j = { id: 'j' + s.uid++, cid: c.id, sid: st.id, name: st.name, who: null, dev: null, block: null };
  if (st.prep) Object.assign(j, { kind: 'prep', area: st.area, base: PREP[st.prep], left: PREP[st.prep] * 60, total: PREP[st.prep] * 60 });
  else Object.assign(j, { kind: 'run', left: duOf(st, c), total: duOf(st, c) });
  s.jobs.push(j);
}

function progress(s, c) {
  const steps = CONTRACTS[c.id].steps;
  while (c.state === 'active' && !c.fail && c.i < steps.length) {
    const st = steps[c.i];
    if (st.skip && s.nodes[st.node]) { c.notes[st.id] = '이미 확보한 연구 — 재청구 없음'; c.i++; continue; }
    if (st.choice && !c.made[st.id]) return;          // 결정 대기
    if (!st.prep && !st.du) { complete(s, c, st); continue; }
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
    if (!g.pass) { c.fail = { sid: st.id, text: g.text }; log(s, `${CONTRACTS[c.id].name}: 독립 시험 미달 — 납품 보상 없음. 모델과 보고서는 남아 있습니다.`); return; }
  }
  if (st.node && !s.nodes[st.node]) { s.nodes[st.node] = s.t; log(s, `연구 완료: ${NODES[st.node].name}`); }
  if (st.deliver) deliver(s, c);
  c.i++;
}

function deliver(s, c) {
  const def = CONTRACTS[c.id], key = `gen1/${c.id}/delivery`;   // 보상 키에 모델 이름·버전을 넣지 않는다 (26 §8)
  if (!s.paid.includes(key)) { s.paid.push(key); s.cash += def.reward; }
  c.state = 'done'; c.doneAt = s.t;
  if (def.demand) c.svc = { dev: c.ch.dev, share: c.ch.share, q: 0, acc: 0, cap: 0, served: 0, rev: 0, exp: 0, start: s.t };
  log(s, `${def.name} 납품 완료 — 일회금 ${def.reward.toLocaleString()}C${def.demand ? ', 서비스 시작' : ''}`);
  ev(s, 'contract_release', { cid: c.id, attempt: c.attempt, ch: c.ch });
}

function finish(s, j) {
  s.jobs.splice(s.jobs.indexOf(j), 1);
  if (j.kind === 'install') { dev(s, j.target).ready = true; log(s, `${HW[dev(s, j.target).type].name} 설치·검증 완료`); return; }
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
        const free = s.devices.filter(d => d.ready && !busyD.has(d.id) && svcShare(s, d.id) < 1);
        const d = free.sort((a, b) => HW[b.type].du * (1 - svcShare(s, b.id)) - HW[a.type].du * (1 - svcShare(s, a.id)))[0];
        if (d) { j.dev = d.id; busyD.add(d.id); bump(s); }
      }
      const share = j.dev ? 1 - svcShare(s, j.dev) : 0;
      if (!j.dev) j.block = 'device';
      else if (share <= EPS) j.block = 'share';
      else { j.left -= (HW[dev(s, j.dev).type].du * share) / 60; use[j.dev] += share; j.block = null; }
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
    const def = CONTRACTS[c.id], hw = HW[dev(s, v.dev).type];
    v.acc += def.demand / 60;
    const n = Math.floor(v.acc + EPS); v.acc -= n; v.q += n;               // 분수 도착 누적 (26 §2)
    const per = (hw.su * EFF * v.share) / 60 / def.supr;                    // 처리 가능 요청/초
    v.cap = Math.min(v.cap + per, Math.max(1, per));
    const served = Math.min(v.q, Math.floor(v.cap + EPS));
    v.cap -= served; v.q -= served;
    const lim = Math.max(1, Math.floor(per * def.reqDeadline));             // mvp: 기한을 넘길 대기 요청은 만료
    if (v.q > lim) { v.exp += v.q - lim; s.stats.expired += v.q - lim; v.q = lim; }
    v.served += served; v.rev += served * def.price; rev += served * def.price; s.stats.served += served;
    use[v.dev] += (served * def.supr) / ((hw.su * EFF) / 60);
  }

  let cost = 0;
  for (const d of s.devices) cost += (HW[d.type].idle + HW[d.type].slope * Math.min(1, use[d.id])) / 60;   // 26 §4
  for (const p of s.staff) cost += ROLES[p.role].salary / 60;
  s.cash += rev - cost; s.stats.rev += rev; s.stats.cost += cost;
  s.t++;

  for (const j of s.jobs.filter(j => j.left <= EPS)) { finish(s, j); bump(s); }
  for (const c of Object.values(s.c)) {
    if (c.state === 'active' && s.t > c.due) {              // 완료 시각 = 기한이면 기한 내 (17 §6.2)
      s.jobs = s.jobs.filter(j => j.cid !== c.id);
      c.state = 'offer'; c.expired = true; c.fail = null;
      log(s, `${CONTRACTS[c.id].name}: 납기를 넘겨 계약이 종료됐습니다. 만든 자료·모델은 남아 있어 다시 수락할 수 있습니다.`);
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

// ── 명령 (UI는 상태를 직접 고치지 않는다) ──
const CMD = {
  accept(s, { cid }) {
    const c = s.c[cid], def = CONTRACTS[cid];
    if (!c || c.state !== 'offer' || !def.unlock(s)) return no('수락할 수 없는 계약입니다.');
    Object.assign(c, { state: 'active', acceptedAt: s.t, due: s.t + def.deadline * 60, expired: false });
    addData(s, ...def.ds);
    log(s, `${def.name} 계약을 수락했습니다. 납기 ${def.deadline}분.`);
    ev(s, 'contract_accept', { cid });
    progress(s, c);
  },
  choose(s, { cid, sid, pick }) {
    const c = s.c[cid], st = c && stepOf(c);
    if (!c || c.state !== 'active' || !st || st.id !== sid || !st.choice || c.made[sid] || c.fail) return no('지금 결정할 단계가 아닙니다.');
    if (st.choice.service) {
      const d = dev(s, pick && pick.dev), share = Number(pick && pick.share);
      if (!d || !d.ready) return no('설치가 끝난 장비를 골라 주세요.');
      if (!(share >= 0.05 && share <= 1)) return no('예약률은 5%~100% 사이여야 합니다.');
      if (svcShare(s, d.id) + share > 1 + EPS) return no('이 장비에 이미 예약된 서비스와 합쳐 100%를 넘습니다.');
      Object.assign(c.ch, { dev: d.id, share });
    } else {
      const next = {};
      for (const g of st.choice.groups) {
        const v = pick && pick[g.key], vals = [].concat(v || []), opts = optsOf(g, c);
        if (!vals.length || (!st.choice.multi && vals.length > 1)) return no('선택하지 않은 항목이 있습니다.');
        for (const id of vals) {
          const o = opts.find(o => o.id === id);
          if (!o) return no('없는 선택지입니다.');
          if (o.blocked) { ev(s, 'preflight_block', { cid, sid, option: id }); return no(o.blocked); }
        }
        next[g.key] = st.choice.multi ? vals : vals[0];
      }
      Object.assign(c.ch, next);
    }
    c.made[sid] = true;
    ev(s, 'project_plan', { cid, sid, pick });
    progress(s, c);
  },
  retry(s, { cid }) {
    const c = s.c[cid];
    if (!c || !c.fail) return no('다시 시도할 실패가 없습니다.');
    const steps = CONTRACTS[cid].steps, from = steps.findIndex(x => x.id === CONTRACTS[cid].retryFrom);
    for (const st of steps.slice(from)) { delete c.made[st.id]; delete c.notes[st.id]; }
    Object.assign(c, { i: from, fail: null, attempt: c.attempt + 1 });
    log(s, `${CONTRACTS[cid].name}: 새 실험 #${c.attempt}을 준비합니다. 독립 시험은 새 버전(@${c.attempt})으로 봅니다.`);
    ev(s, 'recovery_action', { cid, attempt: c.attempt });
    progress(s, c);
  },
  buy(s, { hw: type }) {
    const hw = HW[type];
    if (!hw) return no('없는 장비입니다.');
    if (s.lab === 'SUSPENDED') return no('재정 정지 중에는 구매할 수 없습니다.');
    const need = hw.price + reserve(s, hw.idle);
    if (s.cash < need) return no(`구매 후 예비금을 남기려면 ${Math.ceil(need).toLocaleString()}C가 필요합니다.`);
    const id = 'd' + s.uid++;
    s.cash -= hw.price;
    s.devices.push({ id, type, ready: false });
    s.jobs.push({ id: 'j' + s.uid++, kind: 'install', area: 'ops', name: `${hw.name} 설치·검증`, target: id, base: 5, left: 300, total: 300, who: null, block: null });
    log(s, `${hw.name} 구매 (${hw.price.toLocaleString()}C). 설치·검증 5분이 필요합니다.`);
    ev(s, 'buy', { type });
  },
  sell(s, { id }) {
    const d = dev(s, id);
    if (!d) return no('없는 장비입니다.');
    if (svcShare(s, id) > 0) return no('서비스가 이 장비를 쓰고 있습니다. 서비스를 다른 장비로 옮긴 뒤 매각하세요.');
    if (s.jobs.some(j => j.dev === id)) return no('실행 중인 작업이 이 장비를 쓰고 있습니다.');
    s.jobs = s.jobs.filter(j => j.target !== id);
    s.devices.splice(s.devices.indexOf(d), 1);
    const gain = HW[d.type].price * SELL_RATE;
    s.cash += gain;
    log(s, `${HW[d.type].name} 매각 (+${gain.toLocaleString()}C)`);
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
    if (svcShare(s, to) + v.share > 1 + EPS) return no('대상 장비의 예약 합이 100%를 넘습니다.');
    v.dev = to;
    log(s, `${CONTRACTS[cid].name} 서비스를 ${HW[d.type].name}로 옮겼습니다.`);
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
};

export function command(s, cmd) {
  const f = CMD[cmd && cmd.type];
  if (!f) return no('알 수 없는 명령');
  const r = f(s, cmd) || ok;
  bump(s);
  return r;
}
