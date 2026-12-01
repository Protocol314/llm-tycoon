// 콘텐츠 정의 - 기본값은 기획 패키지 v1.1(09·10·26, 카탈로그 01·05·06·07). 새로 정한 값은 'mvp' 주석.
// 실행 중에는 바꾸지 않는다. 의뢰 인스턴스는 상태에 저장하고, 단계·판정 함수는 여기 틀(TEMPLATES)에서 찾는다.
export const CONTENT_VERSION = 'mvp-0.3';
export const EFF = 0.675;          // kernel .75 × io .90 - SU에만 적용 (09 §5, 26 §3)
export const OFFLINE_CAP = 86400;  // 24시간 (17 §10)
export const SELL_RATE = 0.5;      // mvp: 매각가 = 구매가 50%
export const BOARD_SIZE = 3;       // mvp: 첫 납품 뒤 항상 유지하는 제안 수
export const paceFor = tier => Math.min(1, 0.15 + 0.05 * tier);   // mvp: 납품 수에 따라 길어지는 속도 곡선

export const HW = {
  H00: { name: '싱글보드 컴퓨터', short: 'SBC', tile: 'SBC', icon: 'chip', price: 800, du: 1, su: 60, ram: 8, idle: 0.146, slope: 0.092 },
  H01: { name: '미니PC', short: '미니PC', tile: '미니PC', icon: 'box', price: 2000, du: 4, su: 240, ram: 32, idle: 0.4725, slope: 0.575 },
  // gpu.train: '학습 가속기 운용' 연구 뒤 신경망·CNN 학습(가속 가능 작업)의 DU/분. mvp-0.3 가안: GPU 1장 40, 같은 노드 2장은 09 §5의 0.85 효율로 68
  H02: { name: 'GPU PC', short: 'GPU PC', tile: 'GPU', icon: 'gpu', price: 10000, du: 8, su: 400, ram: 64, idle: 2.15, slope: 4.025, gpu: { n: 1, vram: 24, train: 40 } },
  H03: { name: '워크스테이션', short: '워크스테이션', tile: 'WS', icon: 'gpu', price: 60000, du: 16, su: 1200, ram: 128, idle: 5.07, slope: 10.58, gpu: { n: 2, vram: 48, train: 68 } },
};
export const ROLES = {
  founder: { name: '창업자', salary: 0, areas: null, factor: 1 },
  data: { name: '데이터 엔지니어', salary: 3, areas: ['data'], factor: 0.85, desc: '자료 준비를 동시에 하나 더, 자료 준비 시간 ×0.85' },
  ml: { name: 'ML 엔지니어', salary: 6, areas: ['model'], factor: 0.85, desc: '모델 준비를 동시에 하나 더, 모델 준비 시간 ×0.85' },
};
export const AREA = { data: '자료', model: '모델', ops: '운영' };
export const PREP = { brief: 2, routine: 5 };
export const hasGpu = s => s.devices.some(d => d.ready && HW[d.type].gpu);

// 연구 노드 - 화면 순서는 28 §4.1: 해결할 문제 → 바꿀 수 있는 것 → 대가 → 완료 증거 → 기술 이름
export const NODES = {
  'R-D01': { name: '자료 살펴보기', pre: [], prep: 'brief', problem: '무엇이 입력이고 무엇을 맞혀야 하는지 아직 모릅니다.', unlock: '입력·정답·단위 표시', cost: '자료 내용과 수집 비용 비교', evidence: '데이터 카드와 오류 후보 기록' },
  'R-D02': { name: '데이터 분할', pre: ['R-D01'], prep: 'brief', problem: '같은 자료로 학습하고 채점하면 점수를 믿을 수 없습니다.', unlock: '훈련·검증·시험 분리', cost: '자료를 남겨 둘 비용과 평가 신뢰', evidence: '분할 정책과 그룹 ID 저장' },
  'R-E01': { name: '단순 기준선', pre: ['R-D02'], prep: 'brief', problem: '새 모델이 정말 나아졌는지 비교할 출발점이 없습니다.', unlock: '훈련 자료 평균·다수 클래스 기준선', cost: '빠른 기준선과 복잡한 후보의 비교', evidence: '분리된 자료의 기준선 평가 보고서' },
  'R-A01': { name: '회귀 모델', pre: ['R-E01', 'R-D02'], prep: 'brief', problem: '평균만으로는 요일·추세에 따른 차이를 맞히지 못합니다.', unlock: '선형 예측 프로젝트', cost: '설명 가능한 단순 구조와 표현력', evidence: '기준선과 별도 자료의 오차 비교' },
  'R-E02': { name: '검증 모니터링', pre: ['R-A01'], prep: 'brief', problem: '훈련 오차만 보면 새 기간에서 얼마나 틀릴지 알 수 없습니다.', unlock: '훈련·검증 곡선 비교', cost: '추가 평가 비용과 조기 종료', evidence: '동일 단계의 두 곡선 확보' },
  'R-O01': { name: '모델 서비스', pre: ['R-A01', 'R-E02'], prep: 'brief', problem: '좋은 모델도 고객 요청을 처리하지 않으면 수익이 없습니다.', unlock: '계약용 추론 배포', cost: '매출과 자원 점유', evidence: '배포 적합성과 고객 기준' },
  'R-D03': { name: '결측·단위 정리', pre: ['R-D02'], prep: 'routine', problem: '빠진 값과 단위가 다른 값이 섞여 있습니다.', unlock: '정제 파이프라인', cost: '삭제·보정·유지의 차이', evidence: '원본과 정제 버전 비교' },
  'R-T01': { name: '손실과 최적화', pre: ['R-A01'], prep: 'brief', problem: '학습이 어떤 기준으로 나아지는지 조절할 수 없습니다.', unlock: '학습률·반복 설정', cost: '빠른 변화와 안정적 개선', evidence: '손실 변화가 기록된 작은 실험' },
  'R-A02': { name: '확률 분류', pre: ['R-A01', 'R-T01'], prep: 'routine', problem: '예/아니오 판단에서 놓침과 오탐의 비용이 다릅니다.', unlock: '로지스틱 분류 프로젝트', cost: '판정 기준별 놓침·오탐', evidence: '분류 확률과 판정 기준 기록' },
  'R-E03': { name: '오류 유형 분석', pre: ['R-A02'], prep: 'routine', problem: '전체 정확도가 높아도 드문 경우를 놓칠 수 있습니다.', unlock: '혼동행렬·유형별 결과', cost: '평균 점수와 드문 상황', evidence: '클래스별 오류 보고서' },
  'R-D04': { name: '특징 설계', pre: ['R-A01', 'R-D03'], prep: 'routine', problem: '정해진 입력만으로는 새 지역·새 상황의 차이를 담지 못합니다.', unlock: '변수 구성 변경', cost: '간단한 구조 유지와 특징 비용', evidence: '서비스 시점에 사용 가능한 특징 확인' },
  'R-A03': { name: '트리·부스팅', pre: ['R-D04', 'R-E03'], prep: 'routine', problem: '표 자료의 꺾이는 경계를 직선으로는 나누기 어렵습니다.', unlock: '표 데이터 전문 모델', cost: '신경망 투자와 대체 경로', evidence: '같은 데이터의 기준선 비교' },
  'R-T03': { name: '역전파 기초', pre: ['R-T01'], prep: 'routine', problem: '여러 층을 가진 모델을 어떻게 고쳐 나갈지 모릅니다.', unlock: '작은 신경망 학습', cost: '표현력과 학습 비용', evidence: '작은 비선형 문제의 경사 업데이트' },
  'R-A04': { name: '다층 신경망', pre: ['R-T03', 'R-E02'], prep: 'routine', problem: '센서 사이처럼 얽힌 관계를 담을 모델이 없습니다.', unlock: 'MLP 크기·깊이 설정', cost: '표현력·과적합·메모리', evidence: '훈련·검증 결과와 구조 기록' },
  'R-T06': { name: '정칙화·조기 종료', pre: ['R-A04', 'R-E02'], prep: 'routine', problem: '오래 학습할수록 새 자료에서 오히려 나빠질 수 있습니다.', unlock: '일반화 개선 도구(체크포인트 선택)', cost: '훈련 점수와 새 자료 성능', evidence: '과적합 후보의 개선 비교' },
  'R-H01': { name: '학습 가속기 운용', pre: ['R-A04'], prep: 'routine', problem: 'GPU를 사도 어떤 작업을 어떻게 올릴지 모르면 빨라지지 않습니다.', unlock: 'GPU 작업 배치(신경망·CNN 학습 가속)', cost: '장비·전력과 가속 가능 작업', evidence: '예비 실행과 장치별 메모리 통과' },
  'R-V01': { name: 'CNN·시각 입력', pre: ['R-A04', 'R-D03'], prep: 'routine', problem: '사진처럼 픽셀이 이어진 입력을 다룰 구조가 없습니다.', unlock: '이미지 분류 모델', cost: '자료 다양성과 해상도', evidence: '이미지 그룹 분할과 분류 평가' },
};

export const PRESET = { B: '요일·영업일 회귀', C: '최근 추세 회귀' };
export const TH = { strict: '엄격한 기준', low: '낮춘 기준', sup: '기본 기준' };
export const conf = (tp, fp) => ({ tp, fp, fn: 100 - tp, tn: 900 - fp, recall: tp / 100, precision: tp / (tp + fp) });
export const descConf = r => `recall ${r.recall.toFixed(2)} · precision ${r.precision.toFixed(3)} · 놓침 ${r.fn} · 오탐 ${r.fp}`;
export function addData(s, id, desc) { if (!s.data.some(d => d.id === id)) s.data.push({ id, desc, t: s.t }); }
export function model(s, id) { return s.models.find(m => m.id === id); }
function addModel(s, m) { if (!model(s, m.id)) s.models.push({ ...m, t: s.t }); }
const pass = (ok, text) => ({ pass: ok, text });
const V = c => TEMPLATES[c.tpl].variants[c.v];
const rows = (sales, avg, open = [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1]) => ['월', '화', '수', '목', '금', '토', '일', '월', '화', '수', '목', '금']
  .map((dow, i) => [`d${String(i + 1).padStart(2, '0')}`, dow, open[i], avg[i], i < 10 ? sales[i] : null, i < 8 ? '훈련' : i < 10 ? '검증' : '납품 시험']);

export const TEMPLATES = {
  // ── 수요 예측 (CT01 계열, PF01) ──
  reg: {
    kind: '수요 예측', icon: 'chart', base: 600, demand: 5, price: 0.10, supr: 1, mem: 0.6, term: 1440, deadline: 120, reqDeadline: 30, retryFrom: 'R6',
    clients: [
      { name: '동네 매장', icon: 'store', v: 'weekly', ask: '내일 몇 개를 준비할까요? 너무 많으면 남고, 너무 적으면 놓칩니다.' },
      { name: '새로 연 카페', icon: 'cup', v: 'trend', ask: '문 연 지 한 달, 손님이 매주 늘고 있어요. 내일 원두를 얼마나 볶아 둘까요?' },
      { name: '관광지 기념품점', icon: 'gift', v: 'tourist', ask: '주말마다 관광버스가 들어옵니다. 내일 진열할 재고를 정해 주세요.' },
      { name: '동네 꽃집', icon: 'flower', v: 'weekly', ask: '꽃은 하루만 지나도 시듭니다. 내일 들여올 양을 알려 주세요.' },
      { name: '분식집', icon: 'bowl', v: 'trend', ask: '근처에 학원이 새로 생겨 손님이 늘고 있어요. 내일 재료를 얼마나 준비할까요?' },
    ],
    variants: {
      weekly: { pf: { base: [16.5, 17.5, 18], B: [9.0, 10.5, 11], C: [6.0, 11.3, 12] }, note: '요일마다 비슷하게 반복됩니다. 일요일은 휴무.',
        rows: rows([96, 102, 99, 108, 117, 134, 0, 101, 105, 109], [91, 94, 97, 99, 103, 108, 120, 120, 117, 113, 105, 106]) },
      trend: { pf: { base: [18.0, 21.5, 24], B: [8.5, 12.8, 14.1], C: [7.2, 10.9, 11.6] }, note: '매주 꾸준히 늘어나는 흐름이 있습니다. 일요일은 휴무.',
        rows: rows([70, 74, 77, 82, 88, 95, 0, 92, 97, 101], [66, 69, 72, 74, 78, 82, 88, 88, 92, 95, 97, 100]) },
      tourist: { pf: { base: [24.0, 26.0, 27], B: [9.5, 11.0, 11.8], C: [7.0, 13.5, 14.4] }, note: '평일은 조용하고 주말에 크게 뜁니다. 매일 영업.',
        rows: rows([58, 55, 60, 62, 88, 152, 141, 57, 54, 61], [90, 84, 66, 58, 59, 70, 101, 127, 117, 84, 57, 58], Array(12).fill(1)) },
    },
    quality: c => `새 기간 MAE ≤ 13, 평균 기준선(MAE ${V(c).pf.base[2]})보다 개선`,
    steps: [
      { id: 'R1', name: '자료 살펴보기', prep: 'brief', area: 'data', node: 'R-D01', icon: 'data', terms: ['G07'],
        result: () => '입력(요일·영업 예정·이전 3영업일 평균)과 정답(당일 판매량)을 구분했습니다. “당일 총매출”은 예측 시점에 알 수 없는 정보로 표시했습니다.' },
      { id: 'R2', name: '자료 나누기', prep: 'brief', area: 'data', node: 'R-D02', icon: 'data', terms: ['G28', 'G29', 'G30'],
        choice: { q: '훈련·검증·납품 시험 구간을 어떻게 나눌까요?', groups: [{ key: 'split', options: [
          { id: 'time', label: '시간 순서로 분할', desc: '과거 → 훈련, 최근 → 검증, 가장 최근 → 납품 시험(봉인).' },
          { id: 'random', label: '날짜를 섞어 무작위 분할', desc: '구간마다 요일이 고르게 섞입니다.',
            blocked: '고객은 “다음 날”을 예측합니다. 날짜를 섞으면 미래 날짜가 훈련에 들어가 검증 점수가 실제보다 좋아 보입니다.' },
        ] }], hint: '고객이 실제로 모델을 쓰는 순간에는 어떤 날짜의 자료만 가지고 있을까요?' },
        result: (c, s) => { addData(s, `${c.id}·판매표@1/time-split`, `${c.client} 판매표 · 시간 분할: 훈련 d01~d08 · 검증 d09~d10 · 납품 시험 봉인`); return '분할을 고정했습니다. 납품 시험 정답은 승인 전까지 열지 않습니다.'; } },
      { id: 'R3', name: '기준선 연구', prep: 'brief', area: 'model', research: 'R-E01', icon: 'flask', terms: ['G08'] },
      { id: 'R4', name: '평균 기준선 평가', du: 0.5, node: 'R-E01', icon: 'eval',
        result: (c, s) => { const p = V(c).pf.base; addModel(s, { id: `${c.id}-baseline`, c: c.id, name: '평균 기준선', kind: 'reg', base: true, m: { train: p[0], val: p[1], test: p[2] } }); return `검증 MAE ${p[1]} - 하루 평균 ${p[1]}개를 틀립니다.`; } },
      { id: 'R5', name: '회귀 연구', prep: 'brief', area: 'model', research: 'R-A01', icon: 'flask' },
      { id: 'R6', name: '회귀 후보 학습', du: c => 2 * c.ch.preset.length, icon: 'model', terms: ['G05', 'MAE'],
        choice: { q: '어떤 입력으로 회귀 후보를 만들까요? 둘 다 고르면 학습 작업이 두 배입니다.', multi: true, groups: [{ key: 'preset', options: [
          { id: 'B', label: '요일·영업일', desc: '예측 시점에 확실히 아는 달력 정보만 사용합니다.' },
          { id: 'C', label: '최근 3영업일 추세', desc: '최근 판매 흐름을 반영합니다. 과거 관측값만 사용합니다.' },
          { id: 'X', label: '당일 총매출 포함', desc: '판매량과 거의 같은 정보라 오차가 크게 줄어 보입니다.',
            blocked: '예측하는 전날 밤에는 당일 총매출을 알 수 없습니다. 서비스에서 쓸 수 없는 정보(누출)라 학습 전에 제외됩니다.' },
        ] }], hint: '자료 그림의 흐름을 보세요. 요일마다 반복되나요, 꾸준히 늘어나나요? 두 후보를 다 만들면 비교 근거가 생깁니다.' },
        result: (c, s) => { for (const p of c.ch.preset) addModel(s, { id: `${c.id}-${p}@${c.attempt}`, c: c.id, name: PRESET[p], kind: 'reg', m: { train: V(c).pf[p][0] } }); return '학습을 마치고 기본 체크포인트를 저장했습니다. 아직 보지 않은 자료에서 확인이 필요합니다.'; } },
      { id: 'R7', name: '검증 평가', du: c => 0.5 * c.ch.preset.length, node: 'R-A01', icon: 'eval',
        result: (c, s) => { for (const p of c.ch.preset) model(s, `${c.id}-${p}@${c.attempt}`).m.val = V(c).pf[p][1]; return c.ch.preset.map(p => `${PRESET[p]} 검증 MAE ${V(c).pf[p][1]}`).join(' · '); } },
      { id: 'R8', name: '훈련·검증 기록 비교', prep: 'brief', area: 'model', research: 'R-E02', node: 'R-E02', icon: 'flask', terms: ['G23', 'G25'],
        result: () => '같은 검증 구간에서 기준선과 후보를 나란히 놓았습니다. 기존 보고서를 연결했으므로 다시 학습하지 않았습니다.' },
      { id: 'R9', name: '출시 준비 연구', prep: 'brief', area: 'ops', research: 'R-O01', icon: 'flask' },
      { id: 'R10', name: '출시 후보 고정', icon: 'model',
        choice: { q: '납품 시험에 낼 후보를 고르세요. 시험 결과는 제출 뒤에 공개됩니다.', groups: [{ key: 'release', options: c => c.ch.preset.map(p => ({ id: p, label: PRESET[p], desc: `훈련 MAE ${V(c).pf[p][0]} · 검증 MAE ${V(c).pf[p][1]}` })) }],
          hint: '훈련 오차와 검증 오차의 차이가 크면 새 기간에서 더 흔들릴 수 있습니다.' } },
      { id: 'R11', name: '독립 납품 시험', du: 0.5, icon: 'eval', terms: ['G30'],
        gate: c => { const v = V(c).pf[c.ch.release][2], b = V(c).pf.base[2]; return pass(v <= 13 && v < b, `납품 시험 MAE ${v}: ${v <= 13 && v < b ? '통과' : '미달'} (기준 ≤ 13, 기준선 ${b})`); },
        result: (c, s) => { model(s, `${c.id}-${c.ch.release}@${c.attempt}`).m.test = V(c).pf[c.ch.release][2]; } },
      { id: 'R12', name: '배포 적합성 검사', du: 0.5, node: 'R-O01', icon: 'server', result: c => `서비스 메모리 ${c.mem}GB, 요청당 ${c.supr}SU로 실행 가능합니다.` },
      { id: 'R13', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true,
        hint: '예약을 늘리면 대기 요청이 줄지만, 다음 연구가 쓸 장비 시간이 줄어듭니다.' } },
    ],
  },

  // ── 분류 (CT02 계열, PF02) - [검증 TP, FP, 독립 TP, FP], 양성 100 · 음성 900 ──
  cls: {
    kind: '분류', icon: 'filter', base: 900, demand: 7, price: 0.20, supr: 2, mem: 0.9, term: 1440, deadline: 240, reqDeadline: 30, retryFrom: 'C4',
    clients: [
      { name: '온라인 의류몰', icon: 'cart', v: 'rare', ask: '반품될 주문을 미리 알려 주세요. 놓치면 손해가 크고, 너무 자주 경고하면 일이 늘어납니다.' },
      { name: '중고 거래 앱', icon: 'phone', v: 'balanced', ask: '취소될 것 같은 거래를 표시해 주세요. 취소는 생각보다 흔한 편입니다.' },
      { name: '보험 청구 심사팀', icon: 'shield', v: 'costly', ask: '추가 심사가 필요한 청구를 골라 주세요. 멀쩡한 청구를 잡으면 고객 불만이 큽니다.' },
      { name: '택배 회사', icon: 'truck', v: 'rare', ask: '파손될 위험이 큰 소포를 미리 골라 주세요. 파손은 드물지만 비쌉니다.' },
    ],
    variants: {
      rare: { pf: { strict: [63, 18, 60, 20], low: [88, 70, 85, 75], sup: [82, 45, 80, 50] }, crit: { recall: 0.75, precision: 0.55 }, note: '찾아야 할 사례가 드물고 유형이 다양합니다.' },
      balanced: { pf: { strict: [80, 30, 78, 32], low: [92, 90, 90, 95], sup: [84, 40, 82, 42] }, crit: { recall: 0.75, precision: 0.55 }, note: '찾아야 할 사례가 충분히 들어 있습니다.' },
      costly: { pf: { strict: [66, 22, 64, 24], low: [90, 80, 88, 86], sup: [83, 40, 81, 44] }, crit: { recall: 0.60, precision: 0.70 }, note: '잘못 잡는 비용이 커서 정밀도 기준이 높습니다.' },
    },
    quality: c => `독립 시험 recall ≥ ${V(c).crit.recall}, precision ≥ ${V(c).crit.precision}`,
    steps: [
      { id: 'C1', name: '손실과 최적화 연구', prep: 'brief', area: 'model', research: 'R-T01', node: 'R-T01', icon: 'flask', terms: ['G13'] },
      { id: 'C2', name: '확률 분류 연구', prep: 'routine', area: 'model', research: 'R-A02', node: 'R-A02', icon: 'flask', terms: ['G06'] },
      { id: 'C3', name: '오류 유형 분석 연구', prep: 'routine', area: 'model', research: 'R-E03', node: 'R-E03', icon: 'flask' },
      { id: 'C4', name: '고객 자료 준비', prep: 'routine', area: 'data', icon: 'data', terms: ['recall', 'precision'],
        choice: { q: c => `주문 1,000건 중 찾아야 할 사례는 100건입니다. ${V(c).note} 학습 자료를 어떻게 준비할까요?`, groups: [{ key: 'data', options: [
          { id: 'asis', label: '받은 자료 그대로', desc: '학습 8DU. 판정 기준은 학습 뒤에 고릅니다.' },
          { id: 'sup', label: '대표 사례 보완', desc: '유형별 대표 사례를 더 모읍니다. 학습 8DU + 보완 4DU. 판정 기준은 하나로 고정됩니다.' },
        ] }], hint: '찾을 사례가 드물면 기준만 바꿔서는 놓침과 오탐을 함께 줄이기 어렵습니다. 충분하면 보완 비용이 아까울 수 있습니다.' } },
      { id: 'C5', name: '분류 모델 학습', du: c => (c.ch.data === 'sup' ? 12 : 8), icon: 'model',
        result: (c, s) => { addModel(s, { id: `${c.id}-${c.ch.data}@${c.attempt}`, c: c.id, name: c.ch.data === 'sup' ? '분류(보완 자료)' : '분류(원 자료)', kind: 'cls', m: {} }); return '학습을 마치고 체크포인트를 저장했습니다.'; } },
      { id: 'C6', name: '검증 평가', du: 2, icon: 'eval',
        result: (c, s) => { const m = model(s, `${c.id}-${c.ch.data}@${c.attempt}`); for (const k of thresholds(c)) m.m['val_' + k] = conf(V(c).pf[k][0], V(c).pf[k][1]); return '검증 자료 1,000건의 혼동행렬을 만들었습니다.'; } },
      { id: 'C7', name: '판정 기준 선택', icon: 'filter',
        choice: { q: '어떤 판정 기준으로 독립 시험에 낼까요?', groups: [{ key: 'th', options: c => thresholds(c).map(k => ({ id: k, label: TH[k], desc: descConf(conf(V(c).pf[k][0], V(c).pf[k][1])) })) }],
          hint: '검증 점수가 기준에 아주 가까우면 처음 보는 시험 자료에서 기준 아래로 내려갈 수 있습니다.' } },
      { id: 'C8', name: '독립 시험', du: 1, icon: 'eval',
        gate: c => { const r = conf(V(c).pf[c.ch.th][2], V(c).pf[c.ch.th][3]), k = V(c).crit, miss = [r.recall < k.recall && 'recall', r.precision < k.precision && 'precision'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'} · ${descConf(r)} · 기준 recall ≥ ${k.recall}, precision ≥ ${k.precision}`); },
        result: (c, s) => { model(s, `${c.id}-${c.ch.data}@${c.attempt}`).m['test_' + c.ch.th] = conf(V(c).pf[c.ch.th][2], V(c).pf[c.ch.th][3]); } },
      { id: 'C9', name: '배포 검사', du: 1, icon: 'server', result: c => `서비스 메모리 ${c.mem}GB, 요청당 ${c.supr}SU로 실행 가능합니다.` },
      { id: 'C10', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true,
        hint: '요청당 2SU라 예측 서비스보다 장비 시간을 많이 씁니다. 여러 서비스를 한 장비에 모으면 연구가 느려집니다.' } },
    ],
  },

  // ── 자료 정리 (CT03 계열, 일회 납품) ──
  clean: {
    kind: '자료 정리', icon: 'wrench', base: 700, demand: 0, term: 0, deadline: 120, retryFrom: 'D2',
    clients: [
      { name: '건물 관리 업체', icon: 'building', v: 'unit', ask: '센서마다 단위와 빈 값이 제각각입니다. 믿고 쓸 수 있는 자료로 정리해 주세요.' },
      { name: '공장 설비팀', icon: 'factory', v: 'dup', ask: '같은 측정이 여러 번 기록돼 있어요. 중복을 정리해 주되 실제 측정은 지우지 마세요.' },
      { name: '물류 창고', icon: 'truck', v: 'missing', ask: '온도 기록이 군데군데 비어 있습니다. 쓸 수 있는 자료로 만들어 주세요.' },
    ],
    variants: {
      unit: { crit: '지정 단위·결측 규칙 검증 100%, 그룹 누출 0건', q: '센서 S-07·S-12의 값이 다른 기기보다 약 1,000배 큽니다(Wh로 기록). 빈 값도 8% 있습니다. 어떻게 정리할까요?',
        groups: [
          { key: 'unit', label: '단위', options: [{ id: 'convert', label: 'kWh로 변환', desc: '출처 확인 후 변환. 보존 행 100%.' }, { id: 'drop', label: '두 센서 제외', desc: '확실하지 않은 값을 버립니다. 보존 행 88%.' }] },
          { key: 'missing', label: '빈 값', options: [{ id: 'impute', label: '앞뒤 값으로 보정', desc: '자료를 유지하지만 보정값은 실제 측정이 아닙니다. 표시를 남깁니다.' }, { id: 'remove', label: '빈 행 삭제', desc: '측정값만 남습니다. 보존 행 92%.' }] },
        ],
        kept: ch => (ch.unit === 'drop' ? 0.88 : 1) * (ch.missing === 'remove' ? 0.92 : 1), ok: () => [true, '단위·결측 규칙 100%, 그룹 누출 0건, 통과'] },
      dup: { crit: '중복 0건, 정상 측정 보존 ≥ 95%, 그룹 누출 0건', q: '같은 측정이 2~3번씩 기록된 행이 15% 있습니다. 1분 안에 실제로 값이 바뀐 연속 측정도 있습니다. 중복을 어떻게 지울까요?',
        groups: [{ key: 'dedup', label: '중복 기준', options: [{ id: 'exact', label: '시각·값이 완전히 같은 행만 삭제', desc: '확실한 중복만 지웁니다.' }, { id: 'near', label: '1분 안의 비슷한 값까지 삭제', desc: '더 깔끔해 보입니다.' }] }],
        kept: ch => (ch.dedup === 'near' ? 0.88 : 0.97), ok: ch => (ch.dedup === 'near' ? [false, '감사 결과 실제 연속 측정까지 지워져 정상 측정 보존 88%, 기준 ≥ 95% 미달'] : [true, '중복 0건, 정상 측정 보존 97%, 통과']) },
      missing: { crit: '보존 ≥ 85%, 보정값 표시 100%, 그룹 누출 0건', q: '온도 기록의 23%가 비어 있습니다. 비어 있는 구간은 대부분 몇 분 이내입니다. 어떻게 처리할까요?',
        groups: [{ key: 'missing', label: '빈 값', options: [{ id: 'impute', label: '앞뒤 값으로 보정하고 표시', desc: '보정값임을 표시해 둡니다.' }, { id: 'remove', label: '빈 행 삭제', desc: '측정값만 남습니다.' }] }],
        kept: ch => (ch.missing === 'remove' ? 0.77 : 1), ok: ch => (ch.missing === 'remove' ? [false, '보존 77%, 고객 기준 ≥ 85% 미달'] : [true, '보존 100%, 보정값 표시 100%, 통과']) },
    },
    quality: c => V(c).crit,
    steps: [
      { id: 'D1', name: '결측·단위 정리 연구', prep: 'routine', area: 'data', research: 'R-D03', node: 'R-D03', icon: 'flask' },
      { id: 'D2', name: '고객 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['G27'],
        choice: { q: c => V(c).q, groups: c => [...V(c).groups, { key: 'split', label: '분할', options: [
          { id: 'group', label: '기기·기간 그룹 분할', desc: '같은 기기의 같은 기간이 시험과 훈련에 함께 들어가지 않습니다.' },
          { id: 'random', label: '행 단위 무작위', desc: '구간 크기가 고르게 나옵니다.', blocked: '같은 기기의 이웃한 시각이 훈련과 감사 자료에 동시에 들어갑니다(그룹 누출). “누출 0건”을 만족할 수 없습니다.' }] }],
          hint: '정답이 하나는 아닙니다. 고객 기준(남겨야 할 비율)과 값의 신뢰도를 비교해 고르세요. 원본은 그대로 보존됩니다.' } },
      { id: 'D3', name: '정제 실행', du: 8, icon: 'wrench',
        result: (c, s) => { const k = Math.round(V(c).kept(c.ch) * 100); addData(s, `${c.id}·기록@${c.attempt + 1}`, `${c.client} 기록 정제본 · 보존 행 ${k}% · 원본 @1 보존`); return `새 버전 @${c.attempt + 1}을 만들었습니다. 보존 행 ${k}%.`; } },
      { id: 'D4', name: '정제 감사', du: 2, icon: 'eval', result: () => '정한 규칙이 모든 행에 적용됐는지 확인했습니다. 그룹 겹침 0건.' },
      { id: 'D5', name: '독립 검사', du: 2, icon: 'eval', gate: c => { const [ok, text] = V(c).ok(c.ch); return pass(ok, `고객 검사: ${text}`); } },
      { id: 'D6', name: '납품 승인', deliver: true, icon: 'server', choice: { q: '정제 자료를 납품합니다. 이 의뢰는 반복 서비스가 없습니다.', groups: [{ key: 'ok', options: [{ id: 'yes', label: '납품', desc: '일회금을 받고 의뢰를 마칩니다.' }] }] } },
    ],
  },

  // ── v0.3 지역 확장 예측 (CT04 계열, CH01~02). 수치는 PF01 형식의 mvp-0.3 가안 ──
  region: {
    kind: '지역 확장 예측', icon: 'chart', base: 1100, demand: 10, price: 0.30, supr: 2, mem: 1.2, term: 1440, deadline: 360, reqDeadline: 30, retryFrom: 'G2',
    unlock: s => !!s.nodes['R-D03'],
    metrics: [{ k: 'new', label: '새 지역 MAE', low: true, limit: 13, d: 1 }, { k: 'old', label: '기존 지역 MAE', low: true, limit: 13.5, d: 1 }],
    clients: [
      { name: '편의점 체인', icon: 'store', v: 'sparse', ask: '다른 동네에 새 점포를 열었습니다. 새 점포도 기존 점포도 예측이 맞아야 합니다.' },
      { name: '해변 리조트 매점', icon: 'gift', v: 'distinct', ask: '도심 매장 모델을 휴양지 지점에도 쓰고 싶습니다. 손님 흐름은 전혀 다릅니다.' },
      { name: '대학가 카페 2호점', icon: 'cup', v: 'sparse', ask: '2호점을 열었는데 자료가 아직 3주치뿐입니다. 두 지점 모두 맞혀 주세요.' },
      { name: '스키장 렌털숍', icon: 'building', v: 'distinct', ask: '스키장 지점은 시내 지점과 주말·날씨 흐름이 완전히 다릅니다.' },
    ],
    variants: {
      sparse: { note: '새 지역 자료가 아직 적습니다(3주치). 흐름은 기존 지역과 비슷합니다.', pf: { keep: { new: [17.2, 17.9], old: [10.6, 11.0] }, common: { new: [11.9, 12.4], old: [11.6, 12.1] }, separate: { new: [13.9, 14.8], old: [10.6, 11.0] } } },
      distinct: { note: '새 지역은 요일·날씨에 따른 흐름이 기존 지역과 크게 다릅니다. 자료는 충분합니다.', pf: { keep: { new: [19.5, 20.3], old: [10.6, 11.0] }, common: { new: [13.1, 13.6], old: [12.0, 12.6] }, separate: { new: [11.7, 12.2], old: [10.6, 11.0] } } },
    },
    quality: () => '새 지역 MAE ≤ 13, 기존 지역 MAE ≤ 13.5 (독립 시험)',
    steps: [
      { id: 'G1', name: '특징 설계 연구', prep: 'routine', area: 'data', research: 'R-D04', node: 'R-D04', icon: 'flask', terms: ['G07'] },
      { id: 'G2', name: '새 지역 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['G26'],
        choice: { q: c => `기존 지역 모델이 새 지역에서 얼마나 틀릴지 모릅니다. ${V(c).note} 어떻게 대응할까요?`, groups: [{ key: 'way', options: [
          { id: 'keep', label: '기존 모델 그대로', desc: '추가 학습 없이 검증·시험만 합니다. 가장 쌉니다.' },
          { id: 'common', label: '공통 모델 + 지역 특징', desc: '두 지역 자료를 합치고 지역 특징을 넣어 한 모델로 학습합니다. 정제 12DU + 학습 16DU.' },
          { id: 'separate', label: '지역별 모델 따로', desc: '새 지역 전용 모델을 하나 더 만듭니다. 정제 12DU + 학습 16DU × 2.' },
        ] }], hint: '새 지역 자료가 적으면 따로 만든 모델은 배울 자료가 부족합니다. 흐름이 아주 다르면 한 모델로 두 지역을 함께 맞히기 어렵습니다.' } },
      { id: 'G3', name: '지역 자료 정제', du: 12, icon: 'wrench', when: c => c.ch.way !== 'keep',
        result: (c, s) => { addData(s, `${c.id}·지역표@2`, `${c.client} 두 지역 판매표 · 지역 특징 추가 · 원본 @1 보존`); return '두 지역 자료를 같은 기준으로 맞췄습니다.'; } },
      { id: 'G4', name: '모델 학습', du: c => (c.ch.way === 'separate' ? 32 : 16), icon: 'model', when: c => c.ch.way !== 'keep', result: () => '학습을 마치고 체크포인트를 저장했습니다.' },
      { id: 'G5', name: '두 지역 검증', du: 4, icon: 'eval',
        result: (c, s) => { const p = V(c).pf[c.ch.way]; addModel(s, { id: `${c.id}-${c.ch.way}@${c.attempt}`, c: c.id, name: WAY[c.ch.way], kind: 'metric', m: { val: { new: p.new[0], old: p.old[0] } } }); return `검증: 새 지역 MAE ${p.new[0]} · 기존 지역 MAE ${p.old[0]}`; } },
      { id: 'G6', name: '독립 시험', du: 4, icon: 'eval', terms: ['G30'],
        result: (c, s) => { const p = V(c).pf[c.ch.way]; model(s, `${c.id}-${c.ch.way}@${c.attempt}`).m.test = { new: p.new[1], old: p.old[1] }; },
        gate: c => { const p = V(c).pf[c.ch.way], miss = [p.new[1] > 13 && '새 지역', p.old[1] > 13.5 && '기존 지역'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: 새 지역 MAE ${p.new[1]} · 기존 지역 MAE ${p.old[1]} (기준 ≤ 13, ≤ 13.5)`); } },
      { id: 'G7', name: '배포 적합성 검사', du: 4, icon: 'server', result: c => `서비스 메모리 ${c.mem}GB, 요청당 ${c.supr}SU로 실행 가능합니다.` },
      { id: 'G8', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true } },
    ],
  },

  // ── v0.3 이상 감지 (CT05 계열, CH02): 선형·트리·작은 신경망, 신경망은 체크포인트 선택 (PF02·PF03 형식 가안) ──
  // pf: [검증 [TP, FP], 독립 [TP, FP]], 이상 100 · 정상 900. overfit은 학습 곡선의 검증 손실 악화 계수 (17 §8.2)
  mlp: {
    kind: '이상 감지', icon: 'alert', base: 1500, demand: 12, price: 0.40, supr: 1, mem: 0.8, term: 1440, deadline: 480, reqDeadline: 30, retryFrom: 'N1', curve: true,
    unlock: s => !!s.nodes['R-E03'],
    metrics: [{ k: 'recall', label: '이상 찾음(recall)', limit: 0.85, d: 2 }, { k: 'fpr', label: '정상 오탐률', low: true, limit: 0.10, d: 3 }],
    clients: [
      { name: '공장 진동 센서', icon: 'factory', v: 'mixed', ask: '설비 진동이 이상해지기 전에 알려 주세요. 놓치면 설비가 멈춥니다.' },
      { name: '냉동 창고', icon: 'truck', v: 'complex', ask: '온도·습도·문 열림이 함께 얽혀 이상이 생깁니다. 이상 상황을 잡아 주세요.' },
      { name: '정수기 관리 업체', icon: 'building', v: 'small', ask: '기록이 많지 않은 정수기들의 고장 징후를 잡아 주세요.' },
      { name: '양식장 수질 센서', icon: 'factory', v: 'complex', ask: '수온·산소·먹이 양이 함께 바뀔 때 이상이 생깁니다. 미리 알려 주세요.' },
    ],
    variants: {
      mixed: { note: '여러 센서 값이 비교적 단순하게 섞여 있습니다.', overfit: 0.06, pf: { linear: [[72, 70], [70, 72]], tree: [[88, 70], [87, 80]], z1: [[80, 55], [78, 60]], z3: [[91, 66], [90, 72]], z5: [[93, 95], [84, 110]] } },
      complex: { note: '센서 사이 상호작용이 강해 직선이나 나무 규칙으로는 경계를 긋기 어렵습니다.', overfit: 0.06, pf: { linear: [[60, 80], [58, 84]], tree: [[84, 78], [82, 85]], z1: [[79, 60], [77, 64]], z3: [[90, 68], [89, 74]], z5: [[92, 90], [85, 104]] } },
      small: { note: '기록이 적어 큰 모델이 훈련 자료에 쉽게 맞춰집니다.', overfit: 0.14, pf: { linear: [[74, 75], [72, 78]], tree: [[88, 72], [86, 79]], z1: [[80, 70], [78, 74]], z3: [[90, 85], [85, 100]], z5: [[94, 120], [80, 140]] } },
    },
    quality: () => '이상 recall ≥ 0.85, 정상 오탐률 ≤ 0.10 (이상 100 · 정상 900건 독립 시험), 메모리 ≤ 8GB',
    steps: [
      { id: 'N1', name: '고객 자료 준비', prep: 'routine', area: 'data', icon: 'data', terms: ['G42', 'tree'],
        choice: { q: c => `${V(c).note} 어떤 모델 계열로 갈까요?`, groups: [{ key: 'fam', options: [
          { id: 'linear', label: '선형 분류', desc: '추가 연구 없이 바로. 학습 8DU.' },
          { id: 'tree', label: '트리·부스팅', desc: '표 자료에 강한 규칙 묶음. 연구 2개 + 학습 24DU (CPU).' },
          { id: 'mlp', label: '작은 신경망(MLP)', desc: '연구 3~4개 + 학습 96DU. GPU가 있으면 가속. 학습 뒤 체크포인트를 고릅니다.' },
        ] }], hint: '센서 사이 관계가 복잡하면 신경망이 유리하고, 자료가 적으면 신경망은 훈련 자료에 쉽게 맞춰집니다. 직선 경계로는 대개 놓침이 많습니다.' } },
      { id: 'N2', name: '특징 설계 연구', prep: 'routine', area: 'data', research: 'R-D04', node: 'R-D04', icon: 'flask', when: c => c.ch.fam === 'tree' },
      { id: 'N3', name: '트리·부스팅 연구', prep: 'routine', area: 'model', research: 'R-A03', node: 'R-A03', icon: 'flask', when: c => c.ch.fam === 'tree', terms: ['tree'] },
      { id: 'N4', name: '역전파 기초 연구', prep: 'routine', area: 'model', research: 'R-T03', node: 'R-T03', icon: 'flask', when: c => c.ch.fam === 'mlp' },
      { id: 'N5', name: '다층 신경망 연구', prep: 'routine', area: 'model', research: 'R-A04', node: 'R-A04', icon: 'flask', when: c => c.ch.fam === 'mlp', terms: ['G42'] },
      { id: 'N6', name: '정칙화·조기 종료 연구', prep: 'routine', area: 'model', research: 'R-T06', node: 'R-T06', icon: 'flask', when: c => c.ch.fam === 'mlp', terms: ['G22', 'early'] },
      { id: 'N7', name: '학습 가속기 운용 연구', prep: 'routine', area: 'ops', research: 'R-H01', node: 'R-H01', icon: 'flask', when: (c, s) => c.ch.fam === 'mlp' && hasGpu(s), terms: ['GPU'] },
      { id: 'N8', name: '센서 자료 정제', du: 12, icon: 'wrench' },
      { id: 'N9', name: '모델 학습', du: c => ({ linear: 8, tree: 24, mlp: 96 })[c.ch.fam], accel: c => c.ch.fam === 'mlp', icon: 'model',
        result: c => (c.ch.fam === 'mlp' ? '학습 진행 1·3·5 지점에서 체크포인트를 저장했습니다.' : '학습을 마치고 체크포인트를 저장했습니다.') },
      { id: 'N10', name: '검증 평가', du: 8, icon: 'eval',
        result: (c, s) => { for (const k of cands(c)) addModel(s, { id: `${c.id}-${k}@${c.attempt}`, c: c.id, name: FAM[k], kind: 'metric', m: { val: rf(V(c).pf[k][0]) } });
          return c.ch.fam === 'mlp' ? '체크포인트 3개의 검증 결과와 학습 곡선을 만들었습니다.' : '검증 자료의 놓침·오탐을 셌습니다.'; } },
      { id: 'N11', name: '체크포인트 선택', icon: 'model', when: c => c.ch.fam === 'mlp', terms: ['early', 'G23'],
        choice: { q: '어느 지점의 체크포인트를 독립 시험에 낼까요? 결과 보드의 학습 곡선을 보세요.', groups: [{ key: 'ck', options: c => ['z1', 'z3', 'z5'].map(k => ({ id: k, label: FAM[k], desc: `검증 ${descRF(rf(V(c).pf[k][0]))}` })) }],
          hint: '훈련 손실은 계속 내려가도 검증 손실이 다시 오르기 시작하면, 그 뒤는 훈련 자료에만 맞춰지는 중일 수 있습니다.' } },
      { id: 'N12', name: '독립 시험', du: 8, icon: 'eval', terms: ['G30', 'FPR'],
        result: (c, s) => { model(s, `${c.id}-${ckOf(c)}@${c.attempt}`).m.test = rf(V(c).pf[ckOf(c)][1]); },
        gate: c => { const r = rf(V(c).pf[ckOf(c)][1]), miss = [r.recall < 0.85 && 'recall', r.fpr > 0.10 && '오탐률'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: ${descRF(r)} (기준 recall ≥ 0.85, 오탐률 ≤ 0.10)`); } },
      { id: 'N13', name: '배포 검사', du: 4, icon: 'server', result: c => `서비스 메모리 ${c.mem}GB, 현장 장치 8GB 안에서 실행 가능합니다.` },
      { id: 'N14', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true } },
    ],
  },

  // ── v0.3 이미지 분류 (CT06 계열, CH02 비전 진입): CNN, GPU 서비스 (PF07 형식 가안) ──
  vision: {
    kind: '이미지 분류', icon: 'camera', base: 1700, demand: 8, price: 0.75, supr: 3, mem: 4, needsGpu: true, term: 1440, deadline: 480, reqDeadline: 60, retryFrom: 'V5',
    unlock: s => hasGpu(s),
    metrics: [{ k: 'acc', label: '전체 정확도', limit: 0.85, d: 2 }, { k: 'worst', label: '가장 낮은 그룹', limit: 0.75, d: 2 }],
    clients: [
      { name: '물류센터 재고 코드', icon: 'truck', v: 'camera', ask: '수기로 쓴 재고 코드를 사진으로 읽어 분류해 주세요. 지점마다 카메라 기종이 다릅니다.' },
      { name: '약국 처방전 분류', icon: 'shield', v: 'lighting', ask: '처방전 사진을 종류별로 나눠 주세요. 약국마다 조명이 제각각입니다.' },
      { name: '중고서점 책 분류', icon: 'book', v: 'camera', ask: '책 표지 사진으로 분야를 나눠 주세요. 직원마다 쓰는 휴대폰이 다릅니다.' },
    ],
    variants: {
      camera: { note: '사진의 70%가 한 기종 카메라에서 나왔습니다.', pf: { asis: { acc: [0.90, 0.89], worst: [0.66, 0.62] }, aug: { acc: [0.89, 0.88], worst: [0.76, 0.72] }, balance: { acc: [0.90, 0.88], worst: [0.82, 0.80] } } },
      lighting: { note: '카메라 기종은 고르지만 조명 차이가 큽니다.', pf: { asis: { acc: [0.88, 0.86], worst: [0.70, 0.68] }, aug: { acc: [0.89, 0.87], worst: [0.80, 0.78] }, balance: { acc: [0.90, 0.88], worst: [0.82, 0.80] } } },
    },
    quality: () => '전체 정확도 ≥ 0.85, 가장 낮은 카메라·조명 그룹 ≥ 0.75 (그룹별 독립 시험), GPU 장비에서 서비스',
    steps: [
      { id: 'V1', name: '역전파 기초 연구', prep: 'routine', area: 'model', research: 'R-T03', node: 'R-T03', icon: 'flask' },
      { id: 'V2', name: '다층 신경망 연구', prep: 'routine', area: 'model', research: 'R-A04', node: 'R-A04', icon: 'flask', terms: ['G42'] },
      { id: 'V3', name: 'CNN·시각 입력 연구', prep: 'routine', area: 'model', research: 'R-V01', node: 'R-V01', icon: 'flask', terms: ['G43'] },
      { id: 'V4', name: '학습 가속기 운용 연구', prep: 'routine', area: 'ops', research: 'R-H01', node: 'R-H01', icon: 'flask', when: (c, s) => hasGpu(s), terms: ['GPU'] },
      { id: 'V5', name: '사진 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['G26'],
        choice: { q: c => `${V(c).note} 학습 사진을 어떻게 준비할까요?`, groups: [{ key: 'img', options: [
          { id: 'asis', label: '받은 사진 그대로', desc: '전처리 16DU. 가장 빠릅니다.' },
          { id: 'aug', label: '증강(회전·밝기 변화)', desc: '있는 사진을 변형해 늘립니다. +4DU. 새 원본이 생기는 것은 아닙니다.' },
          { id: 'balance', label: '기종·조명별 사진 보완', desc: '부족한 그룹의 실제 사진을 더 모으고 라벨을 검수합니다. +12DU.' },
        ] }], hint: '평균 정확도가 높아도 특정 카메라·조명 그룹에서 크게 틀릴 수 있습니다. 증강은 밝기 차이에는 도움이 되지만 없는 기종의 특성을 만들어 주지는 못합니다.' } },
      { id: 'V6', name: '라벨 검수·전처리', du: c => 16 + ({ asis: 0, aug: 4, balance: 12 })[c.ch.img], icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·사진@${c.attempt + 1}`, `${c.client} 사진 · ${IMG[c.ch.img]} · 촬영 그룹별 분할 · 원본 @1 보존`); return '촬영 그룹이 훈련과 시험에 섞이지 않게 나눴습니다.'; } },
      { id: 'V7', name: 'CNN 학습', du: 120, accel: true, icon: 'model', result: () => '학습을 마치고 체크포인트를 저장했습니다.' },
      { id: 'V8', name: '그룹별 검증', du: 8, icon: 'eval',
        result: (c, s) => { const p = V(c).pf[c.ch.img]; addModel(s, { id: `${c.id}-${c.ch.img}@${c.attempt}`, c: c.id, name: `CNN · ${IMG[c.ch.img]}`, kind: 'metric', m: { val: { acc: p.acc[0], worst: p.worst[0] } } });
          return `검증: 전체 정확도 ${p.acc[0]} · 가장 낮은 그룹 ${p.worst[0]}`; } },
      { id: 'V9', name: '독립 시험', du: 8, icon: 'eval', terms: ['G30'],
        result: (c, s) => { const p = V(c).pf[c.ch.img]; model(s, `${c.id}-${c.ch.img}@${c.attempt}`).m.test = { acc: p.acc[1], worst: p.worst[1] }; },
        gate: c => { const p = V(c).pf[c.ch.img], miss = [p.acc[1] < 0.85 && '전체', p.worst[1] < 0.75 && '가장 낮은 그룹'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: 전체 정확도 ${p.acc[1]} · 가장 낮은 그룹 ${p.worst[1]} (기준 ≥ 0.85, ≥ 0.75)`); } },
      { id: 'V10', name: '배포 검사', du: 4, icon: 'server', result: c => `GPU 메모리 ${c.mem}GB, 요청당 ${c.supr}SU로 실행 가능합니다.` },
      { id: 'V11', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true } },
    ],
  },
};
const thresholds = c => (c.ch.data === 'sup' ? ['sup'] : ['strict', 'low']);
const WAY = { keep: '기존 모델 그대로', common: '공통 모델 + 지역 특징', separate: '지역별 모델 따로' };
const IMG = { asis: '받은 사진 그대로', aug: '증강', balance: '기종·조명별 보완' };
export const FAM = { linear: '선형 분류', tree: '트리·부스팅', z1: '신경망 · 이른 지점(1)', z3: '신경망 · 중간 지점(3)', z5: '신경망 · 끝까지(5)' };
const cands = c => (c.ch.fam === 'mlp' ? ['z1', 'z3', 'z5'] : [c.ch.fam]);
const ckOf = c => (c.ch.fam === 'mlp' ? c.ch.ck : c.ch.fam);
const rf = ([tp, fp]) => ({ recall: tp / 100, fpr: fp / 900 });
const descRF = r => `recall ${r.recall.toFixed(2)} · 오탐률 ${r.fpr.toFixed(3)}`;

// 이야기 계약 3개: 카탈로그05의 보수·수요를 그대로 쓴다. 이후는 의뢰 게시판이 생성.
const done = (s, id) => !!s.c[id] && s.c[id].state === 'done';
export const STORY = {
  CT01: { tpl: 'reg', client: 0, reward: 1000, demand: 6, after: () => true },
  CT03: { tpl: 'clean', client: 0, reward: 1200, after: s => done(s, 'CT01') },
  CT02: { tpl: 'cls', client: 0, reward: 1600, demand: 8, after: s => done(s, 'CT01') },
  CT04: { tpl: 'region', client: 0, reward: 3200, demand: 10, after: s => done(s, 'CT02') && done(s, 'CT03') },
  CT05: { tpl: 'mlp', client: 0, reward: 4800, demand: 12, after: s => done(s, 'CT04') },
  CT06: { tpl: 'vision', client: 0, reward: 4800, demand: 8, after: s => done(s, 'CT05') && hasGpu(s) },
};

export const GLOSSARY = [
  ['G05', '회귀', 'Regression', '연속적인 수치 값을 예측하는 과제·모델 계열.', '수요·센서 값 예측 의뢰.', '딥러닝 이전의 비AI 단계가 아님.'],
  ['G06', '분류', 'Classification', '입력을 정해진 범주로 구분하는 과제.', '반품·취소 여부 같은 판별.', '모든 오류가 같은 비용을 갖지는 않음.'],
  ['G07', '특징', 'Feature', '모델이 예측에 활용하는 입력 표현.', '입력 프리셋 선택.', '특징이 많으면 항상 좋아지는 것은 아님.'],
  ['G08', '기준선', 'Baseline', '새 방법의 이득을 비교할 단순한 출발 모델.', '추가 비용 대비 개선 확인.', '반드시 나쁜 모델을 뜻하지 않음.'],
  ['G13', '손실함수', 'Loss function', '예측과 학습 목표의 차이를 계산하는 기준.', '학습 과정의 개선 추세.', '손실이 낮으면 모든 고객 과제에서 최고라는 뜻이 아님.'],
  ['G14', '평가 지표', 'Metric', '성능·비용·행동을 측정하는 수치.', '계약 충족과 후보 비교.', '서로 다른 시험의 점수를 바로 합산할 수 없음.'],
  ['G23', '과적합', 'Overfitting', '훈련 자료에 지나치게 맞아 새로운 자료에서 부진한 상태.', '훈련·검증 오차 차이를 보고 판단.', '훈련 점수 상승만으로 성공 판단 불가.'],
  ['G25', '일반화', 'Generalization', '학습하지 않은 사례에서도 작동하는 성질.', '새 기간·고객의 독립 평가.', '한 번 시험을 통과하면 모든 환경에 보장되지 않음.'],
  ['G27', '데이터 버전', 'Dataset version', '특정 시점의 자료와 처리 상태를 구별하는 식별.', '재현·추적·비교의 기준.', '이름만 바꾸면 새 정보가 생기지 않음.'],
  ['G28', '훈련 세트', 'Training set', '파라미터 학습에 사용하는 자료.', '학습 작업의 입력.', '시험용 자료와 무조건 섞지 않음.'],
  ['G29', '검증 세트', 'Validation set', '개발 중 설정·후보 선택을 돕는 자료.', '중간 평가·후보 선택.', '반복해서 선택에 쓰므로 최종 독립 시험과 다름.'],
  ['G30', '시험 세트', 'Test set', '개발 판단과 분리해 성능을 확인하는 자료.', '납품 전 독립 평가.', '정답을 계속 보고 튜닝하면 독립성이 약해짐.'],
  ['G31', '평가 오염', 'Leakage', '시험·미래 정보가 학습·선택 과정에 새어 들어간 상태.', '사전 검사에서 차단.', '높은 점수만으로 오염 여부를 판단할 수 없음.'],
  ['G58', '추론', 'Inference', '학습된 모델로 입력에 대한 출력을 계산.', '서비스·평가.', '모델을 보유하기만 하면 계산이 무료가 되지 않음.'],
  ['G60', '처리량', 'Throughput', '단위 시간에 처리한 작업 또는 요청의 양.', '서비스 용량과 학습 속도.', '개별 요청의 응답 시간과 같은 뜻이 아님.'],
  ['G69', '체크포인트', 'Checkpoint', '특정 시점의 모델과 필요한 상태의 저장본.', '재개·비교·배포.', '파일 저장 시작이 정상 저장 완료와 같지 않음.'],
  ['MAE', 'MAE', 'Mean Absolute Error', '예측과 실제 차이의 절댓값 평균. 작을수록 좋음.', '수요 예측 기준: 새 기간 MAE ≤ 13.', '훈련 MAE가 낮아도 새 기간 MAE는 클 수 있음.'],
  ['recall', '재현율', 'Recall', '실제 양성 중 모델이 찾아낸 비율.', '분류 의뢰의 놓침 기준.', '높이려고 기준을 낮추면 오탐이 늘 수 있음.'],
  ['precision', '정밀도', 'Precision', '모델이 양성이라고 한 것 중 실제 양성의 비율.', '분류 의뢰의 오탐 기준.', '정확도(accuracy)와 다른 지표.'],
  ['DU', '데이터 작업 단위', 'DU', '전처리·작은 학습·평가의 가상 작업량.', 'H00은 1분에 1DU 처리.', '실제 장비의 처리 시간 예측이 아님.'],
  ['SU', '서비스 작업 단위', 'SU', '고객 요청 한 건을 처리하는 가상 작업량.', '서비스 용량 = 명목 SU × 0.675 × 예약률.', '실제 tokens/s 측정값이 아님.'],
  ['reserve', '예비금', 'Reserve', '운영을 멈추지 않으려고 남겨 두는 현금.', 'max(300C, 60분 × 필수 운영비). 아래로 내려가면 연구 작업이 멈춤.', '돈을 쓰지 않는 무료 자원이 아님.'],
  ['G22', '정칙화', 'Regularization', '일반화 등을 위해 학습에 제약을 주는 방법들.', '조기 종료·체크포인트 선택으로 과적합을 줄임.', '모든 설정에서 성능을 보장하지 않음.'],
  ['G26', '분포 변화', 'Distribution shift', '학습·평가·서비스 자료의 특성이 달라지는 현상.', '새 지역·새 촬영 환경에서 기존 모델이 흔들림.', '기존 평가가 영원히 같은 의미를 갖지 않음.'],
  ['G42', 'MLP(다층 신경망)', 'Multi-layer perceptron', '여러 선형 변환과 비선형 변환을 쌓은 신경망.', '이상 감지의 신경망 경로.', 'Transformer와 무관한 옛 기술로 사라지는 것은 아님.'],
  ['G43', 'CNN', 'Convolutional neural network', '합성곱으로 이미지의 국소 구조를 처리하는 신경망 계열.', '이미지 분류 의뢰.', '모든 이미지 모델이 CNN인 것은 아님.'],
  ['tree', '트리·부스팅', 'Gradient boosted trees', '여러 결정 규칙 나무를 더해 예측하는 모델.', '표 자료 이상 감지의 CPU 경로.', '신경망보다 항상 못하거나 낫지 않음. 자료에 따라 다름.'],
  ['FPR', '오탐률', 'False positive rate', '실제 정상 중 이상이라고 잘못 판단한 비율.', '이상 감지 기준 ≤ 0.10.', '정밀도(precision)와 분모가 다름.'],
  ['GPU', 'GPU 가속', 'Accelerator', '행렬 계산이 많은 학습을 빠르게 하는 장치.', '연구 "학습 가속기 운용" 뒤 신경망·CNN 학습이 빨라짐. 자료 정제·평가는 CPU.', 'GPU를 사도 모든 작업이 같은 배수로 빨라지지 않음.'],
  ['early', '체크포인트 선택', 'Early stopping', '검증 결과가 가장 좋았던 학습 지점의 모델을 고르는 방법.', '신경망 경로에서 1·3·5 지점 중 선택.', '훈련 손실이 가장 낮은 지점이 가장 좋은 모델은 아님.'],
];
