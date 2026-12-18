// 그래픽 V3: 연구소 3D 장면 (DEC-066). 게임 상태는 읽기만 한다.
// 그리기는 상태가 바뀌거나 만질 때만. 고객 요청 흐름이 있을 때만 초당 30번 이하로 움직이고,
// 화면 밖·탭 숨김·"움직임 줄이기"에서는 멈춘다. three.js는 vendor/에 파일로 넣어 오프라인에서도 동작한다.
// V4(DEC-067): 새 장비·책상은 튀어나오듯 등장, 설치가 끝났거나 서비스가 붙은 장비는 둘레에 고리 한 번.
// V5(DEC-068) 가볍게(lite): 그림자·부드러운 가장자리 끔, 해상도 1배, 단순 조명 재질, 요청 흐름 절반·초당 20번.
import * as T from '../vendor/three.module.min.js?v=0.160.0';
import { ART, shade } from './art.js?v=0.10.0';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LED_OF = d => (!d.ready ? 'wait' : d.run ? 'run' : d.share > 0 ? 'svc' : 'idle');
const stateText = d => (!d.ready ? '설치 중' : d.run ? '작업 실행 중' : d.share > 0 ? `서비스 ${d.svcs}개 · 예약 ${Math.round(d.share * 100)}%` : '쉬는 중');

// lab = { devices: [{ id, type, name, ready, share, svcs, run }], staff: [{ role, task, pct }], demand, label }
// WebGL이 없으면 WebGLRenderer가 예외를 던진다. 부르는 쪽이 받아서 2D 그림을 그대로 둔다.
export function mountLab(stage, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, lite = false) {
  const renderer = new T.WebGLRenderer({ antialias: !lite, alpha: true, powerPreference: lite ? 'low-power' : 'default' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(lite ? 1 : Math.min(coarse ? 1.5 : 2, devicePixelRatio));
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = T.PCFSoftShadowMap;
  // 그림자는 방이 바뀔 때만 다시 굽는다 (불빛·모니터·카메라는 그림자와 무관)
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement, tip = stage.querySelector('.stage-tip');
  canvas.setAttribute('role', 'img'); stage.prepend(canvas);

  const c = ART, col = v => new T.Color(v);
  const mat = (color, o = {}) => (lite ? new T.MeshLambertMaterial({ color: col(color) }) : new T.MeshStandardMaterial({ color: col(color), roughness: 0.82, metalness: 0.04, ...o }));
  const M = { floor: mat(c.floor), wall: mat(c.wall), base: mat(shade(c.wall, -0.12)), wood: mat(c.wood), metal: mat(c.metal, { roughness: 0.45, metalness: 0.35 }),
    dark: mat(c.dark, { roughness: 0.55, metalness: 0.25 }), light: mat(shade(c.metal, 0.4), { roughness: 0.5, metalness: 0.2 }), pcb: mat(c.pcb), chip: mat('#1d2126'),
    glass: mat(shade(c.accent, -0.45), { roughness: 0.15, metalness: 0.1 }), seat: mat(shade(c.metal, -0.3)), skin: mat(c.skin), paper: mat(c.paper), rug: mat(c.rug) };
  const ROLE = { founder: mat(c.accent), data: mat(c.ok), ml: mat(c.warn) }, LED = { run: col(c.accent), svc: col(c.ok), wait: col(c.warn), idle: col(c.idle) };
  const keep = new Set([...Object.values(M), ...Object.values(ROLE)]);
  const scene = new T.Scene(), world = new T.Group(); scene.add(world);
  scene.add(new T.HemisphereLight(0xfff8ee, col(shade(c.floor, -0.3)), 1.05));
  const sun = new T.DirectionalLight(0xfff4e6, 1.65); sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);

  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; return o; };
  // 장비 5종: 바닥 가운데가 원점, 앞면은 +z. 2D 그림(art.js deviceArt)과 같은 모양
  function device(type) {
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
  // 책상 모니터: 지금 하는 작업 이름과 진행 막대
  function paint(cv, tex, p) {
    const x = cv.getContext('2d');
    x.fillStyle = '#0f1620'; x.fillRect(0, 0, 256, 152);
    x.fillStyle = '#c9d6ea'; x.font = '600 24px sans-serif'; x.fillText(p.task || '대기', 18, 46, 220);
    x.fillStyle = '#26354a'; x.fillRect(18, 74, 220, 16); x.fillStyle = '#5f9fe8'; x.fillRect(18, 74, 220 * clamp(p.pct, 0, 1), 16);
    x.fillStyle = '#1f2c3d'; for (let i = 0; i < 3; i++) x.fillRect(18, 104 + i * 14, [180, 140, 200][i], 6);
    tex.needsUpdate = true;
  }
  // 앞(사람 쪽)이 +z
  function desk(p) {
    const g = new T.Group();
    g.add(box(1.4, 0.05, 0.7, M.wood, 0, 0.72, 0)); for (const [x, z] of [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]]) g.add(box(0.04, 0.72, 0.04, M.metal, x, 0, z));
    g.add(box(0.08, 0.18, 0.08, M.dark, 0, 0.77, -0.22), box(0.66, 0.4, 0.04, M.dark, 0, 0.95, -0.22), box(0.42, 0.015, 0.14, M.dark, 0, 0.77, 0.1), box(0.2, 0.01, 0.28, M.paper, 0.45, 0.77, 0.05));
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 152; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const scr = new T.Mesh(new T.PlaneGeometry(0.6, 0.34), new T.MeshBasicMaterial({ map: tex })); scr.position.set(0, 1.15, -0.197); g.add(scr);
    g.add(box(0.46, 0.06, 0.46, M.seat, 0, 0.44, 0.62), box(0.46, 0.5, 0.05, M.seat, 0, 0.5, 0.86), box(0.05, 0.44, 0.05, M.metal, 0, 0, 0.62));
    const body = new T.Mesh(new T.CapsuleGeometry(0.17, 0.32, 6, 16), ROLE[p.role] || ROLE.founder); body.position.set(0, 0.83, 0.66); body.castShadow = true;
    const head = new T.Mesh(new T.SphereGeometry(0.13, 24, 16), M.skin); head.position.set(0, 1.29, 0.64); head.castShadow = true;
    g.add(body, head); paint(cv, tex, p);
    return { g, cv, tex, p };
  }

  let W = 6, D = 5, yaw = Math.PI / 4, zoom = 1, big = false, units3 = [], devs = [], desks = [], sig = '', lab = null;
  const parts = new T.InstancedMesh(new T.SphereGeometry(0.05, 10, 8), new T.MeshBasicMaterial({ color: LED.run }), 40); parts.count = 0; scene.add(parts);
  const dummy = new T.Object3D(), flows = [];
  // 한 번만 재생하는 짧은 움직임. 움직임 줄이기면 끝 모습으로 바로 건너뜀
  const anims = new Set(), was = new Map();
  let ids = null, crew = 0;
  const back = k => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;
  function play(dur, fn) { if (calm()) return fn(1); anims.add({ t0: performance.now(), dur, fn }); fn(0); }
  const popIn = g => play(380, k => { g.scale.setScalar(Math.max(0.01, back(k))); renderer.shadowMap.needsUpdate = true; });
  function ring(it, k) {
    const r = Math.max(it.size[0], it.size[2]) * 0.62, m = new T.Mesh(new T.RingGeometry(r * 0.8, r, 40), new T.MeshBasicMaterial({ color: LED[k], transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; it.g.getWorldPosition(m.position); m.position.y += 0.02; world.add(m);
    play(900, e => { m.scale.setScalar(0.7 + e * 0.9); m.material.opacity = 0.9 * (1 - e); if (e >= 1) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } });
  }
  // 방을 다시 지을 때 이전 모양·재질을 GPU에서 내린다 (공용 재질은 남김)
  const drop = o => o.traverse(x => { x.geometry?.dispose(); for (const m of [].concat(x.material || [])) if (!keep.has(m)) { m.map?.dispose(); m.dispose(); } });
  function build(next) {
    drop(world); world.clear(); devs = []; desks = []; units3 = []; flows.length = 0;
    // 장비 목록은 이미 종류 순(engine tidyDevices). 작은 장비는 선반, 타워는 바닥, GPU 서버는 랙
    const mk = d => ({ d, ...device(d.type) }), units = [];
    const small = next.devices.filter(d => d.type === 'H00' || d.type === 'H01'), tower = next.devices.filter(d => d.type === 'H02' || d.type === 'H03'), srv = next.devices.filter(d => d.type === 'H04');
    for (let i = 0; i < small.length; i += 6) { const items = small.slice(i, i + 6).map(mk); units.push({ ...shelf(items), items }); }
    for (const d of tower) { const it = mk(d); units.push({ g: it.g, size: it.size, items: [it] }); }
    for (let i = 0; i < srv.length; i += 6) { const items = srv.slice(i, i + 6).map(mk); units.push({ ...rack(items), items }); }
    // 장비는 뒤 벽부터 줄지어, 책상은 왼쪽 벽을 따라. 장비가 늘면 방이 넓어진다
    const total = units.reduce((a, u) => a + u.size[0] + 0.35, 0), rowMax = Math.max(4.2, total / Math.ceil(total / 8 || 1));
    let x = 0, row = 0, widest = 0; const placed = [];
    for (const u of units) { if (x > 0 && x + u.size[0] > rowMax) { row++; x = 0; } placed.push({ u, x: x + u.size[0] / 2, row }); x += u.size[0] + 0.35; widest = Math.max(widest, x); }
    const staff = next.staff.slice(0, 6);
    W = Math.max(6, 2.4 + widest + 0.4); D = Math.max(4.6, (row + 1) * 1.6 + 1.8, staff.length * 1.75 + 1.0);
    const g = new T.Group(), H = 2.6, t = 0.14;
    g.add(box(W, 0.18, D, M.floor, 0, -0.18, 0), box(t, H, D + t, M.wall, -W / 2 - t / 2, 0, -t / 2), box(W, H, t, M.wall, 0, 0, -D / 2 - t / 2));
    g.add(box(0.02, 0.12, D, M.base, -W / 2 + 0.01, 0, 0), box(W, 0.12, 0.02, M.base, 0, 0, -D / 2 + 0.01));
    const win = new T.Mesh(new T.BoxGeometry(0.03, 0.9, 1.4), new T.MeshStandardMaterial({ color: col(shade(c.accent, 0.7)), emissive: col(c.accent), emissiveIntensity: 0.06 })); win.position.set(-W / 2 + 0.015, 1.55, D / 2 - 1.4); g.add(win);
    for (const [dy, dz] of [[0, 0.72], [0, -0.72], [0.47, 0], [-0.47, 0]]) g.add(box(0.05, dy ? 0.05 : 0.95, dz ? 0.05 : 1.45, M.dark, -W / 2 + 0.03, 1.55 + dy - (dy ? 0 : 0.47), D / 2 - 1.4 + dz));
    // 바닥 줄눈 1m 간격
    const line = new T.LineBasicMaterial({ color: col(c.wall), transparent: true, opacity: 0.22 }), seams = [];
    for (let i = 1; i < Math.floor(W); i++) seams.push(-W / 2 + i, 0.003, -D / 2, -W / 2 + i, 0.003, D / 2);
    for (let i = 1; i < Math.floor(D); i++) seams.push(-W / 2, 0.003, -D / 2 + i, W / 2, 0.003, -D / 2 + i);
    g.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(seams, 3)), line));
    if (staff.length) g.add(box(2.0, 0.012, staff.length * 1.75 + 0.2, M.rug, -W / 2 + 1.05, 0, -D / 2 + 0.25 + staff.length * 0.875));
    world.add(g);
    for (const p of placed) {
      p.u.g.position.set(-W / 2 + 2.4 + p.x, 0, -D / 2 + 0.2 + p.u.size[2] / 2 + p.row * 1.6); world.add(p.u.g); units3.push(p.u.g);
      if (p.u.items.length > 1 || p.u.g !== p.u.items[0].g) p.u.g.userData.unit = p.u.items;
      for (const it of p.u.items) {
        it.g.userData.info = it; devs.push(it);
        // 설치 중인 장비는 노란 테두리
        if (!it.d.ready) { const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...it.size)), new T.LineBasicMaterial({ color: LED.wait })); e.position.y = it.size[1] / 2; it.g.add(e); }
      }
    }
    staff.forEach((p, i) => { const dk = desk(p); dk.g.rotation.y = Math.PI / 2; dk.g.position.set(-W / 2 + 0.5, 0, -D / 2 + 1.1 + i * 1.75); world.add(dk.g); desks.push(dk); });
    world.updateMatrixWorld(true);
    // 고객 요청: 문에서 서비스 중인 장비로 날아가는 점. 수요 4건/분마다 하나, 최대 40개
    const door = new T.Vector3(W / 2 - 0.6, 0.35, D / 2 + 0.3), hosts = devs.filter(it => it.d.share > 0 && it.d.ready);
    const n = hosts.length ? Math.min(lite ? 20 : 40, Math.max(4, Math.ceil(next.demand / (lite ? 8 : 4)))) : 0;
    for (let i = 0; i < n; i++) { const h = hosts[i % hosts.length], to = new T.Vector3(0, h.size[1] + 0.12, h.size[2] / 2).applyMatrix4(h.g.matrixWorld); flows.push({ from: door, to, o: i / n, sp: 0.18 + (i % 5) * 0.03 }); }
    parts.count = n;
    // 새로 산 장비·새 직원 책상만 등장 움직임 (처음 그릴 때는 없음)
    if (ids) { for (const it of devs) if (!ids.has(it.d.id)) popIn(it.g); desks.slice(crew).forEach(dk => popIn(dk.g)); }
    ids = new Set(devs.map(it => it.d.id)); crew = desks.length;
    status(next);
    sun.position.set(-(W / 2 + 4), 11, D / 2 + 4); sun.target.position.set(0, 0, 0);
    const sc = sun.shadow.camera, e = Math.max(W, D) * 0.95; Object.assign(sc, { left: -e, right: e, top: e, bottom: -e, near: 0.5, far: 50 }); sc.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }
  // 불빛·모니터만 바꿈. 바뀐 것이 있으면 true
  function status(next) {
    let changed = false;
    for (const it of devs) {
      const d = next.devices.find(x => x.id === it.d.id) || it.d, k = LED_OF(d); it.d = d;
      if (it.k !== k) { it.k = k; it.L.emissive.copy(LED[k]); changed = true; }
      // 설치가 끝났거나 서비스가 새로 붙은 장비 (방을 다시 지어도 이전 상태를 기억)
      const p = was.get(d.id);
      if (p && ((p.k === 'wait' && k !== 'wait') || d.svcs > p.svcs)) { ring(it, d.svcs > p.svcs ? 'svc' : k); changed = true; }
      was.set(d.id, { k, svcs: d.svcs });
    }
    desks.forEach((dk, i) => { const p = next.staff[i]; if (p && (p.task !== dk.p.task || Math.abs(p.pct - dk.p.pct) > 0.02)) { dk.p = p; paint(dk.cv, dk.tex, p); changed = true; } });
    return changed;
  }
  const signature = l => l.devices.map(d => d.id + d.type + (d.ready ? 1 : 0)).join() + '|' + l.staff.map(p => p.role).join() + '|' + Math.ceil(l.demand / 4) + '|' + l.devices.filter(d => d.share > 0).map(d => d.id).join();

  // 카메라: 등각(높이 35°), 좌우로만 돌림. 방 크기와 화면 비율에 맞춰 전체가 들어오게
  let cw = 0, chh = 0;
  const aim = (o, y) => { const el = 0.615, dist = 40; o.position.set(Math.sin(y) * Math.cos(el) * dist, Math.sin(el) * dist + 0.8, Math.cos(y) * Math.cos(el) * dist); o.lookAt(0, 0.8, 0); o.updateMatrixWorld(); };
  // 기본 각도에서 바닥 네 귀퉁이와 벽 위 끝이 꼭 들어가는 크기. 돌려도 크기는 그대로 둔다
  const probe = new T.OrthographicCamera(), v3 = new T.Vector3();
  let fit = null, fitKey = '';
  function fitRoom(a) {
    aim(probe, Math.PI / 4); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [X, Y, Z] of [[-1, -0.18, -1], [1, -0.18, -1], [-1, -0.18, 1], [1, -0.18, 1], [-1, 2.6, -1], [1, 2.6, -1], [-1, 2.6, 1]]) {
      v3.set(X * W / 2, Y, Z * D / 2).applyMatrix4(probe.matrixWorldInverse);
      x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y);
    }
    let hw = (x1 - x0) / 2 + 0.3, hh = (y1 - y0) / 2 + 0.3;
    if (hw / hh < a) hw = hh * a; else hh = hw / a;
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hw, hh };
  }
  function frame() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false;
    if (w !== cw || h !== chh) { cw = w; chh = h; renderer.setSize(w, h, false); }
    const k = `${W},${D},${w / h}`; if (k !== fitKey) { fitKey = k; fit = fitRoom(w / h); }
    Object.assign(cam, { left: fit.cx - fit.hw / zoom, right: fit.cx + fit.hw / zoom, top: fit.cy + fit.hh / zoom, bottom: fit.cy - fit.hh / zoom }); cam.updateProjectionMatrix();
    aim(cam, yaw);
    return true;
  }
  // 그리기: 부를 때 한 번. 요청 흐름이 보이는 동안만 이어서 (30fps 상한)
  const still = matchMedia('(prefers-reduced-motion: reduce)'), t0 = performance.now();
  let raf = 0, last = -1e9, seen = true;
  const moving = () => (anims.size > 0 || (flows.length > 0 && !calm())) && seen && !document.hidden;
  const want = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function draw(now) {
    raf = 0;
    if (moving()) { raf = requestAnimationFrame(draw); if (now - last < (lite ? 48 : 32)) return; }
    last = now;
    if (!frame()) return;
    for (const a of anims) { const k = Math.min(1, (now - a.t0) / a.dur); a.fn(k); if (k >= 1) anims.delete(a); }
    const t = calm() ? 0 : (now - t0) / 1000;
    flows.forEach((f, i) => { const k = (t * f.sp + f.o) % 1; dummy.position.lerpVectors(f.from, f.to, k); dummy.position.y += Math.sin(Math.PI * k) * 0.9; dummy.updateMatrix(); parts.setMatrixAt(i, dummy.matrix); });
    parts.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  }
  const ro = new ResizeObserver(want); ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) want(); }); io.observe(canvas);
  document.addEventListener('visibilitychange', want); still.addEventListener('change', want);
  // 휴대폰이 GPU 문맥을 잃었다가 되찾으면 방을 다시 짓는다
  canvas.addEventListener('webglcontextrestored', () => { sig = ''; if (lab) api.update(lab); });

  // 조작: 가로로 끌어 돌리기(세로로 끌면 화면 스크롤), 두 손가락 확대, 크게 보기에서는 휠 확대, 누르면 장비 상태
  const pts = new Map(); let down = [0, 0], pinch = 0, tipT = 0;
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 놓은 포인터 */ } pts.set(e.pointerId, [e.clientX, e.clientY]); down = [e.clientX, e.clientY]; pinch = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return;
    tip.hidden = true;
    if (pts.size === 1) yaw = clamp(yaw - (e.clientX - p[0]) * 0.008, Math.PI / 4 - 0.75, Math.PI / 4 + 0.75);
    else { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = clamp(zoom * (d / pinch), 0.7, 2.4); pinch = d; down = [-1e4, -1e4]; }
    pts.set(e.pointerId, [e.clientX, e.clientY]); want();
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // 끌지 않고 누른 경우만 장비 상태
  canvas.addEventListener('click', e => { if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) pick(e); });
  canvas.addEventListener('wheel', e => { if (!big) return; e.preventDefault(); zoom = clamp(zoom * (e.deltaY < 0 ? 1.1 : 0.91), 0.7, 2.4); want(); }, { passive: false });
  const ray = new T.Raycaster();
  // 설치 중 테두리(선)가 멀리서도 잡히지 않게
  ray.params.Line.threshold = 0.02;
  function pick(e) {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    const hit = ray.intersectObjects(units3, true)[0]; let o = hit && hit.object; while (o && !o.userData.info && !o.userData.unit) o = o.parent;
    if (!o) { tip.hidden = true; return; }
    // 선반·랙을 누르면 안에 든 장비 모두
    const list = (o.userData.info ? [o.userData.info] : o.userData.unit).map(it => it.d);
    // vsf-ignore: 장비 이름과 상태 문구는 esc()를 거침
    tip.innerHTML = list.map(d => `<b>${esc(d.name)}</b><span>${esc(stateText(d))}</span>`).join('') + (list.length === 1 ? `<button class="btn sm" data-act="devopen" data-id="${esc(list[0].id)}">목록에서 보기</button>` : '');
    tip.hidden = false;
    tip.style.left = `${clamp(e.clientX - r.left, 80, r.width - 80)}px`; tip.style.top = `${Math.max(40, e.clientY - r.top - 12)}px`;
    clearTimeout(tipT); tipT = setTimeout(() => { tip.hidden = true; }, 5000);
  }

  const api = {
    update(next) {
      lab = next; canvas.setAttribute('aria-label', next.label);
      const k = signature(next);
      if (k !== sig) { sig = k; build(next); want(); } else if (status(next)) want();
    },
    big(on) { big = on; if (!on) { zoom = 1; yaw = Math.PI / 4; } tip.hidden = true; want(); },
    // 움직임 줄이기를 바꿨을 때 다시 그림
    wake: () => want(),
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); clearTimeout(tipT);
      document.removeEventListener('visibilitychange', want); still.removeEventListener('change', want);
      drop(scene); renderer.dispose(); try { renderer.forceContextLoss(); } catch { /* 확장 없음 */ } canvas.remove();
    },
  };
  return api;
}
