// 콘텐츠 정의 - 기본값은 기획 패키지 v1.1(09·10·26, 카탈로그 01·05·06·07). 새로 정한 값은 'mvp' 주석.
// 실행 중에는 바꾸지 않는다. 의뢰 인스턴스는 상태에 저장하고, 단계·판정 함수는 여기 틀(TEMPLATES)에서 찾는다.
export const CONTENT_VERSION = 'mvp-0.10.0';
export const EFF = 0.675;          // kernel .75 × io .90 - SU에만 적용 (09 §5, 26 §3)
export const OFFLINE_CAP = 86400;  // 24시간 (17 §10)
export const SELL_RATE = 0.5;      // mvp: 매각가 = 구매가 50%
export const BOARD_SIZE = 3;       // mvp: 첫 납품 뒤 항상 유지하는 제안 수
export const paceFor = tier => Math.min(1, 0.15 + 0.05 * tier);   // mvp: 납품 수에 따라 길어지는 속도 곡선

// slot: 서비스 기본 예약률. 같은 서비스라도 성능이 높은 장비일수록 작은 몫이지만, 현실 비율(SU에 반비례)보다 완만하게 줄여
// 큰 장비 하나에 수십 개 서비스가 몰리지 않게 한다 (mvp-0.4.1 가안, 사용자 요청)
export const HW = {
  H00: { slot: 0.25, name: '싱글보드 컴퓨터', short: 'SBC', tile: 'SBC', icon: 'chip', price: 800, du: 1, su: 60, ram: 8, idle: 0.146, slope: 0.092 },
  H01: { slot: 0.20, name: '미니PC', short: '미니PC', tile: '미니PC', icon: 'box', price: 2000, du: 4, su: 240, ram: 32, idle: 0.4725, slope: 0.575 },
  // gpu.train: '학습 가속기 운용' 연구 뒤 신경망·CNN 학습(가속 가능 작업)의 DU/분. mvp 가안: GPU 한 장의 명목 WU × 1,000, 같은 노드 여러 장은 × 0.85 (09 §3·§5)
  // wu: 언어 모델 학습 WU/분 = 명목 WU × kernel .75 × io .90 (× 여러 장 .85). 카탈로그06의 H02 .027과 같은 식. vram은 GPU 한 장 기준
  H02: { slot: 0.15, name: 'GPU PC', short: 'GPU PC', tile: 'GPU', icon: 'gpu', price: 10000, du: 8, su: 400, ram: 64, idle: 2.15, slope: 4.025, gpu: { n: 1, vram: 24, train: 40 }, wu: 0.027 },
  H03: { slot: 0.10, name: '워크스테이션', short: '워크스테이션', tile: 'WS', icon: 'gpu', price: 60000, du: 16, su: 1200, ram: 128, idle: 5.07, slope: 10.58, gpu: { n: 2, vram: 48, train: 136 }, wu: 0.0918 },
  H04: { slot: 0.05, name: 'GPU 서버', short: 'GPU 서버', tile: '서버', icon: 'server', price: 360000, du: 64, su: 8000, ram: 512, idle: 21.6, slope: 57.6, gpu: { n: 8, vram: 80, train: 2720 }, wu: 1.836 },
};
export const ROLES = {
  founder: { name: '창업자', salary: 0, areas: null, factor: 1 },
  data: { name: '데이터 엔지니어', salary: 3, areas: ['data'], factor: 0.85, desc: '자료 준비를 동시에 하나 더, 자료 준비 시간 ×0.85' },
  ml: { name: 'ML 엔지니어', salary: 6, areas: ['model'], factor: 0.85, desc: '모델 준비를 동시에 하나 더, 모델 준비 시간 ×0.85' },
};
export const AREA = { data: '자료', model: '모델', ops: '운영' };
export const PREP = { brief: 2, routine: 5, advanced: 15, major: 45 };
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
  'R-D05': { name: '중복·출처 검사', pre: ['R-D03'], prep: 'routine', problem: '같은 문장이 여러 번 섞이면 모델이 한쪽으로 쏠립니다.', unlock: '중복 제거와 출처 태그', cost: '처리량 감소와 다양성 유지', evidence: '중복 제거 전후 분포' },
  'R-D06': { name: '자료 버전·계보', pre: ['R-D02'], prep: 'routine', problem: '어느 모델이 어떤 자료 버전으로 학습했는지 추적하기 어렵습니다.', unlock: '여러 버전의 계보·재사용 관리', cost: '관리 비용과 추적 가능성', evidence: '학습에 사용한 자료 버전 비교' },
  'R-T02': { name: '실험 재현 기록', pre: ['R-D06', 'R-E02'], prep: 'routine', problem: '같은 설정으로 다시 돌려도 같은 결과가 나오는지 확인할 수 없습니다.', unlock: '반복 재현·조건별 비교', cost: '실험 수와 재현 확인 비용', evidence: '구성 해시와 반복 결과' },
  'R-T04': { name: '옵티마이저 선택', pre: ['R-T03', 'R-T02'], prep: 'routine', problem: '큰 모델은 단순한 경사 하강만으로 안정적으로 수렴하지 않습니다.', unlock: 'SGD·Adam 계열 프리셋', cost: '수렴과 상태 메모리', evidence: '같은 조건의 설정 비교' },
  'R-T05': { name: '학습률 일정', pre: ['R-T04'], prep: 'routine', problem: '학습 초반에 크게 흔들리거나 후반에 너무 느려집니다.', unlock: 'warmup·감쇠 계획', cost: '초기 안정성과 진행 속도', evidence: '시간별 학습률·손실 기록' },
  'R-D07': { name: '토큰화·어휘', pre: ['R-D05', 'R-D06'], prep: 'routine', problem: '문장을 모델이 다룰 조각으로 나누는 규칙이 없습니다.', unlock: '토크나이저 버전', cost: '시퀀스 길이·어휘·호환성', evidence: '같은 문장의 토큰화 비교' },
  'R-A05': { name: '임베딩 표현', pre: ['R-T03', 'R-D07'], prep: 'routine', problem: '토큰 번호만으로는 비슷한 말끼리의 관계를 담을 수 없습니다.', unlock: '토큰·항목의 벡터 표현', cost: '어휘 크기와 메모리', evidence: '임베딩 사양과 토크나이저 연결' },
  'R-A07': { name: '어텐션·위치 정보', pre: ['R-A05'], prep: 'advanced', problem: '문장 안에서 멀리 떨어진 말의 관계와 순서를 담지 못합니다.', unlock: '관계와 순서의 표현', cost: '문맥 길이와 계산 비용', evidence: '순서가 다른 입력의 비교' },
  'R-A08': { name: 'Transformer 블록', pre: ['R-A07', 'R-T04'], prep: 'advanced', problem: '어텐션을 쌓아 큰 모델을 만들 설계 틀이 없습니다.', unlock: 'encoder·decoder 템플릿', cost: '깊이·폭·문맥 비용', evidence: '작은 블록 예비 실험' },
  'R-T07': { name: '자기지도 언어 목표', pre: ['R-A08', 'R-D07'], prep: 'routine', problem: '정답 라벨이 없는 문장 자료로 무엇을 배우게 할지 정하지 못했습니다.', unlock: '다음 토큰·마스킹 목표 구분', cost: '목적에 맞는 데이터 구성', evidence: '입력·타깃 생성 과정 확인' },
  'R-T08': { name: '언어 사전학습 계획', pre: ['R-T07', 'R-T05'], prep: 'advanced', problem: '모델 크기와 처리할 토큰 수를 어떻게 나눌지 모릅니다.', unlock: 'P·T 예산과 데이터 혼합', cost: '모델 크기와 처리 토큰 배분', evidence: '학습 계획과 별도 평가' },
  'R-E04': { name: '요인 비교 실험', pre: ['R-T02', 'R-E02'], prep: 'routine', problem: '여러 설정을 한꺼번에 바꾸면 무엇 때문에 좋아졌는지 모릅니다.', unlock: '한 요인만 바꾼 비교 보드', cost: '추가 실험비와 원인 해석', evidence: '한 요인만 바꾼 후보 비교' },
  'R-L01': { name: '지도 지시 학습', pre: ['R-T08', 'R-E04'], prep: 'advanced', problem: '기반 모델은 문장을 이어 쓰지만 고객이 원하는 형식으로 답하지 않습니다.', unlock: 'SFT 프로젝트', cost: '시연 품질과 행동 변화', evidence: '지시 과제와 기존 능력 평가' },
  'R-O07': { name: 'LoRA 어댑터', pre: ['R-T08', 'R-E04'], prep: 'advanced', problem: '기반 모델 전체를 다시 학습하기에는 메모리와 비용이 큽니다.', unlock: '기반 모델의 전문화(어댑터)', cost: '저비용 학습과 기반 의존성', evidence: '기반·어댑터 호환 확인' },
  'R-O02': { name: '모델 레지스트리', pre: ['R-D06', 'R-T02', 'R-O01'], prep: 'routine', problem: '어느 모델 버전이 어디에 배포됐는지 섞이기 시작합니다.', unlock: '버전·배포 별칭·다중 비교 관리', cost: '저장·관리와 롤백', evidence: '버전별 자료·설정·평가 연결' },
  'R-O09': { name: '검색 결합 RAG', pre: ['R-A05', 'R-L01', 'R-O02'], prep: 'advanced', problem: '제품 문서가 바뀔 때마다 모델을 다시 학습할 수는 없습니다.', unlock: '색인·검색·답변 파이프라인', cost: '갱신·검색 오류·지연', evidence: '검색과 생성의 분리 평가' },
  'R-E07': { name: '독립 출시 시험', pre: ['R-E04', 'R-D06'], prep: 'routine', problem: '여러 시험 묶음과 공개 이력을 관리하지 않으면 같은 시험을 반복해 맞추게 됩니다.', unlock: '다중 시험 묶음·공개 정책·이력 관리', cost: '신뢰와 공개 정책', evidence: '시험 버전·시도 이력' },
  'R-E08': { name: '회귀 평가 묶음', pre: ['R-E07', 'R-O02'], prep: 'routine', problem: '새 버전이 원래 하던 일을 잃었는지 한 번에 보기 어렵습니다.', unlock: '기존 능력 유지 평가', cost: '다양한 시험과 비용', evidence: '새 버전의 손익 분해' },
  'R-O11': { name: '운영 변화 감지', pre: ['R-O02', 'R-E04'], prep: 'routine', problem: '운영 중 자료가 바뀌어도 알아차리지 못합니다.', unlock: '드리프트·회귀 관찰', cost: '새 자료·평가·재학습 비용', evidence: '경보와 롤백·재학습 기록' },
  'R-X01': { name: '교사 모델 선정', pre: ['R-E07', 'R-O02'], prep: 'advanced', problem: '큰 모델이 정말 그 업무를 잘 가르칠 수 있는지 모릅니다.', unlock: '교사 적합성 평가', cost: '큰 규모와 실제 목표 능력', evidence: '과제별 교사 평가 기록' },
  'R-X02': { name: '증류 자료 설계', pre: ['R-X01', 'R-D05'], prep: 'advanced', problem: '교사가 만든 답에도 틀린 것이 섞여 있습니다.', unlock: '교사 출력·검증·출처 관리', cost: '생성 비용·다양성·오류', evidence: '이전 데이터셋 버전' },
  'R-X03': { name: '학생 학습', pre: ['R-X02', 'R-T04', 'R-E08'], prep: 'major', problem: '큰 모델은 현장 기기에 들어가지 않습니다.', unlock: '별도 학생 모델 생성', cost: '크기·학습 비용·능력 보존', evidence: '학생 독립 평가' },
  'R-X04': { name: '세대 계승', pre: ['R-X03', 'R-O11'], prep: 'major', problem: '다음 세대에 무엇을 넘길지 정할 기준이 없습니다.', unlock: '이전 패키지·새 연구소', cost: '초기 활용성과 성장 여지', evidence: '이전 범위·새 장비 적합성' },
  'R-C01': { name: '코드 전문 자료', pre: ['R-T08', 'R-D06'], prep: 'advanced', problem: '일반 문장 자료만으로는 코드 문법과 저장소 구조를 잘 다루지 못합니다.', unlock: '코드 특화 프로젝트', cost: '언어별 범위와 검증 자료', evidence: '저장소 단위 분할 기록' },
  'R-C02': { name: '실행 기반 코드 평가', pre: ['R-C01', 'R-E03'], prep: 'routine', problem: '그럴듯해 보이는 코드가 실제로 돌아가는지 모릅니다.', unlock: '격리된 테스트 평가', cost: '검증 비용·정답 누출', evidence: '독립 테스트 결과' },
  'R-C04': { name: '수정·디버깅 모델', pre: ['R-C02'], prep: 'advanced', problem: '오류를 고치다가 원래 되던 기능을 깨뜨립니다.', unlock: '패치·테스트 과제', cost: '수정 성공과 회귀 위험', evidence: '변경 전후 테스트·회귀 결과' },
  'R-E06': { name: '시각 평가', pre: ['R-V01', 'R-E03'], prep: 'routine', problem: '평균 정확도가 높아도 드문 흠집과 새 조명에서 놓칩니다.', unlock: '클래스·환경별 시각 평가', cost: '평균 점수와 놓침·오탐', evidence: '환경별 지표 보고서' },
  'R-V04': { name: '확산 생성', pre: ['R-V01', 'R-T04'], prep: 'advanced', problem: '분류 모델로는 새 이미지를 만들 수 없습니다.', unlock: '잡음 제거 생성 목표', cost: '생성 단계·품질·비용', evidence: '품질·다양성·조건별 평가' },
  'R-L05': { name: '긴 문맥 개발', pre: ['R-A08', 'R-E04'], prep: 'advanced', problem: '긴 문서가 입력 한도 안에 들어가도 중간 내용을 놓칩니다.', unlock: '문맥 확장 프로젝트', cost: '긴 입력·메모리·지연', evidence: '거리별 정보 이용 평가' },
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

  // ── v0.4 짧은 문장 자동 완성 (CT07 계열, CH03): 작은 Transformer 사전학습, WU 학습, VRAM 사전 검사 (PF04, J-B01~10) ──
  // pf: [V, H] = [NLL, 제한 구절 성공, 희귀 구절 성공]. 0.1B·짧은 문맥 기준, 크기·문맥 보정은 lmQ.
  lm: {
    kind: '문장 자동 완성', icon: 'model', base: 2000, demand: 8, price: 0.80, supr: 1, mem: 2, needsGpu: true, term: 1440, deadline: 720, reqDeadline: 30, retryFrom: 'L15', tokens: true,
    unlock: s => done(s, 'CT07') && hasGpu(s),
    metrics: c => [{ k: 'nll', label: '언어 손실(NLL)', low: true, limit: 2.52, d: 2, on: 'val' }, { k: 'lim', label: '제한 구절 성공', limit: 0.70, d: 3 },
      { k: 'rare', label: '희귀 구절 성공', limit: c.v === 'rare' ? 0.60 : null, d: 3 }],
    clients: [
      { name: '사내 메신저 자동 완성', icon: 'phone', v: 'base', ask: '직원들이 자주 쓰는 짧은 업무 문장을 앞부분만 쳐도 이어서 제안해 주세요.' },
      { name: '법률사무소 문서 작성', icon: 'book', v: 'rare', ask: '계약서 문구를 이어 써 주세요. 드물게 나오는 법률 용어를 틀리면 바로 티가 납니다.' },
      { name: '고객센터 답장 초안', icon: 'phone', v: 'long', ask: '고객이 보낸 긴 문의를 읽고 답장 문장을 이어 써 주세요.' },
      { name: '쇼핑몰 검색어 완성', icon: 'cart', v: 'base', ask: '검색창에 앞 글자만 쳐도 상품 검색어를 이어서 제안해 주세요.' },
      { name: '병원 진료 기록 보조', icon: 'shield', v: 'rare', ask: '진료 기록 문장을 이어 써 주세요. 드문 질환 이름이 정확해야 합니다.' },
    ],
    variants: {
      base: { note: '짧은 업무 문구가 대부분입니다. 앞 문맥 몇 단어면 충분합니다.', tok: ['내일', '▁오전', '▁회의', '는', '▁3', '시', '로'], next: [['▁미룹', 0.41], ['▁변경', 0.27], ['▁옮깁', 0.12]] },
      rare: { note: '대부분은 흔한 표현이지만, 드물게 나오는 전문 용어 구절을 틀리면 고객이 바로 알아챕니다. 희귀 구절 성공 ≥ 0.60도 봅니다.', tok: ['본', '▁계약', '의', '▁해제', '▁시', '▁을', '은'], next: [['▁위약', 0.33], ['▁손해', 0.29], ['▁상대', 0.08]] },
      long: { note: '앞 문단을 읽어야 이어 쓸 수 있는 긴 문장이 많습니다. 짧은 문맥에서는 앞부분 내용이 잘려 나갑니다.', tok: ['문의', '하신', '▁주문', '번호', '로', '▁확인', '해', '보니'], next: [['▁배송', 0.36], ['▁이미', 0.22], ['▁결제', 0.15]] },
    },
    quality: c => `검증 언어 손실 기준선(2.80) 대비 10% 이상 개선, 제한 구절 성공 ≥ 0.70${c.v === 'rare' ? ', 희귀 구절 성공 ≥ 0.60' : ''} (독립 시험), GPU 장비에서 서비스`,
    steps: [
      { id: 'L1', name: '역전파 기초 연구', prep: 'routine', area: 'model', research: 'R-T03', node: 'R-T03', icon: 'flask' },
      { id: 'L2', name: '다층 신경망 연구', prep: 'routine', area: 'model', research: 'R-A04', node: 'R-A04', icon: 'flask' },
      { id: 'L3', name: '학습 가속기 운용 연구', prep: 'routine', area: 'ops', research: 'R-H01', node: 'R-H01', icon: 'flask', terms: ['GPU'] },
      { id: 'L4', name: '중복·출처 검사 연구', prep: 'routine', area: 'data', research: 'R-D05', node: 'R-D05', icon: 'flask' },
      { id: 'L5', name: '자료 버전·계보 연구', prep: 'routine', area: 'data', research: 'R-D06', node: 'R-D06', icon: 'flask', terms: ['G27'] },
      { id: 'L6', name: '실험 재현 기록 연구', prep: 'routine', area: 'model', research: 'R-T02', node: 'R-T02', icon: 'flask' },
      { id: 'L7', name: '토큰화·어휘 연구', prep: 'routine', area: 'data', research: 'R-D07', node: 'R-D07', icon: 'flask', terms: ['G35', 'G36'] },
      { id: 'L8', name: '옵티마이저 선택 연구', prep: 'routine', area: 'model', research: 'R-T04', node: 'R-T04', icon: 'flask' },
      { id: 'L9', name: '학습률 일정 연구', prep: 'routine', area: 'model', research: 'R-T05', node: 'R-T05', icon: 'flask' },
      { id: 'L10', name: '임베딩 표현 연구', prep: 'routine', area: 'model', research: 'R-A05', node: 'R-A05', icon: 'flask', terms: ['G38'] },
      { id: 'L11', name: '어텐션·위치 정보 연구', prep: 'advanced', area: 'model', research: 'R-A07', node: 'R-A07', icon: 'flask', terms: ['G40'] },
      { id: 'L12', name: 'Transformer 블록 연구', prep: 'advanced', area: 'model', research: 'R-A08', node: 'R-A08', icon: 'flask', terms: ['G41'] },
      { id: 'L13', name: '자기지도 언어 목표 연구', prep: 'routine', area: 'model', research: 'R-T07', node: 'R-T07', icon: 'flask', terms: ['G49'] },
      { id: 'L14', name: '언어 사전학습 계획 연구', prep: 'advanced', area: 'model', research: 'R-T08', node: 'R-T08', icon: 'flask', terms: ['G49'] },
      { id: 'L15', name: '문장 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['G35', 'G25'],
        choice: { q: c => `${V(c).note} 학습 자료를 어떻게 꾸릴까요? 셋 다 2B 토큰을 처리합니다.`, groups: [{ key: 'corpus', options: [
          { id: 'A', label: '받은 자료 그대로', desc: '고유 1B 토큰 · 처리 2B. 정제·토큰화 40DU.' },
          { id: 'B', label: '분야 범위 보완', desc: '부족한 업무 분야 문장을 더 모아 고유 1.5B 토큰. +8DU.' },
          { id: 'C', label: '좁은 자료를 더 반복', desc: '핵심 분야만 고유 0.2B 토큰을 여러 번 학습. 자료 준비는 가장 쌉니다(-8DU).' },
        ] }], hint: '같은 양을 처리해도 무엇을 배웠는지가 다릅니다. 같은 문장을 반복해 학습하면 흔한 구절은 잘 맞히지만 드문 구절에는 약해집니다.' } },
      { id: 'L16', name: '자료 정제·토큰화', du: c => 40 + ({ A: 0, B: 8, C: -8 })[c.ch.corpus], icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·토큰@2`, `${c.client} 문장 · ${CORPUS[c.ch.corpus]} · 토크나이저 tok-b1 고정 · 검증·시험 문서 그룹 분리`); return '같은 문서가 훈련과 시험에 섞이지 않게 문서 그룹 단위로 나눴습니다.'; } },
      { id: 'L17', name: '모델 크기·문맥 길이', icon: 'model', terms: ['G39', 'G62'],
        choice: { q: '모델 크기와 문맥 길이를 정하세요. 실행 전 검사가 GPU 한 장의 메모리(VRAM)에 들어가는지 먼저 확인합니다.',
          groups: [{ key: 'size', label: '모델 크기 (처리 토큰 2B 고정)', options: (c, s) => Object.entries(SIZE).map(([id, z]) => ({ id, label: z.label,
            desc: `학습 ${lmWU(z.P, false)}WU · 학습 피크 ${memFull(z.P, false)}GB(짧은 문맥) · ${fitText(s, memFull(z.P, false))}` })) },
          { key: 'ctx', label: '문맥 길이', options: [
            { id: 'short', label: '짧은 문맥(256 토큰)', desc: '빠르고 메모리가 적습니다.' },
            { id: 'long', label: '긴 문맥(1024 토큰)', desc: '학습량 ×1.25, 활성값 메모리 ×1.6. 앞 문단까지 봅니다.' },
          ] }],
          check: (c, s) => memBlock(s, memFull(SIZE[c.ch.size].P, c.ch.ctx === 'long'), '이 크기·문맥의 전체 학습'),
          hint: '큰 모델은 같은 자료에서 손실이 조금 더 내려가지만, 학습량과 메모리가 크기에 비례해 늘어납니다. 자료 문제를 크기로 메우기는 어렵습니다.' } },
      { id: 'L18', name: '예비 실행', wu: c => lmWU(SIZE[c.ch.size].P, c.ch.ctx === 'long') * 0.01, mem: c => memFull(SIZE[c.ch.size].P, c.ch.ctx === 'long'), icon: 'gpu', terms: ['pilot', 'G62'],
        result: c => `예비 실행 통과: 학습 피크 ${memFull(SIZE[c.ch.size].P, c.ch.ctx === 'long')}GB가 GPU 한 장에 들어가고 손실이 내려갑니다. 본학습에서 이 진행분을 이어 씁니다.` },
      { id: 'L19', name: '본학습', wu: c => lmWU(SIZE[c.ch.size].P, c.ch.ctx === 'long') * 0.99, mem: c => memFull(SIZE[c.ch.size].P, c.ch.ctx === 'long'), icon: 'model', terms: ['WU', 'G69'],
        result: () => '본학습을 마치고 체크포인트를 저장했습니다.' },
      { id: 'L20', name: '검증 평가', du: 4, icon: 'eval', terms: ['NLL'],
        result: (c, s) => { const q = lmQ(c); addModel(s, { id: `${c.id}-${c.ch.corpus}${c.ch.size}@${c.attempt}`, c: c.id, name: lmName(c), kind: 'metric', m: { val: q.val } });
          return `검증: 언어 손실 ${q.val.nll} (기준선 2.80 대비 ${Math.round(((2.8 - q.val.nll) / 2.8) * 100)}% 개선) · 제한 구절 ${q.val.lim} · 희귀 구절 ${q.val.rare}`; } },
      { id: 'L21', name: '독립 시험', du: 4, icon: 'eval', terms: ['G30'],
        result: (c, s) => { model(s, `${c.id}-${c.ch.corpus}${c.ch.size}@${c.attempt}`).m.test = lmQ(c).test; },
        gate: c => { const { val, test } = lmQ(c), miss = [val.nll > 2.52 && '손실 개선', test.lim < 0.70 && '제한 구절', c.v === 'rare' && test.rare < 0.60 && '희귀 구절'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: 제한 구절 ${test.lim} · 희귀 구절 ${test.rare} · 시험 손실 ${test.nll}`); } },
      { id: 'L22', name: '배포 검사', du: 4, icon: 'server',
        result: c => { c.mem = svcMem(2, SIZE[c.ch.size].P); return `추론 서비스 승인 피크 ${c.mem}GB(동시 요청 2건), 요청당 ${c.supr}SU. 토크나이저와 함께 묶어 단독 실행을 확인했습니다.`; } },
      { id: 'L23', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true },
        result: (c, s) => { s.base = { cid: c.id, P: SIZE[c.ch.size].P, name: lmName(c) }; return `기반 모델 ${lmName(c)}을 다음 언어 의뢰에서 쓸 수 있습니다.`; } },
    ],
  },

  // ── v0.4 양식 변환 (CT08 계열, CH04): SFT 전체 학습 또는 LoRA 어댑터 (PF05, J-B11~19) ──
  // pf: A 기반 모델(조정 전) / narrow 좁은 SFT / mix 혼합 SFT, [V, H] = [형식, 의미 보존, 기존 기능]
  sft: {
    kind: '양식 변환', icon: 'filter', base: 2600, demand: 10, price: 1.20, supr: 1.5, mem: 4, needsGpu: true, term: 1440, deadline: 960, reqDeadline: 45, retryFrom: 'F3',
    unlock: s => done(s, 'CT08') && !!s.base && hasGpu(s),
    metrics: c => [{ k: 'fmt', label: '형식 정확도', limit: c.v === 'strict' ? 0.97 : 0.95, d: 2 }, { k: 'mean', label: '의미 보존', limit: 0.85, d: 2 },
      { k: 'keep', label: '기존 기능', limit: c.v === 'keep' ? 0.81 : null, d: 2 }],
    clients: [
      { name: '구매팀 사내 양식', icon: 'building', v: 'keep', ask: '직원이 자유롭게 쓴 요청을 구매 요청서 양식으로 바꿔 주세요. 원래 쓰던 사내 질문 답변도 그대로 써야 합니다.' },
      { name: '세무사무소 신고서 정리', icon: 'shield', v: 'strict', ask: '메모를 신고서 칸에 정확히 옮겨 주세요. 양식이 조금만 틀려도 반려됩니다.' },
      { name: '배달 앱 주문 메모', icon: 'bowl', v: 'only', ask: '손님이 쓴 주문 메모를 주방용 표준 형식으로만 바꿔 주면 됩니다.' },
      { name: '병원 접수 문진표', icon: 'shield', v: 'keep', ask: '환자가 쓴 증상 설명을 문진표 형식으로 바꿔 주세요. 기존 안내 답변 기능도 계속 씁니다.' },
    ],
    variants: {
      keep: { note: '양식 변환과 함께 기존 질문 답변 기능도 계속 씁니다. 기존 기능이 조정 전보다 5%p 넘게 떨어지면 안 됩니다(시험 ≥ 0.81).' },
      strict: { note: '양식이 조금만 틀려도 반려됩니다. 형식 정확도 ≥ 0.97이 필요하고, 기존 기능은 쓰지 않습니다.' },
      only: { note: '양식 변환만 씁니다. 기존 질문 답변 기능은 쓰지 않습니다.' },
    },
    pf: { A: [[0.71, 0.92, 0.88], [0.68, 0.90, 0.86]], narrow: [[0.99, 0.90, 0.76], [0.98, 0.88, 0.73]], mix: [[0.98, 0.92, 0.85], [0.96, 0.90, 0.83]] },
    quality: c => `형식 정확도 ≥ ${c.v === 'strict' ? '0.97' : '0.95'}, 의미 보존 ≥ 0.85${c.v === 'keep' ? ', 기존 기능 하락 ≤ 5%p' : ''} (독립 시험), GPU 장비에서 서비스`,
    steps: [
      { id: 'F1', name: '요인 비교 실험 연구', prep: 'routine', area: 'model', research: 'R-E04', node: 'R-E04', icon: 'flask' },
      { id: 'F2', name: '지도 지시 학습 연구', prep: 'advanced', area: 'model', research: 'R-L01', node: 'R-L01', icon: 'flask', terms: ['G51'] },
      { id: 'F3', name: '시연 자료 검수', prep: 'routine', area: 'data', icon: 'data', terms: ['G51', 'G54'],
        choice: { q: (c, s) => `${V(c).note} 기반 모델은 ${s.base ? s.base.name : '없음'}입니다.`, groups: [
          { key: 'mix', label: '학습 자료', options: [
            { id: 'narrow', label: '양식 예제만(좁은 SFT)', desc: '고객 양식 시연만 학습합니다. 자료 처리 8DU.' },
            { id: 'mix', label: '양식 예제 + 기존 과제 혼합', desc: '기존 질문 답변 예제를 섞어 같은 양을 학습합니다. 자료 처리 12DU.' },
          ] },
          { key: 'how', label: '학습 방법', options: (c, s) => { const P = s.base ? s.base.P : 0.1; return [
            { id: 'full', label: '전체 미세조정', desc: `모든 가중치를 학습. ${sftWU(P, false)}WU · 피크 ${memFull(P, false)}GB · ${fitText(s, memFull(P, false))}` },
            { id: 'lora', label: 'LoRA 어댑터', desc: `기반은 고정하고 작은 어댑터만 학습. ${s.nodes['R-O07'] ? '' : '연구 1개 + '}${sftWU(P, true)}WU · 피크 ${memLora(P)}GB · ${fitText(s, memLora(P))}` },
          ]; } }],
          check: (c, s) => { const P = s.base ? s.base.P : 0.1; return c.ch.how === 'full' ? memBlock(s, memFull(P, false), '기반 모델 전체 미세조정', 'LoRA 어댑터를 고르거나 ') : memBlock(s, memLora(P), 'LoRA 학습'); },
          hint: '좁은 예제만 학습하면 양식은 잘 맞추지만 원래 하던 일을 잊을 수 있습니다. 전체 학습과 LoRA의 품질 차이는 이 의뢰에서 크지 않고, 메모리와 학습량이 다릅니다.' } },
      { id: 'F4', name: 'LoRA 어댑터 연구', prep: 'advanced', area: 'model', research: 'R-O07', node: 'R-O07', icon: 'flask', when: c => c.ch.how === 'lora', terms: ['G54'] },
      { id: 'F5', name: '자료 혼합·토큰화', du: c => (c.ch.mix === 'mix' ? 12 : 8), icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·시연@2`, `${c.client} 양식 시연${c.ch.mix === 'mix' ? ' + 기존 과제 혼합' : ''} · tok-b1 · 평가 문항과 분리`); return '시연 자료와 평가 문항의 출처를 나눠 기록했습니다.'; } },
      { id: 'F6', name: 'SFT 학습', wu: (c, s) => sftWU(s.base.P, c.ch.how === 'lora'), mem: (c, s) => (c.ch.how === 'lora' ? memLora(s.base.P) : memFull(s.base.P, false)), icon: 'model', terms: ['WU', 'G62'],
        result: c => (c.ch.how === 'lora' ? '어댑터를 학습했습니다. 기반 모델은 바뀌지 않았고, 실행하려면 기반이 함께 있어야 합니다.' : '기반 모델 전체를 조정한 새 체크포인트를 저장했습니다.') },
      { id: 'F7', name: '검증 평가', du: 4, icon: 'eval',
        result: (c, s) => { const tri = v => ({ fmt: v[0], mean: v[1], keep: v[2] });
          addModel(s, { id: `${c.id}-A@${c.attempt}`, c: c.id, name: '기반 모델(조정 전)', base: true, kind: 'metric', m: { val: tri(TEMPLATES.sft.pf.A[0]) } });
          addModel(s, { id: `${c.id}-${c.ch.mix}@${c.attempt}`, c: c.id, name: `${MIX[c.ch.mix]} · ${c.ch.how === 'lora' ? 'LoRA' : '전체'}`, kind: 'metric', m: { val: tri(TEMPLATES.sft.pf[c.ch.mix][0]) } });
          return '조정 전 기반 모델과 같은 문항으로 형식·의미·기존 기능을 따로 쟀습니다.'; } },
      { id: 'F8', name: '독립 시험', du: 4, icon: 'eval', terms: ['G30'],
        result: (c, s) => { const tri = v => ({ fmt: v[0], mean: v[1], keep: v[2] });
          model(s, `${c.id}-A@${c.attempt}`).m.test = tri(TEMPLATES.sft.pf.A[1]); model(s, `${c.id}-${c.ch.mix}@${c.attempt}`).m.test = tri(TEMPLATES.sft.pf[c.ch.mix][1]); },
        gate: c => { const [f, m, k] = TEMPLATES.sft.pf[c.ch.mix][1], drop = Math.round((TEMPLATES.sft.pf.A[1][2] - k) * 100);
          const miss = [f < (c.v === 'strict' ? 0.97 : 0.95) && '형식', m < 0.85 && '의미 보존', c.v === 'keep' && drop > 5 && `기존 기능 ${drop}%p 하락`].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: 형식 ${f} · 의미 ${m} · 기존 기능 ${k} (조정 전 대비 ${drop}%p 하락)`); } },
      { id: 'F9', name: '배포 검사', du: 4, icon: 'server',
        result: (c, s) => { c.mem = svcMem(4, s.base.P); return `서비스 승인 피크 ${c.mem}GB${c.ch.how === 'lora' ? ' (기반 + 어댑터, 기반 모델이 함께 있어야 실행)' : ''}.`; } },
      { id: 'F10', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true } },
    ],
  },

  // ── v0.4 제품 안내 상담 (CT09 계열, CH04~05): SFT만 / 기본 RAG / 검색 개선 RAG (PF05 지원 업무, PF09) ──
  // pf: { V, H } = { solve 해결률, ung 근거 없는 답, ret 검색 성공 }
  rag: {
    kind: '제품 안내 상담', icon: 'book', base: 3200, demand: 12, price: 1.50, supr: 3, mem: 8, needsGpu: true, term: 1440, deadline: 1440, reqDeadline: 60, retryFrom: 'Q2',
    unlock: s => done(s, 'CT09') && !!s.base && hasGpu(s),
    metrics: [{ k: 'solve', label: '해결률', limit: 0.75, d: 2 }, { k: 'ung', label: '근거 없는 답', low: true, limit: 0.10, d: 2 }, { k: 'ret', label: '검색 성공', limit: null, d: 2 }],
    clients: [
      { name: '전자제품 고객 상담', icon: 'phone', v: 'changing', ask: '제품 안내 질문에 정확히 답해 주세요. 신제품과 설명서가 매주 바뀝니다.' },
      { name: '가구점 조립 안내', icon: 'building', v: 'stable', ask: '조립 설명서에 대한 고객 질문에 답해 주세요. 설명서는 거의 바뀌지 않습니다.' },
      { name: '통신사 요금제 상담', icon: 'phone', v: 'changing', ask: '요금제가 자주 바뀝니다. 최신 요금제 기준으로 답해 주세요.' },
      { name: '보험 약관 안내', icon: 'shield', v: 'stable', ask: '약관 내용에 대한 질문에 근거를 들어 답해 주세요.' },
    ],
    variants: {
      stable: { note: '안내 문서가 거의 바뀌지 않습니다. 독립 시험도 같은 문서 범위에서 냅니다.',
        pf: { sft: [{ solve: 0.84, ung: 0.06 }, { solve: 0.81, ung: 0.08 }], rag: [{ solve: 0.676, ung: 0.11, ret: 0.72 }, { solve: 0.66, ung: 0.12, ret: 0.70 }], ragx: [{ solve: 0.836, ung: 0.05, ret: 0.92 }, { solve: 0.82, ung: 0.06, ret: 0.90 }] } },
      changing: { note: '안내 문서가 매주 바뀝니다. 독립 시험에는 이번 주에 새로 나온 제품 질문이 들어갑니다.',
        pf: { sft: [{ solve: 0.84, ung: 0.06 }, { solve: 0.58, ung: 0.19 }], rag: [{ solve: 0.676, ung: 0.11, ret: 0.72 }, { solve: 0.66, ung: 0.12, ret: 0.70 }], ragx: [{ solve: 0.836, ung: 0.05, ret: 0.92 }, { solve: 0.82, ung: 0.06, ret: 0.90 }] } },
    },
    quality: () => '해결률 ≥ 0.75, 근거 없는 답 ≤ 0.10 (독립 시험 1,000문항), GPU 장비에서 서비스',
    steps: [
      { id: 'Q1', name: '모델 레지스트리 연구', prep: 'routine', area: 'ops', research: 'R-O02', node: 'R-O02', icon: 'flask', terms: ['G79'] },
      { id: 'Q2', name: '상담 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['G78', 'G26'],
        choice: { q: c => `${V(c).note} 제품 지식을 어떻게 넣을까요?`, groups: [{ key: 'way', options: (c, s) => { const P = s.base ? s.base.P : 0.1, lora = !!s.nodes['R-O07'], m = lora ? memLora(P) : memFull(P, false); return [
            { id: 'sft', label: '상담 자료로 추가 학습(SFT)', desc: `문서 내용을 가중치에 학습합니다. ${lora ? 'LoRA' : '전체 미세조정'} ${sftWU(P, lora)}WU · 피크 ${m}GB · ${fitText(s, m)}` },
            { id: 'rag', label: '검색 결합(RAG) · 기본 색인', desc: '문서를 조각내 색인하고 답할 때 찾아 넣습니다. 연구 1개 + 조각·색인 28DU.' },
            { id: 'ragx', label: '검색 결합(RAG) · 검색 개선', desc: '조각 크기·색인을 다듬어 정답 문서를 더 잘 찾게 합니다. 연구 1개 + 36DU.' },
          ]; } }],
          check: (c, s) => { if (c.ch.way !== 'sft') return null; const P = s.base.P, lora = !!s.nodes['R-O07']; return memBlock(s, lora ? memLora(P) : memFull(P, false), '상담 자료 추가 학습', lora ? '' : 'RAG를 고르거나 '); },
          hint: '가중치에 학습한 지식은 문서가 바뀌면 다시 학습해야 합니다. RAG는 색인만 새로 만들면 되지만, 검색이 정답 문서를 못 찾으면 생성기가 좋아도 답을 틀립니다.' } },
      { id: 'Q3', name: '검색 결합 RAG 연구', prep: 'advanced', area: 'model', research: 'R-O09', node: 'R-O09', icon: 'flask', when: c => c.ch.way !== 'sft', terms: ['G78'] },
      { id: 'Q4', name: '상담 자료 추가 학습', wu: (c, s) => sftWU(s.base.P, !!s.nodes['R-O07']), mem: (c, s) => (s.nodes['R-O07'] ? memLora(s.base.P) : memFull(s.base.P, false)), icon: 'model', when: c => c.ch.way === 'sft', terms: ['G51'],
        result: () => '이번 버전의 안내 문서를 가중치에 학습했습니다. 문서가 바뀌면 다시 학습해야 합니다.' },
      { id: 'Q5', name: '문서 조각 나누기', du: c => (c.ch.way === 'ragx' ? 24 : 16), icon: 'wrench', when: c => c.ch.way !== 'sft',
        result: (c, s) => { addData(s, `${c.id}·조각@2`, `${c.client} 안내 문서 조각 · 폐기 버전 제외 · 출처 위치 유지${c.ch.way === 'ragx' ? ' · 조각 크기 조정' : ''}`); return '폐기된 문서 버전은 빼고 출처 위치를 남겼습니다.'; } },
      { id: 'Q6', name: '색인 만들기', du: 12, accel: true, icon: 'data', when: c => c.ch.way !== 'sft', result: () => '임베딩으로 색인을 만들었습니다. 문서가 바뀌면 색인만 다시 만듭니다.' },
      { id: 'Q7', name: '검증 평가', du: 4, icon: 'eval',
        result: (c, s) => { const p = V(c).pf[c.ch.way][0]; addModel(s, { id: `${c.id}-${c.ch.way}@${c.attempt}`, c: c.id, name: WAYQ[c.ch.way], kind: 'metric', m: { val: p } });
          return `검증: 해결률 ${p.solve} · 근거 없는 답 ${p.ung}${p.ret != null ? ` · 검색 성공 ${p.ret}` : ''}`; } },
      { id: 'Q8', name: '독립 시험', du: 4, icon: 'eval', terms: ['G30'],
        result: (c, s) => { model(s, `${c.id}-${c.ch.way}@${c.attempt}`).m.test = V(c).pf[c.ch.way][1]; },
        gate: c => { const p = V(c).pf[c.ch.way][1], miss = [p.solve < 0.75 && '해결률', p.ung > 0.10 && '근거 없는 답'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: 해결률 ${p.solve} · 근거 없는 답 ${p.ung}${p.ret != null ? ` · 검색 성공 ${p.ret}` : ''} (기준 ≥ 0.75, ≤ 0.10)`); } },
      { id: 'Q9', name: '배포 검사', du: 4, icon: 'server',
        result: (c, s) => { c.mem = svcMem(8, s.base.P); return `서비스 승인 피크 ${c.mem}GB${c.ch.way === 'sft' ? '' : ', 검색 색인 6GB는 CPU 메모리에 상주'}.`; } },
      { id: 'Q10', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true } },
    ],
  },

  // ── v0.5 경량 학생 납품 (CT22 계열, CH07): 교사 출력 생성 → 검수 → 별도 학생 학습 → 같은 봉인 시험에서 교사·학생 비교 (PF10, J-D01~16) ──
  // PF10은 코드 세 업무 fixture다. 코드 경로가 아직 없어 같은 수치를 이 연구소의 언어 업무 세 가지에 쓴다(가안).
  distill: {
    kind: '경량 학생 납품', icon: 'chip', base: 3000, demand: 0, term: 0, deadline: 1920, retryFrom: 'D6', teacher: true,
    unlock: s => done(s, 'CT22') && !!s.base && hasGpu(s),
    metrics: [{ k: 't1', label: '짧은 문장 완성', limit: 0.80, d: 2 }, { k: 't2', label: '양식 변환', limit: 0.80, d: 2 }, { k: 't3', label: '제품 안내 짧은 답', limit: 0.80, d: 2 }],
    clients: [
      { name: '현장 오프라인 비서', icon: 'factory', v: 'field', ask: '공장 현장 기기에서 인터넷 없이 돌아가는 작은 비서가 필요합니다. 연구소의 큰 모델은 현장에 둘 수 없습니다.' },
      { name: '매장 키오스크 안내', icon: 'store', v: 'tiny', ask: '키오스크 기기의 메모리가 아주 작습니다. 그 안에서 짧은 안내를 해 주세요.' },
      { name: '물류 단말 도우미', icon: 'truck', v: 'field', ask: '물류 단말에서 양식 입력과 짧은 안내를 도와줄 작은 모델을 주세요.' },
      { name: '휴대용 점검 기기', icon: 'wrench', v: 'tiny', ask: '손바닥만 한 점검 기기에 넣을 모델이 필요합니다. 메모리가 0.35GB뿐입니다.' },
    ],
    variants: {
      field: { note: '현장 기기는 SBC급(메모리 8GB)입니다. 교사는 크고 비싸서 현장에 둘 수 없습니다.', ram: 8 },
      tiny: { note: '현장 기기 메모리가 0.35GB뿐입니다. 학생의 추론 피크가 이 안에 들어가야 합니다.', ram: 0.35 },
    },
    quality: c => `세 업무 모두 학생 ≥ 0.80, 교사 대비 유지율 ≥ 0.90 (같은 봉인 시험), 현장 기기 메모리 ${V(c).ram}GB 안에서 실행`,
    steps: [
      { id: 'D1', name: '독립 출시 시험 연구', prep: 'routine', area: 'model', research: 'R-E07', node: 'R-E07', icon: 'flask', terms: ['G30'] },
      { id: 'D2', name: '회귀 평가 묶음 연구', prep: 'routine', area: 'model', research: 'R-E08', node: 'R-E08', icon: 'flask' },
      { id: 'D3', name: '교사 모델 선정 연구', prep: 'advanced', area: 'model', research: 'R-X01', node: 'R-X01', icon: 'flask', terms: ['G72'] },
      { id: 'D4', name: '교사 검증', du: 4, icon: 'eval', terms: ['G72', 'G29'],
        result: (c, s) => { addModel(s, { id: `${c.id}-teacher@${c.attempt}`, c: c.id, name: `교사: ${teacherName(s)}`, base: true, kind: 'metric', m: { val: tri(TEACH[0]) } });
          return `교사 개발 검증: ${TEACH[0].join(' / ')}. 봉인 시험은 학생 후보를 고정한 뒤 교사와 학생을 함께 봅니다.`; } },
      { id: 'D5', name: '증류 자료 설계 연구', prep: 'advanced', area: 'data', research: 'R-X02', node: 'R-X02', icon: 'flask', terms: ['G71'] },
      { id: 'D6', name: '학생 설계', prep: 'routine', area: 'data', icon: 'data', terms: ['G73', 'G71'],
        choice: { q: c => `${V(c).note} 교사에게서 무엇을 어떻게 배우게 할까요?`, groups: [
          { key: 'cover', label: '전이 자료 범위', options: [
            { id: 'narrow', label: '교사 생성 자료만', desc: '교사가 자주 맞히는 유형 위주. 어려운 유형이 적습니다.' },
            { id: 'cover', label: '범위 보완', desc: '어려운 유형 질의를 넣고 실제 검증 자료 0.09B 토큰을 섞습니다. 처리량은 같은 0.25B 토큰.' },
          ] },
          { key: 'size', label: '학생 크기', options: c => Object.entries(STU).map(([id, z]) => ({ id, label: z.label,
            desc: `새 초기화 · 학습 ${z.wu}WU · 학습 피크 ${z.train}GB · 추론 피크 ${z.infer}GB${z.infer > V(c).ram ? ` (이 고객 기기 ${V(c).ram}GB 초과)` : ''}` })) },
          { key: 'check', label: '교사 출력 검수', options: [
            { id: 'verify', label: '자동 검증 + 표본 검수', desc: '틀린 출력(약 20%)을 거릅니다. 32DU + 검수 준비. 이미 쓴 생성 비용은 돌아오지 않습니다.' },
            { id: 'skip', label: '검수 생략', desc: '교사 출력을 그대로 학생 자료로 씁니다. 가장 빠릅니다.' },
          ] }],
          hint: '교사가 만든 답이라고 정답은 아닙니다. 학생을 키우는 것만으로 빠진 유형을 배우지 못하고, 현장 기기에 들어가지 않는 학생은 납품할 수 없습니다.' } },
      { id: 'D7', name: '교사 출력 생성', wu: 0.05, mem: 1.16, icon: 'gpu', terms: ['G72', 'WU'],
        result: (c, s) => { addData(s, `${c.id}·교사출력@1`, `교사 ${teacherName(s)} 출력 후보 0.2B 토큰 · 시험 문항 계보 제외`); return '교사 출력 후보 0.2B 토큰을 만들었습니다.'; } },
      { id: 'D8', name: '자동 검증', du: 32, icon: 'eval', when: c => c.ch.check === 'verify', result: () => '후보 0.2B 토큰 중 20%(0.04B)가 검증에서 떨어졌습니다. 이미 쓴 생성 비용은 돌아오지 않습니다.' },
      { id: 'D9', name: '표본 검수', prep: 'routine', area: 'data', icon: 'data', when: c => c.ch.check === 'verify',
        result: (c, s) => { addData(s, `${c.id}·승인자료@2`, '검수 통과 교사 출력 0.16B 토큰 · 거절 이력 보존'); return '틀린 출력을 걸렀습니다. 어려운 유형까지 버리지는 않았습니다.'; } },
      { id: 'D10', name: '학생 학습 연구', prep: 'major', area: 'model', research: 'R-X03', node: 'R-X03', icon: 'flask', terms: ['G73'] },
      { id: 'D11', name: '자료 혼합·토큰화', du: 24, icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·학생자료@3`, `학생 학습 자료 0.25B 토큰 · ${c.ch.cover === 'cover' ? '범위 보완 + 실제 검증 자료' : '교사 생성 자료만'}${c.ch.check === 'skip' ? ' · 검수 생략' : ''}`); return '거절한 출력과 시험 자료는 빼고 섞었습니다.'; } },
      { id: 'D12', name: '학생 예비 실행', wu: c => STU[c.ch.size].wu * 0.1, mem: c => STU[c.ch.size].train, icon: 'gpu', terms: ['pilot'] },
      { id: 'D13', name: '학생 본학습', wu: c => STU[c.ch.size].wu * 0.9, mem: c => STU[c.ch.size].train, icon: 'model', result: () => '교사 가중치를 잘라 받은 것이 아니라 새로 초기화한 학생을 따로 학습했습니다.' },
      { id: 'D14', name: '학생 검증 평가', du: 4, icon: 'eval',
        result: (c, s) => { const q = stuQ(c); addModel(s, { id: stuId(c), c: c.id, name: `학생: ${STU[c.ch.size].label} · ${c.ch.cover === 'cover' ? '범위 보완' : '좁은 자료'}${c.ch.check === 'skip' ? ' · 검수 생략' : ''}`, kind: 'metric', m: { val: q.val } });
          return `학생 개발 검증: ${[q.val.t1, q.val.t2, q.val.t3].join(' / ')}. 후보를 고정합니다.`; } },
      { id: 'D15', name: '교사·학생 봉인 시험', du: 8, icon: 'eval', terms: ['G30'],
        result: (c, s) => { model(s, `${c.id}-teacher@${c.attempt}`).m.test = tri(TEACH[1]); model(s, stuId(c)).m.test = stuQ(c).test; },
        gate: c => { const t = stuQ(c).test, r = retain(c), names = ['문장 완성', '양식 변환', '제품 안내'];
          const miss = ['t1', 't2', 't3'].flatMap((k, i) => [t[k] < 0.80 && `${names[i]} ${t[k]}`, r[i] < 0.90 && `${names[i]} 유지율 ${r[i].toFixed(3)}`]).filter(Boolean);
          return pass(!miss.length, `봉인 시험 ${miss.length ? `미달(${miss.join(', ')})` : '통과'}: 학생 ${[t.t1, t.t2, t.t3].join(' / ')} · 교사 ${TEACH[1].join(' / ')} · 유지율 ${r.map(x => x.toFixed(3)).join(' / ')}`); } },
      { id: 'D16', name: '현장 기기 점검', du: 2, icon: 'server', terms: ['G58'],
        gate: c => { const m = STU[c.ch.size].infer, ram = V(c).ram;
          return pass(m <= ram, m <= ram ? `현장 기기 통과: 추론 피크 ${m}GB ≤ ${ram}GB · 응답 p95 5초 · 요청당 약 0.02C. 교사 없이 단독 실행됩니다.` : `현장 기기 실행 불가: 추론 피크 ${m}GB > 기기 메모리 ${ram}GB`); } },
      { id: 'D17', name: '학생 납품', deliver: true, icon: 'check',
        result: (c, s) => { s.student = { cid: c.id, gen: s.generation || 1, size: c.ch.size, name: `${STU[c.ch.size].label}(${c.client})`, test: stuQ(c).test, infer: STU[c.ch.size].infer };
          return '독립 학생을 납품했습니다. 교사는 출처 기록으로만 남고 학생 실행에 필요하지 않습니다.'; } },
    ],
  },

  // ── v0.5 세대 계승 준비 (CH07, 선택): 보수 없는 연구소 내부 프로젝트. 전환은 연구 노트의 별도 버튼 (14 §3·§14, J-D17~18) ──
  legacy: {
    kind: '세대 계승 준비', icon: 'book', base: 0, demand: 0, term: 0, deadline: 2880, retryFrom: 'G3', internal: true,
    clients: [{ name: '우리 연구소', icon: 'building', v: 'own', ask: '다음 세대에 무엇을 넘길지 준비합니다. 준비해도 지금 연구소는 그대로이고, 새 세대 시작은 따로 결정합니다.' }],
    variants: { own: { note: '' } },
    quality: () => '보수 없음 · 선택 프로젝트',
    steps: [
      { id: 'G1', name: '운영 변화 감지 연구', prep: 'routine', area: 'ops', research: 'R-O11', node: 'R-O11', icon: 'flask' },
      { id: 'G2', name: '세대 계승 연구', prep: 'major', area: 'ops', research: 'R-X04', node: 'R-X04', icon: 'flask', terms: ['legacy'] },
      { id: 'G3', name: '계승 패키지 설계', prep: 'routine', area: 'ops', icon: 'book', terms: ['legacy', 'G73'],
        choice: { q: '다음 세대에 무엇을 중심으로 넘길까요? 하나만 고릅니다. 연구 지식과 계보는 어느 쪽이든 남습니다.', groups: [{ key: 'pkg', options: (c, s) => [
          { id: 'A', label: PKG.A, desc: `학생 ${s.student ? s.student.name : ''}을 새 연구소의 SBC에서 바로 서비스합니다(분당 3건 × 0.4C). 초반 수입이 생깁니다.` },
          { id: 'B', label: PKG.B, desc: '검증한 준비 절차를 가져가 모든 준비 시간이 ×0.75가 됩니다. 한 번 얻으면 유지되고, 세대마다 더 줄지는 않습니다.' },
          { id: 'C', label: PKG.C, desc: s.base ? `기반 모델 ${s.base.name}을 보관합니다. GPU 장비를 갖추면 언어 모델을 다시 학습하지 않고 양식 변환·상담 의뢰에 씁니다.` : '보관할 기반 모델이 없습니다.',
            blocked: s.base ? null : '보관할 기반 모델이 없습니다. 문장 자동 완성 의뢰를 먼저 납품하세요.' },
        ] }],
          hint: '모든 것을 최대로 가져갈 수는 없습니다. 초반 수입(A), 계속되는 준비 단축(B), 중반 언어 사업의 지름길(C) 중 하나입니다.' } },
      { id: 'G4', name: '패키지 검사', prep: 'brief', area: 'ops', icon: 'eval', deliver: true,
        result: (c, s) => { s.legacy = { pkg: c.ch.pkg, at: s.t }; return `패키지 "${PKG[c.ch.pkg]}" 준비 완료: 누락 없음, 새 연구소의 시작 장비(SBC)에서 실행 확인. 작업대의 "연구 노트"에서 새 세대를 시작할 수 있습니다. 시작하지 않아도 됩니다.`; } },
    ],
  },

  // ── v0.5 학생 현장 서비스: 계승 패키지 A로 새 세대에서 바로 돌아가는 서비스 (단계 없음) ──
  student: {
    kind: '학생 모델 현장 서비스', icon: 'chip', base: 0, demand: 3, price: 0.40, supr: 3, mem: 0.3, term: 1440, deadline: 1, internal: true,
    clients: [{ name: '현장 고객(학생 모델)', icon: 'store', v: 'x', ask: '이전 세대에서 독립 검증한 학생 모델로 현장 요청을 처리합니다.' }],
    variants: { x: { note: '' } },
    quality: () => '이전 세대의 봉인 시험 통과',
    steps: [],
  },

  // ── v0.10 짧은 코드 완성 (CT10 계열, CH04 코드 경로): 기반 언어 모델의 코드 적응, 격리된 실행 평가 (PF06, J-C01~13) ──
  code: {
    kind: '코드 완성', icon: 'code', base: 2800, demand: 10, price: 1.60, supr: 3, mem: 8, needsGpu: true, term: 1440, deadline: 1440, reqDeadline: 60, retryFrom: 'K3',
    unlock: s => done(s, 'CT10') && !!s.base && hasGpu(s),
    metrics: [{ k: 'new', label: '새 저장소 테스트', limit: 0.70, d: 2 }, { k: 'to', label: '시간 초과', low: true, limit: 0.05, d: 2 }, { k: 'old', label: '기존 기능 테스트', limit: null, d: 2 }],
    clients: [
      { name: '사내 개발팀 코드 제안', icon: 'building', v: 'repo', ask: '저장소 문맥을 보고 다음 코드를 제안해 주세요. 그럴듯한 코드 말고 돌아가는 코드가 필요합니다.' },
      { name: '코딩 학원 과제 도우미', icon: 'book', v: 'small', ask: '학생들이 쓰다 만 짧은 함수의 나머지를 채워 주세요. 과제마다 저장소가 다릅니다.' },
      { name: '쇼핑몰 개발 외주사', icon: 'cart', v: 'repo', ask: '프로젝트마다 구조가 다릅니다. 처음 보는 저장소에서도 테스트를 통과하는 제안이 필요합니다.' },
      { name: '설비 제어 스크립트팀', icon: 'factory', v: 'small', ask: '제어 스크립트의 빈 부분을 채워 주세요. 시간 안에 끝나지 않는 코드는 쓸 수 없습니다.' },
    ],
    variants: {
      repo: { note: '여러 저장소의 코드가 섞여 있습니다. 납품 시험은 훈련에 없던 저장소에서 냅니다.' },
      small: { note: '짧은 함수가 대부분이고 저장소마다 규칙이 다릅니다. 납품 시험은 처음 보는 저장소의 과제입니다.' },
    },
    quality: () => '새 저장소 테스트 통과 ≥ 0.70, 시간 초과 ≤ 0.05 (격리된 독립 시험, 후보 1개), GPU 장비에서 서비스',
    steps: [
      { id: 'K1', name: '코드 전문 자료 연구', prep: 'advanced', area: 'data', research: 'R-C01', node: 'R-C01', icon: 'flask', terms: ['G27'] },
      { id: 'K2', name: '실행 기반 코드 평가 연구', prep: 'routine', area: 'model', research: 'R-C02', node: 'R-C02', icon: 'flask', terms: ['exec'] },
      { id: 'K3', name: '코드 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['exec', 'G31'],
        choice: { q: (c, s) => `${V(c).note} 기반 모델 ${s.base ? s.base.name : '없음'}에 어떤 코드를 더 배우게 할까요?`, groups: [
          { key: 'code', label: '학습 자료', options: (c, s) => [
            { id: 'A', label: CODE.A, desc: `받은 저장소 묶음 그대로. 정리 16DU + 학습 ${adaptWU(s, 0.24)}WU.` },
            { id: 'B', label: CODE.B, desc: `공개 검사를 통과한 좁은 저장소의 코드를 반복합니다. 정리 12DU + 학습 ${adaptWU(s, 0.24)}WU. 검증 점수가 높게 나옵니다.` },
            { id: 'C', label: CODE.C, desc: `여러 저장소와 더 강한 기능 테스트를 모읍니다. 정리 24DU + 학습 ${adaptWU(s, 0.24)}WU.` },
          ] },
          { key: 'split', label: '분할', options: [
            { id: 'repo', label: '저장소 그룹 분할', desc: '같은 저장소와 복제된 코드는 훈련과 시험 중 한쪽에만 둡니다.' },
            { id: 'file', label: '파일 단위 무작위', desc: '구간 크기가 고르게 나옵니다.',
              blocked: '같은 저장소의 복제된 코드가 훈련과 시험에 함께 들어갑니다. 시험이 처음 보는 저장소를 대표하지 못합니다(복제 누출).' },
          ] }],
          check: (c, s) => adaptBlock(s, '코드 적응 학습'),
          hint: '공개 검사만 반복해 맞춘 코드는 검증에서 높게 나와도 처음 보는 저장소에서 떨어집니다. 실행 테스트가 그럴듯한 코드와 동작하는 코드를 가릅니다.' } },
      { id: 'K4', name: '저장소 정리·토큰화', du: c => ({ A: 16, B: 12, C: 24 })[c.ch.code], icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·코드@2`, `${c.client} 코드 · ${CODE[c.ch.code]} · 저장소 그룹 분할 · tok-b1`); return '복제 코드와 시험 저장소를 훈련 자료에서 뺐습니다.'; } },
      { id: 'K5', name: '코드 적응 학습', wu: (c, s) => adaptWU(s, 0.24), mem: (c, s) => adaptMem(s), icon: 'model', terms: ['WU', 'G62'],
        result: (c, s) => (s.nodes['R-O07'] ? '코드 어댑터를 학습했습니다. 기반 모델이 함께 있어야 실행됩니다.' : '기반 모델 전체를 코드 자료로 조정한 체크포인트를 저장했습니다.') },
      { id: 'K6', name: '실행 검증', du: 24, icon: 'eval', terms: ['exec'],
        result: (c, s) => { const p = CODEPF[c.ch.code][0]; addModel(s, { id: `${c.id}-${c.ch.code}@${c.attempt}`, c: c.id, name: `코드 · ${CODE[c.ch.code]}`, kind: 'metric', m: { val: p } });
          return `검증 테스트 실행: 새 과제 ${p.new} · 기존 기능 ${p.old} · 시간 초과 ${p.to}. 과제당 후보 1개로 셌습니다.`; } },
      { id: 'K7', name: '독립 시험', du: 32, icon: 'eval', terms: ['G30', 'exec'],
        result: (c, s) => { model(s, `${c.id}-${c.ch.code}@${c.attempt}`).m.test = CODEPF[c.ch.code][1]; },
        gate: c => codeGate(CODEPF[c.ch.code][1], false) },
      { id: 'K8', name: '배포 검사', du: 8, icon: 'server', result: (c, s) => { c.mem = svcMem(8, baseP(s)); return `서비스 승인 피크 ${c.mem}GB(동시 요청 4건), 요청당 ${c.supr}SU.`; } },
      { id: 'K9', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true } },
    ],
  },

  // ── v0.10 오류 수정 패치 (CT11 계열, CH04 코드 경로, 일회 납품): 새 테스트와 기존 회귀 테스트를 함께 (PF06, J-C06·C11~17) ──
  patch: {
    kind: '오류 수정 패치', icon: 'wrench', base: 3600, demand: 0, term: 0, deadline: 1440, retryFrom: 'P2',
    unlock: s => done(s, 'CT11') && !!s.base && hasGpu(s),
    metrics: [{ k: 'new', label: '새 테스트', limit: 0.70, d: 2 }, { k: 'old', label: '기존 회귀 테스트', limit: 0.95, d: 2 }, { k: 'to', label: '시간 초과', low: true, limit: 0.05, d: 2 }],
    clients: [
      { name: '결제 모듈 유지보수', icon: 'shield', v: 'legacy', ask: '결제 모듈의 오류 묶음을 고쳐 주세요. 고치다가 원래 되던 결제가 깨지면 안 됩니다.' },
      { name: '사내 도구 관리팀', icon: 'building', v: 'many', ask: '쌓인 오류 보고에 맞는 수정안을 만들어 주세요. 기존 테스트를 모두 지켜야 합니다.' },
      { name: '배송 일정 프로그램', icon: 'truck', v: 'legacy', ask: '배송 일정 계산 오류를 고쳐 주세요. 다른 계산이 바뀌면 현장이 멈춥니다.' },
    ],
    variants: {
      legacy: { note: '오래된 코드라 한 곳을 고치면 다른 기능이 깨지기 쉽습니다.' },
      many: { note: '저장소마다 오류 유형이 다릅니다. 납품 검사는 처음 보는 저장소의 오류 묶음입니다.' },
    },
    quality: () => '새 테스트 통과 ≥ 0.70, 기존 회귀 테스트 ≥ 0.95, 시간 초과 ≤ 0.05 (독립 검증기) · 일회 납품',
    steps: [
      { id: 'P1', name: '수정·디버깅 모델 연구', prep: 'advanced', area: 'model', research: 'R-C04', node: 'R-C04', icon: 'flask', terms: ['regtest'] },
      { id: 'P2', name: '패치 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['regtest', 'exec'],
        choice: { q: c => `${V(c).note} 어떤 자료로 수정 모델을 만들까요?`, groups: [{ key: 'code', options: (c, s) => [
          { id: 'A', label: PATCH.A, desc: '추가 학습 없이 지금 코드 모델로 수정안을 만듭니다. 가장 빠릅니다.' },
          { id: 'B', label: PATCH.B, desc: `보고된 실패 테스트만 통과하도록 같은 유형의 패치를 반복 학습. 정리 12DU + 학습 ${adaptWU(s, 0.06)}WU.` },
          { id: 'C', label: PATCH.C, desc: `여러 저장소의 패치와 기존 기능 테스트를 함께 학습·검사. 정리 24DU + 학습 ${adaptWU(s, 0.06)}WU.` },
        ] }],
          check: (c, s) => (c.ch.code === 'A' ? null : adaptBlock(s, '수정 모델 학습')),
          hint: '고친 오류의 테스트만 보면 다른 기능이 깨진 것을 놓칩니다. 기존 테스트까지 돌리는 검증은 시간이 들지만, 그 비용이 회귀를 잡습니다.' } },
      { id: 'P3', name: '패치 자료 정리', du: c => (c.ch.code === 'C' ? 24 : 12), icon: 'wrench', when: c => c.ch.code !== 'A',
        result: (c, s) => { addData(s, `${c.id}·패치@2`, `${c.client} 패치 · ${PATCH[c.ch.code]} · 기존·신규 테스트 분리 · 저장소 그룹 분할`); return '기존 테스트와 새 테스트를 나눠 기록했습니다.'; } },
      { id: 'P4', name: '수정 모델 학습', wu: (c, s) => adaptWU(s, 0.06), mem: (c, s) => adaptMem(s), icon: 'model', when: c => c.ch.code !== 'A', terms: ['WU'],
        result: () => '코드와 실패 테스트를 받아 수정안을 내는 체크포인트를 저장했습니다.' },
      { id: 'P5', name: '검증 실행', du: 24, icon: 'eval', terms: ['exec', 'regtest'],
        result: (c, s) => { const p = CODEPF[c.ch.code][0]; addModel(s, { id: `${c.id}-${c.ch.code}@${c.attempt}`, c: c.id, name: `수정 · ${PATCH[c.ch.code]}`, kind: 'metric', m: { val: p } });
          return `검증: 새 테스트 ${p.new} · 기존 회귀 ${p.old} · 시간 초과 ${p.to}`; } },
      { id: 'P6', name: '독립 검증기 시험', du: 32, icon: 'eval', terms: ['G30', 'regtest'],
        result: (c, s) => { model(s, `${c.id}-${c.ch.code}@${c.attempt}`).m.test = CODEPF[c.ch.code][1]; },
        gate: c => codeGate(CODEPF[c.ch.code][1], true) },
      { id: 'P7', name: '패키지 검사', du: 8, icon: 'server', result: () => '모델·토크나이저·실행 환경·보고서를 묶고 호환성을 확인했습니다.' },
      { id: 'P8', name: '납품 승인', deliver: true, icon: 'check', choice: { q: '수정 패키지를 납품합니다. 이 의뢰는 반복 서비스가 없습니다.', groups: [{ key: 'ok', options: [{ id: 'yes', label: '납품', desc: '일회금을 받고 의뢰를 마칩니다.' }] }] } },
    ],
  },

  // ── v0.10 제품 흠집 검사 (CT12 계열, CH04 이미지 경로): 드문 결함 recall과 정상 오탐 (PF07) ──
  defect: {
    kind: '흠집 검사', icon: 'camera', base: 3400, demand: 18, price: 1.00, supr: 2, mem: 6, needsGpu: true, term: 1440, deadline: 1440, reqDeadline: 30, retryFrom: 'E2',
    unlock: s => done(s, 'CT12') && hasGpu(s),
    metrics: [{ k: 'recall', label: '흠집 찾음(recall)', limit: 0.90, d: 2 }, { k: 'fpr', label: '정상 오탐률', low: true, limit: 0.08, d: 3 }],
    clients: [
      { name: '가전 부품 공장', icon: 'factory', v: 'rare', ask: '부품 사진에서 흠집을 찾아 주세요. 드문 흠집 하나를 놓치면 반품이 쏟아집니다.' },
      { name: '유리병 생산 라인', icon: 'factory', v: 'light', ask: '병의 금과 기포를 잡아 주세요. 라인마다 조명이 다릅니다.' },
      { name: '휴대폰 케이스 공장', icon: 'phone', v: 'rare', ask: '케이스 표면의 흠을 골라 주세요. 멀쩡한 제품을 버리는 것도 손해입니다.' },
    ],
    variants: {
      rare: { note: '흠집은 10장 중 1장꼴이고, 그중 드문 유형이 섞여 있습니다.' },
      light: { note: '라인마다 조명이 달라 같은 흠집도 다르게 보입니다. 시험은 새 라인의 사진입니다.' },
    },
    quality: () => '흠집 recall ≥ 0.90, 정상 오탐률 ≤ 0.08 (다른 촬영 배치, 흠집 100 · 정상 900장), GPU 장비에서 서비스',
    steps: [
      { id: 'E1', name: '시각 평가 연구', prep: 'routine', area: 'model', research: 'R-E06', node: 'R-E06', icon: 'flask', terms: ['recall', 'FPR'] },
      { id: 'E2', name: '흠집 사진 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['G26', 'recall', 'FPR'],
        choice: { q: c => `${V(c).note} 어떻게 준비할까요?`, groups: [
          { key: 'way', label: '자료·판정', options: [
            { id: 'A', label: '받은 사진 그대로', desc: '흔한 흠집 위주로 학습합니다. 전처리 16DU.' },
            { id: 'B', label: '같은 모델 + 판정 기준 낮추기', desc: '받은 사진으로 학습하고 판정 기준만 낮춰 더 많이 잡습니다. 전처리 16DU.' },
            { id: 'C', label: '드문 흠집·조명 보완', desc: '드문 유형과 조명별 실제 사진을 더 모으고 라벨을 두 번 검수합니다. +16DU.' },
          ] },
          { key: 'split', label: '분할', options: [
            { id: 'batch', label: '촬영 배치별 분할', desc: '같은 날·같은 라인에서 찍은 사진은 한쪽에만 둡니다.' },
            { id: 'random', label: '사진 단위 무작위', desc: '구간 크기가 고르게 나옵니다.',
              blocked: '같은 촬영 배치의 거의 같은 사진이 훈련과 시험에 함께 들어갑니다. 새 배치에서 얼마나 잡을지 알 수 없습니다.' },
          ] }],
          hint: '평균 정확도가 높아도 드문 흠집을 놓칠 수 있습니다. 기준만 낮추면 놓침은 줄지만 멀쩡한 제품을 버립니다. 증강한 사진은 새 원본으로 세지 않습니다.' } },
      { id: 'E3', name: '라벨 검수·전처리', du: c => (c.ch.way === 'C' ? 32 : 16), icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·사진@${c.attempt + 1}`, `${c.client} 사진 · ${DEFECT[c.ch.way]} · 촬영 배치별 분할 · 원본 @1 보존`); return c.ch.way === 'C' ? '드문 흠집 사진을 더하고 라벨을 두 사람이 확인했습니다.' : '촬영 배치가 훈련과 시험에 섞이지 않게 나눴습니다.'; } },
      { id: 'E4', name: 'CNN 학습', du: 120, accel: true, icon: 'model', result: () => '학습을 마치고 체크포인트를 저장했습니다.' },
      { id: 'E5', name: '유형별 검증', du: 8, icon: 'eval', terms: ['recall', 'FPR'],
        result: (c, s) => { const r = rf(DEFPF[c.ch.way][0]); addModel(s, { id: `${c.id}-${c.ch.way}@${c.attempt}`, c: c.id, name: `흠집 · ${DEFECT[c.ch.way]}`, kind: 'metric', m: { val: r } });
          return `검증: ${descRF(r)}. 놓친 흠집 ${100 - DEFPF[c.ch.way][0][0]}장 · 잘못 버린 정상품 ${DEFPF[c.ch.way][0][1]}장.`; } },
      { id: 'E6', name: '독립 시험', du: 8, icon: 'eval', terms: ['G30'],
        result: (c, s) => { model(s, `${c.id}-${c.ch.way}@${c.attempt}`).m.test = rf(DEFPF[c.ch.way][1]); },
        gate: c => { const r = rf(DEFPF[c.ch.way][1]), miss = [r.recall < 0.90 && 'recall', r.fpr > 0.08 && '오탐률'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: ${descRF(r)} (기준 recall ≥ 0.90, 오탐률 ≤ 0.08)`); } },
      { id: 'E7', name: '배포 검사', du: 4, icon: 'server', result: c => `GPU 메모리 ${c.mem}GB, 요청당 ${c.supr}SU로 실행 가능합니다.` },
      { id: 'E8', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true } },
    ],
  },

  // ── v0.10 카탈로그 이미지 생성 (CT13 계열, CH04 이미지 경로): 확산 생성, 조건·다양성·결함 (PF08) ──
  gen: {
    kind: '이미지 생성', icon: 'image', base: 4000, demand: 3, price: 6.00, supr: 15, mem: 18, needsGpu: true, term: 1440, deadline: 1920, reqDeadline: 180, retryFrom: 'I5',
    unlock: s => done(s, 'CT13') && hasGpu(s),
    metrics: [{ k: 'cond', label: '조건 일치', limit: 0.80, d: 2 }, { k: 'div', label: '다양성', limit: 0.60, d: 2 }, { k: 'bad', label: '결함', low: true, limit: 0.10, d: 2 }],
    clients: [
      { name: '가구 쇼핑몰 카탈로그', icon: 'building', v: 'catalog', ask: '제품 색과 소재는 그대로, 연출은 여러 가지로 카탈로그 사진을 만들어 주세요.' },
      { name: '꽃집 계절 홍보', icon: 'flower', v: 'season', ask: '계절마다 다른 분위기의 꽃다발 사진이 필요합니다. 주문한 꽃 종류는 정확해야 합니다.' },
      { name: '컵 브랜드 상세 페이지', icon: 'cup', v: 'catalog', ask: '컵 색과 로고 위치는 그대로, 배경과 구도는 다양하게 만들어 주세요.' },
    ],
    variants: {
      catalog: { note: '받은 사진 대부분이 흰 배경의 정면 사진입니다.' },
      season: { note: '받은 사진이 한 계절 분위기에 몰려 있습니다.' },
    },
    quality: () => '조건 일치 ≥ 0.80, 다양성 ≥ 0.60, 결함 ≤ 0.10 (고정 프롬프트 100개 독립 판정), GPU 장비에서 서비스',
    steps: [
      { id: 'I1', name: '자료 버전·계보 연구', prep: 'routine', area: 'data', research: 'R-D06', node: 'R-D06', icon: 'flask', terms: ['G27'] },
      { id: 'I2', name: '실험 재현 기록 연구', prep: 'routine', area: 'model', research: 'R-T02', node: 'R-T02', icon: 'flask' },
      { id: 'I3', name: '옵티마이저 선택 연구', prep: 'routine', area: 'model', research: 'R-T04', node: 'R-T04', icon: 'flask' },
      { id: 'I4', name: '확산 생성 연구', prep: 'advanced', area: 'model', research: 'R-V04', node: 'R-V04', icon: 'flask', terms: ['G46'] },
      { id: 'I5', name: '사진·설명 짝 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['G46', 'cond'],
        choice: { q: c => `${V(c).note} 어떻게 준비할까요?`, groups: [
          { key: 'way', label: '자료·생성 설정', options: [
            { id: 'A', label: '받은 사진 그대로', desc: '받은 사진과 설명으로 학습합니다. 검수·전처리 24DU.' },
            { id: 'B', label: '같은 모델 + 다양성 중심 생성 설정', desc: '받은 사진으로 학습하고, 만들 때 무작위성을 키워 여러 모습을 냅니다. 검수·전처리 24DU.' },
            { id: 'C', label: '조건·스타일 범위 보완', desc: '여러 배경·구도의 사진과 설명 짝을 더 모아 검수합니다. +16DU.' },
          ] },
          { key: 'seal', label: '시험 프롬프트', options: [
            { id: 'seal', label: '봉인해 두고 마지막에 한 번', desc: '개발에는 따로 정한 프롬프트 격자를 씁니다.' },
            { id: 'pick', label: '시험 프롬프트로 잘 나온 것 고르기', desc: '보기 좋은 결과만 골라 냅니다.',
              blocked: '시험 프롬프트로 결과를 골라 내면 독립 판정이 아니게 됩니다. 보기 좋은 몇 장은 대표 점수가 아닙니다.' },
          ] }],
          hint: '조건을 무시하고 무작위로 만들면 다양성만 오릅니다. 적은 스타일만 배우면 조건은 지키지만 비슷한 사진만 나옵니다.' } },
      { id: 'I6', name: '설명 짝 검수·전처리', du: c => (c.ch.way === 'C' ? 40 : 24), icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·사진설명@${c.attempt + 1}`, `${c.client} 사진·설명 짝 · ${GEN[c.ch.way]} · 원본 그룹 분리 · 시험 프롬프트 봉인`); return '잘못된 설명을 고치고, 같은 원본에서 나온 사진은 한쪽에만 뒀습니다.'; } },
      { id: 'I7', name: '확산 모델 학습', du: 240, accel: true, icon: 'model', terms: ['G46'], result: () => '잡음을 걷어 내는 과정을 학습한 체크포인트를 저장했습니다.' },
      { id: 'I8', name: '고정 격자 생성·검증', du: 12, icon: 'eval', terms: ['cond'],
        result: (c, s) => { const p = GENPF[c.ch.way][0]; addModel(s, { id: `${c.id}-${c.ch.way}@${c.attempt}`, c: c.id, name: `생성 · ${GEN[c.ch.way]}`, kind: 'metric', m: { val: p } });
          return `검증 격자 100장: ${descGen(p)} (스타일·구도 20가지 중 ${Math.round(p.div * 20)}가지)`; } },
      { id: 'I9', name: '독립 판정', du: 12, icon: 'eval', terms: ['G30', 'cond'],
        result: (c, s) => { model(s, `${c.id}-${c.ch.way}@${c.attempt}`).m.test = GENPF[c.ch.way][1]; },
        gate: c => { const p = GENPF[c.ch.way][1], miss = [p.cond < 0.80 && '조건', p.div < 0.60 && '다양성', p.bad > 0.10 && '결함'].filter(Boolean);
          return pass(!miss.length, `독립 판정 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: ${descGen(p)} (기준 ≥ 0.80, ≥ 0.60, ≤ 0.10)`); } },
      { id: 'I10', name: '배포 검사', du: 4, icon: 'server', result: c => `GPU 메모리 ${c.mem}GB(동시 요청 2건), 요청당 ${c.supr}SU. 생성 단계 수를 고정했습니다.` },
      { id: 'I11', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요?', service: true,
        hint: '요청당 15SU라 한 건이 무겁습니다. 다른 서비스와 같은 장비에 두면 연구가 느려집니다.' } },
    ],
  },

  // ── v0.10 긴 문서 요약 (CT14 계열, CH04 언어 경로): 입력 한도와 위치별 정보 활용은 다름 (PF12) ──
  long: {
    kind: '긴 문서 요약', icon: 'book', base: 4400, demand: 5, price: 4.00, supr: 9, mem: 32, needsGpu: true, term: 1440, deadline: 2160, reqDeadline: 180, retryFrom: 'W2',
    unlock: s => done(s, 'CT14') && !!s.base && vramMax(s) >= svcMem(32, baseP(s)),
    metrics: [{ k: 'front', label: '앞부분 정보', limit: 0.75, d: 2 }, { k: 'mid', label: '중간 정보', limit: 0.75, d: 2 }, { k: 'back', label: '뒷부분 정보', limit: 0.75, d: 2 },
      { k: 'ung', label: '근거 없는 내용', low: true, limit: 0.10, d: 2 }],
    clients: [
      { name: '법무팀 계약서 검토', icon: 'shield', v: 'contract', ask: '수십 쪽 계약서를 요약해 주세요. 중간 조항 하나를 빠뜨리면 큰일 납니다.' },
      { name: '건설사 공사 보고서', icon: 'building', v: 'report', ask: '긴 공사 보고서에서 앞·중간·끝의 핵심을 빠짐없이 뽑아 주세요.' },
      { name: '기술 문서 묶음 요약', icon: 'book', v: 'report', ask: '긴 기술 문서를 요약해 주세요. 근거 없는 내용을 지어내면 안 됩니다.' },
    ],
    variants: {
      contract: { note: '문서 하나가 약 6,000토큰이고, 중요한 조항이 중간에 자주 있습니다.' },
      report: { note: '문서 하나가 약 6,000토큰입니다. 결론은 끝에, 수치 근거는 중간에 있습니다.' },
    },
    quality: () => '앞·중간·뒤 정보 보존 각 ≥ 0.75, 근거 없는 내용 ≤ 0.10 (독립 문서 300건), 워크스테이션 이상 GPU에서 서비스(승인 피크 32GB)',
    steps: [
      { id: 'W1', name: '긴 문맥 개발 연구', prep: 'advanced', area: 'model', research: 'R-L05', node: 'R-L05', icon: 'flask', terms: ['G39', 'pos'] },
      { id: 'W2', name: '긴 문서 자료 확인', prep: 'routine', area: 'data', icon: 'data', terms: ['pos', 'G39'],
        choice: { q: c => `${V(c).note} 기반 모델은 1,024토큰 이하로 학습해 문서를 한 번에 받지 못합니다. 어느 경로든 먼저 입력 한도를 늘리는 적응 학습을 합니다. 어떻게 할까요?`, groups: [{ key: 'way', options: (c, s) => [
          { id: 'A', label: LONG.A, desc: `위치 설정만 8,192로 바꾸고 일반 긴 글로 짧게 적응합니다. 정리 8DU + 학습 ${adaptWU(s, 0.03)}WU.` },
          { id: 'B', label: LONG.B, desc: `더 긴 위치 설정으로 적응합니다. 정리 8DU + 학습 ${adaptWU(s, 0.045)}WU.` },
          { id: 'C', label: LONG.C, desc: `8,192로 늘리고, 정답 근거가 앞·중간·뒤에 고루 있는 문서로 학습합니다. 정리 24DU + 학습 ${adaptWU(s, 0.06)}WU.` },
        ] }],
          check: (c, s) => adaptBlock(s, '긴 문맥 적응 학습', true),
          hint: '문서가 한도 안에 다 들어가도 중간 정보를 잘 쓰는 것은 별개입니다. 한도를 더 늘리는 것은 더 잘 읽는 것과 다르고, 평균만 보면 중간 누락이 가려집니다.' } },
      { id: 'W3', name: '위치별 문서 정리', du: c => (c.ch.way === 'C' ? 24 : 8), icon: 'wrench',
        result: (c, s) => { addData(s, `${c.id}·문서@2`, `${c.client} 긴 문서 · ${LONG[c.ch.way]} · 문서 그룹 분리 · tok-b1`); return '시험 문서와 같은 원본은 훈련에서 뺐습니다.'; } },
      { id: 'W4', name: '긴 문맥 적응 학습', wu: (c, s) => adaptWU(s, ({ A: 0.03, B: 0.045, C: 0.06 })[c.ch.way]), mem: (c, s) => adaptMem(s, true), icon: 'model', terms: ['WU', 'G62'],
        result: c => `입력 한도를 ${c.ch.way === 'B' ? '32,768' : '8,192'}로 늘린 새 버전을 저장했습니다. 한도가 늘었다고 품질이 오르는 것은 아니라서 새로 평가합니다.` },
      { id: 'W5', name: '위치별 검증', du: 8, icon: 'eval', terms: ['pos'],
        result: (c, s) => { const p = LONGPF[c.ch.way][0]; addModel(s, { id: `${c.id}-${c.ch.way}@${c.attempt}`, c: c.id, name: `긴 문서 · ${LONG[c.ch.way]}`, kind: 'metric', m: { val: p } });
          return `검증: ${descLong(p)} · 세 위치 평균 ${r2((p.front + p.mid + p.back) / 3)}`; } },
      { id: 'W6', name: '독립 시험', du: 8, icon: 'eval', terms: ['G30', 'pos'],
        result: (c, s) => { model(s, `${c.id}-${c.ch.way}@${c.attempt}`).m.test = LONGPF[c.ch.way][1]; },
        gate: c => { const p = LONGPF[c.ch.way][1], miss = [p.front < 0.75 && '앞', p.mid < 0.75 && '중간', p.back < 0.75 && '뒤', p.ung > 0.10 && '근거 없는 내용'].filter(Boolean);
          return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: ${descLong(p)} (기준 각 ≥ 0.75, ≤ 0.10)`); } },
      { id: 'W7', name: '배포 검사', du: 8, icon: 'server',
        result: (c, s) => { c.mem = svcMem(32, baseP(s)); return `서비스 승인 피크 ${c.mem}GB(문서 6,144토큰 · 동시 요청 4건의 KV 캐시 포함). GPU 한 장 ${c.mem}GB 이상인 워크스테이션·GPU 서버에서만 실행됩니다.`; } },
      { id: 'W8', name: '납품·배포 승인', deliver: true, icon: 'server', choice: { q: '어느 GPU 장비에서, 장비 시간의 몇 %를 이 서비스에 예약할까요? GPU 한 장의 메모리가 승인 피크보다 커야 합니다.', service: true } },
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

// v0.4 언어 모델: 크기·학습량·메모리 (09 §4·§6, 카탈로그06 MEM-BT·MEM-BL 형식). 0.4B·1B 확장과 크기 보정은 mvp 가안
export const SIZE = { s1: { P: 0.1, label: '0.1B (1억 파라미터)' }, s4: { P: 0.4, label: '0.4B (4억 파라미터)' }, s10: { P: 1, label: '1B (10억 파라미터)' } };
const r2 = v => Math.round(v * 100) / 100;
const lmWU = (P, long) => r2(1.2 * (P / 0.1) * (long ? 1.25 : 1));                // 6PT: 0.1B × 2B 토큰 = 1.2WU, 긴 문맥 k_context 1.25
const sftWU = (P, lora) => +(0.03 * (P / 0.1) * (lora ? 0.7 : 1)).toFixed(3);       // J-B15: .03WU × k_method .70 (어댑터 P로 계산하지 않음)
export const memFull = (P, long) => r2((18 * P + 12 * P * (long ? 1.6 : 1) + 0.4) * 1.1);   // 상태 18B/P + 활성값 + 작업 공간, 여유 1.1 (MEM-BT 3.74)
export const memLora = P => r2((10 * P + 0.318) * 1.1);                              // 고정 기반 2B/P + 어댑터 상태 + 활성값 8B/P + 작업 공간 (MEM-BL 1.45)
const svcMem = (base, P) => r2(base + 5 * (P - 0.1));                                // 서비스 승인 피크: 카탈로그05 Q07·Q08·Q09 + 크기 보정
const vramMax = s => Math.max(0, ...s.devices.filter(d => d.ready && HW[d.type].gpu).map(d => HW[d.type].gpu.vram));
const needHw = mem => Object.values(HW).find(hw => hw.gpu && hw.gpu.vram >= mem);
const fitText = (s, mem) => (vramMax(s) >= mem ? '보유 GPU에 들어감' : `보유 GPU 부족(${needHw(mem)?.name ?? '더 큰 장비'} 이상)`);
// 실행 전 메모리 검사 (09 §6.4): 피크(여유 포함)가 GPU 한 장의 VRAM을 넘으면 계획 단계에서 막는다
const memBlock = (s, mem, what, alt = '') => { const m = vramMax(s); return m >= mem ? null
  : `${what} 피크 ${mem}GB(여유 10% 포함)가 보유한 GPU 한 장의 메모리 ${m}GB보다 큽니다. ${alt}${needHw(mem)?.name ?? '더 큰 장비'} 이상을 갖춘 뒤 다시 고르세요. 여러 장의 메모리는 한 공간으로 합쳐지지 않습니다.`; };
const CORPUS = { A: '받은 자료 그대로', B: '분야 범위 보완', C: '좁은 자료 반복' };
const MIX = { narrow: '양식 예제만', mix: '양식 + 기존 과제 혼합' };
const WAYQ = { sft: '상담 자료 SFT', rag: 'RAG · 기본 색인', ragx: 'RAG · 검색 개선' };
const LMPF = { A: [[2.47, 0.70, 0.55], [2.55, 0.68, 0.52]], B: [[2.32, 0.78, 0.68], [2.40, 0.75, 0.65]], C: [[2.35, 0.73, 0.46], [2.43, 0.70, 0.42]] };   // PF04 [V, H]
const SIZEQ = { s1: [0, 0, 0], s4: [-0.04, 0.01, 0.02], s10: [-0.07, 0.015, 0.04] };   // 같은 2B 토큰에서 큰 모델의 작은 개선 (가안)
function lmQ(c) {
  const cut = c.v === 'long' && c.ch.ctx !== 'long' ? [0.05, -0.08, -0.04] : [0, 0, 0], z = SIZEQ[c.ch.size];   // 긴 문장 고객에 짧은 문맥: 앞부분이 잘림
  const f = ([n, l, r]) => ({ nll: r2(n + z[0] + cut[0]), lim: +(l + z[1] + cut[1]).toFixed(3), rare: +(r + z[2] + cut[2]).toFixed(3) });
  return { val: f(LMPF[c.ch.corpus][0]), test: f(LMPF[c.ch.corpus][1]) };
}
// v0.5 증류: PF10 교사 V·H와 학생 구성(작은/큰 × 좁은/보완). 큰 학생 + 범위 보완(s4cover)과 검수 생략 보정은 가안
const TEACH = [[0.94, 0.90, 0.86], [0.92, 0.88, 0.84]];
const DPF = { s2narrow: [[0.90, 0.80, 0.74], [0.88, 0.76, 0.70]], s2cover: [[0.88, 0.84, 0.82], [0.85, 0.82, 0.80]],
  s4narrow: [[0.92, 0.81, 0.79], [0.90, 0.79, 0.78]], s4cover: [[0.93, 0.87, 0.85], [0.91, 0.86, 0.83]] };
// 학생 피크: 카탈로그06 MEM-DT·MEM-DI(0.02B), 0.04B는 같은 식을 두 배 크기로
const STU = { s2: { P: 0.02, label: '0.02B 학생', wu: 0.03, train: 0.97, infer: 0.3 }, s4: { P: 0.04, label: '0.04B 학생', wu: 0.06, train: 1.72, infer: 0.38 } };
const tri = v => ({ t1: v[0], t2: v[1], t3: v[2] });
function stuQ(c) {   // 검수를 생략하면 교사의 틀린 답까지 배운다: 검증 -0.03, 시험 -0.05
  const b = DPF[c.ch.size + c.ch.cover], k = c.ch.check === 'skip';
  return { val: tri(b[0].map(x => r2(x - (k ? 0.03 : 0)))), test: tri(b[1].map(x => r2(x - (k ? 0.05 : 0)))) };
}
const retain = c => { const t = stuQ(c).test; return [t.t1 / TEACH[1][0], t.t2 / TEACH[1][1], t.t3 / TEACH[1][2]]; };
const stuId = c => `${c.id}-${c.ch.size}${c.ch.cover}${c.ch.check}@${c.attempt}`;
const teacherName = s => `${s.base ? s.base.name : '기반 모델'}${s.nodes['R-L01'] ? ' + 지시 학습' : ''}`;
// 모델·자료 화면의 묶음: 의뢰 종류를 필요한 장비 단계로 (게시판에는 섞여 들어와도 기록은 종류별로)
// v0.10 CH04 전문화: 코드(PF06)·흠집(PF07)·생성(PF08)·긴 문서(PF12). 수치는 카탈로그07의 [V, H] 그대로
const CODE = { A: '기본 코드 혼합', B: '공개 검사에 맞춘 좁은 반복', C: '저장소 범위·검사 보완' };
const CODEPF = { A: [{ new: 0.60, old: 0.99, to: 0.03 }, { new: 0.54, old: 0.98, to: 0.04 }], B: [{ new: 0.95, old: 0.98, to: 0.01 }, { new: 0.62, old: 0.90, to: 0.03 }],
  C: [{ new: 0.80, old: 0.97, to: 0.02 }, { new: 0.76, old: 0.96, to: 0.03 }] };
const PATCH = { A: '코드 모델 그대로', B: '공개 실패 테스트에 맞춘 반복', C: '패치 범위·회귀 검사 보완' };
const DEFECT = { A: '받은 사진 그대로', B: '판정 기준만 낮춤', C: '드문 흠집·조명 보완' };
const DEFPF = { A: [[74, 18], [70, 20]], B: [[94, 85], [92, 90]], C: [[94, 42], [93, 45]] };
const GEN = { A: '받은 사진 그대로', B: '다양성 중심 생성 설정', C: '조건·스타일 범위 보완' };
const GENPF = { A: [{ cond: 0.90, div: 0.40, bad: 0.06 }, { cond: 0.88, div: 0.35, bad: 0.08 }], B: [{ cond: 0.75, div: 0.90, bad: 0.13 }, { cond: 0.72, div: 0.85, bad: 0.15 }],
  C: [{ cond: 0.87, div: 0.75, bad: 0.05 }, { cond: 0.84, div: 0.70, bad: 0.07 }] };
const LONG = { A: '8,192로 늘리기만', B: '32,768까지 늘리기', C: '8,192 + 위치별 자료 보완' };
const LONGPF = { A: [{ front: 0.96, mid: 0.52, back: 0.95, ung: 0.12 }, { front: 0.94, mid: 0.48, back: 0.93, ung: 0.14 }],
  B: [{ front: 0.97, mid: 0.55, back: 0.96, ung: 0.11 }, { front: 0.95, mid: 0.51, back: 0.94, ung: 0.13 }],
  C: [{ front: 0.91, mid: 0.84, back: 0.90, ung: 0.06 }, { front: 0.89, mid: 0.80, back: 0.88, ung: 0.07 }] };
// 기반 언어 모델에 더 학습: LoRA 연구가 있으면 어댑터(학습량 ×0.7, J-B15와 같은 계수), 없으면 전체 미세조정. 긴 문맥은 활성값 ×1.6
const baseP = s => (s.base ? s.base.P : 0.1);
const adaptWU = (s, w) => +(w * (baseP(s) / 0.1) * (s.nodes['R-O07'] ? 0.7 : 1)).toFixed(3);
const adaptMem = (s, long = false) => (s.nodes['R-O07'] ? memLora(baseP(s)) : memFull(baseP(s), long));
const adaptBlock = (s, what, long = false) => memBlock(s, adaptMem(s, long), what, s.nodes['R-O07'] ? '' : 'LoRA 어댑터 연구(양식 변환 의뢰)를 먼저 하거나 ');
const codeGate = (p, old) => { const miss = [p.new < 0.70 && '새 테스트', old && p.old < 0.95 && '기존 회귀', p.to > 0.05 && '시간 초과'].filter(Boolean);
  return pass(!miss.length, `독립 시험 ${miss.length ? `미달(${miss.join('·')})` : '통과'}: 새 테스트 ${p.new} · 기존 기능 ${p.old} · 시간 초과 ${p.to} (기준 ≥ 0.70${old ? ', 기존 ≥ 0.95' : ''}, 시간 초과 ≤ 0.05)`); };
const descGen = p => `조건 일치 ${p.cond} · 다양성 ${p.div} · 결함 ${p.bad}`;
const descLong = p => `앞 ${p.front} · 중간 ${p.mid} · 뒤 ${p.back} · 근거 없는 내용 ${p.ung}`;

export const TIERS = [
  { name: '입문 · SBC', tpls: ['reg'] },
  { name: '기본 · SBC·미니PC', tpls: ['clean', 'cls', 'region'] },
  { name: '신경망 · 미니PC·GPU PC', tpls: ['mlp', 'vision'] },
  { name: '언어 모델 · GPU PC·워크스테이션', tpls: ['lm', 'sft', 'rag', 'distill'] },
  { name: '전문화 · GPU PC·워크스테이션', tpls: ['code', 'patch', 'defect', 'gen', 'long'] },
  { name: '연구소 내부', tpls: ['legacy', 'student'] },
];
export const PKG = { A: '작은 학생 중심', B: '자료·레시피 중심', C: '큰 모델 보관' };
// 교사 출력 검수 카드 (25 §5.2 형식, 이 연구소의 언어 업무로 바꾼 창작 예시)
export const CARDS = [['g01', '짧은 문장 완성', '회의 일정 문장을 자연스럽게 이음', true], ['g02', '양식 변환', '요청서 칸을 모두 채움', true], ['g03', '제품 안내', '설명서 근거를 인용', true],
  ['g04', '양식 변환', '수량 단위를 바꿔 적음', false], ['g05', '짧은 문장 완성', '고유명사 철자 유지', true], ['g06', '제품 안내', '단종 제품의 옛 가격을 답함', false]];
const lmName = c => `${SIZE[c.ch.size].label.split(' ')[0]} · ${CORPUS[c.ch.corpus]} · ${c.ch.ctx === 'long' ? '긴 문맥' : '짧은 문맥'}`;

// 이야기 계약: 카탈로그05의 보수·수요를 그대로 쓴다. 해금 조건(after)을 채우면 게시판에 오른다.
const done = (s, id) => (!!s.c[id] && s.c[id].state === 'done') || (s.known || []).includes(id);
export const storyDone = done;
export const STORY = {
  CT01: { tpl: 'reg', client: 0, reward: 1000, demand: 6, after: () => true },
  CT03: { tpl: 'clean', client: 0, reward: 1200, after: s => done(s, 'CT01') },
  CT02: { tpl: 'cls', client: 0, reward: 1600, demand: 8, after: s => done(s, 'CT01') },
  CT04: { tpl: 'region', client: 0, reward: 3200, demand: 10, after: s => done(s, 'CT02') && done(s, 'CT03') },
  CT05: { tpl: 'mlp', client: 0, reward: 4800, demand: 12, after: s => done(s, 'CT04') },
  CT06: { tpl: 'vision', client: 0, reward: 4800, demand: 8, after: s => done(s, 'CT05') && hasGpu(s) },
  CT07: { tpl: 'lm', client: 0, reward: 6000, demand: 8, after: s => done(s, 'CT05') && hasGpu(s) },
  CT08: { tpl: 'sft', client: 0, reward: 8000, demand: 10, after: s => done(s, 'CT07') },
  CT09: { tpl: 'rag', client: 0, reward: 10000, demand: 12, after: s => done(s, 'CT08') },
  CT22: { tpl: 'distill', client: 0, reward: 24000, after: s => done(s, 'CT09') },
  // v0.10 CH04 전문화: 코드(CT10→11)·이미지(CT12→13)·긴 문서(CT14). 한 경로만 끝내도 다음 장으로 갈 수 있음
  CT10: { tpl: 'code', client: 0, reward: 10000, demand: 10, after: s => done(s, 'CT07') },
  CT11: { tpl: 'patch', client: 0, reward: 14000, after: s => done(s, 'CT10') },
  CT12: { tpl: 'defect', client: 0, reward: 14000, demand: 18, after: s => done(s, 'CT06') },
  CT13: { tpl: 'gen', client: 0, reward: 16000, demand: 3, after: s => done(s, 'CT12') },
  CT14: { tpl: 'long', client: 0, reward: 18000, demand: 5, after: s => done(s, 'CT08') },
  // 계승 준비: 이번 세대에서 학생을 납품했고 아직 패키지를 준비하지 않았을 때. 세대마다 다시 열린다
  LG: { tpl: 'legacy', client: 0, reward: 0, after: s => !!s.student && s.student.gen === (s.generation || 1) && !s.legacy },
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
  ['G35', '토큰', 'Token', '토크나이저가 입력을 나눈 표현 단위.', '입력 길이·학습량(처리 토큰 수) 계산.', '글자·단어와 항상 일치하지 않음.'],
  ['G36', '토크나이저', 'Tokenizer', '입력을 토큰으로 변환하는 규칙·모델.', '언어 모델과 함께 고정해 묶음.', '기존 모델에서 바꾸면 호환되지 않을 수 있음.'],
  ['G38', '임베딩', 'Embedding', '토큰·항목을 수치 벡터로 표현한 것.', '언어 모델 입력, RAG 색인.', '벡터에 의미가 사전처럼 완전히 저장되는 것은 아님.'],
  ['G39', '문맥 길이', 'Context length', '한 번에 다루는 입력·출력 범위의 길이.', '긴 문장 고객, 학습량·메모리 부담.', '길이만 늘린다고 이해 능력이 보장되지 않음.'],
  ['G40', '어텐션', 'Attention', '입력 표현 사이의 관련성을 계산해 정보를 결합하는 방법.', 'Transformer의 핵심 구성.', '사람의 집중과 같은 과정이 아니고, 그림이 모델의 생각 전체를 설명하지 않음.'],
  ['G41', 'Transformer', 'Transformer', '어텐션을 중심으로 구성하는 신경망 구조 계열.', '문장 자동 완성의 기반 모델.', '학습 목적이나 옵티마이저 이름이 아님.'],
  ['G49', '사전학습', 'Pretraining', '넓은 자료로 기반 표현·능력을 학습하는 과정.', '다음 토큰 맞히기로 기반 모델 학습.', '이후 제품화·평가가 자동으로 끝나지 않음.'],
  ['G51', '지도 미세조정(SFT)', 'Supervised fine-tuning', '바람직한 입력·출력 예제로 모델을 조정.', '양식 변환·상담 의뢰.', '새 기반 모델을 처음부터 만드는 것과 다름.'],
  ['G54', 'LoRA', 'Low-rank adaptation', '기반 가중치를 고정하고 작은 어댑터만 학습하는 방법.', '메모리가 적은 장비에서 큰 기반 모델 전문화.', '기반 모델 없이 어댑터만으로 실행되지 않음. 학습량이 어댑터 크기만큼 줄지도 않음.'],
  ['G62', 'VRAM', 'GPU memory', '가속기(GPU)에서 쓰는 메모리.', '학습 피크가 GPU 한 장에 들어가야 실행. 실행 전 검사로 막음.', '여러 장의 용량이 자동으로 한 공간이 되지 않음.'],
  ['G78', 'RAG', 'Retrieval-augmented generation', '검색한 자료를 생성 모델의 입력에 넣어 답하는 구성.', '문서가 자주 바뀌는 상담 의뢰.', '검색이 틀리면 답도 틀림. 검색할 때마다 가중치가 학습되는 것은 아님.'],
  ['G79', '모델 레지스트리', 'Model registry', '모델 버전·구성·평가·배포 관계를 관리하는 기록.', '어떤 버전이 어디에 쓰이는지 추적.', '파일 이름만 저장하면 충분하지 않음.'],
  ['WU', '학습 작업 단위', 'WU', '언어 모델 학습의 가상 작업량(6 × 파라미터 × 토큰 기준).', 'GPU PC는 1분에 0.027WU, GPU 서버는 1.836WU.', '실제 장비의 학습 시간 예측이 아님.'],
  ['pilot', '예비 실행', 'Pilot run', '본학습 전에 같은 설정으로 짧게 돌려 메모리·진행을 확인하는 실행.', '언어 모델 학습 전 1% 실행. 진행분은 본학습에 이어 씀.', '예비 실행 통과가 최종 품질을 보장하지 않음.'],
  ['NLL', '언어 손실(NLL)', 'Negative log-likelihood', '다음 토큰을 얼마나 잘 예측하는지 나타내는 손실. 낮을수록 좋음.', '기준선 2.80 대비 10% 이상 개선이 기준.', '손실이 낮아도 고객 업무 성공률은 따로 확인해야 함.'],
  ['G71', '지식 증류', 'Knowledge distillation', '교사 출력을 이용해 별도의 학생을 학습하는 방법.', '경량 학생 납품, 세대 계승.', '교사 파라미터를 잘라 학생에게 나눠 주는 과정이 아님.'],
  ['G72', '교사 모델', 'Teacher model', '학습 목표·출력 등의 정보를 제공하는 모델.', '연구소의 언어 모델이 교사 출력을 만듦.', '언제나 정확하지 않고, 모든 과제에서 학생보다 낫지도 않음.'],
  ['G73', '학생 모델', 'Student model', '교사의 정보 등을 이용해 학습하는 별도 모델.', '0.02B·0.04B 학생, 새 초기화.', '교사와 같은 구조의 복사본일 필요가 없음.'],
  ['retain', '유지율', 'Retention', '같은 시험에서 학생 점수를 교사 점수로 나눈 값.', '업무마다 ≥ 0.90 그리고 학생 점수 ≥ 0.80.', '지식이 몇 % 남았다는 뜻이 아니라 그 시험의 상대 성능.'],
  ['legacy', '세대 계승', 'Succession', '선택한 자산을 가지고 새 연구소에서 다시 시작하는 게임 규칙.', '학생·레시피·보관 모델 중 하나를 중심으로 넘김. 연구 지식과 계보는 남음.', '기술적 증류와 다른 행위. 돈과 장비를 무제한 넘기지 않음.'],
  ['exec', '실행 테스트', 'Execution test', '만든 코드를 격리된 환경에서 실제로 돌려 맞는지 보는 검사.', '코드 의뢰의 통과율·시간 초과 기준.', '문장이 자연스러운 것과 코드가 실행되는 것은 다른 조건.'],
  ['regtest', '회귀 테스트', 'Regression test', '고친 뒤에도 원래 되던 기능이 그대로 되는지 다시 돌리는 검사.', '오류 수정 패치의 기존 기능 ≥ 0.95 기준.', '고친 오류의 테스트만 보면 다른 곳이 깨진 것을 놓침.'],
  ['G46', '확산 모델', 'Diffusion model', '잡음을 단계적으로 걷어 내는 과정을 학습하는 생성 모델 계열.', '카탈로그 이미지 생성 의뢰.', '언어 다음 토큰 학습과 비용 구조가 항상 같지 않음.'],
  ['cond', '조건 일치·다양성', 'Condition match · Diversity', '생성물이 요청 조건을 지키는 비율과, 서로 다른 모습이 나오는 정도.', '이미지 생성 의뢰의 두 기준.', '하나만 끌어올리면 다른 하나가 떨어지기 쉬움.'],
  ['pos', '위치별 정보 보존', 'Position-wise retention', '긴 문서의 앞·중간·뒤에 있는 근거를 각각 얼마나 쓰는지.', '긴 문서 요약의 위치별 기준 ≥ 0.75.', '입력 한도가 크다고 중간 정보를 잘 쓰는 것은 아님.'],
];
