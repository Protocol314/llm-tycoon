// 화면·입력·저장 어댑터. 상태는 engine.command()로만 바꾼다 (17 §2).
import * as E from './engine.js';
import { HW, ROLES, NODES, CONTRACTS, GLOSSARY, DS01_PREVIEW, TH, AREA, PREP, EFF, CONTENT_VERSION, descConf } from './content.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const KEY = 'llmt.save', PREV = 'llmt.save.prev', SPEED = 'llmt.speed';
const ui = { tab: 'lab', draft: {}, msg: {}, rev: -1, n: 0, hold: false };
let s, speed = 1;

// ── 이스케이프되는 템플릿: 모든 보간값은 기본 이스케이프, h``/raw()만 그대로 ──
class Safe { constructor(v) { this.v = v; } toString() { return this.v; } }
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const out = v => (v instanceof Safe ? v.v : Array.isArray(v) ? v.map(out).join('') : v == null || v === false ? '' : esc(v));
const h = (str, ...vals) => new Safe(str.reduce((a, x, i) => a + x + (i < vals.length ? out(vals[i]) : ''), ''));
const raw = v => new Safe(v);

// ── 표시 형식 (판정값과 분리된 표시용 반올림, 15 §9.2) ──
const C = n => `${(Math.round(n * 100) / 100).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}C`;
const pctf = v => `${Math.round(v * 100)}%`;
const dur = sec => { sec = Math.max(0, Math.ceil(sec)); const H = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return H ? `${H}시간 ${m}분` : m ? `${m}분 ${x}초` : `${x}초`; };
const clock = t => [t / 3600, (t % 3600) / 60, t % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');

const LAB = { ACTIVE: ['운영 중', 'ok'], PAUSED: ['전체 일시정지', 'warn'], SUSPENDED: ['운영비 부족으로 전체 정지', 'bad'] };
const BLOCK = { staff: '인력 대기 — 맞는 준비 담당이 모두 다른 일을 하는 중', device: '장비 대기 — 다른 작업이 장비를 쓰는 중', share: '장비 시간이 모두 서비스에 예약됨', reserve: '예비금 보호로 정지 — 현금이 예비금보다 적음' };
const pct = j => 1 - j.left / j.total;
const jobText = j => (j.block ? BLOCK[j.block] : !j.who && !j.dev ? '시작 대기' : `${Math.floor(pct(j) * 100)}% · 남은 ${dur(j.kind === 'run' ? E.etaOf(s, j) : j.left)}`);
const who = j => (j.kind === 'run' ? (j.dev ? HW[E.dev(s, j.dev).type].name : '장비 배정 대기') : j.who ? ROLES[s.staff.find(p => p.id === j.who).role].name : `${AREA[j.area]} 담당 필요`);
const svcText = c => { const v = c.svc, d = CONTRACTS[c.id]; return `수요 ${d.demand}건/분 · 처리 ${v.served.toLocaleString()}건 · 매출 ${C(v.rev)} · 만료 ${v.exp}건`; };

// ── 1초마다 바뀌는 숫자만 직접 갱신 (구조 변화가 없으면 다시 그리지 않음) ──
const LIVE = {
  name: () => s.name || 'LLM 타이쿤',
  state: () => LAB[s.lab][0],
  cash: () => C(s.cash),
  margin: () => C(s.cash - E.reserve(s)),
  jobs: () => `${s.jobs.filter(j => !j.block && (j.who || j.dev)).length}/${s.jobs.length}`,
  clock: () => clock(s.t),
  toggle: () => (s.lab === 'ACTIVE' ? '일시정지' : '재개'),
  pend: () => String(pending().filter(p => p.cid).length || ''),
  job: id => { const j = s.jobs.find(j => j.id === id); return j ? jobText(j) : '완료'; },
  pct: id => { const j = s.jobs.find(j => j.id === id); return j ? pct(j) : 1; },
  due: cid => { const c = s.c[cid]; return c.state === 'active' ? `납기까지 ${dur(c.due - s.t)}` : ''; },
  svc: cid => svcText(s.c[cid]),
};
function live() {
  for (const el of $$('[data-live]')) {
    const k = el.dataset.live, i = k.indexOf(':'), v = i < 0 ? LIVE[k]() : LIVE[k.slice(0, i)](k.slice(i + 1));
    if (el.tagName === 'PROGRESS') el.value = v; else if (el.textContent !== v) el.textContent = v;
  }
  $('.top .pill').className = `pill ${LAB[s.lab][1]}`;
}

function pending() {
  const p = [];
  if (s.lab === 'SUSPENDED') p.push({ text: '운영비 부족으로 전체 정지 — 직원 정리·장비 매각 후 재개', tab: 'infra', btn: '인프라 열기' });
  for (const c of Object.values(s.c)) {
    if (c.state !== 'active') continue;
    const st = E.stepOf(c), name = CONTRACTS[c.id].name;
    if (c.fail) p.push({ text: `${name}: 독립 시험 미달 — 원인을 보고 다시 시도`, cid: c.id, btn: '확인' });
    else if (st && st.choice && !c.made[st.id]) p.push({ text: `${name}: ${st.name} — 결정 필요`, cid: c.id, btn: '결정하기' });
  }
  for (const c of E.offers(s)) p.push({ text: `새 제안: ${CONTRACTS[c.id].name} (일회금 ${CONTRACTS[c.id].reward.toLocaleString()}C)`, cid: c.id, btn: '제안 보기' });
  return p;
}

// ── 화면 ──
const VIEW = { lab: viewLab, contracts: viewContracts, models: viewModels, research: viewResearch, infra: viewInfra };
function render() {
  const f = document.activeElement && document.activeElement.id;
  $('#main').innerHTML = String(VIEW[ui.tab]());
  for (const b of $$('.tabs [data-tab]')) b.setAttribute('aria-current', b.dataset.tab === ui.tab ? 'page' : 'false');
  ui.rev = s.rev;
  live();
  if (f) { const el = document.getElementById(f); if (el) el.focus({ preventScroll: true }); }
}

function viewLab() {
  const p = pending(), svcs = Object.values(s.c).filter(c => c.svc);
  const allDone = Object.values(s.c).every(c => c.state === 'done');
  return h`<h1 class="page">연구소</h1>
  ${s.lab !== 'ACTIVE' ? h`<section class="card alert ${LAB[s.lab][1]}"><h2>${LAB[s.lab][0]}</h2>
    <p>${s.lab === 'SUSPENDED' ? '작업·매출·비용·납기가 모두 멈췄습니다. 인프라에서 직원을 정리하거나 장비를 매각한 뒤 재개하세요.' : s.autoPaused ? '테스트 속도에서 결정이 필요해 자동으로 멈췄습니다. 아래 결정을 마치면 다시 진행합니다.' : '모든 시계가 멈춰 있습니다. 작업·매출·비용·납기 모두 진행하지 않습니다.'}</p>
    <div class="row"><button class="btn primary" data-act="resume">재개</button>${s.lab === 'SUSPENDED' ? h`<button class="btn" data-act="tab" data-tab="infra">인프라 열기</button>` : ''}</div></section>` : ''}
  ${allDone ? h`<section class="card alert ok"><h2>v0.1 범위를 모두 마쳤습니다</h2><p>세 계약을 납품했습니다. 다음 버전에서는 첫 GPU와 작은 신경망(CT04·CT05)이 이어집니다. 베타 테스트 중이라면 로그 파일을 전달해 주세요.</p><button class="btn primary" data-act="export-log">베타 로그 내보내기</button></section>` : ''}
  <section class="card"><h2>지금 할 결정</h2>
    ${p.length ? h`<ul class="list">${p.slice(0, 3).map(d => h`<li><span>${d.text}</span><button class="btn" data-act="tab" data-tab="${d.tab || 'contracts'}" data-cid="${d.cid || ''}">${d.btn}</button></li>`)}</ul>`
      : h`<p class="muted">지금 결정할 일은 없습니다. 승인한 작업이 자동으로 진행 중입니다.</p>`}</section>
  <section class="card"><h2>진행 중인 작업</h2>${s.jobs.length ? h`<ul class="jobs">${s.jobs.map(jobRow)}</ul>` : h`<p class="muted">실행 중인 작업이 없습니다.</p>`}</section>
  <section class="card"><h2>서비스</h2>${svcs.length ? h`<ul class="list">${svcs.map(c => h`<li><div><b>${CONTRACTS[c.id].name}</b><p class="small" data-live="svc:${c.id}"></p><p class="small muted">${HW[E.dev(s, c.svc.dev).type].name} · 예약 ${pctf(c.svc.share)} · 매출 상한 ${C(CONTRACTS[c.id].demand * CONTRACTS[c.id].price)}/분</p></div></li>`)}</ul>`
    : h`<p class="muted">아직 배포한 모델이 없습니다. 독립 시험을 통과하고 배포를 승인하면 고객 요청 처리가 시작됩니다.</p>`}</section>
  <section class="card"><h2>장비 사용</h2>${s.devices.map(devBar)}</section>
  <section class="card"><h2>최근 기록</h2><ol class="log">${s.log.slice(0, 8).map(l => h`<li><time>${clock(l.t)}</time><span>${l.text}</span></li>`)}</ol></section>`;
}

const jobRow = j => h`<li class="job"><div class="job-head"><b>${j.name}</b><span class="small muted">${j.cid ? CONTRACTS[j.cid].name : '인프라'} · ${who(j)}</span></div>
  <progress max="1" value="${pct(j)}" data-live="pct:${j.id}" aria-label="${j.name} 진행률"></progress><p class="small" data-live="job:${j.id}"></p></li>`;

function devBar(d) {
  const sv = E.svcShare(s, d.id), job = s.jobs.find(j => j.dev === d.id && !j.block), jb = job ? 1 - sv : 0;
  return h`<div class="dev"><p><b>${HW[d.type].name}</b> ${d.ready ? '' : h`<span class="pill muted">설치 중 · 아직 사용 불가</span>`}</p>
    <div class="alloc" aria-hidden="true"><span class="svc" style="width:${sv * 100}%"></span><span class="run" style="width:${jb * 100}%"></span></div>
    <p class="small">서비스 예약 ${pctf(sv)} · 실행 ${pctf(jb)}${job ? ` (${job.name})` : ''} · 여유 ${pctf(Math.max(0, 1 - sv - jb))}</p></div>`;
}

function viewContracts() {
  const order = { active: 0, offer: 1, done: 2 };
  const list = Object.values(s.c).filter(c => c.state !== 'offer' || CONTRACTS[c.id].unlock(s)).sort((a, b) => order[a.state] - order[b.state]);
  const hidden = Object.values(s.c).length - list.length;
  return h`<h1 class="page">계약</h1>${list.map(contractCard)}
    ${hidden ? h`<p class="muted small">다른 ${hidden}개 계약은 첫 납품을 마치면 제안이 옵니다.</p>` : ''}`;
}

function contractCard(c) {
  const d = CONTRACTS[c.id], st = { offer: ['제안', 'info'], active: ['진행 중', 'accent'], done: ['납품 완료', 'ok'] }[c.state];
  return h`<article class="card contract" id="c-${c.id}">
    <header class="c-head"><div><p class="eyebrow">${c.id} · ${d.client}</p><h2>${d.name}</h2></div><span class="pill ${st[1]}">${st[0]}</span></header>
    <blockquote>${d.ask}</blockquote>
    ${c.id === 'CT01' && c.state === 'offer' ? chart01() : ''}
    ${c.state !== 'done' ? terms(d) : ''}
    ${c.expired && c.state === 'offer' ? h`<p class="note warn">지난 수락은 납기를 넘겨 종료됐습니다. 만든 자료·모델은 남아 있어 이어서 진행합니다.</p>` : ''}
    ${c.state === 'offer' ? h`<div class="row"><button class="btn primary" data-act="accept" data-cid="${c.id}">계약 수락</button><span class="small muted">수락하면 납기 ${d.deadline}분이 바로 흐르기 시작합니다.</span></div>` : ''}
    ${c.state === 'active' ? h`<p class="due" data-live="due:${c.id}"></p>` : ''}
    ${c.state === 'done' ? h`<p class="note ok">${c.svc ? h`납품 완료 · 서비스 운영 중 — <span data-live="svc:${c.id}"></span>` : '일회 납품 완료 · 반복 서비스 없음'}</p>` : ''}
    ${c.state !== 'offer' || c.i > 0 ? steps(c) : ''}
  </article>`;
}

function terms(d) {
  const row = (k, v) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return h`<dl class="terms">${row('일회금', `${d.reward.toLocaleString()}C (독립 검수 후 1회)`)}
    ${d.demand ? [row('요청 단가', `${d.price}C/건`), row('평균 수요', `${d.demand}건/분 · 요청당 ${d.supr}SU`), row('운영 기간', `${d.term.toLocaleString()}분, 같은 조건 갱신`)] : row('반복 서비스', '없음')}
    ${row('납기', `수락 후 ${d.deadline}분`)}${row('품질 기준', d.quality)}</dl>`;
}

function steps(c) {
  const body = h`<ol class="steps">${CONTRACTS[c.id].steps.map((st, i) => stepRow(c, st, i))}</ol>`;
  return c.state === 'done' ? h`<details><summary>단계 기록 보기</summary>${body}</details>` : body;
}

function stepRow(c, st, i) {
  const cur = c.state === 'active' && i === c.i, done = i < c.i || c.state === 'done';
  const failed = cur && c.fail && c.fail.sid === st.id, job = cur && s.jobs.find(j => j.cid === c.id);
  const need = cur && !failed && st.choice && !c.made[st.id], note = c.notes[st.id];
  const [label, cls] = done ? (note && note.startsWith('이미 확보') ? ['건너뜀', 'muted'] : ['완료', 'ok']) : failed ? ['미달', 'bad'] : need ? ['결정 필요', 'warn'] : job ? (job.block ? ['대기', 'warn'] : ['진행', 'accent']) : ['예정', 'muted'];
  return h`<li class="${cur ? 'cur' : ''}"><span class="pill ${cls}">${label}</span><div class="st-body">
    <p class="st-name"><b>${st.name}</b> <span class="small muted">${cost(st, c)}${st.node ? ` · 연구: ${NODES[st.node].name}` : ''}</span></p>
    ${note && (done || failed) ? h`<p class="small">${note}</p>` : ''}
    ${job ? h`<progress max="1" value="${pct(job)}" data-live="pct:${job.id}" aria-label="${st.name} 진행률"></progress><p class="small" data-live="job:${job.id}"></p>` : ''}
    ${cur && st.show ? SHOW[st.show](c) : ''}
    ${need ? decide(c, st) : ''}
    ${failed ? h`<div class="note bad"><p><b>${c.fail.text}</b></p><p class="small">납품 보상은 지급되지 않았습니다. 학습한 모델·검증 보고서·체크포인트는 남아 있습니다(모델·자료 탭). 자료나 설정을 바꾼 새 실험으로 다시 시도할 수 있습니다.</p>
      <button class="btn primary" data-act="retry" data-cid="${c.id}">“${CONTRACTS[c.id].steps.find(x => x.id === CONTRACTS[c.id].retryFrom).name}”부터 새 실험</button></div>` : ''}
    ${st.terms && (cur || done) ? chips(st.terms) : ''}
  </div></li>`;
}

function cost(st, c) {
  if (st.prep) return `준비 ${PREP[st.prep]}분 · ${AREA[st.area]} 담당`;
  if (st.du) { let v; try { v = E.duOf(st, c); } catch { v = null; } return v == null || Number.isNaN(v) ? '실행량은 선택에 따라' : `실행 ${v}DU · 장비 CPU`; }
  return '결정';
}

const chips = ids => h`<div class="chips">${ids.map(id => { const g = GLOSSARY.find(g => g[0] === id); return h`<button type="button" class="chip" data-act="term" data-id="${id}" aria-label="용어 설명: ${g[1]}">${g[1]} 뜻</button>`; })}</div>`;

function decide(c, st) {
  const k = `${c.id}:${st.id}`, dr = ui.draft[k] || {}, ch = st.choice, fid = k.replace(':', '-');
  return h`<form class="decide" data-cid="${c.id}" data-sid="${st.id}">
    ${ch.service || ch.groups.some(g => g.label) ? h`<p class="q"><b>${ch.q}</b></p>` : ''}
    ${ch.service ? serviceFields(c, dr) : ch.groups.map(g => h`<fieldset><legend>${g.label || ch.q}</legend>
      ${E.optsOf(g, c).map(o => { const id = `o-${fid}-${g.key}-${o.id}`, on = [].concat(dr[g.key] || []).includes(o.id);
        return h`<label class="opt" for="${id}"><input id="${id}" type="${ch.multi ? 'checkbox' : 'radio'}" name="${g.key}" value="${o.id}" ${on ? raw('checked') : ''}><span><b>${o.label}</b><br><span class="small muted">${o.desc}</span></span></label>`; })}</fieldset>`)}
    ${ch.hint ? h`<details class="hint"><summary>힌트 보기</summary><p class="small">${ch.hint}</p></details>` : ''}
    ${ui.msg[k] ? h`<p class="note bad" role="alert"><b>실행 전 검사에서 막혔습니다.</b> ${ui.msg[k]}</p>` : ''}
    <button class="btn primary" type="submit" id="go-${fid}">${st.deliver ? '승인' : '이 계획으로 진행'}</button>
  </form>`;
}

function serviceFields(c, dr) {
  const devs = s.devices.filter(x => x.ready), devId = dr.dev || devs[0].id, share = Number(dr.share || 0.2);
  return h`<label class="field">장비 <select name="dev" id="dev-${c.id}">${devs.map(x => h`<option value="${x.id}" ${x.id === devId ? raw('selected') : ''}>${HW[x.type].name} (이미 예약 ${pctf(E.svcShare(s, x.id))})</option>`)}</select></label>
    <label class="field">서비스 예약 <output data-out="share">${pctf(share)}</output><input type="range" name="share" id="share-${c.id}" min="0.05" max="1" step="0.05" value="${share}"></label>
    <p class="small calc" data-out="calc">${svcCalc(c.id, devId, share)}</p>`;
}
function svcCalc(cid, devId, share) {
  const d = CONTRACTS[cid], hw = HW[E.dev(s, devId).type], cap = (hw.su * EFF * share) / d.supr, left = 1 - E.svcShare(s, devId) - share;
  return `처리 가능 ${cap.toFixed(1)}건/분 · 수요 ${d.demand}건/분${cap < d.demand ? ' (부족: 남는 요청은 매출 없이 만료)' : ''} · 예상 매출 ${C(Math.min(cap, d.demand) * d.price)}/분 · 이 장비에서 연구에 남는 시간 ${left < 0 ? '없음(100% 초과)' : pctf(left)}`;
}

// ── 결과 블록 ──
const SHOW = { datacard, compare01, conf: confTable };
function datacard() {
  return h`<div class="scroll"><table class="tbl"><caption class="small muted">DS01 미리보기 12행 (창작 발췌 — 전체 자료의 MAE를 이 표로 계산한 것이 아님)</caption>
    <thead><tr><th>날짜</th><th>요일</th><th class="n">영업</th><th class="n">이전 3일 평균</th><th class="n">판매량</th><th>구간</th></tr></thead>
    <tbody>${DS01_PREVIEW.map(r => h`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2]}</td><td class="n">${r[3]}</td><td class="n">${r[4] == null ? '봉인' : r[4]}</td><td>${r[5]}</td></tr>`)}</tbody></table></div>
    <p class="small">입력: 요일 · 영업 예정 · 이전 3영업일 평균 / 정답: 당일 판매량 / <b>쓸 수 없는 정보:</b> 당일 총매출(예측하는 전날 밤에는 아직 없음)</p>`;
}
function compare01() {
  const ms = s.models.filter(m => m.c === 'CT01'), f = v => (v == null ? '—' : v.toFixed(1));
  if (!ms.length) return h`<p class="muted small">아직 후보가 없습니다.</p>`;
  return h`<div class="scroll"><table class="tbl"><caption class="small muted">MAE = 하루 평균 틀린 개수(작을수록 좋음) · 같은 검증 구간 · 납품 기준 ≤ 13</caption>
    <thead><tr><th>후보</th><th class="n">훈련</th><th class="n">검증</th><th class="n">납품 시험</th></tr></thead>
    <tbody>${ms.map(m => h`<tr><td>${m.name}<br><span class="small muted">${m.id}</span></td><td class="n">${f(m.m.train)}</td><td class="n">${f(m.m.val)}</td><td class="n">${m.id === 'A-baseline@1' ? '18 (계약 고정)' : m.m.test != null ? f(m.m.test) : '봉인'}</td></tr>`)}</tbody></table></div>`;
}
function confTable() {
  const ms = s.models.filter(m => m.c === 'CT02');
  if (!ms.length) return h`<p class="muted small">아직 후보가 없습니다.</p>`;
  const rows = ms.flatMap(m => Object.entries(m.m).map(([k, r]) => { const [kind, th] = k.split('_'), okR = r.recall >= 0.75, okP = r.precision >= 0.55;
    return h`<tr><td>${m.name} <span class="small muted">${m.id}</span></td><td>${kind === 'val' ? '검증' : '독립 시험'} · ${TH[th]}</td><td class="n" data-l="recall">${r.recall.toFixed(2)}</td><td class="n" data-l="precision">${r.precision.toFixed(3)}</td><td class="n" data-l="놓침">${r.fn}</td><td class="n" data-l="오탐">${r.fp}</td><td><b>${okR && okP ? '기준 충족' : `미달: ${[!okR && 'recall', !okP && 'precision'].filter(Boolean).join('·')}`}</b></td></tr>`; }));
  return h`<div class="scroll"><table class="tbl cards"><caption class="small muted">반품 100 · 정상 900건 기준 · 기준 recall ≥ 0.75, precision ≥ 0.55</caption>
    <thead><tr><th>후보</th><th>평가</th><th class="n">recall</th><th class="n">precision</th><th class="n">놓침</th><th class="n">오탐</th><th>판정</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function chart01() {
  const W = 340, H = 170, L = 30, B = 26, T = 14, R = 10, x = i => L + (i * (W - L - R)) / 11, y = v => T + (1 - v / 140) * (H - T - B), mean = 94.6;
  return h`<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="최근 10일 판매량 점과 훈련 구간 평균 94.6개 선. 일요일은 휴무로 0개. 마지막 2일은 납품 시험으로 봉인.">
    <line x1="${L}" x2="${W - R}" y1="${y(mean)}" y2="${y(mean)}" class="mean"></line><text x="${L + 4}" y="${y(mean) + 16}" class="lbl">평균 예측 94.6개</text>
    ${[0, 50, 100].map(v => h`<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`)}
    ${DS01_PREVIEW.map((p, i) => h`${p[4] == null ? h`<rect x="${x(i) - 6}" y="${y(105) - 6}" width="12" height="12" class="sealed"></rect>` : h`<circle cx="${x(i)}" cy="${y(p[4])}" r="4" class="pt"></circle>`}<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="ax">${p[1]}</text>`)}
  </svg><figcaption class="small muted">점: 실제 판매량 · 선: 훈련 구간 평균(지금의 단순 예측) · 네모: 봉인된 납품 시험 날짜 · 창작 미리보기</figcaption></figure>`;
}

function viewModels() {
  const m1 = s.models.some(m => m.c === 'CT01'), m2 = s.models.some(m => m.c === 'CT02');
  return h`<h1 class="page">모델·자료</h1>
  <section class="card"><h2>자료 버전</h2>${s.data.length ? h`<ul class="list">${s.data.map(d => h`<li><div><b>${d.id}</b><p class="small muted">${d.desc}</p></div></li>`)}</ul>` : h`<p class="muted">계약을 수락하면 고객 자료가 원본 버전으로 등록됩니다. 원본은 정제해도 덮어쓰지 않습니다.</p>`}</section>
  ${m1 ? h`<section class="card"><h2>매장 수요 예측 후보 (CT01)</h2>${compare01()}</section>` : ''}
  ${m2 ? h`<section class="card"><h2>반품 분류 후보 (CT02)</h2>${confTable()}</section>` : ''}
  ${!m1 && !m2 ? h`<section class="card"><p class="muted">아직 모델이 없습니다. 첫 계약에서 기준선과 회귀 후보를 만듭니다.</p><button class="btn" data-act="tab" data-tab="contracts">계약 보기</button></section>` : ''}
  <p class="small muted">점수는 같은 시험·같은 범위끼리만 나란히 놓습니다. 모든 결과는 게임 내 결과 예시이며 실제 모델 학습 결과가 아닙니다.</p>`;
}

function viewResearch() {
  return h`<h1 class="page">연구</h1>
  <p class="muted">연구는 별도 포인트가 아니라 준비 시간과 실제 실험 증거로 완료됩니다. 완료는 그 방법을 쓸 권한일 뿐, 좋은 모델을 자동으로 주지 않습니다.</p>
  ${Object.entries(NODES).map(([id, n]) => {
    const run = s.jobs.find(j => j.cid && E.stepOf(s.c[j.cid]).node === id), pre = n.pre.filter(p => !s.nodes[p]);
    const where = Object.entries(CONTRACTS).find(([, d]) => d.steps.some(st => st.node === id));
    const [label, cls] = s.nodes[id] ? ['완료', 'ok'] : run ? ['진행', 'accent'] : pre.length ? ['선행 필요', 'muted'] : ['가능', 'info'];
    const row = (k, v) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`;
    return h`<details class="card node"><summary><span class="pill ${cls}">${label}</span> <b>${n.name}</b> <span class="small muted">${id}</span></summary>
      <dl class="terms">${row('해결할 문제', n.problem)}${row('새로 할 수 있는 것', n.unlock)}${row('대가', n.cost)}${row('완료 증거', n.evidence)}
      ${row('준비', `${n.prep} ${PREP[n.prep]}분`)}${row('선행', n.pre.map(p => NODES[p].name).join(', ') || '없음')}${row('사용해 볼 곳', `${where[1].name} (${where[0]})`)}</dl></details>`;
  })}
  <p class="small muted">선행 관계는 게임 안의 진행 순서이며 실제 역사적 발명 순서가 아닙니다.</p>`;
}

function viewInfra() {
  const sal = s.staff.reduce((a, p) => a + ROLES[p.role].salary, 0), revMax = Object.values(s.c).filter(c => c.svc).reduce((a, c) => a + CONTRACTS[c.id].demand * CONTRACTS[c.id].price, 0);
  const row = (k, v) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return h`<h1 class="page">인프라</h1>
  <section class="card"><h2>분당 비용과 예비금</h2><dl class="terms">
    ${row('필수 운영비', `${C(E.burn(s))}/분 (장비 유휴+서비스 예약분, 급여 ${C(sal)}/분 포함)`)}
    ${row('최대 부하 운영비', `${C(E.burn(s, true))}/분 — 현금이 이보다 적으면 전체 정지`)}
    ${row('서비스 매출 상한', `${C(revMax)}/분`)}
    ${row('예비금', `${C(E.reserve(s))} = max(300C, 60분 × 필수 운영비). 현금이 이 아래면 연구·실행 작업이 멈추고 서비스만 돕니다.`)}</dl></section>
  <section class="card"><h2>장비</h2>${s.devices.map(devCard)}</section>
  <section class="card"><h2>장비 구매</h2><ul class="list">${Object.entries(HW).map(([k, hw]) => { const need = hw.price + E.reserve(s, hw.idle);
    return h`<li><div><b>${hw.name}</b> <span class="small muted">${k}</span><p class="small">${hw.price.toLocaleString()}C · CPU ${hw.du}DU/분 · 서비스 ${hw.su}SU/분(명목) · RAM ${hw.ram}GB · 유휴 ${hw.idle}C/분 · 설치 5분</p>
      ${s.cash < need ? h`<p class="small muted">구매 후 예비금까지 ${C(need)} 필요 (지금 ${C(s.cash)})</p>` : ''}</div>
      <button class="btn" data-act="buy" data-hw="${k}" ${s.cash < need || s.lab === 'SUSPENDED' ? raw('disabled') : ''}>구매</button></li>`; })}</ul>
    <p class="small muted">장비를 늘려도 고객 수요는 늘지 않습니다. 새 장비의 가치는 연구·다른 계약을 동시에 돌릴 시간에 있습니다.</p></section>
  <section class="card"><h2>인력</h2><ul class="list">${s.staff.map(p => { const j = s.jobs.find(j => j.who === p.id);
    return h`<li><div><b>${ROLES[p.role].name}</b><p class="small muted">급여 ${ROLES[p.role].salary}C/분 · ${j ? `작업 중: ${j.name}` : '대기'}</p></div>${p.role === 'founder' ? '' : h`<button class="btn" data-act="fire" data-id="${p.id}">계약 종료</button>`}</li>`; })}</ul>
    <h3>고용</h3><ul class="list">${['data', 'ml'].map(r => { const need = E.reserve(s, ROLES[r].salary);
      return h`<li><div><b>${ROLES[r].name}</b><p class="small">${ROLES[r].desc} · 급여 ${ROLES[r].salary}C/분</p>${s.cash < need ? h`<p class="small muted">급여를 포함한 예비금 ${C(need)} 필요</p>` : ''}</div>
        <button class="btn" data-act="hire" data-role="${r}" ${s.cash < need ? raw('disabled') : ''}>고용</button></li>`; })}</ul>
    <p class="small muted">인력은 준비 작업을 동시에 나눠 하는 슬롯입니다. 장비의 계산 속도나 모델 성능을 올리지 않습니다.</p></section>`;
}

function devCard(d) {
  const hw = HW[d.type], svcs = Object.values(s.c).filter(c => c.svc && c.svc.dev === d.id), others = s.devices.filter(x => x.ready && x.id !== d.id);
  const mem = svcs.reduce((a, c) => a + CONTRACTS[c.id].mem, 0), shares = Array.from({ length: 20 }, (_, i) => (i + 1) / 20);
  return h`<div class="dev-card">${devBar(d)}
    <p class="small muted">CPU ${hw.du}DU/분 · 서비스 ${hw.su}SU/분(명목, 효율 0.675 적용 전) · 서비스 메모리 ${mem.toFixed(1)} / ${hw.ram}GB</p>
    ${svcs.map(c => h`<div class="svc-row"><b class="small">${CONTRACTS[c.id].name}</b>
      <label class="field inline">예약 <select data-share="${c.id}" id="sh-${c.id}">${shares.map(v => h`<option value="${v}" ${Math.abs(v - c.svc.share) < 1e-9 ? raw('selected') : ''}>${pctf(v)}</option>`)}</select></label>
      ${others.length ? h`<label class="field inline">옮기기 <select data-move="${c.id}" id="mv-${c.id}"><option value="">그대로</option>${others.map(x => h`<option value="${x.id}">${HW[x.type].name}</option>`)}</select></label>` : ''}</div>`)}
    <button class="btn" data-act="sell" data-id="${d.id}">매각 (+${(hw.price / 2).toLocaleString()}C)</button></div>`;
}

// ── 대화상자 ──
function renderGloss(q = '') {
  const k = q.trim().toLowerCase();
  $('#g-list').innerHTML = String(h`${GLOSSARY.filter(g => !k || g.slice(0, 3).join(' ').toLowerCase().includes(k)).map(g => h`<article class="gl" id="g-${g[0]}" tabindex="-1"><h3>${g[1]} <span class="small muted">${g[2]}</span></h3><p>${g[3]}</p><p class="small"><b>게임에서:</b> ${g[4]}</p><p class="small"><b>오해 주의:</b> ${g[5]}</p></article>`)}`) || '<p class="muted">찾는 용어가 없습니다.</p>';
}
function openTerm(id) {
  $('#g-q').value = ''; renderGloss(); $('#gloss').showModal();
  const el = id && document.getElementById(`g-${id}`);
  if (el) { el.classList.add('hl'); el.scrollIntoView({ block: 'start' }); el.focus(); }
}
function showAway(r) {
  const net = r.rev - r.cost;
  $('#a-body').innerHTML = String(h`<p>승인한 작업이 진행되었습니다. 완료 결과와 멈춘 이유를 확인해 주세요.</p>
    <dl class="terms"><div><dt>반영한 시간</dt><dd>${dur(r.applied)}</dd></div>
    ${r.skipped ? h`<div><dt>반영하지 않은 시간</dt><dd>${dur(r.skipped)} — 24시간 상한을 넘은 구간은 작업·매출·비용 모두 진행하지 않았습니다.</dd></div>` : ''}
    <div><dt>서비스 매출</dt><dd>${C(r.rev)}</dd></div><div><dt>운영비</dt><dd>${C(r.cost)}</dd></div><div><dt>순 변화(납품금 포함)</dt><dd>${C(r.cash)} (요청 매출−비용 ${C(net)})</dd></div>
    <div><dt>지금 상태</dt><dd>${LAB[r.lab][0]}</dd></div></dl>
    ${r.lines.length ? h`<h3>그동안 생긴 일</h3><ol class="log">${r.lines.slice(-8).map(t => h`<li><span>${t}</span></li>`)}</ol>` : ''}`);
  if (!$('#away').open) $('#away').showModal();
}
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(ui.tt); ui.tt = setTimeout(() => t.classList.remove('show'), 5000); }

// ── 저장 (현재본 + 직전 정상본, 체크섬은 손상 감지용) ──
const fnv = str => { let x = 0x811c9dc5; for (let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 16777619); return (x >>> 0).toString(16); };
const valid = st => st && st.v === 1 && Number.isFinite(st.t) && st.t >= 0 && Number.isFinite(st.cash) && st.cash >= 0 && st.c && Array.isArray(st.devices) && Array.isArray(st.jobs);
const envelope = () => { const body = JSON.stringify(s); return { kind: 'llm-tycoon-save', sum: fnv(body), body }; };
function unwrap(env) { if (!env || fnv(env.body) !== env.sum) return null; const st = JSON.parse(env.body); return valid(st) ? st : null; }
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
  contracts: Object.fromEntries(Object.values(s.c).map(c => [c.id, { state: c.state, attempt: c.attempt, step: c.i, choices: c.ch }])), nodes: Object.keys(s.nodes), cash: Math.round(s.cash), stats: s.stats, events: s.ev });

// ── 입력 ──
function cmd(c) { const r = E.command(s, c); if (!r.ok) toast(r.reason); save(); render(); return r; }
function go(tab, cid) {
  ui.tab = tab; render();
  const el = cid && document.getElementById(`c-${cid}`);
  if (el) el.scrollIntoView({ block: 'start' }); else scrollTo(0, 0);
}
function setSpeed(v) {
  speed = [1, 10, 60].includes(v) ? v : 1;
  if (speed > 1) E.command(s, { type: 'fast' });
  try { localStorage.setItem(SPEED, String(speed)); } catch { /* 선택 사항 */ }
}

const ACT = {
  tab: d => go(d.tab, d.cid), accept: d => { cmd({ type: 'accept', cid: d.cid }); go('contracts', d.cid); },
  retry: d => { if (cmd({ type: 'retry', cid: d.cid }).ok) { autoResume(); render(); } },
  buy: d => cmd({ type: 'buy', hw: d.hw }), sell: d => confirm('이 장비를 매각할까요? 구매가의 50%만 돌려받습니다.') && cmd({ type: 'sell', id: d.id }),
  hire: d => cmd({ type: 'hire', role: d.role }), fire: d => cmd({ type: 'fire', id: d.id }),
  resume: () => cmd({ type: 'resume' }), toggle: () => cmd({ type: s.lab === 'ACTIVE' ? 'pause' : 'resume' }),
  term: d => openTerm(d.id), gloss: () => openTerm(), close: (d, b) => b.closest('dialog').close(),
  settings: () => { $('#lab-name').value = s.name; for (const r of $$('input[name=speed]')) r.checked = Number(r.value) === speed; $('#settings').showModal(); },
  'export-log': () => download(`llm-tycoon-beta-log-${s.t}.json`, betaLog()),
  'export-save': () => download(`llm-tycoon-save-${s.t}.json`, envelope()),
  import: () => $('#import-file').click(),
  reset: () => { if (confirm('지금 진행을 지우고 새 게임을 시작할까요? 먼저 저장 파일을 내보내 두면 되돌릴 수 있습니다.')) { s = E.newGame(Date.now()); ui.draft = {}; ui.msg = {}; ui.tab = 'contracts'; save(); render(); $('#settings').close(); } },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b.dataset, b); });

document.addEventListener('submit', e => {
  const f = e.target.closest('form.decide'); if (!f) return;
  e.preventDefault();
  const { cid, sid } = f.dataset, st = E.stepOf(s.c[cid]), k = `${cid}:${sid}`, el = f.elements;
  const pick = {};
  if (st.choice.service) Object.assign(pick, { dev: el.dev.value, share: Number(el.share.value) });
  else for (const g of st.choice.groups) { const v = $$(`input[name="${g.key}"]:checked`, f).map(i => i.value); pick[g.key] = st.choice.multi ? v : v[0]; }
  const r = E.command(s, { type: 'choose', cid, sid, pick });
  ui.msg[k] = r.ok ? null : r.reason;
  if (r.ok) { delete ui.draft[k]; autoResume(); }
  save(); render();
  if (!r.ok) { const n = $(`form[data-sid="${sid}"] [role=alert]`); if (n) n.scrollIntoView({ block: 'center' }); }
});

function keepDraft(f) {
  const k = `${f.dataset.cid}:${f.dataset.sid}`, d = (ui.draft[k] = {});
  for (const el of f.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') { if (el.checked) (d[el.name] ||= []).push(el.value); } else if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; } else d[el.name] = el.value;
  }
  if (f.elements.share) { $('[data-out=share]', f).textContent = pctf(Number(f.elements.share.value)); $('[data-out=calc]', f).textContent = svcCalc(f.dataset.cid, f.elements.dev.value, Number(f.elements.share.value)); }
}
document.addEventListener('input', e => { const f = e.target.closest('form.decide'); if (f) keepDraft(f); });
document.addEventListener('change', e => {
  const t = e.target, f = t.closest('form.decide');
  if (f) { keepDraft(f); ui.msg[`${f.dataset.cid}:${f.dataset.sid}`] = null; return; }
  if (t.dataset.share) cmd({ type: 'share', cid: t.dataset.share, share: Number(t.value) });
  else if (t.dataset.move && t.value) cmd({ type: 'move', cid: t.dataset.move, to: t.value });
  else if (t.name === 'speed') setSpeed(Number(t.value));
  else if (t.id === 'lab-name') cmd({ type: 'name', name: t.value });
  else if (t.id === 'import-file' && t.files[0]) t.files[0].text().then(txt => {
    let st = null; try { st = unwrap(JSON.parse(txt)); } catch { /* 형식 오류 */ }
    t.value = '';
    if (!st) return toast('저장 파일이 손상됐거나 형식이 다릅니다.');
    if (!confirm('지금 진행을 이 저장 파일로 바꿀까요?')) return;
    s = st; s.wall = Date.now();   // 가져온 파일로 오프라인 시간을 받지 않음
    save(); render(); $('#settings').close(); toast('저장 파일을 불러왔습니다.');
  });
});
$('#g-q').addEventListener('input', e => renderGloss(e.target.value));

// 누르는 도중 화면을 다시 그리면 버튼이 바뀌어 클릭을 잃는다 → 손을 뗄 때까지 미룸
addEventListener('pointerdown', () => { ui.hold = true; }, true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { ui.hold = false; }, true);

// ── 시간 루프 (온라인·오프라인 같은 sync 경로) ──
// 테스트 속도에서는 결정이 필요하면 자동 일시정지 (25 §2.2 의사결정 정지). 1배속·오프라인에는 적용하지 않음.
const needDecision = () => Object.values(s.c).some(c => { const st = E.stepOf(c); return c.state === 'active' && (c.fail || (st && st.choice && !c.made[st.id])); });
function autoResume() { if (s.autoPaused && s.lab === 'PAUSED' && !needDecision()) E.command(s, { type: 'resume', auto: true }); }
function tick() {
  const r = E.sync(s, Date.now(), speed);
  if (r && (r.applied || r.skipped)) showAway(r);
  autoResume();
  if (speed > 1 && s.lab === 'ACTIVE' && needDecision()) { E.command(s, { type: 'pause', auto: true }); toast('테스트 속도: 결정이 필요해 일시정지했습니다. 결정하면 다시 진행합니다.'); }
  const a = document.activeElement, typing = a && (a.tagName === 'SELECT' || (a.tagName === 'INPUT' && /^(text|search)$/.test(a.type)));
  if (s.rev !== ui.rev && !ui.hold && !typing) render(); else live();
  if (++ui.n % 10 === 0) save();
}

const loaded = load();
try { speed = Number(localStorage.getItem(SPEED)) || 1; } catch { speed = 1; }
if (![1, 10, 60].includes(speed)) speed = 1;
s = loaded ? loaded.st : E.newGame(Date.now());
ui.tab = s.t === 0 ? 'contracts' : 'lab';
render();
if (loaded) { if (loaded.recovered) toast('최근 저장이 손상돼 직전 정상 저장으로 복구했습니다.'); const r = E.sync(s, Date.now(), 1); if (r && (r.applied || r.skipped)) showAway(r); render(); }
save();
setInterval(tick, 1000);
document.addEventListener('visibilitychange', () => (document.hidden ? save() : tick()));
addEventListener('pagehide', save);
