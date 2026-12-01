// 콘텐츠 정의 — 값은 기획 패키지 v1.1(09·10·26, 카탈로그 01·05·06·07)에서 그대로 가져온다.
// 새로 정한 값은 'mvp' 주석으로 표시한다. 실행 중에는 바꾸지 않는다.
export const CONTENT_VERSION = 'mvp-0.1';
export const EFF = 0.675;          // kernel .75 × io .90 — SU에만 적용 (09 §5, 26 §3)
export const OFFLINE_CAP = 86400;  // 24시간 (17 §10)
export const SELL_RATE = 0.5;      // mvp: 매각가 = 구매가 50%

export const HW = {
  H00: { name: '싱글보드 컴퓨터', price: 800, du: 1, su: 60, ram: 8, idle: 0.146, slope: 0.092 },
  H01: { name: '미니PC', price: 2000, du: 4, su: 240, ram: 32, idle: 0.4725, slope: 0.575 },
};

export const ROLES = {
  founder: { name: '창업자', salary: 0, areas: null, factor: 1 },
  data: { name: '데이터 엔지니어', salary: 3, areas: ['data'], factor: 0.85, desc: '자료 준비 슬롯 1개, 자료 준비 시간 ×0.85' },
  ml: { name: 'ML 엔지니어', salary: 6, areas: ['model'], factor: 0.85, desc: '모델 준비 슬롯 1개, 모델 준비 시간 ×0.85' },
};
export const AREA = { data: '자료', model: '모델', ops: '운영' };
export const PREP = { brief: 2, routine: 5 };

// 연구 노드 — 화면 순서는 28 §4.1: 해결할 문제 → 바꿀 수 있는 것 → 대가 → 완료 증거 → 기술 이름
export const NODES = {
  'R-D01': { name: '자료 살펴보기', pre: [], prep: 'brief', problem: '무엇이 입력이고 무엇을 맞혀야 하는지 아직 모릅니다.', unlock: '입력·정답·단위 표시', cost: '자료 내용과 수집 비용 비교', evidence: '데이터 카드와 오류 후보 기록' },
  'R-D02': { name: '데이터 분할', pre: ['R-D01'], prep: 'brief', problem: '같은 자료로 학습하고 채점하면 점수를 믿을 수 없습니다.', unlock: '훈련·검증·시험 분리', cost: '자료를 남겨 둘 비용과 평가 신뢰', evidence: '분할 정책과 그룹 ID 저장' },
  'R-E01': { name: '단순 기준선', pre: ['R-D02'], prep: 'brief', problem: '새 모델이 정말 나아졌는지 비교할 출발점이 없습니다.', unlock: '훈련 자료 평균·다수 클래스 기준선', cost: '빠른 기준선과 복잡한 후보의 비교', evidence: '분리된 자료의 기준선 평가 보고서' },
  'R-A01': { name: '회귀 모델', pre: ['R-E01', 'R-D02'], prep: 'brief', problem: '평균만으로는 요일·영업일에 따른 차이를 맞히지 못합니다.', unlock: '선형 예측 프로젝트', cost: '설명 가능한 단순 구조와 표현력', evidence: '기준선과 별도 자료의 오차 비교' },
  'R-E02': { name: '검증 모니터링', pre: ['R-A01'], prep: 'brief', problem: '훈련 오차만 보면 새 기간에서 얼마나 틀릴지 알 수 없습니다.', unlock: '훈련·검증 곡선 비교', cost: '추가 평가 비용과 조기 종료', evidence: '동일 단계의 두 곡선 확보' },
  'R-O01': { name: '모델 서비스', pre: ['R-A01', 'R-E02'], prep: 'brief', problem: '좋은 모델도 고객 요청을 처리하지 않으면 수익이 없습니다.', unlock: '계약용 추론 배포', cost: '매출과 자원 점유', evidence: '배포 적합성과 고객 기준' },
  'R-D03': { name: '결측·단위 정리', pre: ['R-D02'], prep: 'routine', problem: '빠진 값과 단위가 다른 값이 섞여 있습니다.', unlock: '정제 파이프라인', cost: '삭제·보정·유지의 차이', evidence: '원본과 정제 버전 비교' },
  'R-T01': { name: '손실과 최적화', pre: ['R-A01'], prep: 'brief', problem: '학습이 어떤 기준으로 나아지는지 조절할 수 없습니다.', unlock: '학습률·반복 설정', cost: '빠른 변화와 안정적 개선', evidence: '손실 변화가 기록된 작은 실험' },
  'R-A02': { name: '확률 분류', pre: ['R-A01', 'R-T01'], prep: 'routine', problem: '예/아니오 판단에서 놓침과 오탐의 비용이 다릅니다.', unlock: '로지스틱 분류 프로젝트', cost: '판정 기준별 놓침·오탐', evidence: '분류 확률과 판정 기준 기록' },
  'R-E03': { name: '오류 유형 분석', pre: ['R-A02'], prep: 'routine', problem: '전체 정확도가 높아도 드문 경우를 놓칠 수 있습니다.', unlock: '혼동행렬·유형별 결과', cost: '평균 점수와 드문 상황', evidence: '클래스별 오류 보고서' },
};

// PF01 (카탈로그07) — 훈련/검증/독립 MAE
const PF01 = { base: [16.5, 17.5, 18], B: [9.0, 10.5, 11], C: [6.0, 11.3, 12] };
const PRESET = { B: '요일·영업일 회귀', C: '최근 추세 회귀' };
// PF02 — [검증 TP, FP, 독립 TP, FP], 양성 100 · 음성 900
const PF02 = { strict: [63, 18, 60, 20], low: [88, 70, 85, 75], sup: [82, 45, 80, 50] };
const conf = (tp, fp) => ({ tp, fp, fn: 100 - tp, tn: 900 - fp, recall: tp / 100, precision: tp / (tp + fp) });

// CT01 미리보기 12행 (25 §2.1, 창작 발췌). d11·d12 판매량은 봉인.
export const DS01_PREVIEW = [
  ['d01', '월', 1, 91, 96, '훈련'], ['d02', '화', 1, 94, 102, '훈련'], ['d03', '수', 1, 97, 99, '훈련'],
  ['d04', '목', 1, 99, 108, '훈련'], ['d05', '금', 1, 103, 117, '훈련'], ['d06', '토', 1, 108, 134, '훈련'],
  ['d07', '일', 0, 120, 0, '훈련'], ['d08', '월', 1, 120, 101, '훈련'], ['d09', '화', 1, 117, 105, '검증'],
  ['d10', '수', 1, 113, 109, '검증'], ['d11', '목', 1, 105, null, '납품 시험'], ['d12', '금', 1, 106, null, '납품 시험'],
];

const pass = (ok, text) => ({ pass: ok, text });

// 단계: prep(준비, 인력 슬롯) | du(실행, 장비 CPU) | 둘 다 없으면 결정만 하는 단계.
// node: 완료 시 얻는 연구. skip: 이미 연구했으면 재청구 없이 건너뜀.
export const CONTRACTS = {
  CT01: {
    name: '동네 매장 수요 예측', client: '매장 운영자', ask: '내일 몇 개를 준비할까요? 너무 많으면 남고, 너무 적으면 놓칩니다.',
    reward: 1000, demand: 6, price: 0.10, supr: 1, term: 1440, deadline: 120, mem: 0.6, reqDeadline: 30,
    quality: '새 기간 MAE ≤ 13, 평균 기준선(MAE 18)보다 개선', unlock: () => true, retryFrom: 'A05',
    ds: ['DS01@1', '매장 일별 판매표 · 원본(고객 제공) · 분할 단위: 날짜 구간'],
    steps: [
      { id: 'A01', name: '자료 살펴보기', prep: 'brief', area: 'data', node: 'R-D01', show: 'datacard', terms: ['G07'],
        result: () => '입력(요일·영업 예정·이전 3영업일 평균)과 정답(당일 판매량)을 구분했습니다. “당일 총매출”은 예측 시점에 알 수 없는 정보로 표시했습니다.' },
      { id: 'A02', name: '자료 나누기', prep: 'brief', area: 'data', node: 'R-D02', terms: ['G28', 'G29', 'G30'],
        choice: { q: '훈련·검증·납품 시험 구간을 어떻게 나눌까요?', groups: [{ key: 'split', options: [
          { id: 'time', label: '시간 순서로 분할', desc: '과거 → 훈련, 최근 → 검증, 가장 최근 → 납품 시험(봉인).' },
          { id: 'random', label: '날짜를 섞어 무작위 분할', desc: '구간마다 요일이 고르게 섞입니다.',
            blocked: '고객은 “다음 날”을 예측합니다. 날짜를 섞으면 미래 날짜가 훈련에 들어가 검증 점수가 실제보다 좋아 보입니다.' },
        ] }], hint: '고객이 실제로 모델을 쓰는 순간에는 어떤 날짜의 자료만 가지고 있을까요?' },
        result: (c, s) => { addData(s, 'DS01@1/split-a1', '매장 판매표 · 시간 분할: 훈련 d01–d08 · 검증 d09–d10 · 납품 시험 봉인'); return '분할을 고정했습니다. 납품 시험 정답은 승인 전까지 열지 않습니다.'; } },
      { id: 'A03', name: '기준선 연구 준비', prep: 'brief', area: 'model', terms: ['G08'] },
      { id: 'A04', name: '평균 기준선 평가', du: 0.5, node: 'R-E01',
        result: (c, s) => { addModel(s, { id: 'A-baseline@1', c: 'CT01', name: '평균 기준선', kind: 'reg', m: { train: PF01.base[0], val: PF01.base[1] } }); return `검증 MAE ${PF01.base[1]} — 하루 평균 ${PF01.base[1]}개를 틀립니다.`; } },
      { id: 'A05', name: '회귀 연구 준비', prep: 'brief', area: 'model', terms: ['G05', 'MAE'],
        choice: { q: '어떤 입력으로 회귀 후보를 만들까요? 둘 다 고르면 학습·검증 작업이 두 배입니다.', multi: true, groups: [{ key: 'preset', options: [
          { id: 'B', label: '요일·영업일', desc: '예측 시점에 확실히 아는 달력 정보만 사용합니다.' },
          { id: 'C', label: '최근 3영업일 추세', desc: '최근 판매 흐름을 반영합니다. 과거 관측값만 사용합니다.' },
          { id: 'X', label: '당일 총매출 포함', desc: '판매량과 거의 같은 정보라 오차가 크게 줄어 보입니다.',
            blocked: '예측하는 전날 밤에는 당일 총매출을 알 수 없습니다. 서비스에서 쓸 수 없는 정보(누출)라 학습 전에 제외됩니다.' },
        ] }], hint: '고객 화면에 실제로 들어올 수 있는 값만 쓰세요. 두 후보를 모두 만들면 비교 근거가 생깁니다.' } },
      { id: 'A06', name: '회귀 학습', du: c => 2 * c.ch.preset.length,
        result: (c, s) => { for (const p of c.ch.preset) addModel(s, { id: `A-reg-${p}@${c.attempt}`, c: 'CT01', name: PRESET[p], kind: 'reg', m: { train: PF01[p][0] } }); return '학습을 마치고 기본 체크포인트를 저장했습니다. 아직 보지 않은 자료에서 확인이 필요합니다.'; } },
      { id: 'A07', name: '검증 평가', du: c => 0.5 * c.ch.preset.length, node: 'R-A01',
        result: (c, s) => { for (const p of c.ch.preset) model(s, `A-reg-${p}@${c.attempt}`).m.val = PF01[p][1]; return c.ch.preset.map(p => `${PRESET[p]} 검증 MAE ${PF01[p][1]}`).join(' · '); } },
      { id: 'A08', name: '훈련·검증 기록 비교', prep: 'brief', area: 'model', node: 'R-E02', show: 'compare01', terms: ['G23', 'G25'],
        result: () => '같은 검증 구간에서 기준선과 후보를 나란히 놓았습니다. 기존 검증 보고서를 연결했으므로 다시 학습하지 않았습니다.' },
      { id: 'A09', name: '출시 후보 고정', prep: 'brief', area: 'ops', show: 'compare01',
        choice: { q: '납품 시험에 낼 후보를 하나 고르세요. 시험 결과는 제출 뒤에 공개됩니다.', groups: [{ key: 'release', options: c => c.ch.preset.map(p => ({ id: p, label: PRESET[p], desc: `훈련 MAE ${PF01[p][0]} · 검증 MAE ${PF01[p][1]}` })) }],
          hint: '훈련 오차와 검증 오차의 차이가 크면 새 기간에서 더 흔들릴 수 있습니다.' } },
      { id: 'A10', name: '독립 납품 시험', du: 0.5, terms: ['G30'],
        gate: c => { const v = PF01[c.ch.release][2]; return pass(v <= 13 && v < 18, `납품 시험 MAE ${v} (기준 ≤ 13, 기준선 18)`); },
        result: (c, s) => { model(s, `A-reg-${c.ch.release}@${c.attempt}`).m.test = PF01[c.ch.release][2]; } },
      { id: 'A11', name: '배포 적합성 검사', du: 0.5, node: 'R-O01', result: () => '서비스 메모리 0.6GB / 8GB, 요청당 1SU로 실행 가능합니다.' },
      { id: 'A12', name: '납품·배포 승인', deliver: true, choice: { q: '어느 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true,
        hint: '예약을 늘리면 대기 요청이 줄지만, 다음 연구가 쓸 장비 시간이 줄어듭니다.' } },
    ],
  },

  CT03: {
    name: '전력 사용량 정리', client: '건물 관리 업체', ask: '센서마다 단위와 빈 값이 제각각입니다. 믿고 쓸 수 있는 자료로 정리해 주세요.',
    reward: 1200, demand: 0, deadline: 120, quality: '지정 단위·결측 규칙 검증 100%, 그룹 누출 0건', unlock: s => s.c.CT01.state === 'done', retryFrom: 'C2',
    ds: ['DS03@1', '센서 전력 기록 · 원본(고객 제공) · 결측·단위 혼재'],
    steps: [
      { id: 'C1', name: '결측·단위 정리 연구', prep: 'routine', area: 'data', node: 'R-D03', skip: true },
      { id: 'C2', name: '고객 자료 확인', prep: 'routine', area: 'data', terms: ['G27'],
        choice: { q: '센서 S-07·S-12의 값이 다른 기기보다 약 1,000배 큽니다(Wh로 기록). 빈 값도 8% 있습니다. 어떻게 정리할까요?', groups: [
          { key: 'unit', label: '단위', options: [
            { id: 'convert', label: 'kWh로 변환', desc: '출처 확인 후 변환. 보존 행 100%.' },
            { id: 'drop', label: '두 센서 제외', desc: '확실하지 않은 값을 버립니다. 보존 행 88%.' }] },
          { key: 'missing', label: '빈 값', options: [
            { id: 'impute', label: '앞뒤 값으로 보정', desc: '자료를 유지하지만 보정값은 실제 측정이 아닙니다. 표시를 남깁니다.' },
            { id: 'remove', label: '빈 행 삭제', desc: '측정값만 남습니다. 보존 행 92%.' }] },
          { key: 'split', label: '분할', options: [
            { id: 'group', label: '기기·기간 그룹 분할', desc: '같은 기기의 같은 기간이 시험과 훈련에 함께 들어가지 않습니다.' },
            { id: 'random', label: '행 단위 무작위', desc: '구간 크기가 고르게 나옵니다.', blocked: '같은 기기의 이웃한 시각이 훈련과 감사 자료에 동시에 들어갑니다(그룹 누출). 계약 기준 “누출 0건”을 만족할 수 없습니다.' }] },
        ], hint: '정답이 하나는 아닙니다. 남는 자료 양과 값의 신뢰도를 비교해 고르세요. 원본은 그대로 보존됩니다.' } },
      { id: 'C3', name: '정제 실행', du: 8,
        result: (c, s) => { const kept = (c.ch.unit === 'drop' ? 0.88 : 1) * (c.ch.missing === 'remove' ? 0.92 : 1); addData(s, `DS03@${c.attempt + 1}`, `전력 기록 정제본 · 보존 행 ${Math.round(kept * 100)}% · ${c.ch.unit === 'convert' ? '단위 변환' : '두 센서 제외'} · ${c.ch.missing === 'impute' ? '보정 표시' : '빈 행 삭제'} · 원본 DS03@1 보존`); return `새 버전 DS03@${c.attempt + 1}을 만들었습니다. 보존 행 ${Math.round(kept * 100)}%.`; } },
      { id: 'C4', name: '정제 감사', du: 2, result: () => '모든 행에 단위 규칙과 결측 규칙이 적용됐습니다. 그룹 겹침 0건.' },
      { id: 'C5', name: '독립 검사', du: 2, gate: () => pass(true, '고객 검사: 단위·결측 규칙 100%, 그룹 누출 0건 — 통과') },
      { id: 'C6', name: '납품 승인', deliver: true, choice: { q: '정제 자료를 납품합니다. 이 계약은 반복 서비스가 없습니다.', groups: [{ key: 'ok', options: [{ id: 'yes', label: '납품', desc: `일회금 1,200C를 받고 계약을 마칩니다.` }] }] } },
    ],
  },

  CT02: {
    name: '반품 위험 분류', client: '온라인 상점', ask: '반품될 주문을 미리 알려 주세요. 놓치면 손해가 크고, 너무 자주 경고하면 일이 늘어납니다.',
    reward: 1600, demand: 8, price: 0.20, supr: 2, term: 1440, deadline: 240, mem: 0.9, reqDeadline: 30,
    quality: '희귀 반품 recall ≥ 0.75, precision ≥ 0.55 (독립 시험)', unlock: s => s.c.CT01.state === 'done', retryFrom: 'B4',
    ds: ['DS02@1', '반품 판정표 · 원본(고객 제공) · 반품 100 / 정상 900'],
    steps: [
      { id: 'B1', name: '손실과 최적화 연구', prep: 'brief', area: 'model', node: 'R-T01', skip: true, terms: ['G13'] },
      { id: 'B2', name: '확률 분류 연구', prep: 'routine', area: 'model', node: 'R-A02', skip: true, terms: ['G06'] },
      { id: 'B3', name: '오류 유형 분석 연구', prep: 'routine', area: 'model', node: 'R-E03', skip: true },
      { id: 'B4', name: '고객 자료 준비', prep: 'routine', area: 'data', terms: ['recall', 'precision'],
        choice: { q: '주문 1,000건 중 반품은 100건뿐입니다. 학습 자료를 어떻게 준비할까요?', groups: [{ key: 'data', options: [
          { id: 'asis', label: '받은 자료 그대로', desc: '학습 8DU. 판정 기준은 학습 뒤에 고릅니다.' },
          { id: 'sup', label: '대표 반품 사례 보완', desc: '반품 유형별 대표 사례를 더 모읍니다. 학습 8DU + 보완 4DU.' },
        ] }], hint: '모델이 배울 반품 사례가 적으면 판정 기준만 바꿔서는 놓침과 오탐을 함께 줄이기 어렵습니다.' } },
      { id: 'B5', name: '분류 모델 학습', du: c => c.ch.data === 'sup' ? 12 : 8,
        result: (c, s) => { addModel(s, { id: `B-cls-${c.ch.data}@${c.attempt}`, c: 'CT02', name: c.ch.data === 'sup' ? '반품 분류(보완 자료)' : '반품 분류(원 자료)', kind: 'cls', m: {} }); return '학습을 마치고 체크포인트를 저장했습니다.'; } },
      { id: 'B6', name: '검증 평가', du: 2, show: 'conf',
        result: (c, s) => { const m = model(s, `B-cls-${c.ch.data}@${c.attempt}`); for (const k of thresholds(c)) m.m['val_' + k] = conf(PF02[k][0], PF02[k][1]); return '검증 자료 1,000건의 혼동행렬을 만들었습니다.'; } },
      { id: 'B7', name: '판정 기준 선택', show: 'conf',
        choice: { q: '어떤 판정 기준으로 독립 시험에 낼까요?', groups: [{ key: 'th', options: c => thresholds(c).map(k => ({ id: k, label: TH[k], desc: descConf(conf(PF02[k][0], PF02[k][1])) })) }],
          hint: '검증 점수가 기준에 아주 가까우면 처음 보는 시험 자료에서 기준 아래로 내려갈 수 있습니다.' } },
      { id: 'B8', name: '독립 시험', du: 1, show: 'conf',
        gate: c => { const r = conf(PF02[c.ch.th][2], PF02[c.ch.th][3]), miss = [r.recall < 0.75 && 'recall', r.precision < 0.55 && 'precision'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'} · ${descConf(r)} — 기준 recall ≥ 0.75, precision ≥ 0.55`); },
        result: (c, s) => { model(s, `B-cls-${c.ch.data}@${c.attempt}`).m['test_' + c.ch.th] = conf(PF02[c.ch.th][2], PF02[c.ch.th][3]); } },
      { id: 'B9', name: '배포 검사', du: 1, result: () => '서비스 메모리 0.9GB, 요청당 2SU로 실행 가능합니다.' },
      { id: 'B10', name: '납품·배포 승인', deliver: true, choice: { q: '어느 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true,
        hint: '요청당 2SU라 CT01보다 장비 시간을 많이 씁니다. 여러 서비스를 한 장비에 모으면 연구가 느려집니다.' } },
    ],
  },
};
const TH = { strict: '엄격한 기준', low: '낮춘 기준', sup: '기본 기준' };
const thresholds = c => (c.ch.data === 'sup' ? ['sup'] : ['strict', 'low']);
export const descConf = r => `recall ${r.recall.toFixed(2)} · precision ${r.precision.toFixed(3)} · 놓침 ${r.fn} · 오탐 ${r.fp}`;
export { PF01, PRESET, TH, conf };

export function addData(s, id, desc) { if (!s.data.some(d => d.id === id)) s.data.push({ id, desc, t: s.t }); }
function addModel(s, m) { if (!model(s, m.id)) s.models.push({ ...m, t: s.t }); }
export function model(s, id) { return s.models.find(m => m.id === id); }

export const GLOSSARY = [
  ['G05', '회귀', 'Regression', '연속적인 수치 값을 예측하는 과제·모델 계열.', '수요·센서 값 예측 계약.', '딥러닝 이전의 비AI 단계가 아님.'],
  ['G06', '분류', 'Classification', '입력을 정해진 범주로 구분하는 과제.', '반품 여부 같은 판별.', '모든 오류가 같은 비용을 갖지는 않음.'],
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
  ['MAE', 'MAE', 'Mean Absolute Error', '예측과 실제 차이의 절댓값 평균. 작을수록 좋음.', 'CT01 기준: 새 기간 MAE ≤ 13.', '훈련 MAE가 낮아도 새 기간 MAE는 클 수 있음.'],
  ['recall', '재현율', 'Recall', '실제 양성 중 모델이 찾아낸 비율.', 'CT02 기준 ≥ 0.75.', '높이려고 기준을 낮추면 오탐이 늘 수 있음.'],
  ['precision', '정밀도', 'Precision', '모델이 양성이라고 한 것 중 실제 양성의 비율.', 'CT02 기준 ≥ 0.55.', '정확도(accuracy)와 다른 지표.'],
  ['DU', '데이터 작업 단위', 'DU', '전처리·작은 학습·평가의 가상 작업량.', 'H00은 1분에 1DU 처리.', '실제 장비의 처리 시간 예측이 아님.'],
  ['SU', '서비스 작업 단위', 'SU', '고객 요청 한 건을 처리하는 가상 작업량.', '서비스 용량 = 명목 SU × 0.675 × 예약률.', '실제 tokens/s 측정값이 아님.'],
  ['reserve', '예비금', 'Reserve', '운영을 멈추지 않으려고 남겨 두는 현금.', 'max(300C, 60분 × 필수 운영비). 아래로 내려가면 연구 작업이 멈춤.', '돈을 쓰지 않는 무료 자원이 아님.'],
];
